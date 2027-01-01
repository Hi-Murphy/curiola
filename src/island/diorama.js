// The isometric island tile (spec §7), from the approved prototype (docs/prototypes/iso.html).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TILE, SAND_R, GRASS_R, SEA_Y, RIVER_Y, islandShape, islandRadius } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';
import { tag } from './looks.js';
import { sway } from './wind.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
const named = (object, name) => {
  object.name = name;
  return object;
};

function slab(name, w, h, r, color, y, extra) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, w, 4, r), mat(color, extra));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return named(mesh, name);
}

function layer(name, base, depth, top, side, y) {
  const geo = new THREE.ExtrudeGeometry(islandShape(base), {
    depth, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.14, bevelSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, top === side ? top : [top, side]);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return named(mesh, name);
}

function riverRibbon(curve) {
  const samples = 120;
  const pos = [];
  const index = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const n = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const w = 0.42 - 0.12 * t;
    const y = THREE.MathUtils.clamp(p.y, SEA_Y + 0.01, RIVER_Y);   // the curve can overshoot a little
    pos.push(p.x + n.x * w, y, p.z + n.z * w, p.x - n.x * w, y, p.z - n.z * w);
    if (i < samples) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat('#6cc0e4', { roughness: 0.2, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return named(mesh, 'River');
}

function piers(docks) {
  const group = new THREE.Group();
  const wood = mat('#b08158', { flatShading: true });
  for (const dock of docks.values()) {
    const pier = new THREE.Group();
    const planks = Math.max(2, Math.round(dock.pier.length / 0.16));
    for (let i = 0; i < planks; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.5), wood);
      plank.position.x = 0.08 + i * 0.16;
      pier.add(plank);
    }
    for (const z of [-0.22, 0.22]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 6), wood);
      post.position.set(dock.pier.length, -0.12, z);
      pier.add(post);
    }
    pier.position.copy(dock.pier.start);
    pier.rotation.y = -dock.pier.heading;
    group.add(pier);
  }
  const merged = named(mergeByMaterial(group, { shadows: true }), 'Piers');
  merged.userData.count = docks.size;
  return merged;
}

function smallTree(scale, color) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 6), mat('#7a4b2a', { flatShading: true }));
  trunk.position.y = 0.25;
  const low = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 7), sway(tag(mat(color, { flatShading: true }), { snow: 0.55 }), 0.03));
  low.position.y = 0.75;
  const high = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 7), sway(tag(mat(color, { flatShading: true }), { snow: 0.55 }), 0.03));
  high.position.y = 1.1;
  g.add(trunk, low, high);
  g.scale.setScalar(scale);
  return g;
}

function decor(rand, avoid) {
  const group = new THREE.Group();
  const keepOut = [...avoid];
  const onGrass = (x, z, margin) => Math.hypot(x, z) < islandRadius(Math.atan2(z, x), GRASS_R) - margin;
  const clear = (x, z, gap) => keepOut.every((a) => Math.hypot(a.x - x, a.z - z) > a.r + gap);

  for (let made = 0, tries = 0; made < 12 && tries < 500; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 1.5 + rand() * 3.8;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const scale = 0.55 + rand() * 0.35;
    if (!onGrass(x, z, 0.5 * scale + 0.1) || !clear(x, z, 0.45 * scale + 0.15)) continue;
    const tree = smallTree(scale, made % 2 ? '#6cc483' : '#56b871');
    tree.position.set(x, 0, z);
    group.add(tree);
    keepOut.push({ x, z, r: 0.45 * scale });
    made++;
  }

  const bush = sway(tag(mat('#7fc48d', { flatShading: true }), { snow: 0.6 }), 0.2);
  for (let made = 0, tries = 0; made < 9 && tries < 300; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 4.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!onGrass(x, z, 0.6) || !clear(x, z, 0.55)) continue;
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + rand() * 0.1, 1), bush);
      b.position.set(x + (rand() - 0.5) * 0.4, 0.12, z + (rand() - 0.5) * 0.4);
      group.add(b);
    }
    keepOut.push({ x, z, r: 0.45 });
    made++;
  }

  const petals = ['#f7a8b8', '#f6d36b', '#fffdf8', '#c7b2f0'].map((c) => mat(c));
  for (let made = 0, tries = 0; made < 36 && tries < 600; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 0.8 + rand() * 4.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!onGrass(x, z, 0.2) || !clear(x, z, 0.1)) continue;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), petals[made % petals.length]);
    flower.position.set(x, 0.06, z);
    group.add(flower);
    made++;
  }

  return named(mergeByMaterial(soften(group), { shadows: true, paint: true }), 'Decor');
}

function fluff() {
  const group = new THREE.Group();
  const white = tag(mat('#ffffff', { roughness: 1, flatShading: true }), { rainGrey: true });
  const lumps = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]];
  for (const [cx, cy, cz, s] of [[-8.5, -0.5, 4, 1.2], [8, 0.5, -6, 1.0], [-6, 3.8, -7, 0.9], [7.5, -1.6, 5.5, 1.1]]) {
    for (const [x, y, z, r] of lumps) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), white);
      puff.position.set(cx + x * s, cy + y * s, cz + z * s);
      group.add(puff);
    }
  }
  return named(mergeByMaterial(group), 'Fluff');
}

/** The tile under any island: rock and soil slabs (one mesh) and the glassy sea over them. */
export function buildTile() {
  const tile = named(new THREE.Group(), 'Tile');
  // the rock and soil slabs differ only in colour: one mesh (they take shadows but cast none)
  const ground = named(mergeByMaterial(soften(new THREE.Group().add(
    slab('Rock', TILE, 1.3, 0.35, '#9c8a78', -1.6),
    slab('Soil', TILE + 0.02, 0.55, 0.3, '#b89574', -0.95),
  )), { paint: true }), 'Ground');
  ground.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  tile.add(
    ground,
    slab('Sea', TILE + 0.04, 0.42, 0.2, '#7ccbe2', SEA_Y - 0.21, { roughness: 0.25, transparent: true, opacity: 0.94 }),
  );
  return tile;
}

/**
 * The island tile. `avoid` lists circles ({ x, z, r }) that trees and bushes must keep clear of
 * (things, piers); the river is added to it here.
 */
export function buildDiorama(layout, waterways, { rand, avoid = [] }) {
  const group = named(new THREE.Group(), 'Diorama');
  group.add(buildTile());
  const sand = tag(mat('#f1dcae'), { snow: 0.5 });
  group.add(layer('Sand', SAND_R, 0.2, sand, sand, -0.62));
  group.add(layer('Grass', GRASS_R, 0.3, tag(mat('#9fd486'), { snow: 0.82 }), tag(mat('#88b86f'), { snow: 0.82 }), -0.44));
  group.add(riverRibbon(waterways.river));
  group.add(piers(waterways.docks));

  const riverKeepOut = Array.from({ length: 25 }, (_, i) => {
    const p = waterways.river.getPointAt(i / 24);
    return { x: p.x, z: p.z, r: 0.5 };
  });
  const pierKeepOut = [...waterways.docks.values()].map((d) => ({ x: d.stand.x, z: d.stand.z, r: 0.5 }));
  group.add(decor(rand, [...avoid, ...riverKeepOut, ...pierKeepOut]));
  group.add(fluff());
  soften(group);
  return group;
}
