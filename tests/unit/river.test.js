import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createThing, TILTS, MAX_TILT, RIBBON, riverZ } from '../../src/things/river.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS, GROUND } from '../../src/things/parts.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const river = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  return { river, onDone, part: (name) => river.model.getObjectByName(name) };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const shownWater = (river) => river.model.getObjectByName('Water').geometry.drawRange.count;
/** The height of the land's top on the river, in the middle of the land. */
function riverFloor(river) {
  const position = river.model.getObjectByName('Land').geometry.attributes.position;
  let best = Infinity;
  let y = 0;
  for (let i = 0; i < position.count; i++) {
    const d = Math.hypot(position.getX(i), position.getZ(i) - riverZ(0));
    if (position.getY(i) > 0.01 && d < best) {
      best = d;
      y = position.getY(i);
    }
  }
  return y;
}

/** The land's surface height at (x, z), read off the grid's triangles on top, as the eye sees it. */
function surfaceAt(river, x, z) {
  const geometry = river.model.getObjectByName('Land').geometry;
  const position = geometry.attributes.position;
  const { start, count } = geometry.groups[2];       // the top face
  const index = geometry.index;
  const at = (n) => new THREE.Vector3(position.getX(index.getX(n)), position.getY(index.getX(n)), position.getZ(index.getX(n)));
  for (let n = start; n < start + count; n += 3) {
    const [a, b, c] = [at(n), at(n + 1), at(n + 2)];
    const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / det;
    const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / det;
    const w = 1 - u - v;
    if (u >= -1e-9 && v >= -1e-9 && w >= -1e-9) return u * a.y + v * b.y + w * c.y;
  }
  return NaN;
}
/** The water ribbon's height along the river at x (its pieces are straight between its points). */
function waterAt(river, x) {
  const position = river.model.getObjectByName('Water').geometry.attributes.position;
  for (let i = 0; i < RIBBON; i++) {
    const [x0, x1] = [position.getX(i * 2), position.getX(i * 2 + 2)];
    if (x <= x0 + 1e-9 && x >= x1 - 1e-9) return position.getY(i * 2) + ((position.getY(i * 2 + 2) - position.getY(i * 2)) * (x0 - x)) / (x0 - x1);
  }
  return NaN;
}
const carvedRiver = (opts = { reduceMotion: () => true }) => {
  const { river, ...rest } = make(opts);
  river.press();
  river.press();
  river.press();
  for (let t = 0; t < 10 && !rest.onDone.mock.calls.length; t += 0.05) river.update(0.05, t);
  return { river, ...rest };
};

