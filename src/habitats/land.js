// The Animals island land (spec Animals §4.1): habitats melt into each other in one smooth heightfield.
// Pure functions of the section data, shared by the ground mesh, props, layout, taps and tests.
import { SEA_Y, islandRadius } from '../island/shape.js';

const R2 = Math.SQRT1_2;
const BLEND = 5.6;        // how fast a habitat's weight fades past its border (per unit)
const FLOOR = -0.66;      // the seabed, just above the soil slab
export const COAST_R = 5.25;   // a smaller island than Nature's, so the sea habitats have room

/** A habitat centre from its data `at`: [north–south, west–east]. North is up on screen (the camera looks from +x, +z). */
export const habitatCentre = ([u, v]) => ({ x: (u + v) * R2, z: (u - v) * R2 });

/**
 * Toward the camera, as a unit { x, z } in island space, when the island starts turned `turn` degrees clockwise
 * (the camera looks from +x, +z; a turned island brings another side to the front).
 */
export function frontOf(turn = 0) {
  const a = Math.PI / 4 - (turn * Math.PI) / 180;
  return { x: Math.cos(a), z: Math.sin(a) };
}

/** How far (x, z) stands in front of `from` (toward the camera) and to its right on screen, for a view `front`. */
export function viewOffset(front, from, x, z) {
  const dx = x - from.x, dz = z - from.z;
  return { along: dx * front.x + dz * front.z, across: dx * front.z - dz * front.x };
}

/** A gentle wobble, different per habitat, so borders curve. */
const wobble = (x, z, i) => 0.26 * Math.sin(x * 2.27 + z * 1.2 + i) + 0.19 * Math.sin(z * 3.07 - x * 1.47 + i * 2);

export const smooth = (a, b, t) => {
  const k = Math.min(Math.max((t - a) / (b - a), 0), 1);
  return k * k * (3 - 2 * k);
};

/** Each habitat's own land shape: height at (x, z), d = distance from its centre. */
export const RELIEF = {
  plateau: (x, z) => 0.28 + 0.03 * Math.sin(x * 4 + z * 2.7),
  hills: (x, z) => 0.3 + 0.15 * Math.sin(x * 1.9) * Math.cos(z * 1.6),
  gentle: (x, z) => 0.16 + 0.12 * Math.sin(x * 1.7 + 1) * Math.cos(z * 1.5),
  rounded: (x, z) => 0.42 + 0.2 * Math.sin(x * 2.1) * Math.sin(z * 1.9 + 0.5),
  peak: (x, z, d) => 0.25 + 1.15 * Math.exp(-(d * d) / 1.0) * (0.85 + 0.15 * Math.sin(x * 4 + z * 2.7)),
  bowl: (x, z, d) => 0.06 - 0.75 * Math.exp(-(d * d) / 0.55),
  bumps: (x, z) => 0.1 + 0.08 * Math.sin(x * 3.5) * Math.sin(z * 2.9),
  plain: (x, z) => 0.04 + 0.02 * Math.sin(x * 1.5 + z * 1.3),
  wet: (x, z) => SEA_Y + 0.05 + 0.06 * Math.sin(x * 4.1) * Math.sin(z * 3.6),
  dunes: (x, z) => 0.06 + 0.15 * Math.sin(x * 2.1 + z * 0.8) ** 2,
};

/**
 * @param habitats the section's island.habitats
 * @returns land rules: which habitat is where, how much each counts, how high the ground is
 */
export function createLand(habitats) {
  const all = habitats.map((h) => ({ ...h, ...habitatCentre(h.at) }));
  const land = all.filter((h) => !h.sea);
  const sea = all.filter((h) => h.sea);

  /** How far inside the coast a point is (negative in the sea). */
  const inland = (x, z) => islandRadius(Math.atan2(z, x), COAST_R) - Math.hypot(x, z);

  const distances = (x, z) => land.map((h, i) => Math.hypot(x - h.x, z - h.z) + wobble(x, z, i));

  /** Each land habitat's weight at a point (same order as `land`), summing to 1. */
  function weights(x, z) {
    const ds = distances(x, z);
    const min = Math.min(...ds);
    const ws = ds.map((d) => Math.exp(-(d - min) * BLEND));
    const sum = ws.reduce((a, b) => a + b, 0);
    return ws.map((w) => w / sum);
  }

  /** The habitat at a point: the heaviest land habitat, or in the sea the nearest sea habitat. */
  function habitatAt(x, z) {
    if (inland(x, z) < 0 && sea.length) {
      return sea.reduce((best, h) => (Math.hypot(x - h.x, z - h.z) < Math.hypot(x - best.x, z - best.z) ? h : best));
    }
    const ds = distances(x, z);
    return land[ds.indexOf(Math.min(...ds))];
  }

  /** How much habitat `id` counts at a point (0 for sea habitats). */
  function weightOf(id, x, z) {
    const i = land.findIndex((h) => h.id === id);
    return i === -1 ? 0 : weights(x, z)[i];
  }

  function landHeight(x, z, ws) {
    let h = 0;
    land.forEach((hab, i) => {
      if (ws[i] > 0.002) h += ws[i] * RELIEF[hab.relief](x, z, Math.hypot(x - hab.x, z - hab.z));
    });
    return h;
  }

  /** Ground height: the beach runs on under the sea to the seabed; inland it rises into the habitats' shapes. */
  function heightAt(x, z, ws = null) {
    const e = inland(x, z);
    const beach = SEA_Y + 0.02 + e * 0.3;
    if (e < 0) return Math.max(beach, FLOOR);
    const k = smooth(0.25, 1.2, e);
    return k === 0 ? beach : beach + (landHeight(x, z, ws ?? weights(x, z)) - beach) * k;
  }

  return { habitats: all, land, sea, byId: new Map(all.map((h) => [h.id, h])), inland, weights, weightOf, habitatAt, heightAt };
}
