import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { thingModel } from '../../src/island/models.js';
import { SECTIONS } from '../../src/content/client.js';

const box = (object) => new THREE.Box3().setFromObject(object);

describe('thingModel', () => {
  it.each(SECTIONS.nature.things)('builds %s as a few shadow-casting meshes', (slug) => {
    const model = thingModel(slug);
    expect(model.name).toBe(`Thing:${slug}`);
    expect(model.userData.slug).toBe(slug);
    const meshes = model.children.filter((c) => c.isMesh);
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.length).toBeLessThanOrEqual(8);
    expect(meshes.every((m) => m.castShadow)).toBe(true);
    expect(box(model).max.y).toBeLessThan(3.3);
  });

  it('makes the volcano the tallest thing on the ground', () => {
    expect(box(thingModel('volcano')).max.y).toBeGreaterThan(2);
  });

  it('floats the cloud and sinks the ocean into the sea', () => {
    expect(box(thingModel('cloud')).min.y).toBeGreaterThan(1.5);
    const ocean = box(thingModel('ocean'));
    expect(ocean.min.y).toBeLessThan(0);
    expect(ocean.max.y).toBeLessThan(0.4);
  });

  it('uses a wooden sign for things without a model', () => {
    const sign = thingModel('castle');
    expect(sign.name).toBe('Thing:castle');
    expect(box(sign).max.y).toBeGreaterThan(0.5);
  });
});
