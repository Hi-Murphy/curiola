import { describe, it, expect, vi } from 'vitest';
import { createThing, BLOW_RATE, CALM_RATE, TAP, NUDGE, LEAP_SECONDS } from '../../src/things/ocean.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';
import { SEA_Y } from '../../src/island/shape.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const onHint = vi.fn();
  let clock = 0;
  const ocean = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, onHint, now: () => clock, ...opts });
  const tick = (seconds, dt = 0.05) => {
    for (let t = 0; t < seconds; t += dt) {
      clock += dt * 1000;
      ocean.update(dt, clock / 1000);
    }
  };
  return { ocean, onDone, onHint, tick, part: (name) => ocean.model.getObjectByName(name) };
};
/** The highest point of the wavy sea. */
function crest(ocean) {
  const position = ocean.model.getObjectByName('Waves').geometry.attributes.position;
  let top = -Infinity;
  for (let i = 0; i < position.count; i++) top = Math.max(top, position.getY(i));
  return top;
}
const holdUntilDone = (ocean, onDone, tick) => {
  ocean.hold(true);
  for (let t = 0; t < 6 && !onDone.mock.calls.length; t += 0.05) tick(0.05);
};

describe('ocean toy', () => {
  it('is a calm sea with a whale, played by holding, out at sea', () => {
    const { ocean, part, tick } = make();
    expect(ocean.model.name).toBe('Thing:ocean');
    expect(ocean.kind).toBe('hold');
    expect(ocean.meter).toBe(0);
    expect(ocean.size.bottom).toBeLessThan(SEA_Y + 0.05);   // the scene gives it the sea plinth
    tick(0.5);
    expect(part('Whale')).toBeTruthy();
    expect(part('Wind').visible).toBe(false);
    expect(crest(ocean)).toBeLessThan(0.05);
  });

  it('holding blows the wind and the waves grow; letting go, they die down slowly', () => {
    const { ocean, part, tick } = make();
    ocean.hold(true);
    tick(1.5);
    expect(ocean.meter).toBeCloseTo(NUDGE + BLOW_RATE * 1.5, 1);
    expect(part('Wind').visible).toBe(true);
    expect(crest(ocean)).toBeGreaterThan(0.05);
    ocean.hold(false);
    const held = ocean.meter;
    tick(1);
    expect(ocean.meter).toBeCloseTo(held - CALM_RATE, 1);
  });

  it('a click with no hold is a small gust', () => {
    const { ocean } = make();
    expect(ocean.press()).toBe(true);
    expect(ocean.meter).toBeCloseTo(TAP);
  });

  it('big waves make the whale leap, once, with a splash; then the sea calms down', () => {
    const { ocean, onDone, tick, part } = make();
    holdUntilDone(ocean, onDone, tick);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(part('Splash').visible).toBe(true);
    tick(LEAP_SECONDS / 2);
    expect(part('Whale').position.y).toBeGreaterThan(SEA_Y + 0.5);
    ocean.hold(false);
    tick(3);
    expect(ocean.meter).toBeLessThan(1);
    expect(part('Whale').position.y).toBeLessThan(SEA_Y + 0.3);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('three short holds in a row: Ola says to keep holding; a long hold starts the count again', () => {
    const { ocean, onHint, tick } = make();
    for (let i = 0; i < 2; i++) {
      ocean.hold(true);
      tick(0.1);
      ocean.hold(false);
    }
    ocean.hold(true);
    tick(1);
    ocean.hold(false);
    expect(onHint).not.toHaveBeenCalled();
    for (let i = 0; i < 3; i++) {
      ocean.hold(true);
      tick(0.1);
      ocean.hold(false);
    }
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('ignores a click in the short rest after the leap, and a hold begun then starts when the rest is over', () => {
    const { ocean, onDone, tick } = make();
    holdUntilDone(ocean, onDone, tick);
    ocean.hold(false);
    expect(ocean.press()).toBe(false);
    ocean.hold(true);                                    // straight away, in the rest
    tick(REST_SECONDS + 0.1);
    const after = ocean.meter;
    tick(0.1);                                           // short: the waves are still big, and a longer hold would reach the top again
    expect(ocean.meter).toBeGreaterThan(after);          // the hold began once the rest was over
  });

  it('with reduced motion the whale spouts instead of leaping, and no wind streaks fly', () => {
    const { ocean, onDone, tick, part } = make({ reduceMotion: () => true });
    ocean.hold(true);
    tick(0.5);
    expect(part('Wind').visible).toBe(false);
    holdUntilDone(ocean, onDone, tick);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(part('Spout').visible).toBe(true);
    tick(LEAP_SECONDS / 2);
    expect(part('Whale').position.y).toBeLessThan(SEA_Y + 0.3);
  });

  it('has a cut-away: a sunny zone, a twilight zone and the deep dark, top to bottom, darker and darker', () => {
    const { ocean } = make();
    const { group, steps, olaSpot } = ocean.inside;
    expect(group.name).toBe('OceanInside');
    const [sunny, twilight, deep] = steps;
    expect(sunny.y).toBeLessThan(0);
    expect(twilight.y).toBeLessThan(sunny.y);
    expect(deep.y).toBeLessThan(twilight.y);
    const zones = group.children.filter((c) => c.name === 'Zone').map((z) => z.material.color.getHSL({}).l);
    expect(zones).toHaveLength(3);
    expect(zones[1]).toBeLessThan(zones[0]);
    expect(zones[2]).toBeLessThan(zones[1]);
    for (const name of ['Fish', 'Jellyfish', 'Anglerfish']) expect(group.getObjectByName(name), name).toBeTruthy();
    expect(olaSpot.y).toBeGreaterThan(0);                // on a sandy islet above the water
  });

  it('makes the anglerfish’s light pulse in the cut-away, and holds it still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { ocean } = make({ reduceMotion: () => reduce });
      ocean.inside.group.visible = true;
      const lure = ocean.inside.group.getObjectByName('Lure').material;
      ocean.update(0.016, 0);
      const before = lure.emissiveIntensity;
      ocean.update(0.016, 0.5);
      expect(lure.emissiveIntensity !== before).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('ocean')).createThing).toBe('function');
  });
});
