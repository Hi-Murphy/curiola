// Animal bodies (spec Animals §5.1): a few shared body plans; each animal is a plan + parameters + colours.
// Every animal faces +x, stands on y = 0 and is about half a unit long at size 1. Low-poly, flat-shaded,
// soft colours; a friendly face with dark eyes that catch a small highlight.
import * as THREE from 'three';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

const INK = '#2f3340';      // eyes and noses: soft dark, never pure black
const SHINE = '#fdfbf6';    // the highlight in each eye
const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });
const S = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, n = 7) => new THREE.CylinderGeometry(rt, rb, h, n);
const K = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);

function add(g, geo, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, mat(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(rx, ry, rz);
  g.add(mesh);
  return mesh;
}

const UP = new THREE.Vector3(0, 1, 0);

/** Name a part (on one side only: `side` > 0), so the animal page can point at it (spotOf). */
function tag(mesh, name, side = 1) {
  if (side > 0) mesh.name = name;
  return mesh;
}
/** A limb from point `a` to point `b` (necks, tails, trunks): radius r1 at a, r2 at b. */
function stick(g, r1, r2, a, b, color, segments = 6) {
  const from = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(from);
  const length = dir.length();
  const mesh = new THREE.Mesh(C(r2, r1, length, segments), mat(color));
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  g.add(mesh);
  return mesh;
}

/** A thin ring around an ellipsoid body (radii rx, ry, rz, centred at cx, cy) at x: a stripe or band. */
function ring(g, color, [cx, cy], [rx, ry, rz], x, width) {
  const f = Math.sqrt(Math.max(0.05, 1 - ((x - cx) / rx) ** 2));
  add(g, S(1, 12, 8), color, [x, cy, 0], [width, ry * f * 1.05, rz * f * 1.05]);
}

/** Both sides: fn(+1) and fn(-1). */
const sides = (fn) => [1, -1].forEach(fn);

/** Two eyes on a round head (centre hx, hy; radius hr) looking along +x, each with a small highlight. */
function eyes(g, hx, hy, hr, { size = 0.2, spread = 0.5, up = 0.25, color = INK } = {}) {
  const r = hr * size;
  const forward = Math.sqrt(Math.max(0, 1 - spread * spread - up * up)) * hr * 0.96;
  sides((s) => {
    tag(add(g, S(r, 8, 6), color, [hx + forward, hy + up * hr, s * spread * hr]), 'eyes', s);
    add(g, S(r * 0.38, 6, 4), SHINE, [hx + forward + r * 0.75, hy + up * hr + r * 0.45, s * spread * hr + s * r * 0.2]);
  });
}

/** A small dark nose at a point. */
const nose = (g, x, y, r) => add(g, S(r, 7, 5), INK, [x, y, 0], [0.8, 0.7, 1.2]);

// ---------- four-legged mammals ----------
function quad(g, o) {
  const { color } = o;
  const len = o.len ?? 0.5;
  const h = o.h ?? 0.26;
  const leg = o.leg ?? 0.2;
  const neck = o.neck ?? 0;
  const hr = o.head ?? 0.12;
  const t = h / 0.26;                                  // limb thickness follows the body
  const y = leg + h / 2;
  tag(add(g, S(1, 12, 9), color, [0, y, 0], [len / 2, h / 2, h / 2.1]), 'body');
  if (o.belly) add(g, S(1, 10, 8), o.belly, [len * 0.05, leg + h * 0.36, 0], [len * 0.4, h * 0.3, h * 0.4]);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    tag(add(g, C(0.036 * t, 0.03 * t, leg + 0.04, 6), o.legs ?? color, [sx * len * 0.3, leg / 2, sz * h * 0.24]), 'legs', sx + sz - 1);
  }
  const hx = len / 2 + hr * 0.35 + neck * 0.35;
  const hy = leg + h * 0.72 + neck;
  if (neck) tag(stick(g, 0.065 * t, 0.045 * t, [len * 0.32, leg + h * 0.55, 0], [hx - hr * 0.3, hy - hr * 0.2, 0], color), 'neck');
  if (o.mane) tag(add(g, S(hr * 1.5, 10, 8), o.mane, [hx - hr * 0.35, hy - hr * 0.1, 0], [0.75, 1, 1]), 'mane');
  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
  const snout = o.snout ?? 0.55;
  const sx = hx + hr * (0.55 + snout * 0.45);
  tag(add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [sx, hy - hr * 0.3, 0], [0.9 + snout, 0.8, 0.9]), 'nose');
  if (!o.trunk) nose(g, sx + hr * 0.5 * (0.9 + snout) * 0.55, hy - hr * 0.2, hr * 0.16);
  eyes(g, hx, hy, hr, { spread: 0.52, up: 0.3 });
  if (o.patches) sides((s) => add(g, S(hr * 0.26, 8, 6), o.patches, [hx + hr * 0.6, hy + hr * 0.26, s * hr * 0.52], [0.9, 1.2, 0.6]));
  const ear = o.ear ?? 'point';
  const earColor = o.earColor ?? color;
  sides((s) => {
    if (ear === 'point') tag(add(g, K(hr * 0.34, hr * 0.75, 5), earColor, [hx - hr * 0.2, hy + hr * 0.88, s * hr * 0.55], [1, 1, 0.6], [s * 0.3, 0, 0]), 'ears', s);
    if (ear === 'tall') tag(add(g, K(hr * 0.42, hr * 1.5, 5), earColor, [hx - hr * 0.25, hy + hr * 1.2, s * hr * 0.6], [1, 1, 0.5], [s * 0.35, 0, 0]), 'ears', s);
    if (ear === 'round') tag(add(g, S(hr * 0.32, 8, 6), earColor, [hx - hr * 0.2, hy + hr * 0.85, s * hr * 0.62], [0.6, 1, 1]), 'ears', s);
    if (ear === 'flap') tag(add(g, S(hr * 0.8, 10, 8), earColor, [hx - hr * 0.45, hy, s * hr * 0.95], [0.25, 1, 1]), 'ears', s);
  });
  if (o.antlers) {
    const big = o.antlers === 'big';
    const k = big ? 1.6 : 1;
    sides((s) => {
      const base = [hx - hr * 0.2, hy + hr * 0.75, s * hr * 0.45];
      if (big) {                                       // a short sturdy beam into a palm that rises outward
        const palm = [hx - hr * 0.4, hy + hr * 0.95, s * (hr * 0.55 + 0.12)];
        stick(g, 0.028, 0.022, base, palm, '#d8c39a', 6);
        tag(add(g, S(1, 8, 6), '#d8c39a', palm, [0.09, 0.03, 0.12], [-s * 0.65, 0, 0]), 'antlers', s);
        return;
      }
      const top = [hx - hr * 0.35, hy + hr + 0.16, s * (hr * 0.6 + 0.09)];
      tag(stick(g, 0.016, 0.011, base, top, '#d8c39a', 5), 'antlers', s);
      stick(g, 0.011, 0.008, [(base[0] + top[0]) / 2, (base[1] + top[1]) / 2, (base[2] + top[2]) / 2], [hx + 0.04 * k, hy + hr + 0.12 * k, s * (hr * 0.55 + 0.04 * k)], '#d8c39a', 5);
    });
  }
  if (o.horns) sides((s) => add(g, K(0.024, 0.16, 5), o.horns, [hx - hr * 0.3, hy + hr * 0.95, s * hr * 0.32], [1, 1, 1], [0, 0, 0.7]));
  if (o.trunk) {
    tag(stick(g, 0.055 * t, 0.032 * t, [hx + hr * 0.75, hy - hr * 0.35, 0], [hx + hr * 1.25, leg * 0.35, 0], color), 'trunk');
    if (o.tusks) sides((s) => tag(stick(g, 0.018, 0.004, [hx + hr * 0.7, hy - hr * 0.6, s * hr * 0.32], [hx + hr * 1.25, hy - hr * 0.75, s * hr * 0.4], '#f4efe2', 5), 'tusks', s));
  }
  if (o.hump) tag(add(g, S(h * 0.55, 10, 8), color, [-len * 0.05, leg + h * 0.98, 0], [1, 0.9, 0.9]), 'hump');
  const bodyR = [len / 2, h / 2, h / 2.1];
  if (o.stripes) for (let i = 0; i < 6; i++) ring(g, o.stripes, [0, y], bodyR, -len * 0.34 + i * len * 0.135, 0.016);
  if (o.spots) {
    for (let i = 0; i < 6; i++) {
      sides((s) => add(g, S(0.035, 6, 4), o.spots, [-len * 0.32 + i * len * 0.12, leg + h * (0.4 + 0.25 * (i % 2)), s * h * 0.44], [1.2, 1, 0.35]));
    }
  }
  if (o.band) ring(g, o.band, [0, y], bodyR, len * 0.2, len * 0.13);
  const tail = o.tail ?? 'thin';
  const tx = -len / 2;
  const ty = leg + h * 0.62;
  if (tail === 'thin') tag(stick(g, 0.022, 0.012, [tx + 0.02, ty, 0], [tx - 0.14, ty - 0.18, 0], color, 5), 'tail');
  if (tail === 'tuft') {
    tag(stick(g, 0.02, 0.012, [tx + 0.02, ty, 0], [tx - 0.12, ty - 0.2, 0], color, 5), 'tail');
    add(g, S(0.035, 7, 5), o.tip ?? color, [tx - 0.12, ty - 0.22, 0], [1, 1.3, 1]);
  }
  if (tail === 'bushy') {
    tag(add(g, S(0.075, 9, 7), color, [tx - 0.1, ty - 0.02, 0], [2.2, 0.9, 0.9], [0, 0, 0.45]), 'tail');
    if (o.tip) add(g, S(0.05, 8, 6), o.tip, [tx - 0.24, ty - 0.08, 0]);
  }
  if (tail === 'ringed') for (let i = 0; i < 4; i++) tag(add(g, S(0.055, 8, 6), i % 2 ? o.tip : color, [tx - 0.05 - i * 0.055, ty - i * 0.03, 0]), 'tail', i === 1 ? 1 : 0);
  if (tail === 'short') tag(add(g, S(0.04, 7, 5), o.tip ?? color, [tx - 0.01, ty + 0.02, 0]), 'tail');
}

