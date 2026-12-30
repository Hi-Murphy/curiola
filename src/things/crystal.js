// The Crystal (spec §9): add salty water drop by drop, and the crystal grows face by face.
// Look inside: tiny pieces stacked in the same pattern again and again, and a new piece joining.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften } from '../core/soften.js';
import { mat, put, cutBlock, flowDots, createBurst, approach, pop, castShadows, GROUND, OLA_ON_BLOCK, REST_SECONDS } from './parts.js';

export const STEPS = 6;
export const DROP_SECONDS = 0.45;
export const SEED = 0.3;            // the main point's height before any water, as a share of its full height
const DISH_TOP = 0.1;
const DROP_FROM = 1.6;               // high enough to fall from, still inside the view
const DROP_AT = new THREE.Vector3(0.38, 0, 0.25);    // where drops fall into the dish, clear of the points
const POP_SECONDS = 0.4;
const GLOW = 0.35;                  // the glass's usual glow; it flares when the crystal is done
const FLARE_SECONDS = 1.5;
const UP = new THREE.Vector3(0, 1, 0);
// The main point, then side points that join one per drop from the second on:
// [degrees from +x toward +z, lean in degrees, radius, height, distance from the middle].
const MAIN = [0, 0, 0.17, 1.0, 0];
export const SIDES = [[120, 28, 0.11, 0.62, 0.17], [200, 32, 0.1, 0.52, 0.16], [260, 24, 0.12, 0.7, 0.18], [320, 30, 0.09, 0.45, 0.15], [60, 34, 0.1, 0.5, 0.16]];

const glassMat = () => mat('#9b7bff', { roughness: 0.25, metalness: 0.1, emissive: '#3a1f99', emissiveIntensity: GLOW });

/** One crystal point: a six-sided prism with a pointed tip, standing on its base in the dish (scale y grows it). */
function point([degrees, lean, r, h, distance], glass) {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), glass), 0, h / 2, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 6), glass), 0, h + r * 0.8, 0));
  const a = THREE.MathUtils.degToRad(degrees);
  const tilt = THREE.MathUtils.degToRad(lean);
  g.position.set(Math.cos(a) * distance, DISH_TOP, Math.sin(a) * distance);
  g.quaternion.setFromUnitVectors(UP, new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a)));
  return g;
}

/** A stone dish with salty water in it. */
function dish() {
  const g = new THREE.Group();
  g.name = 'Dish';
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.62, DISH_TOP, 24), mat('#b9c2cc')), 0, DISH_TOP / 2, 0));
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.01, 24), mat('#9fd3f0', { transparent: true, opacity: 0.8, roughness: 0.2 })), 0, DISH_TOP + 0.002, 0));
  return g;
}

const SPACING = 0.32;
const LATTICE = new THREE.Vector3(0.55, GROUND + 0.1, -0.55);     // the middle of the lattice's bottom layer
/** Lattice spot (i, j, k): i and k go 0..2 across, j counts layers up from the bottom. */
const spot = (i, j, k) => LATTICE.clone().add(new THREE.Vector3((i - 1) * SPACING, j * SPACING, (k - 1) * SPACING));

