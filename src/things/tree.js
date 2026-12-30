// The Tree (spec §9): give it sun and water, and it grows through the seasons into a big apple tree.
// Look inside: roots drink, the trunk carries the water up and grows a ring each year, the leaves make food.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften, softenColor } from '../core/soften.js';
import { mat, put, cutBlock, flat, strip, flowDots, createBurst, approach, castShadows, GROUND, OLA_ON_BLOCK, REST_SECONDS } from './parts.js';

export const STEPS = 4;             // sun and water this many times each
export const HINT_AHEAD = 2;        // when one gift is this far ahead of the other, Ola says it needs both
// The tree after each grown step: its size, its leaf colour, and blossoms or apples.
export const SEASONS = [
  { name: 'seed', scale: 0.3, leaves: '#8fd18a' },
  { name: 'spring', scale: 0.5, leaves: '#8fd18a', blossoms: true },
  { name: 'summer', scale: 0.7, leaves: '#5fb874' },
  { name: 'autumn', scale: 0.85, leaves: '#e9a23b' },
  { name: 'grown', scale: 1, leaves: '#5fb874', apples: true },
];
const TRUNK_H = 0.65;
const SUN_SECONDS = 1;
const BLOSSOM_AT = [[0.3, 0.1], [2.1, 0.25], [3.9, 0.05], [5.3, 0.3], [1.2, 0.6], [3.0, 0.7], [4.6, 0.85]];   // [angle, height on the crown]
const APPLE_AT = [[0.8, 0.15], [2.6, 0.3], [4.3, 0.1], [5.8, 0.4], [1.7, 0.65], [3.6, 0.75]];

/** A point just outside the crown (crown space: its base at y = 0), at an angle and a height. */
function onCrown(angle, y) {
  const lower = y >= -0.13 && y <= 0.78 ? (0.546 * (0.78 - y)) / 0.91 : 0;          // the wide lower cone
  const upper = y >= 0.4225 && y <= 1.1375 ? (0.416 * (1.1375 - y)) / 0.715 : 0;    // the top cone
  const r = Math.max(lower, upper) + 0.03;
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
}

/** The island tree (same trunk and crown), with blossoms and apples on the crown. */
function buildTree() {
  const tree = new THREE.Group();
  tree.name = 'Tree';
  tree.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.13, TRUNK_H, 6), mat('#8a5a3b')), 0, TRUNK_H / 2, 0));
  const leaves = mat('#5fb874');
  const crown = new THREE.Group();
  crown.name = 'Crown';
  crown.position.y = TRUNK_H;
  crown.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.546, 0.91, 7), leaves), 0, 0.325, 0));
  crown.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.416, 0.715, 7), leaves), 0, 0.78, 0));
  const dots = (name, at, color, r) => {
    const g = new THREE.Group();
    g.name = name;
    const geometry = new THREE.SphereGeometry(r, 6, 4);       // one for the whole group
    const material = mat(color);
    for (const [angle, y] of at) g.add(put(new THREE.Mesh(geometry, material), ...onCrown(angle, y)));
    crown.add(g);
    return g;
  };
  const blossoms = dots('Blossoms', BLOSSOM_AT, '#f7b6c8', 0.05);
  const apples = dots('Apples', APPLE_AT, '#e0533d', 0.065);
  tree.add(crown);
  return { tree, leaves, blossoms, apples };
}

const ROOTS = [
  [[0, 0], [-0.45, -0.4], [-0.95, -0.6]],
  [[0, 0], [0.08, -0.55], [-0.08, -1.05]],
  [[0, 0], [0.5, -0.35], [1.05, -0.5]],
  [[-0.45, -0.4], [-0.55, -0.85]],
  [[0.5, -0.35], [0.7, -0.8]],
];
const RINGS = [0.08, 0.15, 0.22, 0.29, 0.36, 0.42];