// ---------- birds (standing, flying, penguins) ----------
/** A bird in flight: level body, wings spread wide (the island flies it in circles). */
function flyingBird(g, o) {
  const { color } = o;
  const w = o.w ?? 0.12;
  tag(add(g, S(1, 12, 9), color, [0, 0, 0], [w * 1.7, w * 0.75, w * 0.85]), 'body');
  const hr = w * 0.62;
  const hx = w * 1.55;
  tag(add(g, S(hr, 10, 8), o.headColor ?? color, [hx, w * 0.2, 0]), 'head');
  eyes(g, hx, w * 0.2, hr, { spread: 0.5, up: 0.22, size: 0.22 });
  tag(add(g, K(o.beakR ?? 0.025, o.beakLen ?? 0.08, 6), o.beak ?? '#f2a65a', [hx + hr * 0.95 + (o.beakLen ?? 0.08) * 0.35, w * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2 - 0.3]), 'beak');
  sides((s) => {
    tag(add(g, S(1, 10, 6), o.wings ?? color, [-w * 0.1, w * 0.15, s * (w * 0.6 + o.spread * 0.45)], [w * 1.1, 0.018, o.spread * 0.5], [0, s * 0.12, s * 0.08]), 'wings', s);
    add(g, S(1, 8, 5), o.wings ?? color, [-w * 0.45, w * 0.15, s * (w * 0.6 + o.spread * 0.85)], [w * 0.7, 0.015, o.spread * 0.2], [0, s * 0.35, 0]);
  });
  tag(add(g, S(1, 8, 5), o.wings ?? color, [-w * 1.9, 0.01, 0], [w * 0.7, 0.015, w * 0.7]), 'tail');
  sides((s) => tag(add(g, B(0.05, 0.02, 0.03), o.feet ?? '#f2a65a', [-w * 1.2, -w * 0.55, s * w * 0.3]), 'feet', s));
}

