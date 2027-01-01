import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createClouds } from '../../src/earth/clouds.js';
import { createSpace } from '../../src/earth/space.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../../src/earth/places.js';
import { SECTIONS } from '../../src/content/client.js';
import { EARTH_RADIUS } from '../../src/earth/geo.js';
import { seeded } from '../../src/core/random.js';

const places = earthPlaces(toPlaces(SECTIONS));

describe('createClouds', () => {
  const clouds = createClouds(places, WILD_LANDS, seeded(5));

  it('has a drifting layer, lock clouds and fog, as three meshes', () => {
    expect(clouds.group.children.map((c) => c.name)).toEqual(['DriftClouds', 'LockClouds', 'FogClouds']);
  });

  it('covers soon places but not open ones', () => {
    const lock = clouds.group.getObjectByName('LockClouds').geometry;
    const pos = lock.attributes.position;
    const dir = new THREE.Vector3();
    const near = (id) => {
      const { center, radius } = places.find((p) => p.id === id);
      for (let i = 0; i < pos.count; i++) if (dir.fromBufferAttribute(pos, i).normalize().angleTo(center) < radius) return true;
      return false;
    };
    expect(near('city')).toBe(true);
    expect(near('nature')).toBe(false);
    expect(near('animals')).toBe(false);
  });

  it('floats above the ground and drifts', () => {
    const drift = clouds.group.getObjectByName('DriftClouds');
    drift.geometry.computeBoundingSphere();
    expect(drift.geometry.boundingSphere.radius).toBeGreaterThan(EARTH_RADIUS + 0.4);
    clouds.update(1);
    expect(drift.rotation.y).toBeGreaterThan(0);
  });

  it('setOpacity() fades every layer', () => {
    clouds.setOpacity(0.3);
    for (const mesh of clouds.group.children) expect(mesh.material.opacity).toBeCloseTo(0.3 * mesh.userData.baseOpacity);
  });
});

describe('createSpace', () => {
  it('builds stars plus the bodies it is given, with label anchors', () => {
    const space = createSpace(['moon', 'station'], seeded(6));
    expect(space.group.getObjectByName('Stars')).toBeTruthy();
    expect(space.group.getObjectByName('Moon')).toBeTruthy();
    expect(space.group.getObjectByName('Station')).toBeTruthy();
    expect(space.objects.get('station').name).toBe('Station');
    expect(space.anchors.get('moon').y).toBeGreaterThan(space.group.getObjectByName('Moon').position.y);
    expect(() => space.update(0.016)).not.toThrow();
  });

  it('skips bodies that are not in the content', () => {
    const space = createSpace([], seeded(6));
    expect(space.group.getObjectByName('Moon')).toBeUndefined();
    expect(space.anchors.size).toBe(0);
  });
});
