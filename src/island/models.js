// The 10 Nature things at island scale (approved prototype shapes, soft palette). Ground is y = 0.
// Pieces that move on their own are `part`s (their loops are in idle.js); the rest is merged.
import * as THREE from 'three';
import { SEA_Y } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { soften, softenColor } from '../core/soften.js';
import { tag } from './looks.js';
import { shimmerBands } from './idle.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

/**
 * A piece that moves on its own. `motion` names its loop in idle.js, `at` is its pivot,
 * and any other fields are settings for that loop. Meshes are placed relative to the pivot.
 */
function part({ motion, at = [0, 0, 0], ...settings }, ...meshes) {
  const g = new THREE.Group();
  Object.assign(g.userData, { motion, ...settings });
  g.position.set(...at);
  if (meshes.length) g.add(...meshes);
  return g;
}

const PUFF = 0.25;   // smoke puff radius before scaling

const STREAM = { from: 0.62, to: 1.58, width: 0.14, thick: 0.045 };

/** Where a ray toward the axis at angle `a` (atan2(z, x)) and height y meets the cone. */
function coneSurface(cone, a, y, ray = new THREE.Raycaster()) {
  ray.set(new THREE.Vector3(Math.cos(a) * 3, y, Math.sin(a) * 3), new THREE.Vector3(-Math.cos(a), 0, -Math.sin(a)));
  return ray.intersectObject(cone)[0]?.point ?? new THREE.Vector3(0, y, 0);
}

/** A flat lava stream lying on the cone's (wobbly) surface from STREAM.from up to STREAM.to. */
function lavaStream(cone, a, material) {
  cone.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  const low = coneSurface(cone, a, STREAM.from, ray);
  const high = coneSurface(cone, a, STREAM.to, ray);
  const up = high.clone().sub(low);
  const length = up.length();
  up.normalize();
  const across = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
  const out = up.clone().cross(across).normalize();         // away from the cone, square to the stream
  // the wobbly middle can bulge past the straight line: lift the stream clear of it
  let lift = 0;
  for (let k = 1; k < 8; k++) {
    const p = coneSurface(cone, a, THREE.MathUtils.lerp(STREAM.from, STREAM.to, k / 8), ray);
    lift = Math.max(lift, p.sub(low).dot(out));
  }
  const stream = new THREE.Mesh(new THREE.BoxGeometry(STREAM.width, length, STREAM.thick), material);
  stream.position.copy(low).addScaledVector(up, length / 2).addScaledVector(out, lift + STREAM.thick / 2 - 0.01);
  stream.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, out), up, out));
  return stream;
}

function volcano() {
  const g = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.5, 1.44, 1.62, 9, 3);
  const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i)) < 0.76) {
      pos.setX(i, pos.getX(i) * (1 + Math.sin(i * 7.1) * 0.08));
      pos.setZ(i, pos.getZ(i) * (1 + Math.cos(i * 3.3) * 0.08));
    }
  }
  body.computeVertexNormals();
  const cone = put(new THREE.Mesh(body, tag(mat('#9c6f58'), { snow: 0.35 })), 0, 0.81, 0);
  g.add(cone);
  const lava = tag(mat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.6 }), { pulse: { min: 0.45, max: 0.85, speed: 2 } });
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.07, 9), lava), 0, 1.62, 0));
  // three lava streams down the middle of a face each (faces are centred at 30° + k·40°)
  for (const deg of [30, 150, 270]) g.add(lavaStream(cone, THREE.MathUtils.degToRad(deg), lava));
  const smoke = mat('#d9d4cf');
  [[0, 2.02, 0, 0.29], [0.22, 2.38, 0.09, 0.23], [0.05, 2.7, -0.09, 0.18]].forEach(([x, y, z, r], i) => {
    const puff = part({ motion: 'smoke', at: [x, y, z], phase: 0.15 + i / 3 }, new THREE.Mesh(new THREE.IcosahedronGeometry(PUFF, 0), smoke));
    puff.scale.setScalar(r / PUFF);
    g.add(puff);
  });
  return g;
}

function mountain() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.99, 1.8, 6), tag(mat('#8593a3'), { snow: 0.35 })), 0, 0.9, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.68, 6), mat('#f6f3ee')), 0, 1.48, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.17, 6), tag(mat('#7a8899'), { snow: 0.35 })), 0.72, 0.585, 0.27));
  // a little bird circling the peak: two wings in a V
  const bird = new THREE.Group();
  const feathers = mat('#5b4a44');
  for (const side of [-1, 1]) {
    const wing = put(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.022, 0.09), feathers), side * 0.12, 0, 0);
    wing.rotation.z = side * 0.35;
    bird.add(wing);
  }
  g.add(part({ motion: 'circle', at: [0.75, 2.05, 0.05], center: [0.15, 2.05, 0.05], radius: 0.6, speed: 0.6 }, bird));
  return g;
}

