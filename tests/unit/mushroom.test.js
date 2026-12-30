import { describe, it, expect, vi } from 'vitest';
import { createThing, BABIES, POP_DELAY, CALM_POP_DELAY, BABY_SPOTS } from '../../src/things/mushroom.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const mushroom = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  const babies = mushroom.model.children.filter((c) => c.name === 'Baby');
  return { mushroom, onDone, babies, spores: mushroom.model.getObjectByName('Spores'), cap: mushroom.model.getObjectByName('Cap') };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const shown = (babies) => babies.filter((b) => b.visible).length;

describe('mushroom toy', () => {
  it('is a big mushroom with five hidden babies, and no meter', () => {
    const { mushroom, babies } = make();
    expect(mushroom.model.name).toBe('Thing:mushroom');
    expect(mushroom.kind ?? 'tap').toBe('tap');
    expect('meter' in mushroom).toBe(false);
    expect(babies).toHaveLength(BABIES);
    expect(shown(babies)).toBe(0);
    expect(mushroom.size.height).toBeCloseTo(0.91, 1);   // the big mushroom only, for the stage
  });

  it('puffs spores and squashes its cap, and a baby pops up a moment later', () => {
    const { mushroom, babies, spores, cap } = make();
    expect(mushroom.press()).toBe(true);
    expect(spores.visible).toBe(true);
    mushroom.update(0.1, 0);
    expect(cap.scale.y).toBeLessThan(1);
    run(mushroom, POP_DELAY - 0.3);
    expect(shown(babies)).toBe(0);
    expect(cap.scale.y).toBe(1);
    run(mushroom, 0.4);
    expect(shown(babies)).toBe(1);
    run(mushroom, 1);
    expect(babies[0].scale.x).toBeCloseTo(BABY_SPOTS[0][2], 2);
  });

  it('pops babies one after another, even for quick puffs', () => {
    const { mushroom, babies } = make();
    mushroom.press();
    mushroom.press();
    run(mushroom, POP_DELAY + 0.05);
    expect(shown(babies)).toBe(1);
    run(mushroom, 0.3);
    expect(shown(babies)).toBe(2);
  });

  it('never puts a baby where Ola stands, and keeps them inside the plinth’s trees', () => {
    const ola = Math.atan2(0.4, 2.0);                  // Ola's spot on the stage, toward the front right
    for (const baby of make().babies) {
      const angle = Math.atan2(baby.position.z, baby.position.x);
      expect(Math.abs(Math.atan2(Math.sin(angle - ola), Math.cos(angle - ola)))).toBeGreaterThan(0.8);
      expect(Math.hypot(baby.position.x, baby.position.z)).toBeLessThan(1.0);
    }
  });

  it('is done when all five have popped, once; then the next puff starts over', () => {
    const { mushroom, onDone, babies } = make();
    for (let i = 0; i < BABIES; i++) mushroom.press();
    expect(mushroom.press()).toBe(false);             // five are on their way already
    run(mushroom, 2);
    expect(shown(babies)).toBe(BABIES);
    expect(onDone).toHaveBeenCalledTimes(1);
    run(mushroom, REST_SECONDS);
    mushroom.press();
    expect(shown(babies)).toBe(0);
    run(mushroom, 1);
    expect(shown(babies)).toBe(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('ignores a puff in the short rest after the last baby, and starts over after it', () => {
    const { mushroom, babies, onDone } = make();
    for (let i = 0; i < BABIES; i++) mushroom.press();
    run(mushroom, 2);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(mushroom.press()).toBe(false);
    expect(shown(babies)).toBe(BABIES);                 // the patch is still there
    run(mushroom, REST_SECONDS);
    expect(mushroom.press()).toBe(true);
    expect(shown(babies)).toBe(0);
  });

  it('a calm puff in the middle of a squash puts the cap back', () => {
    let calm = false;
    const { mushroom, cap } = make({ reduceMotion: () => calm });
    mushroom.press();
    mushroom.update(0.1, 0);
    expect(cap.scale.y).toBeLessThan(1);
    calm = true;
    mushroom.press();
    mushroom.update(0.05, 0.1);
    expect(cap.scale.y).toBe(1);
  });

  it('with reduced motion pops babies sooner at full size, and keeps the cap still', () => {
    const { mushroom, babies, cap } = make({ reduceMotion: () => true });
    mushroom.press();
    run(mushroom, CALM_POP_DELAY + 0.05);
    expect(babies[0].visible).toBe(true);
    expect(babies[0].scale.x).toBeCloseTo(BABY_SPOTS[0][2]);
    expect(cap.scale.y).toBe(1);
  });

  it('has a cut-away: spores up high, threads under the ground, a baby at the grass', () => {
    const { mushroom } = make();
    const { group, steps, olaSpot } = mushroom.inside;
    expect(group.name).toBe('MushroomInside');
    const [spores, threads, popUp] = steps;
    expect(spores.y).toBeGreaterThan(1);
    expect(threads.y).toBeLessThan(0);
    expect(popUp.y).toBeGreaterThan(0);
    expect(popUp.y).toBeLessThan(0.6);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('runs glowing dots along the threads, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { mushroom } = make({ reduceMotion: () => reduce });
      mushroom.inside.group.visible = true;
      const dot = mushroom.inside.group.getObjectByName('ThreadDots').children[0];
      mushroom.update(0.016, 0);
      const x = dot.position.x;
      mushroom.update(0.016, 1);
      expect(dot.position.x !== x).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('mushroom')).createThing).toBe('function');
  });
});
