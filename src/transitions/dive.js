// Earth trips as pure keyframes (spec §10). Scenes apply them; tests check them.
import * as THREE from 'three';
import { EARTH_RADIUS, LAND_HEIGHT, shortestAngle } from '../earth/geo.js';
import { easeInOut, easeOut, span } from '../core/trip.js';

const { lerp, degToRad } = THREE.MathUtils;

export const ORBIT_FOV = 32;
export const DIVE_SECONDS = 2.8;
export const INTRO_SECONDS = 2.6;

const SURFACE = EARTH_RADIUS + LAND_HEIGHT;
const NEAR_GAP = 5.5;                     // camera height above the land when the fall ends
const END_FOV = 14;
const END_ELEVATION = degToRad(35.26);    // the island's isometric camera looks down at this angle

/** Orbit view for a camera distance (see orbitDistance in geo.js). The globe sits right of centre on wide screens only. */
export function orbitCamera(distance, aspect = 2) {
  const target = new THREE.Vector3(aspect >= 1 ? 0.7 : 0, 0.2, 0);
  return { position: new THREE.Vector3(0, 1.8, distance), target, fov: ORBIT_FOV };
}

/**
 * The dive at t (0..1). `from` are the globe angles when it starts, `to` the angles that
 * make the place face the camera (+z). Rise plays diveFrame(1 - t).
 */
export function diveFrame(t, { from, to, distance, aspect = 2 }) {
  const turn = easeInOut(span(t, 0, 0.45));
  const fall = easeInOut(span(t, 0.15, 0.8));
  const unroll = easeInOut(span(t, 0.6, 1));

  const fov = lerp(ORBIT_FOV, END_FOV, unroll);
  // dolly zoom: back off as the lens narrows so the land keeps its size on screen
  const gap = (NEAR_GAP * Math.tan(degToRad(ORBIT_FOV / 2))) / Math.tan(degToRad(fov / 2));
  const elevation = lerp(Math.PI / 2, END_ELEVATION, unroll);
  const target = new THREE.Vector3(0, 0, SURFACE);
  const close = target.clone().add(new THREE.Vector3(0, -Math.cos(elevation), Math.sin(elevation)).multiplyScalar(gap));
  const orbit = orbitCamera(distance, aspect);

  return {
    yaw: lerp(from.yaw, shortestAngle(from.yaw, to.yaw), turn),
    tilt: lerp(from.tilt, to.tilt, turn),
    position: orbit.position.lerp(close, fall),
    target: orbit.target.lerp(target, fall),
    fov,
    flat: unroll,
    clouds: 1 - span(t, 0.55, 0.85),
    extras: 1 - span(t, 0.5, 0.8),
    altitude: t < 0.3 ? 'earth' : t < 0.97 ? 'sky' : 'land',
    ola: easeInOut(span(t, 0, 0.75)),
  };
}

/** First visit: glide in from deep space while Earth turns into its home position. */
export function introFrame(t, { from, distance, aspect = 2 }) {
  const k = easeOut(t);
  const orbit = orbitCamera(distance, aspect);
  return {
    yaw: from.yaw - 1.2 * (1 - k),
    tilt: from.tilt,
    position: new THREE.Vector3(0, lerp(7.8, orbit.position.y, k), lerp(distance * 3, distance, k)),
    target: orbit.target,
    fov: ORBIT_FOV,
    altitude: t < 0.5 ? 'space' : 'earth',
  };
}
