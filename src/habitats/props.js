// Habitat props (spec Animals §4.1): trees, ice, rocks and coral, merged into a few meshes.
import * as THREE from 'three';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';
import { paintSnow } from '../island/looks.js';
import { SEA_Y } from '../island/shape.js';

const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true });
const S = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, n = 7) => new THREE.CylinderGeometry(rt, rb, h, n);
const K = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
function add(group, geo, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  group.add(m);
  return m;
}

/** One prop of a kind, built around (0, 0, 0) on the ground. `rand` varies it. Sizes are for the Animals tile. */
export const PROP_KINDS = {
  ice: (g, rand) => add(g, B(0.38, 0.24, 0.3), '#f4f8fb', [0, 0.1, 0], [1, 1, 1], [0, rand() * 3, 0]),
  snowpine: (g) => {
    add(g, C(0.035, 0.04, 0.16), '#6b4a33', [0, 0.08, 0]);
    add(g, K(0.24, 0.5), '#3f7a55', [0, 0.38, 0]);
    add(g, K(0.17, 0.36), '#3f7a55', [0, 0.6, 0]);
    add(g, K(0.1, 0.16), '#f7f9fb', [0, 0.75, 0]);
  },
  rock: (g, rand) => add(g, new THREE.IcosahedronGeometry(0.2, 0), '#9a948a', [0, 0.08, 0], [1, 0.7, 0.9], [0, rand() * 3, 0]),
  oak: (g, rand) => {
    const leaf = ['#7fb85a', '#e39a4a', '#dcb64a'][Math.floor(rand() * 3)];
    add(g, C(0.04, 0.055, 0.34), '#7a5236', [0, 0.17, 0]);
    add(g, new THREE.IcosahedronGeometry(0.26, 1), leaf, [0, 0.5, 0]);
    add(g, new THREE.IcosahedronGeometry(0.17, 1), leaf, [0.14, 0.42, 0.06]);
  },
  bamboo: (g, rand) => {
    for (let i = 0; i < 4; i++) add(g, C(0.026, 0.026, 0.8 + rand() * 0.3, 6), '#86b85a', [(rand() - 0.5) * 0.22, 0.45, (rand() - 0.5) * 0.22]);
    add(g, S(0.18), '#9acb66', [0, 0.92, 0], [1.3, 0.45, 1.3]);
  },
  reeds: (g, rand) => {
    for (let i = 0; i < 3; i++) add(g, C(0.015, 0.02, 0.3 + rand() * 0.15, 4), '#6f9a46', [(rand() - 0.5) * 0.16, 0.17, (rand() - 0.5) * 0.16]);
    add(g, C(0.03, 0.03, 0.08, 6), '#8a5a3a', [0.03, 0.38, 0]);
  },
  jungle: (g, rand) => {
    const size = 0.85 + rand() * 0.25;   // each tree a little different
    add(g, C(0.05, 0.07, 0.75), '#5f4330', [0, 0.37, 0]);
    add(g, S(0.34), '#3d8a48', [0, 0.82 + rand() * 0.06, 0], [1.2 * size, 0.6, 1.2 * size]);
    add(g, S(0.22), '#4d9d52', [0.18 * (rand() > 0.5 ? 1 : -1), 0.64, 0.08]);
  },
  acacia: (g, rand) => {
    const size = 0.8 + rand() * 0.3;     // crown size and height differ per tree, so tops never sit flush
    add(g, C(0.03, 0.045, 0.5), '#7a5236', [0, 0.25, 0]);
    add(g, C(0.42, 0.34, 0.1, 9), '#7aa54a', [0, 0.54 + rand() * 0.1, 0], [size, 1, size]);
  },
  mangrove: (g) => {
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + 0.4;
      add(g, C(0.015, 0.02, 0.3, 4), '#6b4a33', [Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1], [1, 1, 1], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]);
    }
    add(g, S(0.25), '#4a9060', [0, 0.38, 0], [1.2, 0.7, 1.2]);
  },
  cactus: (g) => {
    add(g, C(0.06, 0.07, 0.42), '#6aa34f', [0, 0.21, 0]);
    add(g, C(0.035, 0.035, 0.16), '#6aa34f', [0.09, 0.24, 0]);
    add(g, C(0.035, 0.035, 0.13), '#6aa34f', [-0.085, 0.3, 0]);
  },
  gum: (g, rand) => {
    if (rand() < 0.3) {
      add(g, B(0.5, 0.26, 0.34), '#c0673d', [0, 0.12, 0], [1, 1, 1], [0, rand() * 3, 0]);
      return;
    }
    add(g, C(0.03, 0.045, 0.46), '#ece5d8', [0, 0.23, 0]);
    add(g, S(0.22), '#93b38c', [0, 0.55, 0], [1, 0.8, 1]);
  },
  coral: (g, rand) => add(g, S(0.13, 6, 5), ['#f7a3b4', '#f6bd6a', '#c7a6f0', '#f28b7e'][Math.floor(rand() * 4)], [0, 0.05, 0], [1, 0.7 + rand() * 0.8, 1]),
  floe: (g, rand) => add(g, C(0.34, 0.38, 0.08, 7), '#f4f8fb', [0, 0, 0], [1, 1, 0.8 + rand() * 0.3], [0, rand() * 3, 0]),
};