const OLA_SPOT_Z = -0.9;                           // Ola stands a little further back here, so the bubble clears label 1
const JOIN_FROM = [1.5, GROUND + 1.25, -0.4];     // the joining piece flies in from the right, in view all the way
/** The cut-away: a small crystal under a magnifying glass, and what the glass shows, a lattice of tiny pieces. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'CrystalInside';
  g.add(cutBlock());
  const small = new THREE.Group();
  const glass = glassMat();
  small.add(point(MAIN, glass), point(SIDES[0], glass), point(SIDES[2], glass));
  small.position.set(-0.75, GROUND - DISH_TOP * 0.45, -0.35);
  small.scale.setScalar(0.45);
  g.add(small);
  const wood = mat('#5b4a44');
  g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 28), wood), -0.75, GROUND + 0.45, -0.05));
  const handle = put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), wood), -0.42, GROUND + 0.12, -0.05);   // its low end just touches the grass
  handle.rotation.z = Math.PI / 4;
  g.add(handle);
  // the lattice: two kinds of piece, side by side in every direction, joined by sticks
  const ball = new THREE.SphereGeometry(0.09, 10, 8);
  const kinds = [mat('#9b7bff'), mat('#f4f0ff')];
  const stick = mat('#d8d2ee');
  const sticks = new THREE.CylinderGeometry(0.02, 0.02, SPACING, 6);   // every stick joins neighbours one SPACING apart
  const rod = (from, to) => {
    const mesh = new THREE.Mesh(sticks, stick);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize());
    return mesh;
  };
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) {
        const atom = new THREE.Mesh(ball, kinds[(i + j + k) % 2]);
        atom.name = 'Atom';
        atom.position.copy(spot(i, j, k));
        g.add(atom);
        if (i < 2) g.add(rod(spot(i, j, k), spot(i + 1, j, k)));
        if (j < 2) g.add(rod(spot(i, j, k), spot(i, j + 1, k)));
        if (k < 2) g.add(rod(spot(i, j, k), spot(i, j, k + 1)));
      }
    }
  }
  const joining = flowDots([JOIN_FROM, spot(1, 3, 1).toArray()], { count: 1, color: '#9b7bff', size: 0.09, speed: 0.4 });
  joining.group.name = 'JoiningPiece';
  g.add(joining.group);
  soften(g);
  return {
    group: g,
    joining,
    // 1 on the small crystal in the glass, 2 on the front of the lattice, 3 beside the spot where the new piece joins
    steps: [new THREE.Vector3(-0.75, 0.47, -0.3), spot(2, 2, 2).add(new THREE.Vector3(0, 0, 0.1)), spot(1, 3, 1).add(new THREE.Vector3(-0.25, 0.08, 0))],
    olaSpot: OLA_ON_BLOCK.clone().setZ(OLA_SPOT_Z),
  };
}

/**
 * @param onDone called each time the crystal is fully grown (the page awards the sticker the first time)
 * @param reduceMotion the crystal grows at once, without a falling drop, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:crystal';
  const glass = glassMat();
  const points = [MAIN, ...SIDES].map((spec, i) => {
    const p = point(spec, glass);
    p.name = `Point:${i}`;
    return p;
  });
  const [main, ...sides] = points;
  model.add(dish(), ...points);
  soften(model);
  castShadows(model);
  const size = restingSize(model);                  // fully grown, every point out
  main.scale.set(0.7 + 0.3 * SEED, SEED, 0.7 + 0.3 * SEED);
  for (const side of sides) side.visible = false;
  const dropShape = new THREE.SphereGeometry(0.06, 10, 8);      // the six drops share one shape and one material
  const dropWater = mat('#9fd3f0', { roughness: 0.2 });
  const drops = Array.from({ length: STEPS }, () => {
    const drop = new THREE.Mesh(dropShape, dropWater);
    soften(drop);                                   // the same colour pass and shadows as the rest of the model
    castShadows(drop);
    drop.name = 'Drop';
    drop.scale.set(1, 1.4, 1);
    drop.visible = false;
    drop.userData.t = null;                         // seconds it has been falling
    model.add(drop);
    return drop;
  });
  const sparkle = createBurst({ name: 'Sparkle', count: 28, colors: ['#e9ddff', '#ffffff', '#ffd6f5'], size: 0.04, rise: 1.8, spread: 1, gravity: 1.4, seconds: 1.6, glow: true, rand });
  model.add(sparkle.mesh);
  const cut = cutAway();
  let grown = 0;
  let shownMain = SEED;
  let rest = 0;                                     // seconds left of the rest after the crystal was done
  let flare = 0;                                    // 1 → 0 after the crystal is done
  const sideT = sides.map(() => null);              // seconds since each side point joined

  const falling = () => drops.filter((d) => d.userData.t !== null).length;
  function growOne() {
    grown += 1;
    if (grown >= 2) sideT[grown - 2] = 0;           // from the second drop on, a new face joins
    if (grown === STEPS) {
      flare = 1;
      rest = REST_SECONDS;
      sparkle.start(new THREE.Vector3(0, 1.1, 0), { calm: reduceMotion() });
      onDone();
    }
  }
  function startOver() {                            // a grown crystal: the next drop starts a new one
    grown = 0;
    sideT.fill(null);
    for (const side of sides) side.visible = false;
  }

  return {
    model,
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return grown / STEPS; },
    /** Add a drop. False while the last drops it needs are still falling. */
    press() {
      if (rest > 0) return false;                   // a quick extra drop right after the cheer does not wipe the crystal
      if (grown >= STEPS) startOver();
      if (grown + falling() >= STEPS) return false;
      if (reduceMotion()) {
        growOne();
        return true;
      }
      const drop = drops.find((d) => d.userData.t === null);
      drop.userData.t = 0;
      drop.position.set(DROP_AT.x, DROP_FROM, DROP_AT.z);
      drop.visible = true;
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      for (const drop of drops) {
        if (drop.userData.t === null) continue;
        drop.userData.t += dt;
        const k = Math.min(1, drop.userData.t / DROP_SECONDS);
        drop.position.y = DROP_FROM + (DISH_TOP - DROP_FROM) * k * k;
        if (k >= 1) {
          drop.userData.t = null;
          drop.visible = false;
          growOne();
        }
      }
      const calm = reduceMotion();
      const target = SEED + (1 - SEED) * (grown / STEPS);
      shownMain = calm ? target : approach(shownMain, target, dt, 6);
      main.scale.set(0.7 + 0.3 * shownMain, shownMain, 0.7 + 0.3 * shownMain);
      sides.forEach((side, i) => {
        if (sideT[i] === null) return;
        sideT[i] += dt;
        side.visible = true;
        const k = calm ? 1 : Math.min(1, sideT[i] / POP_SECONDS);
        side.scale.setScalar(Math.max(1e-3, pop(k)));
      });
      flare = Math.max(0, flare - dt / FLARE_SECONDS);
      glass.emissiveIntensity = GLOW + (calm ? 0 : 0.8 * flare);
      sparkle.update(dt);
      if (cut.group.visible) cut.joining.update(time, calm);
    },
  };
}
