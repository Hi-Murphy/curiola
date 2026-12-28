import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...extra });
const glow = (color, i = 1) => mat(color, { emissive: color, emissiveIntensity: i });
const S = (r, w = 28, h = 20, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest);
const mesh = (geo, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(...p); o.scale.set(...s); o.rotation.set(...r);
  o.castShadow = true; o.receiveShadow = true;
  return o;
};
const group = (p = [0, 0, 0], r = [0, 0, 0], ...kids) => {
  const g = new THREE.Group(); g.position.set(...p); g.rotation.set(...r); kids.forEach((k) => g.add(k)); return g;
};

const BRASS = mat(0xe8b547, { metalness: 0.55, roughness: 0.3 });
const LEATHER = mat(0x6b4a32, { roughness: 0.75 });
const LEATHER_DARK = mat(0x4e3424, { roughness: 0.8 });

function eye(x, y, z, size = 0.08, iris = null) {
  const g = new THREE.Group();
  if (iris) {
    g.add(mesh(S(size * 1.25), mat(iris, { roughness: 0.3 })));
    g.add(mesh(S(size * 0.78), mat(0x141a26, { roughness: 0.2 }), [0, 0, size * 0.58]));
  } else {
    g.add(mesh(S(size), mat(0x141a26, { roughness: 0.2 }), [0, 0, 0], [1, 1.15, 0.8]));
  }
  g.add(mesh(S(size * 0.34, 10, 8), glow(0xffffff, 0.8), [size * 0.3, size * 0.42, size * (iris ? 1.1 : 0.75)]));
  g.add(mesh(S(size * 0.14, 8, 6), glow(0xffffff, 0.8), [-size * 0.3, -size * 0.3, size * (iris ? 1.15 : 0.8)]));
  g.position.set(x, y, z);
  return g;
}
const smile = (y, z, w = 0.06) =>
  mesh(new THREE.TorusGeometry(w, w * 0.28, 8, 16, Math.PI), mat(0x141a26), [0, y, z], [1, 1, 1], [0.15, 0, Math.PI]);
const blush = (x, y, z, r = 0.055) => mesh(S(r, 12, 8), mat(0xff9db0, { roughness: 0.9 }), [x, y, z], [1.2, 0.65, 0.35]);

// Shared aviator goggles. The strap is the ellipsoid's intersection with a plane that sits
// hf*R above the center and tips forward by phi, so it hugs the top of the head like a headband.
function goggles({ center, radius: R, scale, hf = 0.7, phi = 0.15, lensX = 0.14, lensR = 0.1, lens = 0xaee8ff }) {
  const g = new THREE.Group();
  const h = hf * R, r = Math.sqrt(R * R - h * h);
  const n = new THREE.Vector3(0, Math.cos(phi), Math.sin(phi));
  const fwd = new THREE.Vector3(0, -Math.sin(phi), Math.cos(phi));
  const band = group(center); band.scale.set(...scale);
  band.add(mesh(new THREE.TorusGeometry(r * 1.03, 0.032, 8, 64), LEATHER, n.clone().multiplyScalar(h).toArray(), [1, 1, 1.7], [-(Math.PI / 2 - phi), 0, 0]));
  g.add(band);
  const onEllipsoid = (x) => {
    const c = Math.sqrt(Math.max(r * r - x * x, 0));
    const p = n.clone().multiplyScalar(h).add(new THREE.Vector3(x, 0, 0)).add(fwd.clone().multiplyScalar(c));
    const world = new THREE.Vector3(p.x * scale[0], p.y * scale[1], p.z * scale[2]).add(new THREE.Vector3(...center));
    const normal = new THREE.Vector3(p.x / scale[0], p.y / scale[1], p.z / scale[2]).normalize();
    return [world, normal];
  };
  for (const s of [-1, 1]) {
    const [pos, nor] = onEllipsoid(s * lensX);
    const cup = new THREE.Group();
    cup.add(mesh(new THREE.CylinderGeometry(lensR * 0.95, lensR * 1.05, 0.07, 28), LEATHER_DARK, [0, 0, 0.0], [1, 1, 1], [Math.PI / 2, 0, 0]));
    cup.add(mesh(new THREE.TorusGeometry(lensR, 0.03, 12, 32), BRASS, [0, 0, 0.035]));
    cup.add(mesh(new THREE.CircleGeometry(lensR * 0.92, 32), mat(lens, { roughness: 0.05, metalness: 0.35 }), [0, 0, 0.04]));
    cup.add(mesh(S(lensR * 0.28, 10, 8), glow(0xffffff, 0.5), [lensR * 0.35, lensR * 0.35, 0.045], [1, 1, 0.2]));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      cup.add(mesh(S(0.011, 6, 4), BRASS, [Math.cos(a) * lensR, Math.sin(a) * lensR, 0.06]));
    }
    cup.position.copy(pos).addScaledVector(nor, 0.03);
    cup.lookAt(cup.position.clone().add(nor));
    g.add(cup);
  }
  const [bp, bn] = onEllipsoid(0);
  const bridge = mesh(new THREE.BoxGeometry(0.08, 0.035, 0.03), BRASS);
  bridge.position.copy(bp).addScaledVector(bn, 0.035); bridge.lookAt(bridge.position.clone().add(bn));
  g.add(bridge);
  return g;
}

