// Ola the owl, approved model v5.1 (docs/prototypes/owl5.js). Built ~1.1 units tall, facing +z.
// Note: body, eye and wing colours come from shaders/vertex colours; the kit is softened and painted here (mergeKit),
// so the scenes' soften() leaves Ola as built.
import * as THREE from 'three';
import { goggles, belt, backpack, boot, mesh, group, mat } from './kit.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
const FACE = V(0, 0.3, 1);
const EYES = [V(-0.34, 0.34, 0.88), V(0.34, 0.34, 0.88)];
const DISC_R = 0.5;                                     // big face discs, overlapping into a heart
const TUFTS = [[V(-0.56, 0.82, -0.05), 0.36, 0.07], [V(-0.74, 0.64, -0.05), 0.2, 0.06],
               [V(0.56, 0.82, -0.05), 0.36, 0.07], [V(0.74, 0.64, -0.05), 0.2, 0.06]]; // notched: two points each
const BEAK = { y0: 0.17, y1: -0.04, w: 0.09 };            // small downward triangle
const MARKS = [[0, 0.74, 0], [-0.11, 0.71, 0.45], [0.11, 0.71, -0.45]]; // forehead teardrops [x, y, tilt]

const gauss = (p, d, w) => Math.exp(-(1 - p.dot(d)) / w);
// soft triangle mask in front-projected x/y (1 inside, fades at edges)
function beakMask(x, y) {
  const t = (BEAK.y0 - y) / (BEAK.y0 - BEAK.y1);         // 0 at top edge, 1 at tip
  if (t < -0.15 || t > 1.15) return 0;
  const half = BEAK.w * (1 - t);
  const sx = 1 - THREE.MathUtils.smoothstep(Math.abs(x), half - 0.012, half + 0.012);
  const sy = THREE.MathUtils.smoothstep(t, -0.1, 0.05) * (1 - THREE.MathUtils.smoothstep(t, 0.95, 1.1));
  return sx * sy;
}

function sculptBody() {
  const geo = new THREE.SphereGeometry(1, 192, 144);
  const pos = geo.attributes.position, p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize();
    let k = 1;
    k -= 0.05 * gauss(p, FACE, 0.1);                     // gentle face dish
    for (const e of EYES) k -= 0.03 * gauss(p, e, 0.04); // shallow sockets
    for (const [d, amt, w] of TUFTS) k += amt * Math.exp(-Math.acos(Math.min(1, p.dot(d))) / w);
    const egg = p.y < 0 ? 1 + -p.y * 0.05 : 1 - p.y * 0.02;
    pos.setXYZ(i, p.x * k * egg, p.y * k, p.z * k * egg);
  }
  geo.computeVertexNormals();
  return geo;
}

const glsl = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`;
const vary = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vDir;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDir = normalize(position);');
};

// flat cartoon colours with crisp-but-soft edges
function featherMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  m.onBeforeCompile = (sh) => {
    vary(sh);
    const marks = MARKS.map(([x, y, a]) => `mark(q.xy, vec2(${x.toFixed(3)}, ${y.toFixed(3)}), ${a.toFixed(3)})`).join(' + ');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vDir;
float disc(vec3 q, vec3 c, float r) { float a = acos(clamp(dot(q, c), -1.0, 1.0)); return 1.0 - smoothstep(r - 0.012, r + 0.012, a); }
float mark(vec2 p, vec2 c, float ang) {
  vec2 d = p - c; float cs = cos(ang), sn = sin(ang);
  d = vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
  float wdt = 0.022 + 0.012 * clamp((c.y - p.y) / 0.05 + 0.5, 0.0, 1.0);  // teardrop: wider at the bottom
  float e = length(vec2(d.x / wdt, d.y / 0.05));
  return 1.0 - smoothstep(0.85, 1.1, e);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 q = normalize(vDir);
vec3 brown = vec3(0.58, 0.36, 0.18), brownBack = vec3(0.5, 0.3, 0.15), tan = vec3(0.93, 0.82, 0.65), belly = vec3(0.9, 0.76, 0.56);
vec3 col = mix(brownBack, brown, smoothstep(-0.6, 0.4, q.z));
col = mix(col, belly, smoothstep(0.3, 0.45, q.z) * smoothstep(-0.02, -0.12, q.y) * 0.9);
float face = max(disc(q, ${glsl(EYES[0])}, ${DISC_R.toFixed(3)}), disc(q, ${glsl(EYES[1])}, ${DISC_R.toFixed(3)})) * step(0.0, q.z);
col = mix(col, tan, face);
col = mix(col, vec3(0.75, 0.52, 0.3), clamp(${marks}, 0.0, 1.0) * step(0.0, q.z) * (1.0 - face));
diffuseColor.rgb = pow(col, vec3(2.2));`);
  };
  m.customProgramCacheKey = () => 'ola-feather';
  return m;
}