function bird(g, o) {
  if (o.spread) return flyingBird(g, o);
  const { color } = o;
  const h = o.h ?? 0.4;
  const w = o.w ?? 0.14;
  const legs = o.legs ?? 0;
  const neck = o.neck ?? 0;
  const base = legs;
  tag(add(g, S(1, 12, 9), color, [0, base + h * 0.42, 0], [w * 1.05, h * 0.42, w * 0.95]), 'body');
  if (o.belly) add(g, S(1, 10, 8), o.belly, [w * 0.38, base + h * 0.38, 0], [w * 0.72, h * 0.34, w * 0.75]);
  if (neck) tag(add(g, C(w * 0.22, w * 0.3, neck + 0.06), color, [w * 0.3, base + h * 0.8 + neck / 2, 0]), 'neck');
  const hr = o.head ?? w * 0.72;
  const hx = w * 0.15 + (neck ? w * 0.2 : 0);
  const hy = base + h * 0.86 + hr * 0.4 + neck;
  tag(add(g, S(hr, 10, 8), o.headColor ?? color, [hx, hy, 0]), 'head');
  if (o.face) add(g, S(hr * 0.7, 10, 8), o.face, [hx + hr * 0.45, hy, 0], [0.5, 0.9, 1.15]);
  eyes(g, hx, hy, hr, { spread: o.face ? 0.42 : 0.5, up: 0.22, size: o.face ? 0.28 : 0.22 });
  const beakLen = o.beakLen ?? 0.1;
  const beakR = o.beakR ?? 0.03;
  tag(add(g, K(beakR, beakLen, 6), o.beak ?? '#f2a65a', [hx + hr * 0.92 + beakLen * 0.4, hy - hr * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2]), 'beak');
  if (o.tipColor) add(g, K(beakR * 0.5, beakLen * 0.35, 6), o.tipColor, [hx + hr * 0.92 + beakLen * 0.82, hy - hr * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2]);
  if (o.tufts) sides((s) => add(g, K(hr * 0.25, hr * 0.6, 4), color, [hx - hr * 0.2, hy + hr * 0.9, s * hr * 0.55], [1, 1, 0.6], [s * 0.35, 0, 0]));
  if (o.crest) add(g, K(hr * 0.3, hr * 0.8, 4), o.crest, [hx - hr * 0.5, hy + hr * 0.6, 0], [1, 1, 0.5], [0, 0, 0.9]);
  const wing = o.wings ?? color;
  if (o.flippers) {
    sides((s) => tag(add(g, S(1, 8, 6), wing, [0, base + h * 0.42, s * w * 0.95], [w * 0.38, h * 0.32, 0.025], [s * -0.2, 0, 0.25]), 'wings', s));
  } else {
    sides((s) => tag(add(g, S(1, 10, 6), wing, [-w * 0.2, base + h * 0.5, s * w * 0.82], [w * 0.85, h * 0.3, 0.035], [s * -0.12, 0, 0.18]), 'wings', s));
  }
  if (o.tail) tag(add(g, K(w * 0.4, h * 0.35, 4), wing, [-w * 1.05, base + h * 0.3, 0], [1, 1, 0.5], [0, 0, 2.2]), 'tail');
  const foot = o.feet ?? '#f2a65a';
  if (legs) sides((s) => tag(add(g, C(0.016, 0.016, legs + 0.04, 5), foot, [0, legs / 2, s * w * 0.4]), 'legs', s));
  sides((s) => tag(add(g, B(0.07, 0.02, 0.045), foot, [w * 0.35, 0.01, s * w * 0.4]), 'feet', s));
}

