import { describe, it, expect, vi } from 'vitest';
import { createThing, STEPS, RAIN_SECONDS, RAIN_DELAY, CALM_RAIN_DELAY } from '../../src/things/cloud.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const cloud = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  return { cloud, onDone, part: (name) => cloud.model.getObjectByName(name) };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const greyness = (cloud) => 1 - cloud.model.getObjectByName('Cloud').children[0].material.color.getHSL({}).l;
const puffAll = (cloud) => { for (let i = 0; i < STEPS; i++) { cloud.press(); run(cloud, 0.2); } };

describe('cloud toy', () => {
  it('is a small white cloud over a pond, with a Raindrops meter', () => {
    const { cloud, part } = make();
    expect(cloud.model.name).toBe('Thing:cloud');
    expect(cloud.kind ?? 'tap').toBe('tap');
    expect(cloud.meter).toBe(0);
    for (const name of ['Cloud', 'Pond', 'Sun']) expect(part(name), name).toBeTruthy();
    expect(part('Rain').visible).toBe(false);
    expect(cloud.size.height).toBeGreaterThan(2.4);  // the cloud at its biggest, for the stage
    run(cloud, 0.1);
    expect(part('Cloud').scale.x).toBeLessThan(0.7);
  });

  it('each Puff! sends vapour up, and the cloud grows bigger and greyer', () => {
    const { cloud, part } = make();
    const grey = greyness(cloud);
    expect(cloud.press()).toBe(true);
    expect(part('Vapour').visible).toBe(true);
    expect(cloud.meter).toBeCloseTo(1 / STEPS);
    const before = part('Cloud').scale.x;
    cloud.press();
    cloud.press();
    run(cloud, 2);
    expect(part('Cloud').scale.x).toBeGreaterThan(before);
    expect(greyness(cloud)).toBeGreaterThan(grey);
  });

  it('rains once the sixth puff has risen: done, once; the pond fills, and presses wait while it rains', () => {
    const { cloud, part, onDone } = make();
    puffAll(cloud);
    expect(onDone).not.toHaveBeenCalled();
    run(cloud, RAIN_DELAY);
    expect(part('Rain').visible).toBe(true);
    expect(part('Splash').visible).toBe(true);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(cloud.press()).toBe(false);
    run(cloud, RAIN_SECONDS + 0.1);
    expect(part('Rain').visible).toBe(false);
    expect(part('Pond').scale.x).toBeGreaterThan(1.2);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('is light and small again after the rain, and the next Puff! starts over', () => {
    const { cloud, part } = make();
    puffAll(cloud);
    run(cloud, RAIN_DELAY + 0.2);
    const heavy = greyness(cloud);
    run(cloud, RAIN_SECONDS + 2);
    expect(greyness(cloud)).toBeLessThan(heavy);
    expect(cloud.press()).toBe(true);
    expect(cloud.meter).toBeCloseTo(1 / STEPS);
  });

  it('the first Puff! after the rain does not shrink the cloud, and the pond eases back to size', () => {
    const { cloud, part } = make();
    puffAll(cloud);
    run(cloud, RAIN_DELAY + RAIN_SECONDS + 0.5);
    expect(part('Pond').scale.x).toBeGreaterThan(1.05);
    run(cloud, 6);
    expect(part('Pond').scale.x).toBeCloseTo(1, 1);
    const before = part('Cloud').scale.x;
    expect(cloud.press()).toBe(true);
    expect(part('Pond').scale.x).toBeCloseTo(1, 1);   // no snap on the press
    run(cloud, 2);
    expect(part('Cloud').scale.x).toBeGreaterThanOrEqual(before);
  });

  it('the meter is full while it rains and empty after, until the next Puff!', () => {
    const { cloud } = make();
    puffAll(cloud);
    expect(cloud.meter).toBe(1);
    run(cloud, RAIN_DELAY + 0.2);
    expect(cloud.meter).toBe(1);
    run(cloud, RAIN_SECONDS + 0.1);
    expect(cloud.meter).toBe(0);
    cloud.press();
    expect(cloud.meter).toBeCloseTo(1 / STEPS);
  });

  it('presses wait in the moment between the sixth puff and the rain', () => {
    const { cloud } = make();
    puffAll(cloud);
    run(cloud, RAIN_DELAY / 3);
    expect(cloud.press()).toBe(false);
    expect(cloud.meter).toBe(1);
  });

  it('with reduced motion the cloud jumps to its size and the rain comes sooner', () => {
    const { cloud, part, onDone } = make({ reduceMotion: () => true });
    cloud.press();
    cloud.update(0.016, 0);
    const one = part('Cloud').scale.x;
    cloud.press();
    cloud.update(0.016, 0.016);
    expect(part('Cloud').scale.x).toBeGreaterThan(one);
    for (let i = 2; i < STEPS; i++) cloud.press();
    run(cloud, CALM_RAIN_DELAY + 0.05);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('has a cut-away: vapour from a pond, a cloud full of droplets, raindrops below it', () => {
    const { cloud } = make();
    const { group, steps, olaSpot } = cloud.inside;
    expect(group.name).toBe('CloudInside');
    expect(group.getObjectByName('Droplets').count).toBe(40);
    const [vapour, droplets, raindrops] = steps;
    expect(vapour.x).toBeGreaterThan(1);
    expect(droplets.y).toBeGreaterThan(vapour.y);
    expect(droplets.y).toBeGreaterThan(raindrops.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('moves the vapour and rain dots in the cut-away, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { cloud } = make({ reduceMotion: () => reduce });
      cloud.inside.group.visible = true;
      const dot = cloud.inside.group.getObjectByName('VapourDots').children[0];
      cloud.update(0.016, 0);
      const y = dot.position.y;
      cloud.update(0.016, 1);
      expect(dot.position.y !== y).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('cloud')).createThing).toBe('function');
  });
});
