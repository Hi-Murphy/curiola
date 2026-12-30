// The Mountain (spec §9): hold Push! and two plates of land squeeze together; the mountain rises and snow appears.
// Look inside: the rock layers under it fold up, like a rug pushed against a wall.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften } from '../core/soften.js';
import { mat, put, cutBlock, flat, createBurst, approach, castShadows, GROUND, OLA_ON_BLOCK, REST_SECONDS } from './parts.js';

export const HOLD_RATE = 0.36;      // push per second while held: about 3 s from a hill to a snowy peak
export const NUDGE = 0.04;          // push from each new hold
export const TAP = 0.12;            // push from a click with no hold (a screen reader's press)
export const SHORT_HOLD = 0.4;      // seconds: a hold shorter than this counts as a tap
export const HINT_TAPS = 3;         // short holds in a row before Ola says to keep holding
export const LOW = 0.25;            // the mountain's height before any push, as a share of its full height
export const SNOW_AT = 0.85;        // the snow cap grows in from here to the top
const PLATE_FROM = 1.25;            // plate middles (|z|) before and after the squeeze
const PLATE_TO = 0.95;
const PEAK_Y = 1.8;
const FULL = 1 - 1e-9;

/** The island's two peaks, and the snow cap (its own mesh, so it can appear at the end). */
function peaks() {
  const g = new THREE.Group();
  g.name = 'Peaks';
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.99, PEAK_Y, 6), mat('#8593a3')), 0, PEAK_Y / 2, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.17, 6), mat('#7a8899')), 0.72, 0.585, 0.27));
  const snow = put(new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.68, 6), mat('#f6f3ee')), 0, 1.48, 0);
  snow.name = 'Snow';
  g.add(snow);
  return { group: g, snow };
}

/** A plate of land, soil with grass on top and an arrow pointing at the mountain. `side` is +1 (front) or −1 (back). */
function plate(side) {
  const g = new THREE.Group();
  g.name = 'Plate';
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.6), mat('#b8865f')), 0, 0.05, 0));
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.6), mat('#9fd486')), 0, 0.12, 0));
  const arrow = put(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 3), mat('#fff3cf')), 0, 0.17, 0);
  arrow.rotation.x = (-side * Math.PI) / 2;     // lying flat, its tip toward the middle
  g.add(arrow);
  g.position.z = side * PLATE_FROM;
  return g;
}

/** A band of the cut mountain between heights a and b above the ground, following its slope. */
function slopeBand(a, b, color) {
  const half = (y) => 0.99 * (1 - y / PEAK_Y);
  return flat([[-half(a), GROUND + a], [half(a), GROUND + a], [half(b), GROUND + b], [-half(b), GROUND + b]], color);
}

// Under the ground the layers arch up in the middle, where the plates pushed them: 1 in the middle, 0 at the block's ends.
const arch = (x) => 0.5 * (1 + Math.cos((Math.PI * x) / 2.1));
const layerTop = (j, x) => -0.25 - 0.27 * j + 0.24 * arch(x);

/** Rock layer j under the ground, between curves j and j + 1, across the whole block. */
function foldedLayer(j, color) {
  const xs = Array.from({ length: 25 }, (_, i) => -2.1 + (4.2 * i) / 24);
  const top = xs.map((x) => [x, layerTop(j, x)]);
  const bottom = xs.map((x) => [x, layerTop(j + 1, x)]).reverse();
  return flat([...top, ...bottom], color);
}

