import { describe, it, expect, vi } from 'vitest';
import { createThing, sunPosition, BEHIND, RAIN_SECONDS, SHOW_SECONDS, CALM_SHOW_SECONDS, HINT_SECONDS } from '../../src/things/rainbow.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const onHint = vi.fn();
  const rainbow = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, onHint, ...opts });
  const get = (name) => rainbow.model.getObjectByName(name);
  const opacity = () => get('RainbowBands').children[0].material.opacity;
  return { rainbow, onDone, onHint, get, opacity };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };

describe('rainbow toy', () => {
  it('starts with a cloud, the sun in front of you, and no rain or rainbow', () => {
    const { rainbow, get, opacity } = make();
    rainbow.update(0.016, 0);
    expect(rainbow.model.name).toBe('Thing:rainbow');
    expect(rainbow.kind).toBe('slide');
    expect('meter' in rainbow).toBe(false);
    expect(get('RainCloud')).toBeTruthy();
    expect(get('Rain').visible).toBe(false);
    expect(get('RainbowBands').visible).toBe(false);
    expect(opacity()).toBe(0);
    expect(get('Sun').position.z).toBeLessThan(0);
    expect(rainbow.size.radius).toBeCloseTo(1.26, 1);    // the rainbow alone, for the stage
  });

  it('moves the sun from far past the rain, in front of you, to high up behind you', () => {
    expect(sunPosition(0).z).toBeCloseTo(-1.2);        // past the rainbow
    expect(sunPosition(0).x).toBeGreaterThan(1.26 + 0.39);   // off past the rainbow's end, so it never covers it
    expect(sunPosition(1).z).toBeCloseTo(2.3);         // on your side of the rainbow
    expect(sunPosition(1).x).toBeCloseTo(0);           // facing its middle
    expect(sunPosition(1).y).toBeGreaterThan(1.26);    // higher than the top of the rainbow
    expect(sunPosition(1).y).toBeCloseTo(2.0);         // but low enough to stay in view
    expect(sunPosition(BEHIND).z).toBeGreaterThan(0);  // by the time it counts as behind you, it is on your side
    for (let v = 0; v < 1; v += 0.1) {
      expect(sunPosition(v + 0.1).y).toBeGreaterThan(sunPosition(v).y);   // it climbs all the way
      expect(sunPosition(v + 0.1).z).toBeGreaterThan(sunPosition(v).z);   // and comes toward you all the way
    }
  });

  it('makes no rainbow from rain alone, and Ola hints once', () => {
    const { rainbow, get, onHint, opacity } = make();
    rainbow.press();
    run(rainbow, HINT_SECONDS + 0.5);
    expect(get('Rain').visible).toBe(true);
    expect(opacity()).toBe(0);
    expect(onHint).toHaveBeenCalledTimes(1);
    run(rainbow, HINT_SECONDS + 0.5);
    expect(onHint).toHaveBeenCalledTimes(1);           // not again until the child does something
  });

  it('after the child acts, the next hint waits a full HINT_SECONDS, once', () => {
    const { rainbow, onHint } = make();
    rainbow.press();
    run(rainbow, HINT_SECONDS + 0.5);
    expect(onHint).toHaveBeenCalledTimes(1);
    rainbow.slide(0.1);                                 // a small nudge, still the wrong way
    run(rainbow, HINT_SECONDS - 0.5);
    expect(onHint).toHaveBeenCalledTimes(1);           // not straight away
    run(rainbow, 1);
    expect(onHint).toHaveBeenCalledTimes(2);
    run(rainbow, HINT_SECONDS + 0.5);
    expect(onHint).toHaveBeenCalledTimes(2);
  });

  it('does not hint after a success when the rain stops with the sun behind you', () => {
    const { rainbow, onDone, onHint } = make();
    rainbow.press();
    rainbow.slide(1);
    run(rainbow, RAIN_SECONDS + HINT_SECONDS + 1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onHint).not.toHaveBeenCalled();
  });

  it('shows the rainbow with the slider at "Behind you" (0.75) at 60 fps, with no hint', () => {
    const { rainbow, onDone, onHint } = make();
    rainbow.press();
    rainbow.slide(0.75);
    run(rainbow, 4, 1 / 60);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(onHint).not.toHaveBeenCalled();
  });

  it('makes no rainbow from the sun behind you with no rain, and Ola hints', () => {
    const { rainbow, onHint, opacity } = make();
    rainbow.slide(1);
    run(rainbow, HINT_SECONDS + 0.5);
    expect(opacity()).toBe(0);
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('fades the rainbow in with rain and the sun behind you, then it is done, once', () => {
    const { rainbow, onDone, opacity, get } = make();
    rainbow.press();
    rainbow.slide(1);
    run(rainbow, SHOW_SECONDS / 2);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(1);
    expect(onDone).not.toHaveBeenCalled();
    run(rainbow, SHOW_SECONDS);
    expect(opacity()).toBe(1);
    expect(get('RainbowBands').visible).toBe(true);
    run(rainbow, 2);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('fades when the sun goes back in front or the rain stops; it can come back', () => {
    const { rainbow, onDone, opacity } = make();
    rainbow.press();
    rainbow.slide(1);
    run(rainbow, 2);
    rainbow.slide(0);
    run(rainbow, 2);
    expect(opacity()).toBe(0);
    rainbow.slide(1);
    run(rainbow, 2);
    expect(onDone).toHaveBeenCalledTimes(2);
    run(rainbow, RAIN_SECONDS);
    expect(opacity()).toBe(0);
  });

  it('a press right after the rainbow comes out is never blocked; the rain just gets longer', () => {
    const { rainbow, onDone, opacity } = make();
    rainbow.press();
    run(rainbow, RAIN_SECONDS - 1.7, 1 / 60);           // nearly out of rain, the sun still in front
    rainbow.slide(1);
    let t = 0;
    while (!onDone.mock.calls.length && t++ < 600) rainbow.update(1 / 60, t / 60);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(rainbow.press()).toBe(true);
    run(rainbow, RAIN_SECONDS + SHOW_SECONDS + 0.5, 1 / 60);   // the longer rain stops and the rainbow goes
    expect(opacity()).toBe(0);
    run(rainbow, 0.5, 1 / 60);                          // the rain has run out
    expect(rainbow.press()).toBe(true);
  });

  it('does not count the hint timer while Look inside hides the play model', () => {
    const { rainbow, onHint } = make();
    rainbow.press();
    rainbow.model.visible = false;                      // Look inside is open
    run(rainbow, HINT_SECONDS * 2);
    expect(onHint).not.toHaveBeenCalled();
    rainbow.model.visible = true;
    rainbow.press();                                    // fresh rain, so it is still raining for the whole wait
    run(rainbow, HINT_SECONDS - 0.5);
    expect(onHint).not.toHaveBeenCalled();              // the wait starts again from nothing
    run(rainbow, 1);
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('with reduced motion the sun jumps and the rainbow shows quickly', () => {
    const { rainbow, onDone, get } = make({ reduceMotion: () => true });
    rainbow.press();
    rainbow.slide(1);
    rainbow.update(0.016, 0);
    expect(get('Sun').position.z).toBeCloseTo(sunPosition(1).z);
    run(rainbow, CALM_SHOW_SECONDS + 0.1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('has a cut-away: white light into a raindrop, and colours out, from high to low', () => {
    const { rainbow } = make();
    const { group, steps, olaSpot } = rainbow.inside;
    expect(group.name).toBe('RainbowInside');
    expect(group.getObjectByName('Raindrop')).toBeTruthy();
    const [white, into, out] = steps;
    expect(white.x).toBeGreaterThan(into.x);         // the light comes in from the right, away from Ola
    expect(white.y).toBeGreaterThan(into.y);
    expect(out.y).toBeLessThan(into.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('runs light dots through the drop, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { rainbow } = make({ reduceMotion: () => reduce });
      rainbow.inside.group.visible = true;
      const dot = rainbow.inside.group.getObjectByName('LightDots').children[0];
      rainbow.update(0.016, 0);
      const x = dot.position.x;
      rainbow.update(0.016, 1);
      expect(dot.position.x !== x).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('rainbow')).createThing).toBe('function');
  });
});
