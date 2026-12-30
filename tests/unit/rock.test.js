import { describe, it, expect, vi } from 'vitest';
import { createThing, STAGES, STEP_SECONDS, CALM_SECONDS } from '../../src/things/rock.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS, GROUND } from '../../src/things/parts.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const rock = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  const part = (name) => rock.model.getObjectByName(name);
  return { rock, onDone, part };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const lightness = (material) => material.color.getHSL({}).l;

describe('rock toy', () => {
  it('is a boulder whose button starts at Break, with no meter', () => {
    const { rock, part } = make();
    expect(rock.model.name).toBe('Thing:rock');
    expect(rock.kind ?? 'tap').toBe('tap');
    expect('meter' in rock).toBe(false);
    expect(STAGES).toEqual(['break', 'press', 'heat']);
    expect(rock.stage).toBe(0);
    expect(part('Boulder').visible).toBe(true);
    for (const name of ['Sand', 'LayerRock', 'Melt', 'PressStone']) expect(part(name).visible, name).toBe(false);
    expect(rock.size.height).toBeGreaterThan(0.7);    // the boulder only: the press stone comes and goes
  });

  it('Break cracks the rock into pebbles and a pile of sand, then the button says Press', () => {
    const { rock, part } = make();
    expect(rock.press()).toBe(true);
    run(rock, 0.4);
    expect(part('Boulder').visible).toBe(false);
    expect(part('Pebbles').visible).toBe(true);
    expect(rock.stage).toBe(0);                       // still playing
    expect(rock.press()).toBe(false);                 // one step at a time
    run(rock, STEP_SECONDS.break);
    expect(part('Sand').visible).toBe(true);
    expect(rock.stage).toBe(1);
  });

  it('Press brings the stone down and turns the sand into layers, then the button says Heat', () => {
    const { rock, part } = make();
    rock.press();
    run(rock, 1.5);
    rock.press();
    run(rock, 0.3);
    expect(part('PressStone').visible).toBe(true);
    run(rock, STEP_SECONDS.press);
    expect(part('Sand').visible).toBe(false);
    expect(part('LayerRock').visible).toBe(true);
    expect(part('PressStone').visible).toBe(false);
    expect(rock.stage).toBe(2);
  });

  it('Heat makes the layers glow and melt, and they cool into a darker rock: done, once, with sparks', () => {
    const { rock, part, onDone } = make();
    const startLight = lightness(part('Boulder').children[0].material);
    rock.press();
    run(rock, 1.5);
    rock.press();
    run(rock, 1.6);
    rock.press();
    run(rock, 0.3);
    expect(part('LayerRock').children[0].material.emissiveIntensity).toBeGreaterThan(0);
    run(rock, 0.6);
    expect(part('Melt').visible).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
    run(rock, STEP_SECONDS.heat);
    expect(part('Melt').visible).toBe(false);
    expect(part('Boulder').visible).toBe(true);
    expect(lightness(part('Boulder').children[0].material)).toBeLessThan(startLight);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(rock.stage).toBe(0);                       // round again: Break
  });

  it('shows sparks when it is done, rests a moment, then goes round again', () => {
    const { rock, part, onDone } = make();
    for (const name of STAGES) {
      rock.press();
      for (let t = 0; t < STEP_SECONDS[name] + 0.1 && !onDone.mock.calls.length; t += 0.05) rock.update(0.05, t);
      if (name !== 'heat') run(rock, 0.3);
    }
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(part('Sparks').visible).toBe(true);
    expect(rock.press()).toBe(false);                 // a quick extra tap right after the cheer
    run(rock, REST_SECONDS);
    expect(rock.press()).toBe(true);                  // Break, again
    run(rock, 1.5);
    expect(part('Sand').visible).toBe(true);
  });

  it('with reduced motion each step is a quick swap, and the stone never shows', () => {
    const { rock, part, onDone } = make({ reduceMotion: () => true });
    let stoneSeen = false;
    for (let i = 0; i < STAGES.length; i++) {
      rock.press();
      for (let t = 0; t < CALM_SECONDS + 0.05; t += 0.05) {
        rock.update(0.05, t);
        stoneSeen ||= part('PressStone').visible;
      }
    }
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(stoneSeen).toBe(false);
    expect(part('Boulder').visible).toBe(true);
  });

  it('keeps the way it started a step, even if reduced motion flips mid-step', () => {
    let calm = false;
    const { rock, part, onDone } = make({ reduceMotion: () => calm });
    for (const name of ['break', 'press']) {
      rock.press();
      run(rock, STEP_SECONDS[name] + 0.1);
    }
    rock.press();
    run(rock, 1.2);                                   // deep in Heat, melting
    expect(part('Melt').visible).toBe(true);
    calm = true;
    run(rock, STEP_SECONDS.heat);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(part('Boulder').visible).toBe(true);
    expect(part('Melt').visible).toBe(false);
    expect(part('LayerRock').visible).toBe(false);
  });

  it('leaves each step clean even when one huge frame plays it all', () => {
    const { rock, part, onDone } = make();
    rock.press();
    rock.update(5, 0);
    expect(part('Sand').visible).toBe(true);
    expect(part('Sand').scale.x).toBeCloseTo(1);
    expect(part('Boulder').visible).toBe(false);
    rock.press();
    rock.update(5, 0);
    expect(part('LayerRock').visible).toBe(true);
    expect(part('Sand').visible).toBe(false);
    expect(part('PressStone').visible).toBe(false);
    rock.press();
    rock.update(5, 0);
    expect(part('Boulder').visible).toBe(true);
    expect(part('Boulder').scale.x).toBeCloseTo(1);
    expect(part('Melt').visible).toBe(false);
    expect(part('LayerRock').visible).toBe(false);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('has a cut-away: layers and a fossil in the boulder, and a changing zone deep down', () => {
    const { rock } = make();
    const { group, steps, olaSpot } = rock.inside;
    expect(group.name).toBe('RockInside');
    expect(group.getObjectByName('Fossil')).toBeTruthy();
    const [layers, fossil, change] = steps;
    expect(layers.y).toBeGreaterThan(GROUND);
    expect(fossil.y).toBeGreaterThan(GROUND);
    expect(change.y).toBeLessThan(-0.5);
    expect(olaSpot.z).toBeLessThan(0);
    expect(olaSpot.x).toBeLessThan(-1);
  });

  it('makes the deep zone glow gently, and holds it still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { rock } = make({ reduceMotion: () => reduce });
      rock.inside.group.visible = true;
      const glow = rock.inside.group.getObjectByName('Change').material;
      rock.update(0.016, 0);
      const before = glow.emissiveIntensity;
      rock.update(0.016, 0.5);
      expect(glow.emissiveIntensity !== before).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('rock')).createThing).toBe('function');
  });
});