// ---------- sitting climbers: monkey, sloth, koala ----------
function primate(g, o) {
  const { color } = o;
  const r = o.r ?? 0.13;
  tag(add(g, S(r, 10, 8), color, [0, r * 1.2, 0], [1, 1.2, 1]), 'body');
  add(g, S(r * 0.7, 10, 8), o.face ?? color, [r * 0.45, r * 1.1, 0], [0.45, 0.9, 0.85]);
  const hr = r * 0.78;
  const hx = r * 0.15;
  const hy = r * 2.55;
  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
  add(g, S(hr * 0.72, 10, 8), o.face ?? color, [hx + hr * 0.5, hy - hr * 0.05, 0], [0.5, 0.85, 1.05]);
  if (o.mask) sides((s) => add(g, S(hr * 0.3, 8, 6), o.mask, [hx + hr * 0.72, hy + hr * 0.18, s * hr * 0.38], [0.5, 0.7, 1.2]));
  eyes(g, hx, hy, hr, { spread: 0.38, up: 0.2, size: 0.2 });
  if (o.bigNose) tag(add(g, S(hr * 0.24, 8, 6), INK, [hx + hr * 1.0, hy - hr * 0.2, 0], [0.9, 1.3, 1]), 'nose');
  else tag(nose(g, hx + hr * 1.0, hy - hr * 0.25, hr * 0.12), 'nose');
  const ear = o.ear ?? 'round';
  sides((s) => {
    if (ear === 'round') tag(add(g, S(hr * 0.32, 8, 6), o.face ?? color, [hx - hr * 0.1, hy + hr * 0.35, s * hr * 0.95], [0.5, 1, 1]), 'ears', s);
    if (ear === 'fluffy') tag(add(g, S(hr * 0.5, 8, 6), color, [hx - hr * 0.15, hy + hr * 0.6, s * hr * 0.95], [0.6, 1, 1]), 'ears', s);
  });
  const arm = o.arms === 'long' ? 0.32 : 0.2;
  sides((s) => {
    add(g, C(0.025, 0.028, arm, 6), color, [r * 0.55, r * 1.3, s * r * 0.85], [1, 1, 1], [s * 0.2, 0, -0.9]);
    tag(add(g, C(0.03, 0.032, 0.14, 6), color, [r * 0.55, r * 0.35, s * r * 0.5], [1, 1, 1], [0, 0, -1.3]), 'legs', s);
  });
  if (o.tail) tag(add(g, new THREE.TorusGeometry(r * 0.75, 0.018, 5, 12, Math.PI * 1.3), color, [-r * 1.2, r * 1.1, 0], [1, 1, 1], [0, 0, 0.9]), 'tail');
}

