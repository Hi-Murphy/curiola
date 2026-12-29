import { describe, it, expect, vi, afterEach } from 'vitest';
import { createTrip, easeInOut, easeOut, span, MAX_TRIP_SECONDS } from '../../src/core/trip.js';
import { seeded } from '../../src/core/random.js';

afterEach(() => vi.useRealTimers());

describe('easing', () => {
  it('starts at 0, ends at 1 and is half way in the middle', () => {
    for (const ease of [easeInOut, easeOut]) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
    }
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
  });

  it('span() maps a window of t to 0..1', () => {
    expect(span(0.1, 0.2, 0.6)).toBe(0);
    expect(span(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
    expect(span(0.9, 0.2, 0.6)).toBe(1);
  });
});

describe('createTrip', () => {
  it('reports progress as frames advance and resolves at the end', async () => {
    const seen = [];
    const trip = createTrip({ duration: 2, onUpdate: (t) => seen.push(t) });
    trip.advance(0.5);
    trip.advance(0.5);
    expect(trip.t).toBeCloseTo(0.5);
    trip.advance(1.5);
    await trip.done;
    expect(trip.finished).toBe(true);
    expect(seen).toEqual([0, 0.25, 0.5, 1]);
  });

  it('is never longer than 3 seconds', () => {
    const trip = createTrip({ duration: 10 });
    trip.advance(MAX_TRIP_SECONDS);
    expect(trip.finished).toBe(true);
  });

  it('skip() jumps to the end once', async () => {
    const onUpdate = vi.fn();
    const trip = createTrip({ duration: 2, onUpdate });
    trip.skip();
    trip.skip();
    trip.advance(1);
    await trip.done;
    expect(onUpdate.mock.calls.map(([t]) => t)).toEqual([0, 1]);
  });

  it('still resolves when the last update throws', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const trip = createTrip({ duration: 2, onUpdate: (t) => { if (t === 1) throw new Error('boom'); } });
    trip.skip();
    await expect(trip.done).resolves.toBeUndefined();
    expect(trip.finished).toBe(true);
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it('a zero-length trip reports t without NaN', async () => {
    const seen = [];
    const trip = createTrip({ duration: 0, onUpdate: (t) => seen.push(t) });
    expect(trip.t).toBe(0);
    trip.advance(0.016);
    await trip.done;
    expect(trip.t).toBe(1);
    expect(seen).toEqual([0, 1]);
    expect(seen.some(Number.isNaN)).toBe(false);
  });

  it('follows the wall clock when frames are slow', () => {
    let clock = 0;
    const seen = [];
    const trip = createTrip({ duration: 2, onUpdate: (t) => seen.push(t), now: () => clock });
    clock = 1000;
    trip.advance(0.1);
    expect(trip.t).toBeCloseTo(0.5);
    clock = 1016;
    trip.advance(0.5);
    expect(trip.t).toBeCloseTo(0.75);
    expect(seen).toEqual([0, 0.5, 0.75]);
  });

  it('finishes on its own when frames stop coming', async () => {
    vi.useFakeTimers();
    const trip = createTrip({ duration: 2 });
    vi.advanceTimersByTime(3600);
    await trip.done;
    expect(trip.finished).toBe(true);
  });
});

describe('seeded', () => {
  it('repeats the same numbers for the same seed, in 0..1', () => {
    const a = seeded(7), b = seeded(7);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    for (const n of first) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
    expect(seeded(8)()).not.toBe(first[0]);
  });
});
