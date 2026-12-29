import * as THREE from 'three';

const { degToRad, smoothstep, clamp } = THREE.MathUtils;

export const EARTH_RADIUS = 4;
export const LAND_HEIGHT = 0.12;

/** Unit vector for latitude/longitude in degrees: lon 0 faces +z, north is +y. */
export function latLon(lat, lon, target = new THREE.Vector3()) {
  const la = degToRad(lat);
  const lo = degToRad(lon);
  return target.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
}

/** Angle from `dir` to a land's centre, with a little noise so coastlines wobble. */
function coastDistance(dir, center) {
  return dir.angleTo(center) + 0.05 * Math.sin(dir.x * 8 + dir.y * 6) + 0.035 * Math.cos(dir.z * 10 + dir.x * 3);
}

/** How much the unit direction `dir` is land of `land` ({ center, radius }): 0 sea … 1 inland. */
export function landWeight(dir, land) {
  return 1 - smoothstep(coastDistance(dir, land.center), land.radius - 0.05, land.radius + 0.05);
}

/** The land that covers `dir` (more than `threshold`), or null over open sea. */
export function placeAt(dir, lands, threshold = 0.5) {
  let best = null;
  let bestWeight = threshold;
  for (const land of lands) {
    const w = landWeight(dir, land);
    if (w > bestWeight) {
      best = land;
      bestWeight = w;
    }
  }
  return best;
}

/**
 * Unroll: move a point toward the plane that touches the globe at `center`, keeping its
 * distance along the surface (azimuthal equidistant projection). `amount` 0 = sphere,
 * 1 = flat for everything within `reach` radians, fading out by 1.8 × reach.
 * Mirrors the GLSL in src/earth/flatten.js.
 */
export function flattenPoint(point, center, amount, reach, target = new THREE.Vector3()) {
  const r = point.length();
  const dir = point.clone().divideScalar(r);
  const cosA = clamp(dir.dot(center), -1, 1);
  const angle = Math.acos(cosA);
  const tangent = dir.clone().addScaledVector(center, -cosA);
  const len = tangent.length();
  if (len > 1e-6) tangent.divideScalar(len);
  const flat = center.clone().multiplyScalar(r).addScaledVector(tangent, angle * EARTH_RADIUS);
  const weight = amount * (1 - smoothstep(angle, reach, reach * 1.8));
  return target.copy(point).lerp(flat, weight);
}

/** Globe rotation (Euler XYZ: tilt about x, yaw about y) that turns the unit direction `dir` to face +z. */
export function faceAngles(dir) {
  return { tilt: Math.asin(clamp(dir.y, -1, 1)), yaw: -Math.atan2(dir.x, dir.z) };
}

/** `to`, shifted by whole turns so it is the nearest to `from`. */
export function shortestAngle(from, to) {
  const turn = Math.PI * 2;
  const delta = ((((to - from + Math.PI) % turn) + turn) % turn) - Math.PI;
  return from + delta;
}

/** Camera distance from the globe centre in orbit view; narrow screens move back. */
export function orbitDistance(aspect) {
  if (aspect >= 1.4) return 21;
  // fit a 5.2-unit half-width across the screen with the 32° vertical field of view
  return Math.min(46, Math.max(21, Math.round((5.2 / aspect / Math.tan(THREE.MathUtils.degToRad(16))) * 100) / 100));
}