const BANDS = ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'];

/** Six bands in one mesh: each band's colour (softened here: soften() only sees the white material) and number. */
function rainbow() {
  const g = new THREE.Group();
  const bands = BANDS.map((color, i) => {
    const geo = new THREE.TorusGeometry(1.2 - i * 0.12, 0.06, 6, 28, Math.PI).toNonIndexed();
    geo.deleteAttribute('uv');
    const c = softenColor(new THREE.Color(color));
    const count = geo.getAttribute('position').count;
    geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [c.r, c.g, c.b]).flat(), 3));
    geo.setAttribute('band', new THREE.Float32BufferAttribute(new Array(count).fill(i), 1));
    return geo;
  });
  const material = shimmerBands(mat('#ffffff', { roughness: 0.6, vertexColors: true }));
  g.add(put(new THREE.Mesh(mergeGeometries(bands), material), 0, 0.06, 0));
  return g;
}

function tree() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.13, 0.65, 6), mat('#8a5a3b')), 0, 0.325, 0));
  const leaves = tag(mat('#5fb874'), { snow: 0.55 });
  g.add(part({ motion: 'sway', at: [0, 0.65, 0] },
    put(new THREE.Mesh(new THREE.ConeGeometry(0.546, 0.91, 7), leaves), 0, 0.325, 0),
    put(new THREE.Mesh(new THREE.ConeGeometry(0.416, 0.715, 7), leaves), 0, 0.78, 0)));
  return g;
}

function mushroom() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8), mat('#f4ead8')), 0, 0.26, 0));
  const cap = part({ motion: 'breathe', at: [0, 0.494, 0] },
    new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), tag(mat('#e0705a'), { snow: 0.15 })));
  const dot = tag(mat('#fff6e8'), { nightGlow: { color: '#bfffe0', intensity: 1.2 } });
  for (const [x, y, z] of [[0.156, 0.78, 0.195], [-0.195, 0.754, 0.065], [0.026, 0.858, -0.195], [0.26, 0.676, -0.13]]) {
    cap.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.0585, 6, 4), dot), x, y - 0.494, z));
  }
  g.add(cap);
  return g;
}

function crystal() {
  const g = new THREE.Group();
  const glass = tag(mat('#9b7bff', { roughness: 0.25, metalness: 0.1, emissive: '#3a1f99', emissiveIntensity: 0.35 }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });
  const cluster = part({ motion: 'spin' });
  for (const [x, y, z, s, r] of [[0, 0.495, 0, 0.55, 0], [0.275, 0.33, 0.11, 0.352, 0.4], [-0.242, 0.308, 0.055, 0.33, -0.35]]) {
    const c = put(new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), glass), x, y, z);
    c.scale.set(0.55, 1.4, 0.55);
    c.rotation.z = r;
    cluster.add(c);
  }
  g.add(cluster);
  return g;
}

function rock() {
  const g = new THREE.Group();
  const big = put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), tag(mat('#9a9590'), { snow: 0.35 })), 0, 0.28, 0);
  big.scale.set(1.2, 0.8, 1);
  g.add(big, put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), tag(mat('#b1aca6'), { snow: 0.35 })), 0.45, 0.15, 0.1));
  // a butterfly fluttering over the rock: two flat wings and a body, facing +z
  const butterfly = new THREE.Group();
  const wings = mat('#f6a5c0', { side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const wing = put(new THREE.Mesh(new THREE.CircleGeometry(0.1, 8), wings), side * 0.085, 0, 0);
    wing.rotation.x = -Math.PI / 2;
    butterfly.add(wing);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.11, 2, 6), mat('#5b4a44', { side: THREE.DoubleSide }));   // two-sided like the wings, so the butterfly is one mesh
  body.rotation.x = Math.PI / 2;
  butterfly.add(body);
  g.add(part({ motion: 'flutter', at: [0.25, 0.75, -0.05], center: [0.25, 0.75, -0.05], radius: 0.45, speed: 0.8 }, butterfly));
  return g;
}

