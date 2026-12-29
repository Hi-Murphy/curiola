import { describe, it, expect, beforeEach } from 'vitest';
import { skyState, mixStates, createSkyBlend, BLEND_SECONDS } from '../../src/island/sky-blend.js';
import { skyLook } from '../../src/island/sky.js';

const DAY = { weather: 'sun', time: 'day' };
const SNOWY_NIGHT = { weather: 'snow', time: 'night' };

describe('skyState', () => {
  it('has the lights and how much snow, rain and night there is', () => {
    const state = skyState(SNOWY_NIGHT);
    const look = skyLook(SNOWY_NIGHT);
    expect(state.hemi).toEqual(look.hemi);
    expect(state.sun).toEqual(look.sun);
    expect([state.snow, state.rain, state.night]).toEqual([1, 0, 1]);
  });
});

describe('mixStates', () => {
  const from = skyState(DAY);
  const to = skyState(SNOWY_NIGHT);

  it('is the start at 0 and the end at 1', () => {
    expect(mixStates(from, to, 0)).toEqual(from);
    expect(mixStates(from, to, 1)).toEqual(to);
  });

  it('mixes numbers, positions and colours in between', () => {
    const half = mixStates(from, to, 0.5);
    expect(half.night).toBe(0.5);
    expect(half.hemi.intensity).toBeCloseTo((from.hemi.intensity + to.hemi.intensity) / 2);
    expect(half.sun.position[0]).toBeCloseTo((from.sun.position[0] + to.sun.position[0]) / 2);
    expect(half.hemi.sky).toMatch(/^#[0-9a-f]{6}$/);
    expect(half.hemi.sky).not.toBe(from.hemi.sky);
    expect(half.hemi.sky).not.toBe(to.hemi.sky);
  });
});

describe('createSkyBlend', () => {
  let clock = 0;
  const now = () => clock;
  beforeEach(() => { clock = 0; });

  it('starts settled on the first sky', () => {
    const blend = createSkyBlend(DAY, { now });
    expect(blend.blending).toBe(false);
    expect(blend.state).toEqual(skyState(DAY));
    expect(blend.step(0.1)).toBe(false);
  });

  it('eases to a new sky over BLEND_SECONDS', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    expect(blend.state.night).toBe(0);
    blend.step(BLEND_SECONDS / 2);
    expect(blend.state.night).toBeCloseTo(0.5);
    expect(blend.blending).toBe(true);
    expect(blend.step(BLEND_SECONDS)).toBe(true);   // the landing frame still reports a change
    expect(blend.state).toEqual(skyState(SNOWY_NIGHT));
    expect(blend.blending).toBe(false);
  });

  it('carries on from wherever it got to when the sky changes again', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    blend.step(BLEND_SECONDS / 2);
    blend.set(DAY);
    expect(blend.state.night).toBeCloseTo(0.5);
    blend.step(BLEND_SECONDS);
    expect(blend.state.night).toBe(0);
  });

  it('jumps when asked', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT, { instant: true });
    expect(blend.state).toEqual(skyState(SNOWY_NIGHT));
    expect(blend.blending).toBe(false);
  });

  it('follows the wall clock when frames are slow', () => {
    clock = 0;
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    clock = BLEND_SECONDS * 1000;
    blend.step(0.016);
    expect(blend.blending).toBe(false);
  });

  it('jumps at once when the blend takes no time', () => {
    const blend = createSkyBlend(DAY, { now, seconds: 0 });
    blend.set(SNOWY_NIGHT);
    expect(blend.blending).toBe(false);
    expect(blend.state).toEqual(skyState(SNOWY_NIGHT));
  });

  it('does nothing when set to the sky it already has', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set({ ...DAY });
    expect(blend.blending).toBe(false);
    expect(blend.step(0.1)).toBe(false);
    blend.set(SNOWY_NIGHT, { instant: true });
    blend.set({ ...SNOWY_NIGHT });
    expect(blend.blending).toBe(false);
  });

  it('keeps heading for the new sky when set to the one it is leaving', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    blend.step(BLEND_SECONDS / 2);
    blend.set(SNOWY_NIGHT);
    expect(blend.state.night).toBeCloseTo(0.5);
    blend.step(BLEND_SECONDS);
    expect(blend.state).toEqual(skyState(SNOWY_NIGHT));
  });

  it('reports no change on the frame after landing', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    expect(blend.step(BLEND_SECONDS)).toBe(true);
    expect(blend.step(0.016)).toBe(false);
  });

  it('lands at once when an instant change comes in the middle of a blend', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    blend.step(BLEND_SECONDS / 2);
    blend.set(DAY, { instant: true });
    expect(blend.blending).toBe(false);
    expect(blend.state).toEqual(skyState(DAY));
    expect(blend.step(0.016)).toBe(false);
  });

  it('survives a missing dt', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    clock = 500;
    blend.step();
    expect(Number.isNaN(blend.state.night)).toBe(false);
    expect(blend.state.night).toBeGreaterThan(0);
  });
});
