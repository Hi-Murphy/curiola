import { describe, it, expect, vi } from 'vitest';
import { createThing, TILTS, MAX_TILT, RIBBON, riverZ } from '../../src/things/river.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';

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

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('river')).createThing).toBe('function');
  });
});