// River: a little wooden bridge over the island's river (it spans along x).
function river() {
  const g = new THREE.Group();
  const wood = mat('#b08158');
  const rail = mat('#8a5a3b');
  for (let i = 0; i < 8; i++) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.42), wood), -0.49 + i * 0.14, 0.1 + 0.08 * Math.sin((Math.PI * i) / 7), 0));
  }
  for (const z of [-0.2, 0.2]) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.04), rail), 0, 0.34, z));
    for (const x of [-0.5, 0.5]) g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6), rail), x, 0.17, z));
  }
  return g;
}

function cloud() {
  const g = new THREE.Group();
  const puff = tag(mat('#ffffff', { roughness: 1 }), { rainGrey: true });
  const drifting = part({ motion: 'drift' });
  for (const [x, y, z, r] of [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]]) {
    drifting.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), puff), x, 2.3 + y, z));
  }
  g.add(drifting);
  return g;
}

// Ocean: a whale surfacing among little waves.
function ocean() {
  const g = new THREE.Group();
  const whale = mat('#6f8fc4');
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), whale);
  back.scale.set(1.6, 0.6, 0.8);
  const fluke = put(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.2), whale), 0.85, 0.3, 0);
  fluke.rotation.z = 0.35;
  g.add(part({ motion: 'surface', at: [0, SEA_Y, 0] }, back, fluke));
  const foam = mat('#f4fbff', { roughness: 0.6 });
  const spout = part({ motion: 'spout', at: [0, SEA_Y + 0.3, 0] });
  for (const [x, y] of [[-0.05, 0], [0.05, 0.12], [-0.02, 0.24]]) {
    spout.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), foam), x, y, 0));
  }
  g.add(spout);
  [[-0.9, 0.5], [0.4, -0.7], [1.1, 0.6]].forEach(([x, z], i) => {
    g.add(part({ motion: 'wave', at: [x, SEA_Y, z], phase: i * 2.1 }, new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI), foam)));
  });
  return g;
}

// Any thing without its own model gets a little wooden sign.
function sign() {
  const g = new THREE.Group();
  const wood = mat('#b08158');
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), wood), 0, 0.35, 0));
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.32, 0.06), mat('#fff1dc')), 0, 0.62, 0.03));
  return g;
}

const MODELS = { volcano, mountain, rainbow, tree, mushroom, crystal, rock, river, cloud, ocean };

const isRoaming = (child) => child.userData.motion === 'circle' || child.userData.motion === 'flutter';

/** The box of a model's resting pieces: moving visitors (the bird, the butterfly) roam outside it. */
export function restingBox(model) {
  model.updateWorldMatrix(true, false);
  const box = new THREE.Box3();
  for (const child of model.children) {
    if (!isRoaming(child)) box.expandByObject(child);
  }
  return box;
}

/**
 * How big a model's resting pieces are: its height (from the ground, or from its lowest point when that is lower),
 * how far it reaches from its middle (the spin axis, from its vertices) and its lowest point.
 */
export function restingSize(model) {
  const box = restingBox(model);
  model.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  let radius = 0;
  for (const child of model.children) {
    if (isRoaming(child)) continue;
    child.traverse((o) => {
      const pos = o.isMesh && !o.isInstancedMesh ? o.geometry.attributes.position : null;
      for (let i = 0; i < (pos?.count ?? 0); i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        radius = Math.max(radius, Math.hypot(p.x, p.z));
      }
    });
  }
  return { height: box.max.y - Math.min(0, box.min.y), radius, bottom: box.min.y };
}

/** A moving part, merged on its own around its pivot so idle.js can turn and move it. */
function mergePart(piece) {
  piece.removeFromParent();
  const pose = { position: piece.position.clone(), quaternion: piece.quaternion.clone(), scale: piece.scale.clone() };
  piece.position.set(0, 0, 0);
  piece.quaternion.identity();
  piece.scale.set(1, 1, 1);
  const merged = mergeByMaterial(piece, { shadows: true, paint: true });
  merged.position.copy(pose.position);
  merged.quaternion.copy(pose.quaternion);
  merged.scale.copy(pose.scale);
  Object.assign(merged.userData, piece.userData);
  return merged;
}

/** The island model for a thing (by slug): merged, softened and casting shadows, with its moving parts kept apart. */
export function thingModel(slug) {
  const built = soften((MODELS[slug] ?? sign)());
  const moving = built.children.filter((child) => child.userData.motion);
  for (const piece of moving) built.remove(piece);
  const model = mergeByMaterial(built, { shadows: true, paint: true });
  for (const piece of moving) model.add(mergePart(piece));
  model.name = `Thing:${slug}`;
  model.userData.slug = slug;
  return model;
}