// Tilted adventurer belt around the lower body with a pouch and a brass compass.
function belt({ center, radius: R, scale, hf = -0.32, tilt = 0.2, color = LEATHER }) {
  const h = hf * R, r = Math.sqrt(R * R - h * h);
  const outer = group(center); outer.scale.set(...scale);
  const inner = group([0, 0, 0], [0, 0, tilt]);
  inner.add(mesh(new THREE.TorusGeometry(r * 1.035, 0.035, 8, 64), color, [0, h, 0], [1, 1, 1.9], [Math.PI / 2, 0, 0]));
  const facing = (theta, obj, lift = 0.04) => {
    const o = group([Math.sin(theta) * (r + lift), h, Math.cos(theta) * (r + lift)]);
    o.rotation.order = 'YXZ'; o.rotation.set(-Math.asin(h / R), theta, 0);
    o.add(obj); inner.add(o);
  };
  facing(0.0, group([0, 0, 0], [0, 0, 0],
    mesh(new RoundedBoxGeometry(0.12, 0.09, 0.03, 2, 0.012), BRASS)));
  facing(0.75, group([0, -0.03, 0], [0, 0, 0],
    mesh(new RoundedBoxGeometry(0.17, 0.15, 0.08, 3, 0.03), mat(0x9a6b45)),
    mesh(new RoundedBoxGeometry(0.18, 0.07, 0.09, 3, 0.025), mat(0x7d5536), [0, 0.05, 0.005]),
    mesh(S(0.015, 8, 6), BRASS, [0, 0.03, 0.05])), 0.05);
  facing(-0.7, group([0, -0.01, 0], [Math.PI / 2, 0, 0],
    mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.035, 28), BRASS),
    mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 28), mat(0xfff6e0), [0, 0.003, 0]),
    mesh(new THREE.BoxGeometry(0.012, 0.01, 0.085), mat(0xe2463c), [0, 0.025, 0], [1, 1, 1], [0, 0.6, 0])), 0.04);
  outer.add(inner);
  return outer;
}

function backpack(color, p, scale = 1, rotY = 0) {
  const g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(0.4, 0.44, 0.2, 3, 0.07), mat(color)));
  g.add(mesh(new RoundedBoxGeometry(0.3, 0.16, 0.08, 3, 0.03), mat(0xf2c14e), [0, -0.09, -0.12]));
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.2, 0.012), LEATHER_DARK, [0, 0.07, -0.106]));
  g.add(mesh(new THREE.BoxGeometry(0.05, 0.035, 0.03), BRASS, [0, 0.0, -0.11]));
  g.add(mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 16), mat(0xd9534f), [0, 0.28, -0.02], [1, 1, 1], [0, 0, Math.PI / 2])); // bedroll
  for (const x of [-0.13, 0.13]) g.add(mesh(new THREE.TorusGeometry(0.083, 0.012, 6, 16), LEATHER_DARK, [x, 0.28, -0.02], [1, 1, 1], [0, Math.PI / 2, 0]));
  // rolled map
  g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 12), mat(0xf4e4bf), [0.16, 0.22, 0.02], [1, 1, 1], [0, 0, -0.35]));
  g.add(mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.04, 12), mat(0xe2463c), [0.16, 0.22, 0.02], [1, 1, 1], [0, 0, -0.35]));
  g.position.set(...p); g.scale.setScalar(scale); g.rotation.y = rotY;
  return g;
}

const boot = (x, y, z, rotY = 0) => group([x, y, z], [0, rotY, 0],
  mesh(S(0.12), LEATHER, [0, 0, 0.02], [1, 0.62, 1.35]),
  mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.08, 20), LEATHER_DARK, [0, 0.06, -0.02]),
  mesh(new THREE.TorusGeometry(0.105, 0.018, 6, 24), LEATHER_DARK, [0, 0.1, -0.02], [1, 1, 1], [Math.PI / 2, 0, 0]));