// ---------- upright on big feet: kangaroo, meerkat ----------
function hopper(g, o) {
  const { color } = o;
  const h = o.h ?? 0.55;
  const w = o.w ?? 0.15;
  tag(add(g, S(1, 12, 9), color, [0, h * 0.45, 0], [w, h * 0.42, w * 0.85], [0, 0, -0.18]), 'body');
  if (o.belly) add(g, S(1, 10, 8), o.belly, [w * 0.4, h * 0.42, 0], [w * 0.65, h * 0.32, w * 0.7], [0, 0, -0.18]);
  const hr = o.head ?? w * 0.62;
  const hx = w * 0.45;
  const hy = h * 0.9 + hr * 0.3;
  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
  tag(add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [hx + hr * 0.75, hy - hr * 0.25, 0], [1.2, 0.8, 0.9]), 'nose');
  nose(g, hx + hr * 1.35, hy - hr * 0.15, hr * 0.14);
  if (o.mask) sides((s) => add(g, S(hr * 0.28, 8, 6), o.mask, [hx + hr * 0.62, hy + hr * 0.24, s * hr * 0.48], [0.8, 1.1, 0.6]));
  eyes(g, hx, hy, hr, { spread: 0.5, up: 0.3 });
  const earLen = o.ears ?? 1.2;
  sides((s) => tag(add(g, K(hr * 0.3, hr * earLen, 5), color, [hx - hr * 0.2, hy + hr * (0.6 + earLen * 0.4), s * hr * 0.45], [1, 1, 0.55], [s * 0.2, 0, 0]), 'ears', s));
  sides((s) => add(g, C(0.018, 0.02, h * 0.28, 5), color, [w * 0.75, h * 0.62, s * w * 0.55], [1, 1, 1], [0, 0, -0.6]));
  const foot = o.feet ?? 0.18;
  sides((s) => tag(add(g, B(foot, 0.04, 0.06), color, [w * 0.2, 0.02, s * w * 0.45]), 'feet', s));
  const tail = o.tail ?? 0.4;
  tag(stick(g, tail * 0.13, 0.02, [-w * 0.5, h * 0.3, 0], [-w - tail * 0.8, 0.02, 0], color), 'tail');
}

// ---------- lying on flippers: walrus, seal ----------
function seal(g, o) {
  const { color } = o;
  const len = o.len ?? 0.6;
  const h = o.h ?? 0.22;
  tag(add(g, S(1, 12, 9), color, [0, h * 0.5, 0], [len / 2, h / 2, h * 0.6]), 'body');
  const hr = o.head ?? h * 0.55;
  const hx = len * 0.48;
  const hy = h * 0.85;
  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
  tag(add(g, S(hr * 0.6, 8, 6), o.muzzle ?? color, [hx + hr * 0.7, hy - hr * 0.3, 0], [1, 0.8, 1.2]), 'nose');
  nose(g, hx + hr * 1.2, hy - hr * 0.15, hr * 0.14);
  eyes(g, hx, hy, hr, { spread: 0.5, up: 0.3 });
  if (o.tusks) sides((s) => tag(add(g, K(0.02, 0.16, 5), '#f4efe2', [hx + hr * 0.75, hy - hr * 0.95, s * hr * 0.28], [1, 1, 1], [Math.PI, 0, 0]), 'tusks', s));
  sides((s) => tag(add(g, S(1, 8, 6), color, [len * 0.2, 0.04, s * h * 0.6], [0.1, 0.025, 0.07], [0, s * 0.6, 0]), 'legs', s));
  sides((s) => tag(add(g, S(1, 8, 6), color, [-len * 0.52, 0.04, s * 0.05], [0.09, 0.025, 0.06], [0, s * -0.5, 0]), 'tail', s));
}

// ---------- whales ----------
function whale(g, o) {
  const { color } = o;
  const len = o.len ?? 1.2;
  const h = len * 0.26;
  tag(add(g, S(1, 14, 10), color, [0, 0, 0], [len / 2, h / 2, h * 0.62]), 'body');
  if (o.belly) add(g, S(1, 12, 8), o.belly, [len * 0.06, -h * 0.18, 0], [len * 0.4, h * 0.34, h * 0.5]);
  sides((s) => tag(add(g, S(1, 8, 6), color, [-len * 0.56, h * 0.08, s * h * 0.35], [0.06, 0.02, h * 0.42], [0, s * 0.4, 0]), 'tail', s));
  tag(add(g, K(h * 0.14, h * 0.3, 4), color, [-len * 0.22, h * 0.52, 0], [1, 1, 0.35], [0, 0, 0.5]), 'fins');
  eyes(g, len * 0.34, -h * 0.02, h * 0.42, { spread: 0.9, up: 0.05, size: 0.14 });
  if (o.tusk) tag(add(g, K(0.018, len * 0.5, 6), '#f4efe2', [len * 0.72, h * 0.05, 0], [1, 1, 1], [0, 0, -Math.PI / 2]), 'tusks');
  if (o.spots) for (let i = 0; i < 6; i++) add(g, S(0.025, 6, 4), o.spots, [-len * 0.3 + i * len * 0.1, h * 0.42 - (i % 2) * 0.02, (i % 3 - 1) * h * 0.2], [1.3, 0.35, 1]);
}

