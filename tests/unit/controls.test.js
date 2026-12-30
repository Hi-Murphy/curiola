// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { dragTo, createTurntable, TILT_LIMIT } from '../../src/earth/controls.js';

const fire = (el, type, props = {}) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  const { timeStamp, ...rest } = props;
  Object.assign(event, { pointerId: 1, clientX: 0, clientY: 0, ...rest });
  if (timeStamp !== undefined) Object.defineProperty(event, 'timeStamp', { value: timeStamp });
  el.dispatchEvent(event);
  return event;
};

describe('dragTo', () => {
  it('spins with horizontal drags and tilts with vertical ones, within ±25°', () => {
    const next = dragTo({ yaw: 0, tilt: 0 }, 70, 0);
    expect(next.yaw).toBeGreaterThan(0);
    expect(next.tilt).toBe(0);
    expect(dragTo({ yaw: 0, tilt: 0 }, 0, 5000).tilt).toBeCloseTo(TILT_LIMIT);
    expect(dragTo({ yaw: 0, tilt: 0 }, 0, -5000).tilt).toBeCloseTo(-TILT_LIMIT);
  });

  it('can be held level (no tilt at all)', () => {
    expect(dragTo({ yaw: 0, tilt: 0 }, 50, 300, 0)).toEqual({ yaw: expect.any(Number), tilt: 0 });
  });
});

