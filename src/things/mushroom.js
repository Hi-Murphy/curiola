// The Mushroom (spec §9): tap Puff! and it puffs spores; where they land, baby mushrooms pop up.
// Look inside: the web of threads under the ground that mushrooms grow from.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften } from '../core/soften.js';
import { mat, put, cutBlock, flat, strip, flowDots, createBurst, pop, castShadows, GROUND, OLA_ON_BLOCK, REST_SECONDS } from './parts.js';

export const BABIES = 5;
export const POP_DELAY = 0.8;        // seconds from a puff until its baby pops up
export const CALM_POP_DELAY = 0.3;
export const POP_GAP = 0.15;         // quick puffs still pop their babies one after another
const POP_SECONDS = 0.45;
const SQUASH_SECONDS = 0.35;
const CAP_Y = 0.494;
// Where the babies pop up: [degrees from +x toward +z, distance, size]. Around the mushroom, away from Ola (near 11°)
// and inside the plinth's trees and bushes.
export const BABY_SPOTS = [[70, 0.8, 0.5], [135, 0.8, 0.4], [195, 0.85, 0.45], [250, 0.85, 0.36], [310, 0.95, 0.42]];
const CAPS = ['#e0705a', '#e8935a', '#d9654f'];

/** The island mushroom: stem, cap and white dots. The cap is its own group, so a puff can squash it. */
function buildMushroom(capColor = '#e0705a') {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8), mat('#f4ead8')), 0, 0.26, 0));
  const cap = new THREE.Group();
  cap.name = 'Cap';
  cap.position.y = CAP_Y;
  cap.add(new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(capColor)));
  const dot = mat('#fff6e8');
  for (const [x, y, z] of [[0.156, 0.286, 0.195], [-0.195, 0.26, 0.065], [0.026, 0.364, -0.195], [0.26, 0.182, -0.13]]) {
    cap.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.0585, 6, 4), dot), x, y, z));
  }
  g.add(cap);
  return { group: g, cap };
}

const THREADS = [
  [[0, 0], [-0.4, -0.35]], [[-0.4, -0.35], [-0.95, -0.45]], [[-0.4, -0.35], [-0.6, -0.9]], [[-0.95, -0.45], [-1.0, 0]],
  [[-0.6, -0.9], [-1.25, -1.0]], [[0, 0], [0.35, -0.5]], [[0.35, -0.5], [0.95, -0.4]], [[0.35, -0.5], [0.5, -1.05]],
  [[0.95, -0.4], [1.3, 0]], [[0.5, -1.05], [1.15, -1.1]], [[0, 0], [0.02, -0.7]],
];

