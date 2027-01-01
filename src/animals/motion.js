// How animals move on the island when left alone (spec Animals §5.1): pure poses over time, no state.
import { SEA_Y } from '../island/shape.js';

export const FLY_HEIGHT = 0.9;   // fliers circle this high over their spot
const FLY_RADIUS = 0.5;
const SWIM_RADIUS = 0.4;

/**
 * Offset and turn for an animal at time t (seconds): { dx, dy, dz, yaw, sy }.
 * `moves` is 'stand' (breathes, looks around), 'hop', 'fly' (circles in the air) or 'swim' (loops at the surface).
 * `phase` (0..2π) keeps animals out of step. With `still` (reduced motion) every pose is its resting one.
 */
export function idlePose(moves, t, phase, { still = false } = {}) {
  const time = still ? 0 : t;
  if (moves === 'fly' || moves === 'swim') {
    const speed = moves === 'fly' ? 0.6 : 0.35;
    const r = moves === 'fly' ? FLY_RADIUS : SWIM_RADIUS;
    const a = time * speed + phase;
    return {
      dx: Math.cos(a) * r,
      dy: moves === 'fly' ? FLY_HEIGHT + Math.sin(time * 2 + phase) * 0.05 : Math.sin(time * 1.4 + phase) * 0.015,
      dz: Math.sin(a) * r,
      yaw: -a - Math.PI / 2,                  // faces along the circle: bodies face +x, yaw θ points them along (cos θ, −sin θ)
      sy: 1,
    };
  }
  if (moves === 'hop') {
    const k = ((time * 0.4 + phase / (2 * Math.PI)) % 1) * 4;   // one hop in every 2.5 s
    return { dx: 0, dy: !still && k < 1 ? Math.sin(k * Math.PI) * 0.09 : 0, dz: 0, yaw: 0, sy: 1 };
  }
  return {
    dx: 0,
    dy: 0,
    dz: 0,
    yaw: Math.sin(time * 0.45 + phase) * 0.25 * Math.max(0, Math.sin(time * 0.2 + phase * 2)),   // looks around now and then
    sy: 1 + Math.sin(time * 2 + phase) * 0.025,                                                // breathes
  };
}

/** Resting height of a swimmer: its back just above the water. */
export const swimY = (height) => SEA_Y - height * 0.3;
