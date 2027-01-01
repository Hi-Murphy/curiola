// Where things stand on the Animals island (spec Animals §4): animals around each habitat centre, Ola nearby.

const RING = { many: 0.62, few: 0.48 };   // ring radius for 4+ animals, and for 2–3
const FRONT = Math.PI / 4;                // atan2(z, x) toward the camera (+x, +z)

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
 * Where Ola stands for a habitat: to its front left as the camera first sees it (beside the animals, not in front
 * of them), on land and clear of its animals.
 * For a sea habitat: on the nearest shore, toward the island's middle.
 */
export function olaSpot(land, habitat, taken = []) {
  if (habitat.sea) {
    const d = Math.hypot(habitat.x, habitat.z);
    for (let k = 0; k <= 1; k += 0.02) {
      const x = habitat.x * (1 - k);
      const z = habitat.z * (1 - k);
      if (land.inland(x, z) >= 0.35) return { x, z };
    }
    return { x: (habitat.x / d) * 2, z: (habitat.z / d) * 2 };
  }
  for (const r of [1.05, 0.9, 1.2]) {
    for (const turn of [0.9, 1.3, 0.5, 1.7, -0.9, -0.5, 0, 2.2, -1.4, Math.PI]) {
      const a = FRONT + turn;
      const x = habitat.x + Math.cos(a) * r;
      const z = habitat.z + Math.sin(a) * r;
      if (!fits(land, habitat, x, z, 0.45)) continue;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < 0.4)) continue;
      return { x, z };
    }
  }
  return { x: habitat.x, z: habitat.z };
}
