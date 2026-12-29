// Low-poly landmark models at globe scale (Earth radius 4), standing on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANDMARK_KINDS, FILLER_KINDS } from './landmark-kinds.js';
import { EARTH_RADIUS as R, LAND_HEIGHT, landWeight } from './geo.js';
import { soften } from '../core/soften.js';

const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

function volcano() {
  const g = new THREE.Group();
  const coneGeo = new THREE.CylinderGeometry(0.1, 0.34, 0.42, 9, 2);
  const pos = coneGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i)) < 0.2) {
      pos.setX(i, pos.getX(i) * (1 + Math.sin(i * 7.1) * 0.08));
      pos.setZ(i, pos.getZ(i) * (1 + Math.cos(i * 3.3) * 0.08));
    }
  }
  g.add(at(new THREE.Mesh(coneGeo, flat('#9c6f58')), 0, 0.21, 0));
  const lava = flat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.6 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.02, 9), lava), 0, 0.42, 0));
  for (const a of [0.4, 2.6]) {
    const stream = at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.02), lava), Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17);
    stream.lookAt(0, 0.3, 0);
    stream.rotateX(-0.5);
    g.add(stream);
  }
  const smoke = flat('#d9d4cf');
  for (const [x, y, r] of [[0, 0.5, 0.07], [0.05, 0.6, 0.055], [0.01, 0.68, 0.04]]) {
    g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), smoke), x, y, 0));
  }
  return g;
}

function mountain() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 6), flat('#8593a3')), 0, 0.275, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 6), flat('#f6f3ee')), 0, 0.46, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 6), flat('#7a8899')), 0.22, 0.18, 0.08));
  return g;
}

function rainbow() {
  const g = new THREE.Group();
  ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'].forEach((color, i) => {
    g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.03, 0.016, 6, 24, Math.PI), flat(color, { roughness: 0.6 })), 0, 0.016, 0));
  });
  return g;
}

function tree(h = 1, color = '#5fb874') {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.012 * h, 0.018 * h, 0.08 * h, 6), flat('#8a5a3b')), 0, 0.04 * h, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.075 * h, 0.13 * h, 7), flat(color)), 0, 0.13 * h, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.055 * h, 0.1 * h, 7), flat(color)), 0, 0.2 * h, 0));
  return g;
}

function grove(rand) {
  const g = new THREE.Group();
  for (const [x, z, h] of [[0, 0, 2.3], [0.12, 0.05, 1.8], [-0.08, 0.1, 1.9], [0.04, -0.11, 1.7]]) {
    g.add(at(tree(h + rand() * 0.2, rand() < 0.5 ? '#5fb874' : '#4fa866'), x, 0, z));
  }
  return g;
}

function acacia() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.12, 6), flat('#8a5a34')), 0, 0.06, 0));
  const crown = at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), flat('#86b46f')), 0, 0.13, 0);
  crown.scale.set(1, 0.35, 1);
  g.add(crown);
  return g;
}

function giraffe() {
  const g = new THREE.Group();
  const skin = flat('#f2c46b');
  const body = at(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.072, 4, 10), skin), 0, 0.12, 0);
  body.rotation.z = Math.PI / 2;
  const neck = at(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.021, 0.16, 8), skin), 0.05, 0.22, 0);
  neck.rotation.z = -0.25;
  g.add(body, neck, at(new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), skin), 0.072, 0.3, 0));
  for (const [x, z] of [[-0.036, 0.018], [-0.036, -0.018], [0.036, 0.018], [0.036, -0.018]]) {
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 6), skin), x, 0.05, z));
  }
  return g;
}

const TOWER_COLORS = ['#f7c7a8', '#bfe3c6', '#fff1dc', '#c9c2ff', '#a8d8ec'];
function tower(rand) {
  const g = new THREE.Group();
  const h = 0.1 + rand() * 0.2;
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.06), flat(TOWER_COLORS[Math.floor(rand() * TOWER_COLORS.length)])), 0, h / 2, 0));
  const glass = flat('#ffd88a', { emissive: '#f4b860', emissiveIntensity: 0.7 });
  for (let k = 0; k < 2; k++) {
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.016), glass), -0.012 + k * 0.024, h * (0.45 + 0.3 * k), 0.0305));
  }
  return g;
}