describe('river toy', () => {
  it('is flat land with a spring, a bridge and the sea; no water runs yet', () => {
    const { river, part } = make();
    expect(river.model.name).toBe('Thing:river');
    expect(river.kind ?? 'tap').toBe('tap');
    expect(river.meter).toBe(0);
    for (const name of ['Land', 'Water', 'Spring', 'Bridge', 'Sea']) expect(part(name), name).toBeTruthy();
    run(river, 1);
    expect(part('Tilt').rotation.z).toBe(0);
    expect(shownWater(river)).toBe(0);
  });

  it('tips the land a notch for each Tilt!, three at most; the sea stays put', () => {
    const { river, part } = make();
    expect(river.press()).toBe(true);
    run(river, 2);
    expect(part('Tilt').rotation.z).toBeCloseTo(MAX_TILT / TILTS, 2);
    river.press();
    river.press();
    expect(river.press()).toBe(false);               // as steep as it goes
    run(river, 2);
    expect(part('Tilt').rotation.z).toBeCloseTo(MAX_TILT, 2);
    expect(part('Tilt').getObjectByName('Spring')).toBeTruthy();
    expect(part('Tilt').getObjectByName('Sea')).toBeUndefined();
  });

  it('runs the water downhill from the spring, and carves the valley once it reaches the sea', () => {
    const { river } = make();
    const flat = riverFloor(river);
    river.press();
    run(river, 0.3);
    expect(shownWater(river)).toBeGreaterThan(0);
    expect(shownWater(river)).toBeLessThan(RIBBON * 6);
    expect(river.meter).toBe(0);                     // still on its way to the sea
    run(river, 4);
    expect(shownWater(river)).toBe(RIBBON * 6);
    expect(river.meter).toBeGreaterThan(0);
    expect(riverFloor(river)).toBeLessThan(flat);
  });

  it('carves faster when the land is steeper', () => {
    const gentle = make().river;
    gentle.press();
    const steep = make().river;
    steep.press();
    steep.press();
    steep.press();
    run(gentle, 4);
    run(steep, 4);
    expect(steep.meter).toBeGreaterThan(gentle.meter * 2);
  });

  it('is done when the valley is carved, once, with a splash; then the next Tilt! starts over', () => {
    const { river, onDone, part } = make();
    river.press();
    river.press();
    river.press();
    for (let t = 0; t < 10 && !onDone.mock.calls.length; t += 0.05) river.update(0.05, t);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(river.meter).toBe(1);
    expect(part('Splash').visible).toBe(true);
    expect(river.press()).toBe(false);               // a quick extra tap right after the cheer
    run(river, REST_SECONDS);
    expect(river.press()).toBe(true);
    expect(river.meter).toBe(0);
    run(river, 3);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('keeps the water clear above the carved land along the river bed, where the grid’s triangles stray from the true valley', () => {
    const { river } = carvedRiver();
    let checked = 0;
    for (let x = 0.84; x > -1.09; x -= 0.011) {
      for (const dz of [-0.03, 0, 0.03]) {                // the bed; further out the banks rise above the flat ribbon
        const land = surfaceAt(river, x, riverZ(x) + dz);
        expect(land, `land at ${x}`).not.toBeNaN();
        expect(waterAt(river, x) - land, `clearance at ${x}, ${dz}`).toBeGreaterThanOrEqual(0.01);   // not touching, or it flickers
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(450);
  });

  it('starts the valley below the spring pool, so the pool sits on level land', () => {
    const { river, part } = carvedRiver();
    const x = 0.85;                                  // the pool's middle
    expect(surfaceAt(river, x, riverZ(x))).toBeCloseTo(0.2);
    expect(waterAt(river, x)).toBeCloseTo(0.2 + 0.04);
    const pool = new THREE.Box3().setFromObject(part('Spring').children[0]);
    expect(pool.max.y).toBeCloseTo(waterAt(river, x));   // the water runs on from the pool without a step
  });

  it('keeps the sea below the water at the river’s mouth', () => {
    const { river, part } = carvedRiver();
    expect(new THREE.Box3().setFromObject(part('Sea')).max.y).toBeLessThan(waterAt(river, -1.1));
  });

  it('starts over on flat land: the next Tilt! does not begin from the old steepness', () => {
    const { river, part } = carvedRiver({ reduceMotion: () => false });
    run(river, REST_SECONDS + 0.1);
    expect(part('Tilt').rotation.z).toBeCloseTo(MAX_TILT, 1);   // still tipped when the next Tilt! comes
    river.press();
    river.update(0.016, 0);
    expect(part('Tilt').rotation.z).toBeLessThanOrEqual(MAX_TILT / TILTS + 1e-9);
  });

  it('only rebuilds the water ribbon when the water or the valley changed', () => {
    const { river, part } = make();
    const position = part('Water').geometry.attributes.position;
    river.press();
    river.update(0.1, 0);
    const running = position.version;
    river.update(0.1, 0.1);
    expect(position.version).toBeGreaterThan(running);   // the water is still running
    const done = carvedRiver();
    const settled = done.part('Water').geometry.attributes.position.version;
    run(done.river, 1);
    expect(done.part('Water').geometry.attributes.position.version).toBe(settled);   // nothing moves any more
  });

  it('with reduced motion tips at once and the water is there at once', () => {
    const { river, part } = make({ reduceMotion: () => true });
    river.press();
    river.update(0.016, 0);
    expect(part('Tilt').rotation.z).toBeCloseTo(MAX_TILT / TILTS);
    expect(shownWater(river)).toBe(RIBBON * 6);
  });

  it('has a cut-away from the spring on the hill down to the sea', () => {
    const { group, steps, olaSpot } = make().river.inside;
    expect(group.name).toBe('RiverInside');
    const [spring, flow, sea] = steps;
    expect(spring.y).toBeGreaterThan(flow.y);
    expect(flow.y).toBeGreaterThan(sea.y);
    expect(spring.x).toBeGreaterThan(flow.x);
    expect(flow.x).toBeGreaterThan(sea.x);
    expect(olaSpot.x).toBeLessThan(sea.x);           // on the beach past the sea
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('has a soil end wall on the hill, and a spring pool sunk into the hilltop', () => {
    const { group, steps } = make().river.inside;
    const end = new THREE.Box3().setFromObject(group.getObjectByName('HillEnd'));
    const hill = new THREE.Box3().setFromObject(group.getObjectByName('Hill'));
    expect(end.min.x).toBeGreaterThanOrEqual(hill.max.x - 1e-6);   // covers the hill's right wall
    expect(end.max.y).toBeGreaterThanOrEqual(hill.max.y - 0.15);
    const pool = group.children.find((o) => o.geometry?.type === 'CylinderGeometry' && Math.abs(o.position.x - 1.6) < 1e-6);
    expect(pool.position.y + 0.05).toBeGreaterThan(GROUND + 0.95);   // its top is above the hilltop (x 1.6, 0.95)
    expect(pool.position.y - 0.05).toBeLessThan(GROUND + 0.9);       // its foot is under the slope on both sides
    expect(Math.abs(steps[0].x - pool.position.x)).toBeLessThan(0.1);
  });

  it('runs water dots down the river in the cut-away, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { river } = make({ reduceMotion: () => reduce });
      river.inside.group.visible = true;
      const dot = river.inside.group.getObjectByName('WaterDots').children[0];
      river.update(0.016, 0);
      const x = dot.position.x;
      river.update(0.016, 1);
      expect(dot.position.x !== x).toBe(moves);
    }
  });

  it('fills the gap under the tipped land with a soil wedge, and has none while the land is flat', () => {
    const { river, part } = make({ reduceMotion: () => true });
    river.update(0.016, 0);
    expect(part('Wedge').visible).toBe(false);
    for (let i = 0; i < TILTS; i++) river.press();
    river.update(0.016, 0.016);
    const wedge = part('Wedge');
    expect(wedge.visible).toBe(true);
    river.model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(wedge);
    const land = new THREE.Box3().setFromObject(part('Land'));
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y).toBeGreaterThan(0.95 * 2.2 * Math.sin(MAX_TILT));   // up under the raised end
    expect(box.max.y).toBeLessThan(land.max.y);
    expect(box.max.x).toBeLessThanOrEqual(land.max.x + 1e-6);
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('river')).createThing).toBe('function');
  });
});
