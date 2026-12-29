import { latLon } from './geo.js';
import { sectionsInOrder } from '../content/order.js';

/** Sections as places: Earth places get a 3D centre on the unit sphere, space places a body. */
export function toPlaces(sections) {
  return sectionsInOrder(sections).map((s) => ({
    id: s.id,
    name: s.name,
    emoji: s.emoji,
    status: s.status,
    realm: s.realm,
    center: s.globe ? latLon(s.globe.lat, s.globe.lon) : null,
    radius: s.globe?.radius ?? 0,
    color: s.globe?.color ?? null,
    landmarks: s.landmarks ?? [],
    body: s.body ?? null,
  }));
}

export const earthPlaces = (places) => places.filter((p) => p.realm === 'earth');

/**
 * Land nobody has explored yet. Drawn on the globe like any continent; the ones with
 * `fog` sit under clouds with a "Not explored yet" label. Not sections: no pages, no stamps.
 */
export const WILD_LANDS = Object.freeze([
  { id: 'wild-north', center: latLon(90, 0), radius: 0.42, color: '#f3f7fb', fog: false },
  { id: 'wild-south', center: latLon(-90, 0), radius: 0.38, color: '#f3f7fb', fog: false },
  { id: 'wild-east', center: latLon(10, 160), radius: 0.55, color: '#b7d99a', fog: true },
  { id: 'wild-west', center: latLon(-30, -150), radius: 0.45, color: '#e3cf8c', fog: true },
]);