// ---------- fish and seahorses ----------
function fish(g, o) {
  const { color } = o;
  const len = o.len ?? 0.3;
  const h = o.h ?? len * 0.55;
  const w = o.w ?? h * 0.5;
  tag(add(g, S(1, 12, 9), color, [0, 0, 0], [len / 2, h / 2, w / 2]), 'body');
  if (o.belly) add(g, S(1, 10, 8), o.belly, [len * 0.05, -h * 0.2, 0], [len * 0.4, h * 0.3, w * 0.45]);
  if (o.stripes) for (const x of [0.2, -0.12]) ring(g, o.stripes, [0, 0], [len / 2, h / 2, w / 2], x * len, len * 0.045);
  tag(add(g, K(h * 0.42, len * 0.32, 4), o.fins ?? color, [-len * 0.6, 0, 0], [1, 1, 0.3], [0, 0, Math.PI / 2]), 'tail');
  add(g, K(h * 0.2, h * (o.tall ? 0.75 : 0.45), 4), o.fins ?? color, [len * 0.02, h * (o.tall ? 0.72 : 0.55), 0], [1, 1, 0.3], [0, 0, 0.4]);
  sides((s) => tag(add(g, S(1, 6, 4), o.fins ?? color, [len * 0.12, -h * 0.2, s * w * 0.5], [len * 0.12, 0.012, h * 0.2], [0, s * 0.5, 0]), 'fins', o.walker ? 0 : s));
  const eyeR = o.bulgy ? 0.5 : 0.36;
  eyes(g, len * 0.3, o.bulgy ? h * 0.35 : h * 0.05, h * 0.5, { spread: o.bulgy ? 0.55 : 0.82, up: o.bulgy ? 0.6 : 0.15, size: eyeR });
  if (o.walker) sides((s) => tag(add(g, C(0.02, 0.025, h * 0.6, 5), o.fins ?? color, [len * 0.2, -h * 0.5, s * w * 0.55], [1, 1, 1], [s * 0.4, 0, 0.3]), 'fins', s));   // a walker's fins are its walking fins
}

function seahorse(g, o) {
  const { color } = o;
  const r = o.r ?? 0.06;
  const spine = [[0, 0.1], [0.03, 0.18], [0.04, 0.26], [0.02, 0.34], [-0.01, 0.41]];
  spine.forEach(([x, y], i) => tag(add(g, S(r * (1 - Math.abs(i - 2) * 0.12), 9, 7), color, [x, y, 0]), 'body', i === 2 ? 1 : 0));
  tag(add(g, new THREE.TorusGeometry(0.045, 0.02, 5, 10, Math.PI * 1.5), color, [-0.03, 0.05, 0], [1, 1, 1], [0, 0, 1.2]), 'tail');
  const hx = 0.02;
  const hy = 0.47;
  tag(add(g, S(r * 0.9, 9, 7), color, [hx, hy, 0]), 'head');
  tag(add(g, C(0.016, 0.022, 0.1, 6), color, [hx + 0.08, hy - 0.02, 0], [1, 1, 1], [0, 0, Math.PI / 2 - 0.2]), 'nose');
  add(g, K(r * 0.35, r * 0.9, 4), o.fins ?? color, [hx - 0.02, hy + r * 0.9, 0], [1, 1, 0.5]);
  tag(add(g, K(r * 0.5, r * 1.1, 4), o.fins ?? color, [-0.05, 0.28, 0], [1, 1, 0.3], [0, 0, 1.6]), 'fins');
  eyes(g, hx, hy, r * 0.9, { spread: 0.6, up: 0.2, size: 0.3 });
}

// ---------- reptiles and frogs ----------
function reptile(g, o) {
  const { color } = o;
  const len = o.len ?? 0.6;
  const h = o.h ?? 0.1;
  const w = o.w ?? 0.18;
  const leg = h * 0.6;
  tag(add(g, S(1, 12, 8), color, [0, leg + h * 0.4, 0], [len * 0.32, h * 0.5, w * 0.5]), 'body');
  if (o.belly) add(g, S(1, 10, 6), o.belly, [0, leg + h * 0.2, 0], [len * 0.28, h * 0.3, w * 0.42]);
  tag(add(g, K(w * 0.35, len * 0.55, 6), color, [-len * 0.55, leg + h * 0.3, 0], [1, 1, 0.6], [0, 0, Math.PI / 2]), 'tail');
  const snout = o.snout ?? 0.3;
  const hx = len * 0.38;
  const hy = leg + h * 0.5;
  tag(add(g, S(1, 10, 7), color, [hx, hy, 0], [h * 0.9 + snout * 0.25, h * 0.55, w * 0.38]), 'head');
  sides((s) => {
    add(g, S(h * 0.2, 7, 5), color, [hx - h * 0.1, hy + h * 0.4, s * w * 0.18]);
    tag(add(g, S(h * 0.13, 7, 5), INK, [hx - h * 0.02, hy + h * 0.5, s * w * 0.2]), 'eyes', s);
    add(g, S(h * 0.05, 5, 4), SHINE, [hx + h * 0.06, hy + h * 0.56, s * w * 0.21]);
  });
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    tag(add(g, C(0.022, 0.018, w * 0.5, 5), color, [sx * len * 0.18, leg * 0.6, sz * w * 0.55], [1, 1, 1], [sz * 1.1, 0, 0]), 'legs', sx + sz - 1);
  }
  if (o.ridges) for (let i = 0; i < 7; i++) add(g, K(0.018, 0.04, 4), o.ridges, [len * 0.2 - i * len * 0.1, leg + h * 0.88 - Math.max(0, i - 3) * 0.012, 0]);
}