/** The cut-away: the back half of the mushroom on a cut block, the web of threads under it, and two babies. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'MushroomInside';
  g.add(cutBlock());
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8, 1, false, Math.PI / 2, Math.PI), mat('#f4ead8')), 0, GROUND + 0.26, 0));
  g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, Math.PI, Math.PI, 0, Math.PI / 2), mat('#e0705a')), 0, GROUND + CAP_Y, 0));
  // the cut face: the stem, and the cap's soft inside
  g.add(flat([[-0.169, GROUND], [0.169, GROUND], [0.13, GROUND + CAP_Y], [-0.13, GROUND + CAP_Y]], '#fbf3e4'));
  const arc = Array.from({ length: 13 }, (_, i) => {
    const a = (Math.PI * i) / 12;
    return [Math.cos(a) * 0.416, GROUND + CAP_Y + Math.sin(a) * 0.416];
  });
  g.add(flat(arc, '#f7dccb', 0.006));
  for (const [a, b] of THREADS) g.add(strip(a, b, 0.035, '#fbf5ea'));
  // two babies where the threads reach the grass
  for (const [x, s] of [[-1.0, 0.35], [1.3, 0.45]]) {
    const baby = buildMushroom().group;
    baby.position.set(x, GROUND, -0.2);          // far enough back that its cap stays behind the cut face
    baby.scale.setScalar(s);
    g.add(baby);
  }
  const dots = { count: 3, color: '#bfffe0', size: 0.04, speed: 0.4 };
  const threads = [
    flowDots([[0, 0, 0.02], [-0.4, -0.35, 0.02], [-0.95, -0.45, 0.02], [-1.0, 0, 0.02]], dots),
    flowDots([[0, 0, 0.02], [0.35, -0.5, 0.02], [0.95, -0.4, 0.02], [1.3, 0, 0.02]], dots),
  ];
  for (const flow of threads) flow.group.name = 'ThreadDots';
  const spores = flowDots([[0.2, GROUND + 0.95, 0.1], [0.6, GROUND + 1.3, 0.1], [1.05, GROUND + 1.5, 0.1]], { count: 4, color: '#f4e3c1', size: 0.035, speed: 0.3 });
  for (const flow of [...threads, spores]) g.add(flow.group);
  soften(g);
  return {
    group: g,
    flows: [...threads, spores],
    steps: [new THREE.Vector3(0.6, GROUND + 1.35, 0.1), new THREE.Vector3(-0.5, -0.45, 0.05), new THREE.Vector3(1.3, GROUND + 0.35, -0.1)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time all five babies have popped up (the page awards the sticker the first time)
 * @param reduceMotion babies pop sooner, at full size, and the cap keeps still, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:mushroom';
  const main = buildMushroom();
  model.add(main.group);
  const size = restingSize(model);                  // the big mushroom only: the babies come later
  const babies = BABY_SPOTS.map(([degrees, distance, scale], i) => {
    const baby = buildMushroom(CAPS[i % CAPS.length]).group;
    baby.name = 'Baby';
    const a = THREE.MathUtils.degToRad(degrees);
    baby.position.set(Math.cos(a) * distance, 0, Math.sin(a) * distance);
    baby.rotation.y = rand() * Math.PI * 2;
    baby.scale.setScalar(1e-3);
    baby.visible = false;
    baby.userData = { full: scale, t: null };       // t: seconds since it popped up
    model.add(baby);
    return baby;
  });
  const spores = createBurst({ name: 'Spores', count: 24, colors: ['#f4e3c1', '#e9d2a6', '#fff6e8'], size: 0.035, rise: 1.3, spread: 1.1, gravity: 0.5, seconds: 1.6, rand });
  model.add(spores.mesh);
  soften(model);
  castShadows(model);
  const cut = cutAway();
  const SPORES_FROM = new THREE.Vector3(0, CAP_Y + 0.45, 0);
  const queue = [];        // seconds until each puffed baby pops up, in order
  let popped = 0;
  let squash = null;       // seconds into the cap's squash
  let done = false;
  let rest = 0;            // seconds left of the rest after the last baby popped

  function popNext() {
    const baby = babies[popped];
    popped += 1;
    baby.visible = true;
    baby.userData.t = 0;
    if (popped === BABIES) {
      done = true;
      rest = REST_SECONDS;
      spores.start(SPORES_FROM, { calm: reduceMotion() });
      onDone();
    }
  }
  function startOver() {   // after all five, the next puff starts a new patch
    done = false;
    popped = 0;
    for (const baby of babies) {
      baby.visible = false;
      baby.userData.t = null;
      baby.scale.setScalar(1e-3);
    }
  }

  return {
    model,
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    /** Puff! False while five babies are already on their way. */
    press() {
      if (rest > 0) return false;                  // a quick extra tap right after the cheer does not wipe the patch
      if (done) startOver();
      if (popped + queue.length >= BABIES) return false;
      const calm = reduceMotion();
      queue.push(Math.max(calm ? CALM_POP_DELAY : POP_DELAY, (queue.at(-1) ?? 0) + POP_GAP));
      spores.start(SPORES_FROM, { calm });
      if (calm) {
        squash = null;                             // a squash already running stops, so the cap is not left squashed
        main.cap.scale.set(1, 1, 1);
      } else squash = 0;
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      for (let i = 0; i < queue.length; i++) queue[i] -= dt;
      while (queue.length && queue[0] <= 0) {
        queue.shift();
        popNext();
      }
      const calm = reduceMotion();
      for (const baby of babies) {
        if (baby.userData.t === null) continue;
        baby.userData.t += dt;
        const k = calm ? 1 : Math.min(1, baby.userData.t / POP_SECONDS);
        baby.scale.setScalar(Math.max(1e-3, baby.userData.full * pop(k)));
      }
      if (squash !== null) {
        squash += dt;
        const k = Math.min(1, squash / SQUASH_SECONDS);
        const s = k < 1 ? Math.sin(Math.PI * k) * 0.18 : 0;
        main.cap.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
        if (k >= 1) squash = null;
      }
      spores.update(dt);
      if (cut.group.visible) cut.flows.forEach((flow) => flow.update(time, calm));
    },
  };
}