/** A slice of trunk standing on the block, its rings facing out. */
function ringSlice() {
  const slice = new THREE.Group();
  slice.name = 'TreeRings';
  slice.position.set(1.3, GROUND + 0.46, -0.35);
  const bark = put(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), mat('#8a5a3b')), 0, 0, -0.06);
  bark.rotation.x = Math.PI / 2;
  slice.add(bark);
  RINGS.forEach((outer, i) => {
    const geometry = i === 0 ? new THREE.CircleGeometry(outer, 24) : new THREE.RingGeometry(RINGS[i - 1], outer, 24);
    slice.add(put(new THREE.Mesh(geometry, mat(i % 2 ? '#c99a6b' : '#e8c79a')), 0, 0, 0.002));
  });
  return slice;
}

/** The cut-away: the back half of the tree on a cut block; roots on the cut face with water running up; a trunk slice. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'TreeInside';
  g.add(cutBlock());
  const crownBase = GROUND + TRUNK_H;
  const half = (geometry, color, y) => put(new THREE.Mesh(geometry, mat(color)), 0, y, 0);
  g.add(half(new THREE.CylinderGeometry(0.091, 0.13, TRUNK_H, 8, 1, false, Math.PI / 2, Math.PI), '#8a5a3b', GROUND + TRUNK_H / 2));
  g.add(half(new THREE.ConeGeometry(0.546, 0.91, 8, 1, false, Math.PI / 2, Math.PI), '#5fb874', crownBase + 0.325));
  g.add(half(new THREE.ConeGeometry(0.416, 0.715, 8, 1, false, Math.PI / 2, Math.PI), '#5fb874', crownBase + 0.78));
  // the cut face: wood in the trunk, green in the crown (each a little further out, so they do not flicker)
  g.add(flat([[-0.13, 0], [0.13, 0], [0.13, GROUND], [0.091, crownBase], [-0.091, crownBase], [-0.13, GROUND]], '#d9b48a'));   // down to y = 0, where the roots start
  g.add(flat([[-0.546, crownBase - 0.13], [0.546, crownBase - 0.13], [0, crownBase + 0.78]], '#4f9e62', 0.006));
  g.add(flat([[-0.416, crownBase + 0.4225], [0.416, crownBase + 0.4225], [0, crownBase + 1.1375]], '#4f9e62', 0.008));
  for (const root of ROOTS) {
    for (let i = 1; i < root.length; i++) g.add(strip(root[i - 1], root[i], i === 1 ? 0.07 : 0.045, '#8a5a3b'));
  }
  const water = flowDots(
    [[-0.95, -0.6, 0.02], [-0.45, -0.4, 0.02], [0, 0, 0.02], [0, crownBase, 0.02], [0, crownBase + 0.6, 0.02]],
    { count: 5, color: '#7ec8ff', size: 0.045, speed: 0.35 },
  );
  water.group.name = 'WaterDots';
  g.add(water.group, ringSlice());
  soften(g);
  return {
    group: g,
    water,
    steps: [new THREE.Vector3(-0.5, -0.55, 0.05), new THREE.Vector3(1.3, GROUND + 0.46, -0.2), new THREE.Vector3(0, crownBase + 0.75, 0.05)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time the tree is fully grown (the page awards the sticker the first time)
 * @param onHint called when one gift gets two ahead of the other
 * @param reduceMotion the tree jumps from season to season, with fewer pieces, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:tree';
  const { tree, leaves, blossoms, apples } = buildTree();
  model.add(tree);
  soften(model);
  castShadows(tree);
  const size = restingSize(model);                // the grown tree, apples and all
  const seasons = SEASONS.map((season) => ({ ...season, color: softenColor(new THREE.Color(season.leaves)) }));
  const sun = put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), mat('#ffd34d', { emissive: '#ffb81c', emissiveIntensity: 0.6 })), -0.75, 1.75, -0.45);
  sun.name = 'Sun';
  sun.visible = false;
  const water = createBurst({ name: 'Water', count: 14, colors: ['#7ec8ff', '#a9dcff'], size: 0.04, rise: 0.2, spread: 0.5, gravity: 5, seconds: 0.9, rand });
  const falling = createBurst({ name: 'FallingLeaves', count: 16, colors: ['#e9a23b', '#d9772f', '#f2c45a'], size: 0.05, rise: 0.5, spread: 0.6, gravity: 0.8, seconds: 1.8, rand });
  const sparkle = createBurst({ name: 'Sparkle', count: 24, colors: ['#fff3a6', '#ffffff', '#b9f0a6'], size: 0.04, rise: 1.6, spread: 1, gravity: 1.2, seconds: 1.6, glow: true, rand });
  model.add(sun, water.mesh, falling.mesh, sparkle.mesh);
  const cut = cutAway();
  let sunGiven = 0;
  let waterGiven = 0;
  let step = 0;                   // seasons grown: the smaller of the two gifts
  let shine = null;               // seconds the sun has shone, while it shows
  let grow = SEASONS[0].scale;
  let blossomShow = 0;
  let appleShow = 0;
  let rest = 0;                   // seconds left of the rest after the tree was grown
  leaves.color.copy(seasons[0].color);
  tree.scale.setScalar(grow);
  blossoms.visible = false;
  apples.visible = false;

  function give(which) {
    if (step >= STEPS) {          // a grown tree: the next gift plants a new seed
      sunGiven = 0;
      waterGiven = 0;
      step = 0;
    }
    const calm = reduceMotion();
    if (which === 'second') {
      waterGiven = Math.min(STEPS, waterGiven + 1);
      water.start(new THREE.Vector3(0, 1.8 * grow + 0.3, 0), { calm });
    } else {
      sunGiven = Math.min(STEPS, sunGiven + 1);
      shine = 0;
    }
    const next = Math.min(sunGiven, waterGiven);
    if (next > step) {
      step = next;
      if (SEASONS[step].name === 'autumn') falling.start(new THREE.Vector3(0, 1.2 * SEASONS[step].scale, 0), { calm });
      if (step === STEPS) {
        sparkle.start(new THREE.Vector3(0, 1.3, 0), { calm });
        rest = REST_SECONDS;
        onDone();
      }
    }
    const ahead = which === 'second' ? waterGiven - sunGiven : sunGiven - waterGiven;   // only the gift that is ahead gets the hint
    if (ahead >= HINT_AHEAD) onHint();
  }

  return {
    model,
    kind: 'two',
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return step / STEPS; },
    /** 'main' gives sun, 'second' gives water. */
    press(which = 'main') {
      if (rest > 0) return false;
      give(which);
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      const calm = reduceMotion();
      const season = seasons[step];
      grow = calm ? season.scale : approach(grow, season.scale, dt, 4);
      tree.scale.setScalar(grow);
      if (calm) leaves.color.copy(season.color);
      else leaves.color.lerp(season.color, 1 - Math.exp(-5 * dt));
      blossomShow = calm ? Number(Boolean(season.blossoms)) : approach(blossomShow, season.blossoms ? 1 : 0, dt, 6);
      appleShow = calm ? Number(Boolean(season.apples)) : approach(appleShow, season.apples ? 1 : 0, dt, 6);
      for (const [dots, show] of [[blossoms, blossomShow], [apples, appleShow]]) {
        dots.visible = show > 0.01;
        dots.scale.setScalar(Math.max(show, 1e-3));
      }
      if (shine !== null) {
        shine += dt;
        const k = Math.min(1, shine / SUN_SECONDS);
        sun.visible = k < 1;
        sun.scale.setScalar(calm ? 1 : Math.max(1e-3, Math.sin(Math.PI * k)));
        if (k >= 1) shine = null;
      }
      water.update(dt);
      falling.update(dt);
      sparkle.update(dt);
      if (cut.group.visible) cut.water.update(time, calm);
    },
  };
}