// white eye with a big black pupil and two sparkles, like the reference
function eyeMaterial(closed = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: closed ? 0.8 : 0.15 });
  m.onBeforeCompile = (sh) => {
    vary(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDir;\nfloat sparkle;')
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 q = normalize(vDir);
float a = acos(clamp(q.z, -1.0, 1.0));
vec3 col = mix(vec3(0.02), vec3(1.0), smoothstep(0.56, 0.59, a));
${closed ? `col = vec3(0.93, 0.82, 0.65); float arc = abs(length(q.xy - vec2(0.0, -0.2)) - 0.4); col = mix(vec3(0.1, 0.06, 0.03), col, max(smoothstep(0.05, 0.075, arc), 1.0 - smoothstep(-0.12, -0.06, q.y)));` : ''}
sparkle = ${closed ? '0.0 * ' : ''}smoothstep(0.955, 0.965, dot(q, normalize(vec3(-0.24, 0.3, 0.92))))
        + ${closed ? '0.0 * ' : ''}smoothstep(0.992, 0.995, dot(q, normalize(vec3(0.2, -0.2, 0.96))));
col = mix(col, vec3(1.0), clamp(sparkle, 0.0, 1.0));
diffuseColor.rgb = pow(col, vec3(2.2));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(clamp(sparkle, 0.0, 1.0)) * 0.5;');
  };
  m.customProgramCacheKey = () => (closed ? 'ola-eye-closed' : 'ola-eye-open');
  return m;
}

// Sculpted owl wing, one smooth mesh. Shoulder at the origin, long axis -y,
// thin in x, broad in z; three rounded feather tips on the trailing edge.
// innerSide (+1/-1) = which local x side faces the body: painted tan underneath.
const WING_L = 0.38, WING_W = 0.16, WING_T = 0.05;
function wing(innerSide) {
  const geo = new THREE.SphereGeometry(1, 72, 56);
  const pos = geo.attributes.position, colors = [];
  const top = new THREE.Color(0x945c2e), tipC = new THREE.Color(0x6e4322), under = new THREE.Color(0xc99a68), bar = new THREE.Color(0xb27a45);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = (1 - y) / 2;                                    // 0 shoulder -> 1 tip
    const taper = 1 - 0.55 * THREE.MathUtils.smoothstep(t, 0.35, 1);
    const zn = THREE.MathUtils.clamp(z, -1, 1);
    const scallop = (0.5 + 0.5 * Math.cos(zn * Math.PI * 3)) * THREE.MathUtils.smoothstep(t, 0.72, 1);
    const ny = -WING_L * t - 0.035 * scallop;
    const nz = z * WING_W * taper + 0.02 * t;                 // slight sweep back-to-front
    const nx = x * WING_T * (1 - 0.45 * t) - innerSide * 0.07 * Math.sin(Math.PI * t); // bows out over the belly, tip comes back in
    pos.setXYZ(i, nx, ny, nz);
    // paint: brown top, darker tips, two soft wing bars, tan underside
    c.copy(top).lerp(tipC, THREE.MathUtils.smoothstep(t, 0.55, 1));
    const bars = Math.exp(-((t - 0.42) ** 2) / 0.0012) + Math.exp(-((t - 0.6) ** 2) / 0.0012);
    c.lerp(bar, Math.min(1, bars) * 0.6);
    c.lerp(under, THREE.MathUtils.smoothstep(x * innerSide, 0.3, 0.7) * 0.85);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }));
}

// Wing pose for the RIGHT wing; the left one is mirrored (x, ry, rz negated).
const WING_POSES = {
  idle: { pos: [0.48, 0.72, 0.07], rot: [-0.2, -0.35, 0.26] },
  wave: { pos: [0.5, 0.8, 0.05], rot: [0, -1.1, 2.35], order: 'ZYX' },
  fly:  { pos: [0.46, 0.8, 0.0], rot: [0.15, 0, 1.95] },
  rest: { pos: [0.46, 0.86, -0.02], rot: [0.3, -0.2, 0.04] },
};
function placeWing(side, poseName) {
  const p = WING_POSES[poseName];
  const w = group([side * p.pos[0], p.pos[1], p.pos[2]]);
  w.name = side > 0 ? 'WingR' : 'WingL';
  w.rotation.order = p.order || 'XYZ';
  w.rotation.set(p.rot[0], side * p.rot[1], side * p.rot[2]);
  w.add(wing(-side));
  return w;
}

