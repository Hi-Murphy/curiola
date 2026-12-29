// Smooth sky changes (Part 3c): lights and looks ease from the old sky to the new one.
import * as THREE from 'three';
import { skyLook } from './sky.js';
import { easeInOut, clamp01 } from '../core/trip.js';

export const BLEND_SECONDS = 1.5;

/** Everything a sky sets that can ease: its lights, and how much snow, rain and night (0..1). */
export function skyState(sky) {
  const look = skyLook(sky);
  return {
    hemi: { ...look.hemi },
    sun: { ...look.sun, position: [...look.sun.position] },
    snow: sky.weather === 'snow' ? 1 : 0,
    rain: sky.weather === 'rain' ? 1 : 0,
    night: sky.time === 'night' ? 1 : 0,
  };
}

const mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : a + (b - a) * k);
const ca = new THREE.Color();
const cb = new THREE.Color();
const mixColor = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : `#${ca.set(a).lerp(cb.set(b), k).getHexString()}`);

/** The state `k` (0..1) of the way from `from` to `to`. */
export function mixStates(from, to, k) {
  return {
    hemi: {
      sky: mixColor(from.hemi.sky, to.hemi.sky, k),
      ground: mixColor(from.hemi.ground, to.hemi.ground, k),
      intensity: mix(from.hemi.intensity, to.hemi.intensity, k),
    },
    sun: {
      color: mixColor(from.sun.color, to.sun.color, k),
      intensity: mix(from.sun.intensity, to.sun.intensity, k),
      position: from.sun.position.map((v, i) => mix(v, to.sun.position[i], k)),
    },
    snow: mix(from.snow, to.snow, k),
    rain: mix(from.rain, to.rain, k),
    night: mix(from.night, to.night, k),
  };
}

const wallClock = () => globalThis.performance?.now() ?? Date.now();

/**
 * Eases between skies. set() starts a blend from wherever the last one had got to.
 * step(dt) moves it on by dt or the wall time since the last step, whichever is longer,
 * so slow frames cannot stretch it (like trips). `state` is the current mix.
 * @param now clock in milliseconds
 */
export function createSkyBlend(start, { seconds = BLEND_SECONDS, now = wallClock } = {}) {
  let target = { weather: start.weather, time: start.time };
  let to = skyState(start);
  let from = to;
  let state = to;
  let elapsed = seconds;
  let last = now();
  return {
    get state() { return state; },
    get blending() { return elapsed < seconds; },
    /** Head for `sky`; `instant` jumps straight there. */
    set(sky, { instant = false } = {}) {
      const jump = instant || seconds <= 0;
      if (!jump && sky.weather === target.weather && sky.time === target.time) return;
      target = { weather: sky.weather, time: sky.time };
      from = state;
      to = skyState(sky);
      elapsed = jump ? seconds : 0;
      last = now();
      state = jump ? to : from;
    },
    /** Move on. True when the state changed (including the frame that lands). */
    step(dt) {
      if (elapsed >= seconds) return false;
      const at = now();
      elapsed = Math.min(seconds, elapsed + Math.max(dt || 0, (at - last) / 1000));
      last = at;
      state = elapsed >= seconds ? to : mixStates(from, to, easeInOut(clamp01(elapsed / seconds)));
      return true;
    },
  };
}
