// The island's animals (spec Animals §4.4–4.6): every one in a single BatchedMesh (one draw call),
// each with its own pose. Hidden animals sit tucked down until found; `when` animals come and go with the sky.
import * as THREE from 'three';
import { animalGeometry } from './plans.js';
import { idlePose, swimY } from './motion.js';
import { matchesWhen } from '../app/quests.js';

export const ISLAND_SCALE = 0.8;
const TUCK = 0.35;            // a hidden animal sinks by this share of its height
const COME_SECONDS = 0.6;     // scaling in or out when the sky changes
const POP_SECONDS = 0.45;     // popping up when found

/**
 * @param animals [{ slug, body, moves?, hidden?, when?, x, z, ground }] (ground = height of the land under it)
 * @param options.found slugs of hidden animals already found (they start popped up)
 * @param options.sky the starting sky
 */
export function createHerd(animals, { found: foundAlready = [], sky, rand = Math.random } = {}) {
  const geometries = animals.map((a) => animalGeometry(a.body));
  const vertices = geometries.reduce((n, g) => n + g.getAttribute('position').count, 0);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
  const mesh = new THREE.BatchedMesh(animals.length, vertices, vertices, material);
  mesh.name = 'Herd';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.perObjectFrustumCulled = false;   // poses move every frame; the herd is small

  const found = new Set(foundAlready);
  const list = animals.map((a, i) => {
    const geometry = geometries[i];
    geometry.computeBoundingBox();
    const height = geometry.boundingBox.max.y - geometry.boundingBox.min.y;
    const id = mesh.addInstance(mesh.addGeometry(geometry));
    const moves = a.moves ?? 'stand';
    const out = matchesWhen(a.when, sky) ? 1 : 0;
    return {
      ...a,
      id,
      moves,
      height,
      scale: (a.body.size ?? 1) * ISLAND_SCALE,
      baseY: moves === 'swim' ? swimY(height * (a.body.size ?? 1) * ISLAND_SCALE) : a.ground,
      yaw: -Math.PI / 4 + (rand() - 0.5) * 1.1,      // roughly toward the camera, each a little different
      phase: rand() * Math.PI * 2,
      out,
      goal: out,
      tuck: a.hidden && !found.has(a.slug) ? 1 : 0,
      pop: 1,
    };
  });
  for (const g of geometries) g.dispose();
  const bySlug = new Map(list.map((a) => [a.slug, a]));
  const byId = new Map(list.map((a) => [a.id, a]));

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let time = 0;
  let still = false;

  /** Where an animal is now (island space), and how big. */
  function pose(a) {
    const p = idlePose(a.moves, time, a.phase, { still });
    const bounce = a.pop < 1 ? Math.sin(a.pop * Math.PI) * 0.12 : 0;
    const size = a.scale * Math.max(a.out, 1e-4);
    position.set(a.x + p.dx, a.baseY + p.dy - a.tuck * TUCK * a.height * a.scale + bounce, a.z + p.dz);
    rotation.setFromAxisAngle(up, (a.moves === 'fly' || a.moves === 'swim' ? 0 : a.yaw) + p.yaw);
    scale.set(size, size * p.sy, size);
    return matrix.compose(position, rotation, scale);
  }

  function write() {
    for (const a of list) {
      mesh.setMatrixAt(a.id, pose(a));
      mesh.setVisibleAt(a.id, a.out > 1e-3);
    }
  }
  write();

  return {
    mesh,
    animals: list,
    /** True when the animal shows now (its `when` matches the sky). */
    isOut: (slug) => (bySlug.get(slug)?.goal ?? 0) === 1,
    /** True when the animal is hidden and not found yet. */
    isHiding: (slug) => {
      const a = bySlug.get(slug);
      return Boolean(a?.hidden) && !found.has(slug);
    },
    /** Find a hidden animal: it pops up. True the first time. */
    find(slug, { instant = false } = {}) {
      const a = bySlug.get(slug);
      if (!a?.hidden || found.has(slug)) return false;
      found.add(slug);
      a.tuck = 0;
      a.pop = instant ? 1 : 0;
      if (instant) write();
      return true;
    },
    /** The sky changed: animals with a `when` come or go (at once with `instant`). */
    setSky(next, { instant = false } = {}) {
      for (const a of list) {
        a.goal = matchesWhen(a.when, next) ? 1 : 0;
        if (instant) a.out = a.goal;
      }
      if (instant) write();
    },
    /** The animal hit by a ray, or null (only animals that are out). */
    pick(raycaster) {
      mesh.computeBoundingSphere();   // fliers circle and animals pop or grow, so the sphere goes stale
      const hit = raycaster.intersectObject(mesh, false).find((h) => byId.get(h.batchId)?.out > 0.5);
      return hit ? byId.get(hit.batchId).slug : null;
    },
    /** Label point above an animal, in island space. */
    top(slug) {
      const a = bySlug.get(slug);
      pose(a);
      return position.clone().add(new THREE.Vector3(0, a.height * a.scale + 0.06, 0));
    },
    /** Motion on or off (reduced motion): off puts every animal in its resting pose, and lands any coming, going or popping up. */
    setStill(on) {
      still = on;
      if (on) for (const a of list) {
        a.out = a.goal;
        a.pop = 1;
      }
      write();
    },
    update(dt) {
      time += dt;
      for (const a of list) {
        if (a.out !== a.goal) a.out = a.goal > a.out ? Math.min(1, a.out + dt / COME_SECONDS) : Math.max(0, a.out - dt / COME_SECONDS);
        if (a.pop < 1) a.pop = Math.min(1, a.pop + dt / POP_SECONDS);
      }
      write();
    },
    dispose() {
      mesh.dispose();
      material.dispose();
    },
  };
}
