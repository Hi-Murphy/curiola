// An animal's Look inside (spec Animals §6.2): the animal turns to glass, and simple inner parts show
// (a backbone and lungs, or gills, or an outer shell); three numbered spots: two from its group, one its own.
import * as THREE from 'three';
import GROUPS from '../../content/animal-groups.json';
import { buildAnimal, spotOf } from './plans.js';
import { softenColor } from '../core/soften.js';

const BONE = '#f4efe2';
const LUNG = '#f2a0a0';
const GILL = '#e8827c';
const MARK = '#f6c35a';
// Inner parts glow a little, so they read through the glass.
const solid = (color) => {
  const tint = softenColor(new THREE.Color(color));
  return new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.35, roughness: 0.6, flatShading: true });
};

/** The see-through look of the body, like Ola's goggle lenses: each part keeps a light tint of its colour. */
function glass(color, { shell = false } = {}) {
  const tint = new THREE.Color(color).lerp(new THREE.Color(shell ? '#f0c27a' : '#cfe9f6'), shell ? 0.4 : 0.3);
  return new THREE.MeshStandardMaterial({
    color: tint, roughness: 0.05, metalness: 0.35, transparent: true, opacity: shell ? 0.55 : 0.4, depthWrite: false,
  });
}

/** The box of the animal's main body (its torso, or a turtle's shell), in the animal's space. */
function bodyBox(animal) {
  animal.updateMatrixWorld(true);
  const part = animal.getObjectByName('body') ?? animal.getObjectByName('shell');
  return new THREE.Box3().setFromObject(part ?? animal);
}

/** A backbone: a row of small bones along the top of the body (up the middle, for an upright body). */
function backbone(box) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const upright = s.y > s.x * 1.1;
  const group = new THREE.Group();
  group.name = 'Backbone';
  const r = Math.min(s.x, s.y, s.z) * 0.12;
  const material = solid(BONE);
  for (let i = 0; i < 7; i++) {
    const k = i / 6 - 0.5;
    const bone = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), material);
    if (upright) bone.position.set(c.x - s.x * 0.18, c.y + k * s.y * 0.8, 0);
    else bone.position.set(c.x + k * s.x * 0.8, c.y + s.y * 0.22, 0);
    bone.scale.set(upright ? 1 : 0.7, upright ? 0.7 : 1, 1);
    group.add(bone);
  }
  return { group, point: new THREE.Vector3(upright ? c.x - s.x * 0.18 : c.x, upright ? c.y : c.y + s.y * 0.22, s.z * 0.1) };
}

/** Two lungs in the chest. */
function lungs(box) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = 'Lungs';
  const r = Math.min(s.x, s.y) * 0.28;
  const material = solid(LUNG);
  for (const side of [1, -1]) {
    const lung = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), material);
    lung.position.set(c.x + s.x * 0.14, c.y - s.y * 0.04, side * s.z * 0.17);
    lung.scale.set(1.2, 1, 0.75);
    group.add(lung);
  }
  return { group, point: new THREE.Vector3(c.x + s.x * 0.14, c.y - s.y * 0.04, s.z * 0.2) };
}

/** Feathery gills behind the head, one set each side. */
function gills(box) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = 'Gills';
  const material = solid(GILL);
  for (const side of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const gill = new THREE.Mesh(new THREE.TorusGeometry(s.y * (0.22 - i * 0.04), s.y * 0.025, 4, 10, Math.PI), material);
      gill.position.set(c.x + s.x * (0.28 - i * 0.05), c.y, side * s.z * 0.3);
      gill.rotation.z = -Math.PI / 2;
      group.add(gill);
    }
  }
  return { group, point: new THREE.Vector3(c.x + s.x * 0.26, c.y, s.z * 0.35) };
}

/** The glowing marker on the animal's own spot (step 3). */
function marker(at, size) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(size, 12, 10),
    new THREE.MeshStandardMaterial({ color: MARK, emissive: MARK, emissiveIntensity: 0.6, roughness: 0.3 }),
  );
  mesh.name = 'Marker';
  mesh.position.copy(at);
  return mesh;
}

/**
 * Look inside for an animal. `spot` is its own step's spot on the body (see spotOf); set it later with setSpot.
 * Returns { group, steps: [Vector3 × 3] (in group space), keepPlinth, setSpot(spot), update(time, still) }.
 */
export function createInside(animal, { spot = null } = {}) {
  const { body, group: groupName } = animal;
  const info = GROUPS[groupName];
  const shape = buildAnimal(body);
  const box = bodyBox(shape);
  const group = new THREE.Group();
  group.name = 'AnimalInside';
  const insect = info.parts.includes('shell');
  shape.traverse((o) => {
    if (!o.isMesh) return;
    o.material = glass(o.material.color, { shell: insect });
    o.renderOrder = 1;                              // after other see-through things (such as the sea plinth's water)
  });
  group.add(shape);

  const built = {};
  if (info.parts.includes('backbone')) built.backbone = backbone(box);
  if (info.parts.includes('lungs')) built.lungs = lungs(box);
  if (info.parts.includes('gills')) built.gills = gills(box);
  for (const part of Object.values(built)) group.add(part.group);

  const center = box.getCenter(new THREE.Vector3());
  const points = {
    ...Object.fromEntries(Object.entries(built).map(([name, part]) => [name, part.point])),
    shell: new THREE.Vector3(center.x, box.max.y, 0),
    skin: spotOf(shape, 'back') ?? new THREE.Vector3(center.x, box.max.y, 0),
    body: center,
  };
  const steps = [...info.steps.map((step) => points[step.part].clone()), center.clone()];
  const mark = marker(center, Math.min(...box.getSize(new THREE.Vector3()).toArray()) * 0.16);
  group.add(mark);

  function setSpot(name) {
    const at = (name && spotOf(shape, name)) ?? center;
    steps[2].copy(at);
    mark.position.copy(at);
  }
  setSpot(spot);

  return {
    group,
    steps,
    keepPlinth: true,                                // the glass animal still stands on its piece of habitat
    setSpot,
    /** The marker glows brighter and dimmer (steady with `still`). */
    update(time, still = false) {
      mark.material.emissiveIntensity = still ? 0.6 : 0.45 + Math.sin(time * 3) * 0.25;
    },
  };
}
