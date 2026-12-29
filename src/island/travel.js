// The island travel rule (spec §7): sail to a dock, then fly the last bit. Pure planning.
import * as THREE from 'three';

export const SHORT_HOP = 2.6;          // things closer than this: Ola just flies
export const MAX_TRIP_SECONDS = 2.15;   // plus the 0.6 s zoom and the 0.25 s cover: within the 3 s trip rule
const SAIL_SPEED = 3.4;                // units per second
const FLY_SPEED = 2.8;
const MIN_LEG = 0.45;                  // seconds; very short legs still read as a move
const ON_BOAT = new THREE.Vector3(0, 0.15, 0);

const flat = (x, z) => new THREE.Vector3(x, 0, z);

/** The dock a thing is reached from: the one it names, or the nearest pier. */
export function dockFor(thing, waterways) {
  if (thing.island.dock) return waterways.docks.get(thing.island.dock);
  const at = flat(thing.island.x, thing.island.z);
  let best = null;
  for (const dock of waterways.docks.values()) {
    const d = flat(dock.stand.x, dock.stand.z).distanceTo(at);
    if (!best || d < best.d) best = { dock, d };
  }
  return best.dock;
}

/** Where Ola stands when visiting a thing. */
export function standSpot(thing, waterways) {
  const { island } = thing;
  if (island.stand) return flat(island.stand.x, island.stand.z);
  const dock = dockFor(thing, waterways);
  if (island.dock && dock.water === 'river') return dock.stand.clone();
  const at = flat(island.x, island.z);
  const toward = flat(dock.stand.x, dock.stand.z).sub(at);
  const len = toward.length();
  return len > 1e-6 ? at.addScaledVector(toward.divideScalar(len), Math.min(0.75, len)) : at;
}

const pathLength = (points) => points.reduce((sum, p, i) => (i ? sum + p.distanceTo(points[i - 1]) : 0), 0);

function timed(legs, dock) {
  const raw = legs.map((leg) => {
    const length = leg.type === 'sail' ? pathLength(leg.path) : leg.from.distanceTo(leg.to);
    return Math.max(MIN_LEG, length / (leg.type === 'sail' ? SAIL_SPEED : FLY_SPEED));
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  const scale = sum > MAX_TRIP_SECONDS ? MAX_TRIP_SECONDS / sum : 1;
  legs.forEach((leg, i) => { leg.seconds = raw[i] * scale; });
  return { legs, seconds: sum * scale, dock };
}

/**
 * @param olaAt { dock, thing } — where the boat is, and the thing Ola stands at (or null: Ola is at the boat)
 * @returns {{ legs: Array<{type:'sail', path} | {type:'fly', from, to}>, seconds, dock } | null}
 *   `dock` is where the boat ends up. null when Ola is already at the target.
 */
export function planTravel({ olaAt, target, things, waterways }) {
  if (olaAt.thing === target.slug) return null;
  const boatDock = waterways.docks.get(olaAt.dock) ?? waterways.home;
  const targetDock = dockFor(target, waterways);
  const to = standSpot(target, waterways);
  const from = olaAt.thing ? standSpot(things[olaAt.thing], waterways) : null;

  if (from && from.distanceTo(to) <= SHORT_HOP) return timed([{ type: 'fly', from, to }], boatDock.id);

  const legs = [];
  if (from) legs.push({ type: 'fly', from, to: boatDock.boat.clone().add(ON_BOAT) });
  if (boatDock.id !== targetDock.id) legs.push({ type: 'sail', path: waterways.path(boatDock.id, targetDock.id) });
  legs.push({ type: 'fly', from: targetDock.boat.clone().add(ON_BOAT), to });
  return timed(legs, targetDock.id);
}

/** Position and heading (radians, for rotation.y of a model facing +z) at fraction k of a path. */
export function pointOnPath(points, k) {
  if (points.length < 2) return { position: points[0].clone(), heading: 0 };
  const total = pathLength(points);
  let target = THREE.MathUtils.clamp(k, 0, 1) * total;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = a.distanceTo(b);
    if (target <= seg || i === points.length - 1) {
      const f = seg > 0 ? Math.min(1, target / seg) : 0;
      return { position: a.clone().lerp(b, f), heading: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    target -= seg;
  }
  return { position: points.at(-1).clone(), heading: 0 };
}

/** Ola's flight: straight across the map, up and down in an arc. */
export function flyArc(from, to, k) {
  const height = 0.8 + 0.25 * from.distanceTo(to);
  const p = from.clone().lerp(to, k);
  p.y += height * 4 * k * (1 - k);
  return p;
}