// How many of each kind a habitat gets, and how far from its centre they may stand.
// acacia and jungle counts are capacity-limited: only about this many wide crowns fit, so more never got reached.
export const COUNTS = { coral: 14, floe: 5, reeds: 9, acacia: 3, jungle: 4 };
const RING = { reeds: [0.7, 1.3], coral: [0.6, 1.4], floe: [0.2, 1.1], acacia: [0.4, 1.9], jungle: [0.4, 1.9] };
// Room a prop takes from the animals, Ola and feathers: its trunk or body, so props squeeze in between them.
const FOOTPRINT = { coral: 0.1, reeds: 0.1, cactus: 0.12, acacia: 0.1, jungle: 0.1, floe: 0.3 };
// Room a prop takes from other props: wide crowns need to stand apart (two trees stand at least crown + crown apart).
const CROWN = { acacia: 0.2, jungle: 0.2 };

/**
 * Props for every habitat that has a `props` kind, placed by these rules:
 * land props stand well inside their habitat (weight ≥ 0.8), on land, in its back half as the camera first sees it
 * (so they never hide the animals), and clear of `keepOut` circles; sea props float in their habitat's water.
 * Each spot keeps `r` (room it needs from animals, Ola and feathers) and `c` (room from other props; wide crowns stand apart).
 * @returns {{ group: THREE.Group, spots: { habitat, x, z, r, c }[] }} the merged props and where they stand
 */
export function buildProps(land, { rand, keepOut = [] }) {
  const loose = new THREE.Group();
  const spots = [];
  const clear = (x, z, r, c, mine) => keepOut.every((k) => Math.hypot(k.x - x, k.z - z) > k.r + r)
    && spots.every((k) => Math.hypot(k.x - x, k.z - z) > k.c + c)
    && mine.every((k) => Math.hypot(k.x - x, k.z - z) > 2 * c);
  // One random try at filling a habitat; random packing can jam early, so the caller may try again.
  const scatter = (h, count, r, c) => {
    const [near, far] = RING[h.props] ?? [0.8, 1.7];
    const mine = [];
    for (let tries = 0; mine.length < count && tries < 2000; tries++) {
      const a = rand() * Math.PI * 2;
      const d = near + rand() * (far - near);
      const x = h.x + Math.cos(a) * d;
      const z = h.z + Math.sin(a) * d;
      if (h.sea) {
        if (land.inland(x, z) > -0.35 || land.habitatAt(x, z) !== h) continue;
      } else {
        if (land.inland(x, z) < 0.5 || land.weightOf(h.id, x, z) < 0.8) continue;
        if ((x - h.x) + (z - h.z) > 0.15) continue;     // back half: the camera looks from +x, +z
      }
      if (clear(x, z, r, c, mine)) mine.push({ x, z });
    }
    return mine;
  };
  for (const h of land.habitats) {
    const build = PROP_KINDS[h.props];
    if (!build) continue;
    const count = COUNTS[h.props] ?? 8;
    const r = FOOTPRINT[h.props] ?? 0.15;
    const c = CROWN[h.props] ?? r;
    let best = [];
    for (let attempt = 0; attempt < 20 && best.length < count; attempt++) {
      const mine = scatter(h, count, r, c);
      if (mine.length > best.length) best = mine;
    }
    for (const { x, z } of best) {
      const prop = new THREE.Group();
      build(prop, rand);
      const y = h.sea ? SEA_Y + (h.props === 'floe' ? 0.02 : -0.05) : land.heightAt(x, z);   // coral pokes out of the water
      prop.position.set(x, y, z);
      prop.rotation.y = rand() * Math.PI * 2;
      loose.add(prop);
      spots.push({ habitat: h.id, x, z, r, c });
    }
  }
  const group = mergeByMaterial(soften(loose), { shadows: true, paint: true });
  group.name = 'HabitatProps';
  group.traverse((o) => { if (o.isMesh) paintSnow(o.material, 0.55); });
  return { group, spots };
}