function turtle(g, o) {
  const { color } = o;
  const r = o.r ?? 0.18;
  const shell = new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  tag(add(g, shell, color, [0, r * 0.2, 0], [1.2, 0.75, 1]), 'shell');
  add(g, C(r * 1.2, r * 1.2, 0.03, 12), o.belly ?? color, [0, r * 0.2, 0], [1, 1, 0.85]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(g, S(r * 0.28, 6, 4), o.plates ?? color, [Math.cos(a) * r * 0.55, r * 0.66, Math.sin(a) * r * 0.45], [1, 0.35, 1]);
  }
  add(g, S(r * 0.3, 6, 4), o.plates ?? color, [0, r * 0.93, 0], [1, 0.3, 1]);
  const skin = o.skin ?? '#9bbf7a';
  const hr = r * 0.32;
  tag(add(g, S(hr, 9, 7), skin, [r * 1.3, r * 0.32, 0], [1.2, 1, 1]), 'head');
  eyes(g, r * 1.3, r * 0.32, hr, { spread: 0.55, up: 0.3, size: 0.24 });
  const limb = o.flippers ? [r * 0.55, 0.02, r * 0.22] : [r * 0.22, r * 0.16, r * 0.22];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    tag(add(g, S(1, 7, 5), skin, [sx * r * 0.7, r * 0.12, sz * r * 0.85], limb, [0, sz * sx * (o.flippers ? -0.6 : 0), 0]), 'legs', sx + sz - 1);
  }
}

function frog(g, o) {
  const { color } = o;
  const r = o.r ?? 0.11;
  tag(add(g, S(r, 10, 8), color, [0, r * 0.65, 0], [1.2, 0.75, 1]), 'body');
  if (o.belly) add(g, S(r * 0.8, 10, 8), o.belly, [r * 0.3, r * 0.5, 0], [1, 0.6, 0.9]);
  sides((s) => {
    add(g, S(r * 0.38, 8, 6), color, [r * 0.55, r * 1.15, s * r * 0.45]);
    tag(add(g, S(r * 0.24, 8, 6), INK, [r * 0.72, r * 1.22, s * r * 0.5]), 'eyes', s);
    add(g, S(r * 0.09, 5, 4), SHINE, [r * 0.86, r * 1.3, s * r * 0.52]);
    tag(add(g, S(1, 8, 6), color, [-r * 0.55, r * 0.3, s * r * 0.75], [r * 0.6, r * 0.3, r * 0.35]), 'legs', s);
    add(g, C(0.016, 0.016, r * 0.6, 5), color, [r * 0.75, r * 0.25, s * r * 0.55], [1, 1, 1], [0, 0, 0.3]);
  });
  add(g, B(r * 0.05, r * 0.03, r * 0.9), INK, [r * 1.17, r * 0.6, 0]);
}

// ---------- small creatures ----------
function hedgehog(g, o) {
  const { color } = o;
  const r = o.r ?? 0.13;
  tag(add(g, S(r, 10, 8), color, [0, r * 0.75, 0], [1.2, 0.85, 1]), 'body');
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const up = 0.3 + (i % 3) * 0.25;
    const dir = new THREE.Vector3(-Math.abs(Math.cos(a)) * 0.6 - 0.2, up, Math.sin(a)).normalize();
    const spike = tag(add(g, K(0.03, 0.09, 4), o.spikes ?? color, [dir.x * r * 1.05, r * 0.75 + dir.y * r * 0.8, dir.z * r * 0.9]), 'spikes', i === 5 ? 1 : 0);
    spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }
  tag(add(g, K(r * 0.42, r * 0.8, 7), o.face ?? color, [r * 1.15, r * 0.6, 0], [1, 1, 1], [0, 0, -Math.PI / 2]), 'head');
  nose(g, r * 1.55, r * 0.6, r * 0.12);
  eyes(g, r * 0.95, r * 0.75, r * 0.4, { spread: 0.6, up: 0.35, size: 0.28 });
}

