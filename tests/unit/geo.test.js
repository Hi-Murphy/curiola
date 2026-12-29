import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  EARTH_RADIUS, latLon, landWeight, placeAt, flattenPoint, faceAngles, shortestAngle, orbitDistance,
} from '../../src/earth/geo.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../../src/earth/places.js';
import { SECTIONS } from '../../src/content/client.js';

const places = toPlaces(SECTIONS);
const nature = places.find((p) => p.id === 'nature');

describe('latLon', () => {
  it('puts lat 0 / lon 0 at +z and the north pole at +y', () => {
    expect(latLon(0, 0).toArray().map((n) => +n.toFixed(6))).toEqual([0, 0, 1]);
    expect(latLon(90, 0).y).toBeCloseTo(1);
    expect(latLon(0, 90).x).toBeCloseTo(1);
  });
});

describe('land', () => {
  it('is land at a continent centre and sea far away', () => {
    expect(landWeight(nature.center, nature)).toBeCloseTo(1);
    expect(landWeight(latLon(-60, 120), nature)).toBe(0);
  });

  it('placeAt() finds the continent under a direction', () => {
    expect(placeAt(nature.center, earthPlaces(places))?.id).toBe('nature');
    expect(placeAt(latLon(0, -100), earthPlaces(places))).toBeNull();
  });
});

describe('flattenPoint', () => {
  const center = nature.center;
  const near = latLon(28 + 10, -28).multiplyScalar(EARTH_RADIUS);
  const reach = 0.6;

  it('changes nothing at amount 0', () => {
    expect(flattenPoint(near, center, 0, reach).distanceTo(near)).toBeCloseTo(0);
  });

  it('keeps the centre where it is', () => {
    const top = center.clone().multiplyScalar(EARTH_RADIUS);
    expect(flattenPoint(top, center, 1, reach).distanceTo(top)).toBeCloseTo(0);
  });

  it('lays nearby land on the tangent plane, keeping its distance along the surface', () => {
    const flat = flattenPoint(near, center, 1, reach);
    expect(flat.dot(center)).toBeCloseTo(EARTH_RADIUS, 4);
    const angle = near.angleTo(center);
    const offPlane = flat.clone().addScaledVector(center, -flat.dot(center));
    expect(offPlane.length()).toBeCloseTo(angle * EARTH_RADIUS, 4);
  });

  it('leaves the far side alone', () => {
    const far = latLon(-28, 152).multiplyScalar(EARTH_RADIUS);
    expect(flattenPoint(far, center, 1, reach).distanceTo(far)).toBeCloseTo(0);
  });
});

describe('faceAngles', () => {
  it('turns a place to face the camera (+z)', () => {
    const { tilt, yaw } = faceAngles(latLon(28, -28));
    const v = latLon(28, -28).applyEuler(new THREE.Euler(tilt, yaw, 0, 'XYZ'));
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(1);
  });
});

describe('shortestAngle', () => {
  it('goes the short way round', () => {
    expect(shortestAngle(0.1, 0.3)).toBeCloseTo(0.3);
    expect(shortestAngle(3, -3)).toBeCloseTo(2 * Math.PI - 3);
    expect(shortestAngle(-3, 3)).toBeCloseTo(3 - 2 * Math.PI);
  });
});

describe('orbitDistance', () => {
  it('backs the camera off on narrow screens', () => {
    expect(orbitDistance(16 / 9)).toBe(21);
    expect(orbitDistance(0.6)).toBeGreaterThan(30);
    expect(orbitDistance(0.1)).toBe(46);
  });
});

describe('toPlaces', () => {
  it('gives places on Earth a centre and radius, and space places a body', () => {
    expect(nature.center).toBeInstanceOf(THREE.Vector3);
    expect(nature.radius).toBe(0.46);
    expect(nature.landmarks).toContain('volcano');
    const moon = places.find((p) => p.id === 'moon');
    expect(moon.center).toBeNull();
    expect(moon.body).toBe('moon');
  });

  it('has wild lands for the unexplored parts', () => {
    expect(WILD_LANDS.filter((l) => l.fog).map((l) => l.id)).toEqual(['wild-east', 'wild-west']);
  });
});
