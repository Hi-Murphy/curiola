import { describe, it, expect, vi } from 'vitest';
import { createThing, PRESS, ERUPT_SECONDS, CALM_ERUPT_SECONDS, ROCKS, CALM_ROCKS } from '../../src/things/volcano.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const volcano = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  return { volcano, onDone, rocks: volcano.model.getObjectByName('LavaRocks') };
};
const tapsToFill = Math.ceil(1 / PRESS);
const run = (volcano, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) volcano.update(dt, t); };

describe('volcano toy', () => {
  it('is the island volcano with hidden lava rocks', () => {
    const { volcano, rocks } = make();
    expect(volcano.model.name).toBe('Thing:volcano');
    expect(rocks.visible).toBe(false);
    expect(volcano.meter).toBe(0);
  });

  it('fills with fast taps and erupts', () => {
    const { volcano, onDone, rocks } = make();
    for (let i = 0; i < tapsToFill - 1; i++) volcano.press();
    expect(volcano.meter).toBeGreaterThan(0.5);
    expect(onDone).not.toHaveBeenCalled();
    volcano.press();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(rocks.visible).toBe(true);
    expect(rocks.count).toBe(ROCKS);
  });

  it('leaks pressure, so slow taps never erupt', () => {
    const { volcano, onDone } = make();
    for (let i = 0; i < 20; i++) {
      volcano.press();
      run(volcano, 2);
    }
    expect(onDone).not.toHaveBeenCalled();
  });

  it('throws rocks up out of the crater, then they fall and the eruption ends', () => {
    const { volcano, onDone, rocks } = make();
    for (let i = 0; i < tapsToFill; i++) volcano.press();
    expect(volcano.press()).toBe(false);              // taps wait while it erupts
    run(volcano, 0.3);
    rocks.updateMatrixWorld();
    const y = rocks.instanceMatrix.array[13];         // the first rock's matrix: y of its position
    expect(y).toBeGreaterThan(1.7);
    expect(volcano.meter).toBeLessThan(1);            // the meter drains during the eruption
    run(volcano, ERUPT_SECONDS);
    expect(rocks.visible).toBe(false);
    expect(volcano.meter).toBe(0);
    for (let i = 0; i < tapsToFill; i++) volcano.press();
    expect(onDone).toHaveBeenCalledTimes(2);          // it can erupt again
  });

  it('erupts calmer with reduced motion: fewer, slower rocks for a shorter time', () => {
    const { volcano, rocks } = make({ reduceMotion: () => true });
    for (let i = 0; i < tapsToFill; i++) volcano.press();
    expect(rocks.count).toBe(CALM_ROCKS);
    run(volcano, CALM_ERUPT_SECONDS + 0.1);
    expect(rocks.visible).toBe(false);
  });

  it('has a cut-away with three steps from deep down to the top, and a spot for Ola on the block', () => {
    const { volcano } = make();
    expect(volcano.inside.group.name).toBe('VolcanoInside');
    const [magma, pipe, lava] = volcano.inside.steps;
    expect(magma.y).toBeLessThan(0);
    expect(pipe.y).toBeGreaterThan(magma.y);
    expect(lava.y).toBeGreaterThan(1.5);
    expect(volcano.inside.olaSpot.z).toBeLessThan(0);   // on the block, behind the cut
  });

  it('is loaded as its own module', async () => {
    const module = await loadThing('volcano');
    expect(typeof module.createThing).toBe('function');
    expect(await loadThing('castle')).toBeNull();
  });
});
