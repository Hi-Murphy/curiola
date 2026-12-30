import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { thingModel } from '../../src/island/models.js';
import { drawCalls } from '../../src/core/draw-calls.js';
import { SECTIONS } from '../../src/content/client.js';

const box = (object) => new THREE.Box3().setFromObject(object);

describe('thingModel', () => {
  const meshesOf = (object) => {
    const list = [];
    object.traverse((o) => o.isMesh && list.push(o));
    return list;
  };
  const parts = (model) => model.children.filter((c) => c.userData.motion);

  it('paints plain colours together: the bridge is one mesh, the rock and its butterfly three', () => {
    expect(drawCalls(thingModel('river'))).toBe(1);
    expect(drawCalls(thingModel('rock'))).toBe(3);
  });

  it.each(SECTIONS.nature.things)('builds %s as a few shadow-casting meshes', (slug) => {
    const model = thingModel(slug);
    expect(model.name).toBe(`Thing:${slug}`);
    expect(model.userData.slug).toBe(slug);
    const meshes = meshesOf(model);
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.length).toBeLessThanOrEqual(8);
    expect(meshes.every((m) => m.castShadow)).toBe(true);
    expect(box(model).max.y).toBeLessThan(3.3);
  });

  it('keeps each moving part separate, with its own motion', () => {
    const motions = (slug) => parts(thingModel(slug)).map((p) => p.userData.motion);
    expect(motions('volcano')).toEqual(['smoke', 'smoke', 'smoke']);
    expect(motions('mountain')).toEqual(['circle']);
    expect(motions('rainbow')).toEqual([]);
    expect(motions('tree')).toEqual(['sway']);
    expect(motions('mushroom')).toEqual(['breathe']);
    expect(motions('crystal')).toEqual(['spin']);
    expect(motions('rock')).toEqual(['flutter']);
    expect(motions('river')).toEqual([]);
    expect(motions('cloud')).toEqual(['drift']);
    expect(motions('ocean')).toEqual(['surface', 'spout', 'wave', 'wave', 'wave']);
  });

  it('stays within a draw-call budget', () => {
    const total = SECTIONS.nature.things.reduce((n, slug) => n + meshesOf(thingModel(slug)).length, 0);
    expect(total).toBeLessThanOrEqual(36);
  });

  it('pivots the tree crown on top of the trunk, in the same place as before', () => {
    const tree = thingModel('tree');
    const [crown] = parts(tree);
    expect(crown.position.y).toBeCloseTo(0.65);
    expect(box(crown).min.y).toBeCloseTo(0.52, 2);
    expect(box(tree).max.y).toBeCloseTo(1.7875, 2);
  });

  it('tags the lava to pulse and the rainbow bands to shimmer', () => {
    const materials = (model) => meshesOf(model).map((m) => m.material);
    expect(materials(thingModel('volcano')).some((m) => m.userData.pulse)).toBe(true);
    const bands = materials(thingModel('rainbow')).filter((m) => m.userData.shimmer);
    expect(bands).toHaveLength(1);
    expect(bands[0].vertexColors).toBe(true);
  });

  it('draws the rainbow in one call, each band keeping its colour', () => {
    const rainbow = thingModel('rainbow');
    expect(drawCalls(rainbow)).toBe(1);
    let geo;
    rainbow.traverse((o) => { if (o.isMesh) geo = o.geometry; });
    expect(new Set(geo.getAttribute('band').array)).toEqual(new Set([0, 1, 2, 3, 4, 5]));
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
