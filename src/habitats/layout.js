// Where things stand on the Animals island (spec Animals §4): animals around each habitat centre, Ola nearby.
import { frontOf } from './land.js';

const RING = { many: 0.62, few: 0.48 };   // ring radius for 4+ animals, and for 2–3
// Ola's spot, turned from the front: beside the animals (right or left on screen), a little forward or back.
const SIDE = [-1.2, 1.2, -1.5, 1.5, -0.9, 0.9, -1.8, 1.8];
const ELSE = [-0.6, 0.6, 0, 2.4, -2.4, Math.PI];     // only when no side spot fits
const OPEN = 0.3;                                    // own ground in front of her: enough that no neighbour's trees stand there

/** On land well inside the habitat, or out in its water for a sea habitat. */
function fits(land, habitat, x, z, need = 0.7) {
  if (habitat.sea) return land.inland(x, z) < -0.3 && land.habitatAt(x, z) === habitat;
  return land.inland(x, z) > 0.5 && land.weightOf(habitat.id, x, z) >= need;
}

/** Spots ({ x, z }) for `count` animals of a habitat: a ring round its centre, pulled in where the ring leaves the habitat. */
export function animalSpots(land, habitat, count) {
  const spots = [];
  const ring = count > 3 ? RING.many : count > 1 ? RING.few : 0;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.6;
    let spot = { x: habitat.x, z: habitat.z };
    for (let r = ring; r > 0; r -= 0.05) {
      const x = habitat.x + Math.cos(a) * r;
      const z = habitat.z + Math.sin(a) * r;
      if (fits(land, habitat, x, z)) {
        spot = { x, z };
        break;
      }
    }
    spots.push(spot);
  }
  return spots;
}

/**
 * How much the ground just in front of (x, z), toward the camera, is the habitat's own (1) rather than a neighbour's (0),
 * at its least; beach and sea count as own. Where it is her own habitat, no neighbour's trees stand in front of Ola.
 */
function ownInFront(land, habitat, front, x, z) {
  let least = 1;
  for (let k = 0.2; k <= 0.9; k += 0.1) {
    const fx = x + front.x * k;
    const fz = z + front.z * k;
    if (land.inland(fx, fz) >= 0.5) least = Math.min(least, land.weightOf(habitat.id, fx, fz));
  }
  return least;
}

/**
 * Where Ola stands for a habitat: beside its animals as the camera first sees them (the island turned `turn` degrees
 * clockwise), not in front of or behind them, on land and clear of them, where she can with her own habitat in front
 * of her (so no neighbour's trees hide her).
 * Her bubble opens away from the habitat's middle, so it rises over open ground instead of over the animals.
 * For a sea habitat: on the nearest shore, toward the island's middle.
 */
export function olaSpot(land, habitat, taken = [], { turn = 0 } = {}) {
  if (habitat.sea) {
    const d = Math.hypot(habitat.x, habitat.z);
    for (let k = 0; k <= 1; k += 0.02) {
      const x = habitat.x * (1 - k);
      const z = habitat.z * (1 - k);
      if (land.inland(x, z) >= 0.35) return { x, z };
    }
    return { x: (habitat.x / d) * 2, z: (habitat.z / d) * 2 };
  }
  const front = frontOf(turn);
  const facing = Math.atan2(front.z, front.x);
  const spots = (turns) => [1.2, 1.05, 0.9].flatMap((r) => turns.map((t) => ({
    x: habitat.x + Math.cos(facing + t) * r,
    z: habitat.z + Math.sin(facing + t) * r,
  }))).filter(({ x, z }) => fits(land, habitat, x, z, 0.45) && !taken.some((s) => Math.hypot(s.x - x, s.z - z) < 0.4));
  const side = spots(SIDE).map((p) => ({ ...p, open: ownInFront(land, habitat, front, p.x, p.z) }));
  const pick = side.find((p) => p.open >= OPEN) ?? side.reduce((a, b) => (b.open > a.open ? b : a), side[0]) ?? spots(ELSE)[0];
  if (pick) return { x: pick.x, z: pick.z };
  return { x: habitat.x, z: habitat.z };
}