function house() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.08), flat('#fff1dc')), 0, 0.035, 0));
  const roof = at(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.065, 4), flat('#ee8a5e')), 0, 0.1, 0);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  return g;
}

const FACTORIES = {
  volcano: () => volcano(),
  mountain: () => mountain(),
  rainbow: () => rainbow(),
  tree: (rand) => grove(rand),
  acacia: () => acacia(),
  giraffe: () => giraffe(),
  tower: (rand) => tower(rand),
  house: () => house(),
};
const FILLERS = { tree: (rand) => tree(0.9 + rand() * 0.5, rand() < 0.5 ? '#6cc483' : '#56b871'), acacia, tower, house };

/** One landmark model (standing on y = 0, up = +y). */
export function createLandmark(kind, rand) {
  if (!LANDMARK_KINDS.includes(kind)) throw new Error(`Unknown landmark "${kind}"`);
  return FACTORIES[kind](rand);
}

/** Stand `object` on the globe surface at unit direction `dir`. */
function standOn(object, dir, spin) {
  object.position.copy(dir).multiplyScalar(R + LAND_HEIGHT - 0.015);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  object.rotateY(spin);
}

const materialKey = (m) => `${m.color.getHexString()}|${m.emissive.getHexString()}|${m.emissiveIntensity}`;

/** Merge every mesh under `group` into one mesh per material, so a continent costs a few draw calls. */
function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((object) => {
    if (!object.isMesh) return;
    const key = materialKey(object.material);
    let geo = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geo.deleteAttribute('uv');
    geo = geo.applyMatrix4(object.matrixWorld);
    if (!buckets.has(key)) buckets.set(key, { material: object.material, geometries: [] });
    buckets.get(key).geometries.push(geo);
  });
  const merged = new THREE.Group();
  for (const { material, geometries } of buckets.values()) {
    merged.add(new THREE.Mesh(mergeGeometries(geometries), material));
    for (const geo of geometries) geo.dispose();
  }
  return merged;
}

/**
 * A continent's landmarks (first one in the middle, the rest in a ring) plus filler models
 * scattered over the land, merged and softened. Geometry is in globe space.
 */
export function buildContinentDecor(place, rand) {
  const group = new THREE.Group();
  const c = place.center;
  const e1 = new THREE.Vector3(0, 1, 0).cross(c);
  if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0);
  e1.normalize();
  const e2 = new THREE.Vector3().crossVectors(c, e1);
  const dirAt = (u, v) => c.clone().addScaledVector(e1, u).addScaledVector(e2, v).normalize();

  const used = [];
  place.landmarks.forEach((kind, i) => {
    const angle = (i / Math.max(1, place.landmarks.length - 1)) * Math.PI * 2;
    const ring = i === 0 ? 0 : place.radius * 0.45;
    const dir = dirAt(Math.cos(angle) * ring, Math.sin(angle) * ring);
    const model = createLandmark(kind, rand);
    model.scale.setScalar(1.25);
    standOn(model, dir, rand() * Math.PI * 2);
    group.add(model);
    used.push({ dir, gap: 0.13 });
  });

  const fillerKind = place.landmarks.find((k) => FILLER_KINDS.includes(k));
  if (fillerKind) {
    const want = Math.round(place.radius * 50);
    for (let made = 0, tries = 0; made < want && tries < want * 15; tries++) {
      const dir = dirAt((rand() - 0.5) * 2 * place.radius, (rand() - 0.5) * 2 * place.radius);
      if (landWeight(dir, place) < 0.85) continue;
      if (used.some((u) => u.dir.angleTo(dir) < u.gap)) continue;
      const model = FILLERS[fillerKind](rand);
      model.scale.setScalar(1.3);
      standOn(model, dir, rand() * Math.PI * 2);
      group.add(model);
      used.push({ dir, gap: 0.05 });
      made++;
    }
  }

  const merged = mergeByMaterial(group);
  soften(merged);
  merged.name = `Decor:${place.id}`;
  return merged;
}