const MATTE = { roughness: 0.7, metalness: 0 };
const SHINY = { roughness: 0.3, metalness: 0.5 };    // brass
const GLASS = { roughness: 0.05, metalness: 0.35 };  // the goggle lenses and their glints
const GLINT = 3;   // a glint was lit from inside; a colour past white keeps it bright without that

/**
 * The kit (beak, boots, goggles, belt, backpack) in three looks, matte, shiny and glass, merged into three meshes.
 * Colours move into the vertices, softened first like the rest of the palette (spec §3).
 */
function mergeKit(kit) {
  kit.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const glows = m.emissive.getHex() !== 0;
    const look = glows || m.roughness < 0.1 ? GLASS : m.metalness > 0.2 ? SHINY : MATTE;
    const color = glows ? m.emissive.clone().multiplyScalar(1 + m.emissiveIntensity * GLINT) : m.color;
    o.material = new THREE.MeshStandardMaterial({ color, ...look });
  });
  const merged = mergeByMaterial(soften(kit), { shadows: true, paint: true });
  kit.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });   // the merge made its own copy
  merged.name = 'Kit';
  return merged;
}

function buildOla({ pose = 'idle' } = {}) {
  const leftPose = pose === 'wave' ? 'idle' : pose, rightPose = pose;
  const g = new THREE.Group();
  const bc = [0, 0.57, 0], bs = [1.1, 1.0, 0.95], R = 0.46;   // wider head, like the reference
  const core = group(bc); core.scale.set(R * bs[0], R * bs[1], R * bs[2]);
  core.add(mesh(sculptBody(), featherMaterial()));
  const eyeMat = eyeMaterial(pose === 'rest');
  EYES.forEach((e) => {
    const eye = mesh(new THREE.SphereGeometry(0.265, 64, 48), eyeMat);
    eye.name = 'Eye';
    eye.position.copy(e).multiplyScalar(0.9);
    eye.scale.set(1, 1, pose === 'rest' ? 0.22 : 0.42);
    eye.lookAt(eye.position.clone().add(e.clone().multiplyScalar(0.75).add(new THREE.Vector3(0, 0, 0.25)).normalize()));
    core.add(eye);
  });
  g.add(core);
  g.add(placeWing(-1, leftPose), placeWing(1, rightPose));

  // Everything else holds still, so it merges (the eyes blink and the wings flap, so they stay apart).
  const kit = new THREE.Group();
  // beak: small orange triangle sitting proud of the face, in the head's space
  const shape = new THREE.Shape();
  shape.moveTo(-BEAK.w, BEAK.y0); shape.lineTo(BEAK.w, BEAK.y0); shape.lineTo(0, BEAK.y1); shape.closePath();
  const beakGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 6, curveSegments: 4 });
  const face = group(bc); face.scale.copy(core.scale);
  face.add(mesh(beakGeo, mat(0xf7a21b, { roughness: 0.45 }), [0, 0, 0.955], [1, 1, 1], [-0.1, 0, 0]));
  kit.add(face);
  for (const s of [-1, 1]) kit.add(boot(s * 0.15, 0.08, 0.08, -s * 0.15));
  kit.add(goggles({ center: bc, radius: R, scale: bs, hf: 0.92, phi: 0.12, lensX: 0.13, lensR: 0.085 }));
  kit.add(belt({ center: bc, radius: R * 1.04, scale: [bs[0] * 1.03, bs[1], bs[2] * 1.03], hf: -0.44, tilt: 0.0, color: mat(0xe2463c) }));
  kit.add(backpack(0x3e8ef0, [0, 0.58, -0.47], 0.88));
  g.add(mergeKit(kit));
  return g;
}

export const OLA_POSES = Object.freeze(['idle', 'wave', 'fly', 'rest']);

/** Build Ola in one of the approved poses. Everything sits in an inner `OlaRig` group, so motion can squash it from the feet. */
export function createOla({ pose = 'idle' } = {}) {
  if (!OLA_POSES.includes(pose)) {
    throw new Error(`Unknown Ola pose "${pose}". Use one of: ${OLA_POSES.join(', ')}`);
  }
  const rig = buildOla({ pose });
  rig.name = 'OlaRig';
  const ola = new THREE.Group();
  ola.add(rig);
  ola.name = 'Ola';
  ola.userData.pose = pose;
  return ola;
}
