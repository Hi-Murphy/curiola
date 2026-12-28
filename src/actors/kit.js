// Ola's adventurer kit and mesh helpers, copied from docs/prototypes/mascots3.js (approved v5.1).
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
export { goggles, belt, backpack, boot, mesh, group, mat };