/** The cut-away: the back half of the mountain on a cut block; the cut face shows folded layers and arrows pushing in. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'MountainInside';
  g.add(cutBlock());
  const back = (r, h, color, y) => put(new THREE.Mesh(new THREE.ConeGeometry(r, h, 3, 1, false, Math.PI / 2, Math.PI), mat(color)), 0, GROUND + y, 0);
  g.add(back(0.99, PEAK_Y, '#8593a3', PEAK_Y / 2), back(0.38, 0.68, '#f6f3ee', 1.48));
  [[0, 0.45, '#a8755d'], [0.45, 0.9, '#c9a58e'], [0.9, 1.25, '#8f6a55'], [1.25, PEAK_Y - 0.01, '#f6f3ee']]
    .forEach(([a, b, color]) => g.add(slopeBand(a, b, color)));
  ['#a8755d', '#c9a58e', '#8f6a55', '#d4b48c'].forEach((color, j) => g.add(foldedLayer(j, color)));
  const arrows = [-1, 1].map((side) => {
    const arrow = put(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 3), mat('#fff3cf')), side * 1.85, -0.32, 0.03);
    arrow.name = 'PushArrow';
    arrow.rotation.z = (side * Math.PI) / 2;     // its tip toward the middle
    g.add(arrow);
    return arrow;
  });
  soften(g);
  return {
    group: g,
    arrows,
    steps: [new THREE.Vector3(-1.3, -1.32, 0.05), new THREE.Vector3(0, -0.55, 0.05), new THREE.Vector3(0.4, GROUND + 0.6, 0.05)],   // Plates below the left arrow, Fold up on the right slope, clear of Ola's bubble
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time the mountain reaches the top (the page awards the sticker the first time)
 * @param onHint called when the child taps Push! instead of holding it
 * @param now a clock in milliseconds: a hold is timed with it, not with frame time, so slow frames can't turn a hold into a tap
 * @param reduceMotion the mountain follows the push at once, and fewer flakes fall, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, now = () => performance.now(), onDone = () => {}, onHint = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:mountain';
  const mountain = peaks();
  model.add(mountain.group);
  const size = restingSize(model);              // its full height, before the plates and the squeeze
  const plates = [plate(1), plate(-1)];
  model.add(...plates);
  const snowfall = createBurst({ name: 'Snowfall', count: 30, colors: ['#ffffff', '#eef4ff'], size: 0.04, rise: 0.25, spread: 0.7, gravity: 0.5, seconds: 2, rand });
  model.add(snowfall.mesh);
  soften(model);
  castShadows(model);
  const cut = cutAway();
  let push = 0;           // 0..1: how far the child has pushed
  let shown = 0;          // what the mountain shows; it follows push
  let holding = false;
  let heldFrom = 0;       // the clock when the current hold started
  let waiting = false;    // a hold began during the rest: it starts when the rest is over, if still down
  let shortHolds = 0;
  let done = false;
  let rest = 0;           // seconds left of the rest after the snow came

  function finish() {
    done = true;
    rest = REST_SECONDS;
    snowfall.start(new THREE.Vector3(0, PEAK_Y + 0.1, 0), { calm: reduceMotion() });
    onDone();
  }
  function add(amount) {
    if (done) return;
    push = Math.min(1, push + amount);
    if (push >= FULL) finish();
  }
  function startOver() {            // after the snow, the next push starts from flat land
    done = false;
    push = 0;
  }
  function startHold() {
    holding = true;
    heldFrom = now();
    if (done) startOver();
    add(NUDGE);
  }
  function pose() {
    const k = shown;
    mountain.group.scale.set(0.8 + 0.2 * k, LOW + (1 - LOW) * k, 0.8 + 0.2 * k);
    const z = PLATE_FROM - (PLATE_FROM - PLATE_TO) * k;
    plates[0].position.z = z;
    plates[1].position.z = -z;
    const snow = Math.min(1, Math.max(0, (k - SNOW_AT) / (1 - SNOW_AT)));
    mountain.snow.visible = snow > 0;
    mountain.snow.scale.setScalar(Math.max(snow, 1e-3));
  }
  pose();

  return {
    model,
    kind: 'hold',
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return push; },
    hold(on) {
      if (!on) waiting = false;
      if (on && !holding) {
        if (rest > 0) waiting = true;     // a quick extra push right after the snow does not start over, but a hold kept down does, once the rest is over
        else startHold();
      } else if (!on && holding) {
        holding = false;
        shortHolds = now() - heldFrom < SHORT_HOLD * 1000 && !done ? shortHolds + 1 : 0;
        if (shortHolds >= HINT_TAPS) {
          shortHolds = 0;
          onHint();
        }
      }
    },
    press() {
      if (rest > 0) return false;
      if (done) startOver();
      add(TAP);
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      if (waiting && rest <= 0) {
        waiting = false;
        startHold();
      }
      if (holding) {
        add(HOLD_RATE * dt);
      }
      shown = reduceMotion() ? push : approach(shown, push, dt, 10);
      pose();
      snowfall.update(dt);
      if (cut.group.visible) {
        const k = reduceMotion() ? 0.5 : (time * 0.8) % 1;
        cut.arrows.forEach((arrow, i) => {
          arrow.position.x = (i === 0 ? -1 : 1) * (1.85 - 0.35 * k);
        });
      }
    },
  };
}
