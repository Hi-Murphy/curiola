// Island geometry shared by the diorama, the waterways and travel. World angle θ = atan2(z, x).
import * as THREE from 'three';

export const TILE = 13.6;           // the diorama tile is TILE × TILE
export const SAND_R = 5.85;         // sand edge, before the wobble
export const GRASS_R = 5.35;        // grass edge, before the wobble
export const SEA_Y = -0.39;         // top of the sea
export const RIVER_Y = 0.012;       // the river ribbon sits just above the grass
const RING_GAP = 0.5;               // how far out from the sand the boat sails

/** Radius of the island edge at angle θ (wobbly coastline, same shape as the approved prototype). */
export function islandRadius(theta, base = SAND_R) {
  return base + 0.32 * Math.sin(-3 * theta + 0.6) + 0.18 * Math.cos(5 * theta);
}

/**
 * The island outline as a THREE.Shape for ExtrudeGeometry. Extruding and then rotating
 * by −90° about x maps a shape point (x, y) to world (x, ?, −y), so we feed (x, −z).
 */
export function islandShape(base, segments = 96) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const r = islandRadius(theta, base);
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  return shape;
}

/** A point on the water ring the boat follows around the island. */
export function coastRing(theta) {
  const r = Math.min(islandRadius(theta) + RING_GAP, TILE / 2 - 0.2);
  return new THREE.Vector3(Math.cos(theta) * r, SEA_Y, Math.sin(theta) * r);
}

/**
 * Smooth river through the data points ([x, z] pairs, mouth first). It sits on the grass
 * (RIVER_Y) and slopes down to the sea across the beach.
 */
export function riverCurve(points) {
  return new THREE.CatmullRomCurve3(points.map(([x, z]) => {
    const theta = Math.atan2(z, x);
    const grass = islandRadius(theta, GRASS_R);
    const sea = islandRadius(theta) + 0.1;
    const k = THREE.MathUtils.clamp((Math.hypot(x, z) - grass) / (sea - grass), 0, 1);
    return new THREE.Vector3(x, THREE.MathUtils.lerp(RIVER_Y, SEA_Y + 0.01, k), z);
  }));
}
