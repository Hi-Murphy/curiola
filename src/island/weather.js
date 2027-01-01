// Rain and snow on the island (spec §7), from the approved prototype.
import * as THREE from 'three';
import { coastRing, islandRadius, GRASS_R } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';

const AREA = 12;      // particles fall over a 12 × 12 square
const RIPPLES = 14;   // rings on the river and the coast
const TOP = 4.4;      // and from up to this height
const LUMPS = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]];

/** Instanced particles that fall and start again at the top. */
function fallers({ name, count, geometry, material, speed, sway, tilt, rand }) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = name;
  mesh.frustumCulled = false;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) positions.set([(rand() - 0.5) * AREA, 0.2 + rand() * TOP, (rand() - 0.5) * AREA], i * 3);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt));
  const scale = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  const write = () => {
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, matrix.compose(p.fromArray(positions, i * 3), rotation, scale));
    mesh.instanceMatrix.needsUpdate = true;
  };
  write();
  return {
    mesh,
    update(dt, time) {
      for (let i = 0; i < count; i++) {
        const y = positions[i * 3 + 1] - speed * dt;
        positions[i * 3 + 1] = (((y - 0.1) % TOP) + TOP) % TOP + 0.1;
        if (sway) positions[i * 3] += Math.sin(time * 0.8 + i) * sway * dt;
      }
      write();
    },
  };
}

function cloudCluster(material, spots) {
  const group = new THREE.Group();
  for (const [cx, cy, cz, s] of spots) {
    for (const [x, y, z, r] of LUMPS) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), material);
      puff.position.set(cx + x * s, cy + y * s, cz + z * s);
      group.add(puff);
    }
  }
  return mergeByMaterial(group, { shadows: false });
}

const onNatureGrass = (x, z) => Math.hypot(x, z) <= islandRadius(Math.atan2(z, x), GRASS_R) - 0.7;

/**
 * @param waterways the island's river (some ripples land on it), or null for an island without one
 * @param keepOut circles ({ x, z, r }) puddles must avoid (things, the river, piers)
 * @param onLand (x, z) → true where a puddle may lie; heightAt (x, z) → the ground height there
 */
export function createRain({ rand, waterways = null, keepOut = [], onLand = onNatureGrass, heightAt = () => 0 }) {
  const group = new THREE.Group();
  group.name = 'Rain';

  const drops = fallers({
    name: 'Drops', count: 600, rand, speed: 6, tilt: 0.15,
    geometry: new THREE.BoxGeometry(0.02, 0.34, 0.02),
    material: new THREE.MeshBasicMaterial({ color: '#e6f2fb', transparent: true, opacity: 0.7 }),
  });
  group.add(drops.mesh);

  const cloudMaterial = new THREE.MeshStandardMaterial({ color: '#9aa6b6', roughness: 1, flatShading: true, transparent: true });
  const clouds = cloudCluster(
    cloudMaterial,
    [[-1.2, 4.4, -0.6, 1.4], [1.9, 4.6, 0.8, 1.2], [-0.2, 4.9, 2.4, 1.0], [3.2, 4.3, -2.6, 1.1]],
  );
  clouds.name = 'RainClouds';
  group.add(clouds);

  let amount = 1;
  const matrix = new THREE.Matrix4();
  const still = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const shade = new THREE.Color();

  // One instanced mesh for the ripples. Additive: a ring fades as its colour goes dark (instances share one opacity).
  const ripples = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.16, 0.013, 6, 32).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    RIPPLES,
  );
  ripples.name = 'Ripples';
  ripples.frustumCulled = false;
  const rings = [];
  for (let i = 0; i < RIPPLES; i++) {
    const p = i < 6 && waterways ? waterways.river.getPointAt(rand()) : coastRing(rand() * Math.PI * 2);
    rings.push({ at: new THREE.Vector3(p.x, p.y + 0.02, p.z), phase: rand() });
  }
  group.add(ripples);

  const spots = [];
  for (let made = 0, tries = 0; made < 3 && tries < 200; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 3.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!onLand(x, z)) continue;
    if (keepOut.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 0.5)) continue;
    spots.push(new THREE.Vector3(x, heightAt(x, z) + 0.012, z));
    made++;
  }
  const water = new THREE.MeshStandardMaterial({ color: '#8fc8de', roughness: 0.1 });
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(0.32, 24).rotateX(-Math.PI / 2), water, spots.length);
  puddles.name = 'Puddles';
  group.add(puddles);

  /** Each ring grows from 0.4 to 1.6 and fades out, over and over. */
  function poseRipples(time) {
    rings.forEach(({ at, phase }, i) => {
      const k = (time * 0.6 + phase) % 1;
      ripples.setMatrixAt(i, matrix.compose(at, still, scale.setScalar(0.4 + k * 1.2)));
      ripples.setColorAt(i, shade.setScalar(0.75 * (1 - k) * amount));
    });
    ripples.instanceMatrix.needsUpdate = true;
    ripples.instanceColor.needsUpdate = true;
  }

  /** Puddles are as big as the rain is strong. */
  function posePuddles() {
    const s = Math.max(amount, 1e-3);
    spots.forEach((at, i) => puddles.setMatrixAt(i, matrix.compose(at, still, scale.set(1.4 * s, 1, 0.8 * s))));
    puddles.instanceMatrix.needsUpdate = true;
  }
  poseRipples(0);
  posePuddles();
  return {
    group,
    /** Fade in or out, 0..1: drops and clouds fade, puddles grow and shrink. */
    setAmount(k) {
      amount = k;
      drops.mesh.material.opacity = 0.7 * k;
      cloudMaterial.opacity = k;
      cloudMaterial.depthWrite = k >= 1;   // fading clouds must not hide the drops behind them
      posePuddles();
    },
    update(dt, time) {
      clouds.position.x = Math.sin(time * 0.2) * 0.4;
      drops.update(dt, time);
      poseRipples(time);
    },
  };
}

function snowman() {
  const g = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  for (const [y, r] of [[0.18, 0.2], [0.46, 0.14], [0.66, 0.1]]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), snow);
    ball.position.y = y;
    g.add(ball);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 8), new THREE.MeshStandardMaterial({ color: '#ee8a5e', roughness: 0.9 }));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.66, 0.12);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: '#6fa8dc', roughness: 0.9 }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.56;
  g.add(nose, scarf);
  const man = mergeByMaterial(g, { shadows: true, paint: true });   // one colour look: one mesh
  man.name = 'Snowman';
  return man;
}

/** @param props the island's props ({ snowman: { x, z } } puts a snowman there) */
export function createSnow({ rand, props }) {
  const group = new THREE.Group();
  group.name = 'Snow';
  const flakes = fallers({
    name: 'Flakes', count: 500, rand, speed: 0.7, sway: 0.3, tilt: 0,
    geometry: new THREE.IcosahedronGeometry(0.045, 0),
    material: new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }),
  });
  group.add(flakes.mesh);
  let man = null;
  if (props?.snowman) {
    man = snowman();
    man.position.set(props.snowman.x, 0, props.snowman.z);
    man.rotation.y = Math.PI / 4;           // faces the camera
    group.add(man);
  }
  return {
    group,
    /** Fade in or out, 0..1: flakes fade and the snowman pops up or melts away. */
    setAmount(k) {
      flakes.mesh.material.opacity = k;
      man?.scale.setScalar(Math.max(k, 1e-3));
    },
    update: (dt, time) => flakes.update(dt, time),
  };
}
