import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { diveFrame, introFrame, orbitCamera, ORBIT_FOV, DIVE_SECONDS, INTRO_SECONDS } from '../../src/transitions/dive.js';
import { EARTH_RADIUS, LAND_HEIGHT } from '../../src/earth/geo.js';

const from = { yaw: 0.25, tilt: 0.12 };
const to = { yaw: 0.49, tilt: 0.49 };
const opts = { from, to, distance: 21 };
const gapOf = (frame) => frame.position.distanceTo(frame.target);

describe('diveFrame', () => {
  it('starts in orbit', () => {
    const f = diveFrame(0, opts);
    const orbit = orbitCamera(21);
    expect(f.position.distanceTo(orbit.position)).toBeCloseTo(0);
    expect(f.target.distanceTo(orbit.target)).toBeCloseTo(0);
    expect(f).toMatchObject({ yaw: from.yaw, tilt: from.tilt, fov: ORBIT_FOV, flat: 0, clouds: 1, extras: 1, altitude: 'earth', ola: 0 });
  });

  it('ends on the flat land, looking down at the island’s angle', () => {
    const f = diveFrame(1, opts);
    expect(f).toMatchObject({ flat: 1, clouds: 0, extras: 0, altitude: 'land', ola: 1 });
    expect(f.yaw).toBeCloseTo(to.yaw);
    expect(f.tilt).toBeCloseTo(to.tilt);
    expect(f.target.z).toBeCloseTo(EARTH_RADIUS + LAND_HEIGHT);
    const view = f.position.clone().sub(f.target);
    expect(THREE.MathUtils.radToDeg(Math.asin(view.z / view.length()))).toBeCloseTo(35.26, 0);
  });

  it('keeps the land the same size while the lens narrows (dolly zoom)', () => {
    const size = (f) => gapOf(f) * Math.tan(THREE.MathUtils.degToRad(f.fov / 2));
    expect(size(diveFrame(0.8, opts))).toBeCloseTo(size(diveFrame(1, opts)), 3);
    expect(diveFrame(1, opts).fov).toBeLessThan(ORBIT_FOV);
  });

  it('passes through the sky on the way down', () => {
    expect(diveFrame(0.5, opts).altitude).toBe('sky');
  });

  it('turns the short way round', () => {
    const f = diveFrame(1, { ...opts, from: { yaw: 3, tilt: 0 }, to: { yaw: -3, tilt: 0 } });
    expect(f.yaw).toBeCloseTo(2 * Math.PI - 3);
  });
});

describe('introFrame', () => {
  it('glides in from deep space to orbit', () => {
    const start = introFrame(0, { from, distance: 21 });
    const end = introFrame(1, { from, distance: 21 });
    expect(start.position.z).toBeGreaterThan(50);
    expect(start.altitude).toBe('space');
    expect(end.position.distanceTo(orbitCamera(21).position)).toBeCloseTo(0);
    expect(end).toMatchObject({ yaw: from.yaw, tilt: from.tilt, altitude: 'earth' });
  });
});

describe('durations', () => {
  it('keeps every trip under 3 seconds', () => {
    expect(DIVE_SECONDS).toBeLessThanOrEqual(3);
    expect(INTRO_SECONDS).toBeLessThanOrEqual(3);
  });
});