describe('createTurntable', () => {
  let el, state, onTap, onZoomIn, controls;
  beforeEach(() => {
    el = document.createElement('div');
    state = { yaw: 0, tilt: 0 };
    onTap = vi.fn();
    onZoomIn = vi.fn();
    controls = createTurntable(el, state, { onTap, onZoomIn });
  });

  it('respects a tilt limit of 0', () => {
    const flat = { yaw: 0, tilt: 0 };
    const el2 = document.createElement('div');
    createTurntable(el2, flat, { tiltLimit: 0 });
    fire(el2, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el2, 'pointermove', { clientX: 30, clientY: 60 });
    fire(el2, 'pointerup', { clientX: 30, clientY: 60 });
    expect(flat.tilt).toBe(0);
    expect(flat.yaw).toBeGreaterThan(0);
  });

  it('drags the globe', () => {
    fire(el, 'pointerdown', { clientX: 100, clientY: 100 });
    fire(el, 'pointermove', { clientX: 140, clientY: 110 });
    fire(el, 'pointermove', { clientX: 180, clientY: 120 });
    fire(el, 'pointerup', { clientX: 180, clientY: 120 });
    expect(state.yaw).toBeGreaterThan(0);
    expect(state.tilt).toBeGreaterThan(0);
    expect(onTap).not.toHaveBeenCalled();
  });

  it('treats a press without much movement as a tap', () => {
    fire(el, 'pointerdown', { clientX: 100, clientY: 100 });
    fire(el, 'pointermove', { clientX: 103, clientY: 101 });
    fire(el, 'pointerup', { clientX: 103, clientY: 101 });
    expect(onTap).toHaveBeenCalledWith(103, 101);
    expect(state.yaw).toBe(0);
  });

  it('keeps spinning a little after a flick, then slows down', () => {
    fire(el, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el, 'pointermove', { clientX: 30, clientY: 0 });
    fire(el, 'pointermove', { clientX: 60, clientY: 0 });
    fire(el, 'pointerup', { clientX: 60, clientY: 0 });
    const after = state.yaw;
    controls.update(0.1);
    const step1 = state.yaw - after;
    controls.update(0.1);
    const step2 = state.yaw - after - step1;
    expect(step1).toBeGreaterThan(0);
    expect(step2).toBeLessThan(step1);
  });

  it('does not fling after the drag is held still before release', () => {
    fire(el, 'pointerdown', { clientX: 0, clientY: 0, timeStamp: 0 });
    fire(el, 'pointermove', { clientX: 30, clientY: 0, timeStamp: 16 });
    fire(el, 'pointermove', { clientX: 60, clientY: 0, timeStamp: 32 });
    fire(el, 'pointerup', { clientX: 60, clientY: 0, timeStamp: 400 });
    const after = state.yaw;
    controls.update(0.1);
    expect(state.yaw).toBe(after);
  });

  it('ignores presses with the right or middle button', () => {
    fire(el, 'pointerdown', { clientX: 100, clientY: 100, button: 2 });
    fire(el, 'pointermove', { clientX: 180, clientY: 100, button: 2 });
    fire(el, 'pointerup', { clientX: 180, clientY: 100, button: 2 });
    expect(state.yaw).toBe(0);
    expect(onTap).not.toHaveBeenCalled();
  });

  it('spins slowly by itself after 5 idle seconds, unless motion is reduced', () => {
    controls.update(4.9);
    expect(state.yaw).toBe(0);
    controls.update(0.2);
    expect(state.yaw).toBeGreaterThan(0);

    const still = { yaw: 0, tilt: 0 };
    const calm = createTurntable(document.createElement('div'), still, { reduceMotion: () => true });
    calm.update(10);
    expect(still.yaw).toBe(0);
  });

  it('does not spin while held, and starts the idle count again when released', () => {
    controls.hold(true);
    controls.update(20);
    expect(state.yaw).toBe(0);
    controls.hold(false);
    controls.update(4.9);
    expect(state.yaw).toBe(0);
    controls.update(0.2);
    expect(state.yaw).toBeGreaterThan(0);
  });

  it('zooms in on scroll up, at most once per 0.8 s', () => {
    const wheel = fire(el, 'wheel', { deltaY: -100, clientX: 50, clientY: 60 });
    fire(el, 'wheel', { deltaY: -100, clientX: 50, clientY: 60 });
    fire(el, 'wheel', { deltaY: 100, clientX: 50, clientY: 60 });
    expect(wheel.defaultPrevented).toBe(true);
    expect(onZoomIn).toHaveBeenCalledOnce();
    expect(onZoomIn).toHaveBeenCalledWith(50, 60);
    controls.update(1);
    fire(el, 'wheel', { deltaY: -100, clientX: 50, clientY: 60 });
    expect(onZoomIn).toHaveBeenCalledTimes(2);
  });

  it('leaves the wheel to the page when asked (no listener at all)', () => {
    const el2 = document.createElement('div');
    const add = vi.spyOn(el2, 'addEventListener');
    const zoomed = vi.fn();
    createTurntable(el2, { yaw: 0, tilt: 0 }, { onZoomIn: zoomed, wheel: false });
    const wheel = fire(el2, 'wheel', { deltaY: -100 });
    expect(wheel.defaultPrevented).toBe(false);
    expect(zoomed).not.toHaveBeenCalled();
    expect(add.mock.calls.map(([type]) => type)).not.toContain('wheel');
  });

  it('stop() ends a fling at once', () => {
    fire(el, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el, 'pointermove', { clientX: 30, clientY: 0 });
    fire(el, 'pointermove', { clientX: 60, clientY: 0 });
    fire(el, 'pointerup', { clientX: 60, clientY: 0 });
    const after = state.yaw;
    controls.stop();
    controls.update(0.1);
    expect(state.yaw).toBe(after);
  });

  it('zooms in on a pinch-out', () => {
    fire(el, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    fire(el, 'pointerdown', { pointerId: 2, clientX: 140, clientY: 100 });
    fire(el, 'pointermove', { pointerId: 2, clientX: 180, clientY: 100 });
    expect(onZoomIn).toHaveBeenCalledWith(140, 100);
  });

  it('ignores input while disabled and after detach', () => {
    controls.enabled = false;
    fire(el, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el, 'pointermove', { clientX: 80, clientY: 0 });
    fire(el, 'pointerup', { clientX: 80, clientY: 0 });
    controls.update(10);
    expect(state.yaw).toBe(0);
    controls.enabled = true;
    controls.detach();
    fire(el, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el, 'pointerup', { clientX: 0, clientY: 0 });
    expect(onTap).not.toHaveBeenCalled();
  });
});
