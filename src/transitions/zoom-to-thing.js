// Island → thing (spec §10): after the island travel, the camera zooms in on the thing.
import * as THREE from 'three';
import { easeInOut } from '../core/trip.js';

export const ZOOM_SECONDS = 0.6;
export const ZOOM_IN = 3.4;          // orthographic zoom at the end: the thing fills the view

/** The island camera at k (0 = the whole island, 1 = close on the thing): its zoom and the point it looks at. */
export function zoomFrame(k, { from, to }) {
  const e = easeInOut(k);
  return { zoom: THREE.MathUtils.lerp(1, ZOOM_IN, e), look: from.clone().lerp(to, e) };
}
