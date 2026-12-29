import * as THREE from 'three';
import { EARTH_RADIUS as R, LAND_HEIGHT, landWeight } from './geo.js';
import { addFlatten, createFlattenUniforms } from './flatten.js';
import { seeded } from '../core/random.js';

const ss = THREE.MathUtils.smoothstep;
const SEA_DEEP = new THREE.Color('#5fa9c4');
const SEA_SHALLOW = new THREE.Color('#8fd0d6');
const SAND = new THREE.Color('#f1dcae');

/** World-space direction the sunlight comes from (front left, a little above). */
export const SUN_DIRECTION = new THREE.Vector3(-9, 4, 7).normalize();

function strongestLand(dir, lands) {
  let weight = 0;
  let land = null;
  for (const l of lands) {
    const w = landWeight(dir, l);
    if (w > weight) {
      weight = w;
      land = l;
    }
  }
  return { weight, land };
}

function groundGeometry(lands) {
  const geo = new THREE.SphereGeometry(R, 192, 144);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const dir = new THREE.Vector3();
  const color = new THREE.Color();
  const landColor = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    const { weight, land } = strongestLand(dir, lands);
    const hills = 0.02 * Math.sin(dir.x * 23 + dir.z * 17) * Math.cos(dir.y * 19) * ss(weight, 0.6, 1);
    color.copy(SEA_DEEP).lerp(SEA_SHALLOW, ss(weight, 0, 0.3)).lerp(SAND, ss(weight, 0.1, 0.35));
    if (land) color.lerp(landColor.set(land.color), ss(weight, 0.55, 0.85));
    color.toArray(colors, i * 3);
    dir.multiplyScalar(R + LAND_HEIGHT * ss(weight, 0.15, 0.75) + hills);
    pos.setXYZ(i, dir.x, dir.y, dir.z);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function atmosphere() {
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#9fd8ff') }, uOpacity: { value: 1 } },
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      void main() {
        float rim = pow(max(0.0, 0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.2);
        gl_FragColor = vec4(uColor * rim * 1.6, rim) * uOpacity;
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.13, 64, 48), material);
  mesh.name = 'Atmosphere';
  return mesh;
}

// Warm dots on the night side: many on towns, a few campfires elsewhere.
const lightsFor = (land) =>
  land.landmarks?.includes('tower') ? 70 : land.landmarks?.includes('house') ? 30 : land.landmarks?.length ? 6 : 0;

function nightLights(lands, rand) {
  const points = [];
  const dir = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  for (const land of lands) {
    const count = lightsFor(land);
    e1.set(0, 1, 0).cross(land.center);
    if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0);
    e1.normalize();
    e2.crossVectors(land.center, e1);
    for (let made = 0, tries = 0; made < count && tries < count * 20; tries++) {
      dir.copy(land.center)
        .addScaledVector(e1, (rand() - 0.5) * 2 * land.radius)
        .addScaledVector(e2, (rand() - 0.5) * 2 * land.radius)
        .normalize();
      if (landWeight(dir, land) < 0.8) continue;
      dir.multiplyScalar(R + LAND_HEIGHT + 0.012);
      points.push(dir.x, dir.y, dir.z);
      made++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIRECTION },
      uColor: { value: new THREE.Color('#ffd88a') },
      uOpacity: { value: 1 },
      uSize: { value: 7 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform vec3 uSun;
      uniform float uOpacity;
      uniform float uSize;
      varying float vGlow;
      void main() {
        vec3 n = normalize(mat3(modelMatrix) * position);
        vGlow = smoothstep(0.05, -0.25, dot(n, uSun)) * uOpacity;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * (20.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vGlow;
      void main() {
        float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vGlow;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const lights = new THREE.Points(geo, material);
  lights.name = 'NightLights';
  return lights;
}

/**
 * The globe: ground + water (both unroll), atmosphere and night lights.
 * @param lands places on Earth and wild lands: [{ center, radius, color, landmarks? }]
 */
export function createGlobe(lands, { seed = 4 } = {}) {
  const group = new THREE.Group();
  group.name = 'Globe';
  const flatten = createFlattenUniforms(R);

  const ground = new THREE.Mesh(
    groundGeometry(lands),
    addFlatten(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), flatten, 'ground'),
  );
  ground.name = 'Ground';
  const water = new THREE.Mesh(
    new THREE.SphereGeometry(R + 0.065, 128, 96),
    addFlatten(new THREE.MeshStandardMaterial({ color: '#7cc6dc', roughness: 0.3, transparent: true, opacity: 0.85 }), flatten, 'water'),
  );
  water.name = 'Water';
  const lights = nightLights(lands, seeded(seed));
  const air = atmosphere();
  group.add(ground, water, lights, air);

  return {
    group,
    ground,
    flatten,
    /** Fade the atmosphere and night lights (0..1), used while the land unrolls. */
    setExtras(opacity) {
      air.material.uniforms.uOpacity.value = opacity;
      lights.material.uniforms.uOpacity.value = opacity;
    },
  };
}