// ---------------------------------------------------------------- Curi v3
export function curi() {
  const g = new THREE.Group();
  const body = mat(0x45c7ad), bodyDark = mat(0x2f9e88);
  const bc = [0, 0.57, 0], bs = [1, 0.92, 0.95], R = 0.5;
  // slightly pear-shaped body
  const geo = S(R, 40, 32);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), k = y < 0 ? 1 + (-y / R) * 0.08 : 1 - (y / R) * 0.03;
    pos.setX(i, pos.getX(i) * k); pos.setZ(i, pos.getZ(i) * k);
  }
  geo.computeVertexNormals();
  g.add(mesh(geo, body, bc, bs));
  g.add(mesh(S(0.32), mat(0xdcfbf3), [0, 0.42, 0.31], [1.05, 0.95, 0.5]));
  g.add(boot(-0.2, 0.08, 0.06, 0.15), boot(0.2, 0.08, 0.06, -0.15));
  g.add(mesh(new THREE.CapsuleGeometry(0.075, 0.14, 6, 12), body, [-0.5, 0.45, 0.06], [1, 1, 1], [0, 0, -0.9]));
  g.add(mesh(new THREE.CapsuleGeometry(0.075, 0.14, 6, 12), body, [0.52, 0.76, 0.04], [1, 1, 1], [0, 0, -0.45]));
  g.add(eye(-0.16, 0.66, 0.43, 0.09), eye(0.16, 0.66, 0.43, 0.09));
  g.add(smile(0.52, 0.47, 0.055));
  g.add(blush(-0.3, 0.57, 0.38), blush(0.3, 0.57, 0.38));
  g.add(goggles({ center: bc, radius: R, scale: bs, hf: 0.7, phi: 0.15, lensX: 0.145, lensR: 0.098 }));
  g.add(belt({ center: bc, radius: R * 1.04, scale: bs, hf: -0.34, tilt: 0.18 }));
  // sprout
  g.add(mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.16, 8), mat(0x3f8f3a), [0, 1.08, -0.06]));
  g.add(mesh(S(0.095, 14, 10), mat(0x6cc04a), [0.085, 1.16, -0.06], [1, 0.32, 0.55], [0, 0, 0.5]));
  g.add(mesh(S(0.075, 14, 10), mat(0x7fd35a), [-0.065, 1.14, -0.06], [1, 0.32, 0.55], [0, 0, -0.6]));
  g.add(backpack(0xf2a03d, [0, 0.58, -0.5], 0.92));
  return g;
}

// ---------------------------------------------------------------- Owl v2 (adventurer)
export function owl() {
  const g = new THREE.Group();
  const feather = mat(0x8b6646), featherDark = mat(0x6f4f35), light = mat(0xf6e3c6), face = mat(0xfff4e4);
  const bc = [0, 0.57, 0], bs = [1, 1.08, 0.95], R = 0.46;
  g.add(mesh(S(R, 40, 32), feather, bc, bs));
  g.add(mesh(S(0.31), light, [0, 0.42, 0.25], [1, 1.05, 0.55]));
  for (const [x, y] of [[-0.1, 0.5], [0.1, 0.5], [0, 0.4], [-0.17, 0.38], [0.17, 0.38], [-0.08, 0.29], [0.08, 0.29]])
    g.add(mesh(new THREE.ConeGeometry(0.032, 0.05, 3), mat(0xc79a6b), [x, y, 0.405], [1, 1, 0.4], [Math.PI + 0.3, 0, 0]));
  for (const s of [-1, 1]) {
    g.add(mesh(S(0.165), face, [s * 0.15, 0.74, 0.33], [1, 1, 0.45]));
    g.add(eye(s * 0.15, 0.74, 0.385, 0.072, 0xf5b52e));
    // brow feathers give a determined, adventurous look
    g.add(mesh(S(0.07, 12, 8), featherDark, [s * 0.16, 0.9, 0.33], [1.25, 0.3, 0.45], [0, 0, s * 0.3]));
    g.add(mesh(new THREE.ConeGeometry(0.085, 0.22, 12), feather, [s * 0.28, 1.08, -0.02], [1, 1, 0.6], [0, 0, -s * 0.5]));
    g.add(boot(s * 0.14, 0.08, 0.08, -s * 0.15));
  }
  // wings: left down, right raised (pointing forward/up like "this way!")
  g.add(mesh(S(0.25), featherDark, [-0.44, 0.5, 0.0], [0.35, 0.85, 0.65], [0, 0, -0.18]));
  g.add(mesh(S(0.25), featherDark, [0.5, 0.72, 0.06], [0.33, 0.85, 0.6], [0.2, 0, -0.95]));
  g.add(mesh(new THREE.ConeGeometry(0.05, 0.13, 10), mat(0xf39a32), [0, 0.62, 0.44], [1, 1, 1], [Math.PI - 0.35, 0, 0]));
  g.add(goggles({ center: bc, radius: R, scale: bs, hf: 0.84, phi: 0.12, lensX: 0.15, lensR: 0.1 }));
  g.add(belt({ center: bc, radius: R * 1.03, scale: bs, hf: -0.4, tilt: -0.18, color: mat(0xe2463c) }));
  g.add(backpack(0x3e8ef0, [0, 0.58, -0.46], 0.88));
  return g;
}

