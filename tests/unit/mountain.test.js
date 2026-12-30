import { describe, it, expect, vi } from 'vitest';
import { createThing, HOLD_RATE, NUDGE, TAP, LOW, HINT_TAPS } from '../../src/things/mountain.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';

let clock = 0;                      // milliseconds, moved by run() and by hand: a hold is timed with it

const make = (opts = {}) => {
  clock = 0;
  const onDone = vi.fn();
  const onHint = vi.fn();
  const mountain = createThing({ rand: () => 0.5, reduceMotion: () => false, now: () => clock, onDone, onHint, ...opts });
  const { model } = mountain;
  return {
    mountain, onDone, onHint,
    peaks: model.getObjectByName('Peaks'),
    plates: model.children.filter((c) => c.name === 'Plate'),
    snow: model.getObjectByName('Snow'),
    flakes: model.getObjectByName('Snowfall'),
  };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) { clock += dt * 1000; toy.update(dt, t); } };

describe('mountain toy', () => {
  it('starts as a low hill between two plates of land, with no snow', () => {
    const { mountain, peaks, plates, snow } = make();
    run(mountain, 0.1);
    expect(mountain.model.name).toBe('Thing:mountain');
    expect(mountain.kind).toBe('hold');
    expect(mountain.meter).toBe(0);
    expect(peaks.scale.y).toBeCloseTo(LOW);
    expect(plates).toHaveLength(2);
    expect(Math.abs(plates[0].position.z)).toBeGreaterThan(1.2);
    expect(snow.visible).toBe(false);
    expect(mountain.size.height).toBeCloseTo(1.8, 1);      // its full height, for the stage
  });

  it('rises while Push! is held, and stops when it is let go', () => {
    const { mountain, peaks, plates } = make();
    mountain.hold(true);
    run(mountain, 1.5);
    expect(mountain.meter).toBeCloseTo(NUDGE + HOLD_RATE * 1.5, 1);
    expect(peaks.scale.y).toBeGreaterThan(0.6);
    expect(Math.abs(plates[0].position.z)).toBeLessThan(1.2);
    mountain.hold(false);
    const meter = mountain.meter;
    run(mountain, 1);
    expect(mountain.meter).toBe(meter);
  });

  it('a long enough hold pushes it all the way up: snow, snowflakes and done, once', () => {
    const { mountain, onDone, snow, flakes, peaks } = make();
    mountain.hold(true);
    run(mountain, 3.2);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(mountain.meter).toBe(1);
    expect(flakes.visible).toBe(true);
    run(mountain, 0.5);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(snow.visible).toBe(true);
    expect(peaks.scale.y).toBeGreaterThan(0.95);
  });

  it('a click without a hold gives a small push, so pressing can finish it too', () => {
    const { mountain, onDone } = make();
    mountain.press();
    expect(mountain.meter).toBeCloseTo(TAP);
    for (let i = 1; i < Math.ceil(1 / TAP) - 1; i++) mountain.press();
    expect(onDone).not.toHaveBeenCalled();
    expect(mountain.meter).toBeLessThan(1);
    mountain.press();                           // the last one that is needed
    expect(mountain.meter).toBe(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('ignores a push in the short rest after the snow, and starts over after it', () => {
    const { mountain, onDone } = make();
    for (let i = 0; i < Math.ceil(1 / TAP); i++) mountain.press();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(mountain.press()).toBe(false);
    mountain.hold(true);
    run(mountain, 0.2);
    mountain.hold(false);
    expect(mountain.meter).toBe(1);             // still full: nothing started over
    run(mountain, REST_SECONDS);
    expect(mountain.press()).toBe(true);
    expect(mountain.meter).toBeCloseTo(TAP);
    mountain.hold(true);
    expect(mountain.meter).toBeCloseTo(TAP + NUDGE);
  });

  it('a hold that starts in the rest and is still down when it ends starts over, as a normal hold would', () => {
    const { mountain, onDone } = make();
    for (let i = 0; i < Math.ceil(1 / TAP); i++) mountain.press();     // the snow comes, and the rest begins
    expect(onDone).toHaveBeenCalledTimes(1);
    mountain.hold(true);                         // pressed in the rest
    run(mountain, REST_SECONDS / 2);
    expect(mountain.meter).toBe(1);              // nothing yet
    run(mountain, REST_SECONDS / 2 + 0.1);
    expect(mountain.meter).toBeGreaterThan(NUDGE);
    expect(mountain.meter).toBeLessThan(0.15);   // from flat land: the nudge plus a little hold
    run(mountain, 0.5);
    expect(mountain.meter).toBeGreaterThan(0.2);
    mountain.hold(false);
  });

  it('times a hold that began in the rest from when it really starts, so it can count as a short hold', () => {
    const { mountain, onHint } = make();
    for (let i = 0; i < Math.ceil(1 / TAP); i++) mountain.press();
    mountain.hold(true);
    run(mountain, REST_SECONDS + 0.1);           // the hold starts over just after the rest
    run(mountain, 0.1);
    mountain.hold(false);
    for (let i = 1; i < HINT_TAPS; i++) {
      mountain.hold(true);
      run(mountain, 0.1);
      mountain.hold(false);
    }
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('a hold released in the rest does not start later', () => {
    const { mountain } = make();
    for (let i = 0; i < Math.ceil(1 / TAP); i++) mountain.press();
    mountain.hold(true);
    run(mountain, 0.2);
    mountain.hold(false);
    run(mountain, REST_SECONDS + 0.5);
    expect(mountain.meter).toBe(1);              // still full: nothing started
    expect(mountain.press()).toBe(true);
    expect(mountain.meter).toBeCloseTo(TAP);
  });

  it('a hold kept down through the snow does not start over when the rest ends', () => {
    const { mountain, onDone } = make();
    mountain.hold(true);
    run(mountain, 3.2);
    expect(onDone).toHaveBeenCalledTimes(1);
    run(mountain, REST_SECONDS + 1);
    expect(mountain.meter).toBe(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('after the snow, the next push starts again from flat land', () => {
    const { mountain, peaks } = make();
    mountain.hold(true);
    run(mountain, 3.2);
    mountain.hold(false);
    run(mountain, REST_SECONDS);
    mountain.hold(true);
    expect(mountain.meter).toBeCloseTo(NUDGE);
    mountain.hold(false);
    run(mountain, 1);
    expect(peaks.scale.y).toBeLessThan(0.4);
  });

  it('asks Ola for a hint after a few short taps in a row, not after a real hold', () => {
    const { mountain, onHint } = make();
    const tap = () => {
      mountain.hold(true);
      run(mountain, 0.1);
      mountain.hold(false);
    };
    for (let i = 0; i < HINT_TAPS - 1; i++) tap();
    mountain.hold(true);
    run(mountain, 1);
    mountain.hold(false);
    tap();
    expect(onHint).not.toHaveBeenCalled();     // the long hold started the count again
    for (let i = 0; i < HINT_TAPS - 1; i++) tap();
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('times a hold with the clock, so slow frames do not turn a real hold into a tap', () => {
    const { mountain, onHint } = make();
    for (let i = 0; i < HINT_TAPS + 1; i++) {
      mountain.hold(true);
      clock += 1000;                           // a whole second goes by, but the page only drew one tiny frame
      mountain.update(0.016, 0);
      mountain.hold(false);
    }
    expect(onHint).not.toHaveBeenCalled();
  });

  it('with reduced motion the mountain follows the push at once, and fewer flakes fall', () => {
    const { mountain, peaks, flakes } = make({ reduceMotion: () => true });
    for (let i = 0; i < 4; i++) mountain.press();
    mountain.update(0.016, 0);
    expect(peaks.scale.y).toBeCloseTo(LOW + (1 - LOW) * 4 * TAP);
    for (let i = 0; i < 6; i++) mountain.press();
    expect(flakes.count).toBe(10);
  });

  it('has a cut-away of folded rock layers, with three steps from deep down to the top', () => {
    const { mountain } = make();
    expect(mountain.inside.group.name).toBe('MountainInside');
    expect(mountain.inside.group.getObjectByName('CutBlock')).toBeTruthy();
    const [plates, squeeze, fold] = mountain.inside.steps;
    expect(plates.y).toBeLessThan(0);
    expect(squeeze.y).toBeLessThan(0);
    expect(fold.y).toBeGreaterThan(0.5);
    expect(mountain.inside.olaSpot.z).toBeLessThan(0);
  });

  it('moves the arrows on the cut face, and keeps them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { mountain } = make({ reduceMotion: () => reduce });
      mountain.inside.group.visible = true;
      const arrow = mountain.inside.group.getObjectByName('PushArrow');
      mountain.update(0.016, 0);
      const x = arrow.position.x;
      mountain.update(0.016, 0.5);
      expect(arrow.position.x !== x).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('mountain')).createThing).toBe('function');
  });
});
