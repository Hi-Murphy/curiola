import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createThing, STEPS, SEASONS } from '../../src/things/tree.js';
import { softenColor } from '../../src/core/soften.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const onHint = vi.fn();
  const tree = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, onHint, ...opts });
  const get = (name) => tree.model.getObjectByName(name);
  return { tree, onDone, onHint, get };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const pair = (tree, times = 1) => {
  for (let i = 0; i < times; i++) {
    tree.press('main');
    tree.press('second');
  }
};
const leafColor = (get) => get('Crown').children[0].material.color;
const seasonColor = (i) => softenColor(new THREE.Color(SEASONS[i].leaves));

describe('tree toy', () => {
  it('starts as a seedling, played with two buttons', () => {
    const { tree, get } = make();
    expect(tree.model.name).toBe('Thing:tree');
    expect(tree.kind).toBe('two');
    expect(tree.meter).toBe(0);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[0].scale);
    expect(get('Blossoms').visible).toBe(false);
    expect(get('Apples').visible).toBe(false);
    expect(tree.size.height).toBeGreaterThan(1.6);      // the grown tree, for the stage
  });

  it('does not grow on sun alone, and asks Ola for a hint when one gift gets ahead', () => {
    const { tree, onHint, get } = make();
    tree.press('main');
    expect(onHint).not.toHaveBeenCalled();
    tree.press('main');
    expect(onHint).toHaveBeenCalledTimes(1);
    run(tree, 1);
    expect(tree.meter).toBe(0);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[0].scale);
  });

  it('hints only when the gift that is ahead is pressed again, not for the one that is behind', () => {
    const { tree, onHint } = make();
    for (let i = 0; i < 3; i++) tree.press('main');
    expect(onHint).toHaveBeenCalledTimes(2);            // sun 2 ahead, then 3 ahead
    tree.press('second');
    expect(onHint).toHaveBeenCalledTimes(2);            // water is still behind: no hint for it
  });

  it('ignores a gift in the short rest after it is grown, and plants a new seed after it', () => {
    const { tree } = make();
    pair(tree, STEPS);
    expect(tree.press('main')).toBe(false);
    expect(tree.meter).toBe(1);
    run(tree, REST_SECONDS + 0.1);
    expect(tree.press('main')).toBe(true);
    expect(tree.meter).toBe(0);
  });

  it('shares one sphere for all the blossoms and one for all the apples', () => {
    const { get } = make();
    for (const name of ['Blossoms', 'Apples']) {
      const dots = get(name).children;
      expect(new Set(dots.map((d) => d.geometry)).size).toBe(1);
    }
  });

  it('grows one season for each sun and water: spring brings blossoms', () => {
    const { tree, get } = make();
    pair(tree);
    expect(tree.meter).toBe(1 / STEPS);
    run(tree, 2);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[1].scale, 2);
    expect(get('Blossoms').visible).toBe(true);
  });

  it('turns orange in autumn and drops some leaves', () => {
    const { tree, get } = make();
    pair(tree, 3);
    expect(get('FallingLeaves').visible).toBe(true);
    run(tree, 3);
    const want = seasonColor(3);
    const got = leafColor(get);
    for (const channel of ['r', 'g', 'b']) expect(got[channel]).toBeCloseTo(want[channel], 2);
    expect(get('Blossoms').visible).toBe(false);
  });

  it('becomes a big apple tree after four of each: done once, with a sparkle', () => {
    const { tree, onDone, get } = make();
    pair(tree, STEPS);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(tree.meter).toBe(1);
    expect(get('Sparkle').visible).toBe(true);
    run(tree, 2);
    expect(get('Apples').visible).toBe(true);
    expect(get('Tree').scale.x).toBeCloseTo(1, 2);
  });

  it('plants a new seed with the next gift once it is grown', () => {
    const { tree, get } = make();
    pair(tree, STEPS);
    run(tree, 2);
    tree.press('main');
    expect(tree.meter).toBe(0);
    run(tree, 2);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[0].scale, 2);
    expect(get('Apples').visible).toBe(false);
  });

  it('rains a few drops for water, and shines the sun for a moment', () => {
    const { tree, get } = make();
    tree.press('second');
    expect(get('Water').visible).toBe(true);
    tree.press('main');
    tree.update(0.05, 0);
    expect(get('Sun').visible).toBe(true);
    run(tree, 1.2);
    expect(get('Sun').visible).toBe(false);
  });

  it('jumps to each season with reduced motion, with fewer falling leaves', () => {
    const { tree, get } = make({ reduceMotion: () => true });
    pair(tree, 3);
    tree.update(0.016, 0);
    expect(get('Tree').scale.x).toBe(SEASONS[3].scale);
    expect(leafColor(get).equals(seasonColor(3))).toBe(true);
    expect(get('FallingLeaves').count).toBe(5);
  });

  it('has a cut-away with roots, a trunk slice with rings and the leaves, from low to high', () => {
    const { tree } = make();
    const { group, steps, olaSpot } = tree.inside;
    expect(group.name).toBe('TreeInside');
    expect(group.getObjectByName('TreeRings')).toBeTruthy();
    const [roots, trunk, leaves] = steps;
    expect(roots.y).toBeLessThan(0);
    expect(trunk.x).toBeGreaterThan(0.5);               // at the trunk slice, beside the tree
    expect(leaves.y).toBeGreaterThan(trunk.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('runs water dots up from the roots, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { tree } = make({ reduceMotion: () => reduce });
      tree.inside.group.visible = true;
      const dot = tree.inside.group.getObjectByName('WaterDots').children[0];
      tree.update(0.016, 0);
      const y = dot.position.y;
      tree.update(0.016, 1);
      expect(dot.position.y !== y).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('tree')).createThing).toBe('function');
  });
});