function insect(g, o) {
  const { color } = o;
  const wings = o.wings ?? '#e8f3f7';
  if (o.kind === 'butterfly') {
    tag(add(g, C(0.014, 0.014, 0.16, 5), INK, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), 'body');
    sides((s) => {
      tag(add(g, S(1, 10, 6), wings, [0.03, 0.005, s * 0.1], [0.08, 0.01, 0.1], [0, s * 0.3, 0]), 'wings', s);
      add(g, S(1, 10, 6), o.wings2 ?? wings, [-0.05, 0.004, s * 0.07], [0.055, 0.01, 0.065], [0, s * -0.4, 0]);
      add(g, S(0.018, 6, 4), o.dots ?? SHINE, [0.05, 0.015, s * 0.14]);
      add(g, C(0.004, 0.004, 0.08, 4), INK, [0.1, 0.03, s * 0.025], [1, 1, 1], [s * 0.4, 0, -1.1]);
    });
    eyes(g, 0.08, 0, 0.02, { spread: 0.7, up: 0.1, size: 0.5 });
    return;
  }
  tag(add(g, C(0.014, 0.01, 0.22, 5), color, [-0.1, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), 'tail');
  tag(add(g, S(0.03, 8, 6), color, [0.02, 0, 0], [1.3, 1, 1]), 'body');
  tag(add(g, S(0.025, 8, 6), color, [0.07, 0.005, 0]), 'head');
  eyes(g, 0.07, 0.005, 0.025, { spread: 0.6, up: 0.2, size: 0.55 });
  sides((s) => {
    tag(add(g, S(1, 8, 4), wings, [0.03, 0.02, s * 0.1], [0.025, 0.004, 0.1], [0, s * 0.25, 0]), 'wings', s);
    add(g, S(1, 8, 4), wings, [-0.01, 0.02, s * 0.09], [0.022, 0.004, 0.09], [0, s * -0.25, 0]);
  });
}

/** Body plans by name. Each builds into a group from its parameters. */
export const PLANS = { quad, bird, primate, hopper, seal, whale, fish, seahorse, reptile, turtle, frog, hedgehog, insect };

// Where each Look inside spot is on an animal: the named parts to try, in order. `part:top` is the top of a part (its back),
// `part:bottom` its underside (the belly), `part:low` the bottom of a limb (the feet); otherwise a part's middle.
const SPOTS = {
  head: ['head', 'eyes'], eyes: ['eyes'], ears: ['ears'], nose: ['nose', 'beak'], beak: ['beak', 'nose'], neck: ['neck'],
  back: ['body:top', 'shell:top'], belly: ['body:bottom', 'shell:bottom'], legs: ['legs', 'feet'], feet: ['feet', 'legs:low'],
  tail: ['tail'], wings: ['wings'], fins: ['fins'], shell: ['shell'], hump: ['hump'], trunk: ['trunk'], tusks: ['tusks'],
  antlers: ['antlers'], mane: ['mane'], spikes: ['spikes'],
};

/** A spot on an animal (a group from buildAnimal, not moved): a point in its space, or null when it has none of the parts. */
export function spotOf(animal, spot) {
  animal.updateMatrixWorld(true);
  const toAnimal = animal.matrixWorld.clone().invert();
  for (const candidate of SPOTS[spot] ?? []) {
    const [name, where] = candidate.split(':');
    const part = animal.getObjectByName(name);
    if (!part) continue;
    const box = new THREE.Box3().setFromObject(part);
    const point = box.getCenter(new THREE.Vector3());
    if (where === 'top') point.y = box.max.y;
    if (where === 'bottom' || where === 'low') point.y = box.min.y + (where === 'low' ? 0.02 : 0);
    return point.applyMatrix4(toAnimal);
  }
  return null;
}

/** The animal as a group of plain meshes (for the animal page, where parts may move on their own later). */
export function buildAnimal(body) {
  const plan = PLANS[body.plan];
  if (!plan) throw new Error(`Unknown body plan "${body.plan}"`);
  const group = new THREE.Group();
  plan(group, body);
  return group;
}

/**
 * The animal as one geometry (position, normal, colour; not indexed), its colours softened and baked
 * into the vertices. The island draws all of them in one BatchedMesh.
 */
export function animalGeometry(body) {
  const merged = mergeByMaterial(soften(buildAnimal(body)), { paint: true });
  if (merged.children.length !== 1) throw new Error(`${body.plan}: expected one painted mesh, got ${merged.children.length}`);
  const { geometry } = merged.children[0];
  merged.children[0].material.dispose();
  return geometry;
}