// ---------------------------------------------------------------- Owl v3 (new face)
function owlEye(s) {
  const e = group([s * 0.14, 0.765, 0.4], [0, s * 0.28, 0]);
  e.add(mesh(S(0.118, 40, 28), mat(0xf6b23a, { roughness: 0.3, emissive: 0x7a4300, emissiveIntensity: 0.12 }), [0, 0, 0], [1, 1, 0.45]));
  e.add(mesh(S(0.082, 40, 28), mat(0x16110d, { roughness: 0.12 }), [0, -0.006, 0.036], [1, 1.05, 0.45]));
  e.add(mesh(S(0.03, 14, 10), glow(0xffffff, 0.9), [0.03, 0.034, 0.078], [1, 1, 0.35]));
  e.add(mesh(S(0.014, 10, 8), glow(0xffffff, 0.9), [-0.034, -0.03, 0.076], [1, 1, 0.35]));
  // light upper lid in feather colour: confident, not sleepy
  e.add(group([0, 0, 0], [0, 0, s * 0.1],
    mesh(S(0.124, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.2), mat(0x8b6646), [0, 0, 0.004], [1, 1, 0.62])));
  return e;
}

export function owl3() {
  const g = new THREE.Group();
  const feather = mat(0x8b6646), featherDark = mat(0x6f4f35), light = mat(0xf6e3c6);
  const bc = [0, 0.57, 0], bs = [1, 1.08, 0.95], R = 0.46;
  g.add(mesh(S(R, 40, 32), feather, bc, bs));
  // belly with scalloped feathers
  g.add(mesh(S(0.31), light, [0, 0.42, 0.25], [1, 1.05, 0.55]));
  for (const [x, y, z] of [[-0.09, 0.47, 0.41], [0.09, 0.47, 0.41], [-0.17, 0.39, 0.38], [0, 0.39, 0.42], [0.17, 0.39, 0.38], [-0.09, 0.31, 0.4], [0.09, 0.31, 0.4]])
    g.add(mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 14, Math.PI), mat(0xcfa77a), [x, y, z], [1, 1, 1], [-0.25, 0, Math.PI]));
  // heart-shaped face disc: darker rim behind a cream disc on each side
  for (const s of [-1, 1]) {
    g.add(mesh(S(0.205, 32, 24), mat(0xa47a52), [s * 0.14, 0.76, 0.318], [1, 1.02, 0.42]));
    g.add(mesh(S(0.185, 32, 24), mat(0xfff3e2), [s * 0.14, 0.76, 0.335], [1, 1.02, 0.42]));
    g.add(owlEye(s));
    // ear tufts: two feathers each
    g.add(mesh(new THREE.ConeGeometry(0.08, 0.22, 14), feather, [s * 0.27, 1.08, -0.02], [1, 1, 0.6], [0, 0, -s * 0.5]));
    g.add(mesh(new THREE.ConeGeometry(0.05, 0.15, 12), featherDark, [s * 0.33, 1.06, -0.03], [1, 1, 0.6], [0, 0, -s * 0.85]));
    g.add(boot(s * 0.14, 0.08, 0.08, -s * 0.15));
  }
  g.add(mesh(new THREE.ConeGeometry(0.045, 0.11, 14), mat(0xf39a32, { roughness: 0.45 }), [0, 0.635, 0.43], [1, 1, 0.8], [Math.PI - 0.3, 0, 0]));
  g.add(mesh(S(0.25), featherDark, [-0.44, 0.5, 0.0], [0.35, 0.85, 0.65], [0, 0, -0.18]));
  g.add(mesh(S(0.25), featherDark, [0.5, 0.72, 0.06], [0.33, 0.85, 0.6], [0.2, 0, -0.95]));
  g.add(goggles({ center: bc, radius: R, scale: bs, hf: 0.86, phi: 0.12, lensX: 0.15, lensR: 0.1 }));
  g.add(belt({ center: bc, radius: R * 1.03, scale: bs, hf: -0.4, tilt: -0.18, color: mat(0xe2463c) }));
  g.add(backpack(0x3e8ef0, [0, 0.58, -0.46], 0.88));
  return g;
}
export { goggles, belt, backpack, boot, mesh, group, mat, S, glow };
