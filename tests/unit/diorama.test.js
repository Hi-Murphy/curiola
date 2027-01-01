import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildDiorama, buildTile } from '../../src/island/diorama.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { islandRadius, GRASS_R, RIVER_Y, SEA_Y } from '../../src/island/shape.js';
import { drawCalls } from '../../src/core/draw-calls.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

const layout = SECTIONS.nature.island;
const ways = buildWaterways(layout);
const things = SECTIONS.nature.things.map((s) => THINGS[s]);
const avoid = things.map((t) => ({ x: t.island.x, z: t.island.z, r: 1 }));
const diorama = buildDiorama(layout, ways, { rand: seeded(5), avoid });

const vertices = (mesh) => {
  const pos = mesh.geometry.attributes.position;
  return Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i));
};

describe('buildDiorama', () => {
  it('draws the island tile in at most 13 calls', () => {
    expect(drawCalls(diorama)).toBeLessThanOrEqual(13);
  });

  it('has every layer', () => {
    for (const name of ['Ground', 'Sea', 'Sand', 'Grass', 'River', 'Piers', 'Decor', 'Fluff']) {
      expect(diorama.getObjectByName(name), name).toBeTruthy();
    }
  });

  it('the river sits on the grass and slopes down to the sea', () => {
    const ys = vertices(diorama.getObjectByName('River')).map((v) => v.y);
    for (const y of ys) {
      expect(y).toBeGreaterThanOrEqual(SEA_Y);
      expect(y).toBeLessThanOrEqual(RIVER_Y + 1e-6);
    }
    expect(Math.max(...ys)).toBeCloseTo(RIVER_Y);
    expect(Math.min(...ys)).toBeLessThan(SEA_Y + 0.05);
  });

  it('builds one pier per dock', () => {
    expect(diorama.getObjectByName('Piers').userData.count).toBe(layout.docks.length);
  });

  it('keeps trees and bushes on the grass and clear of the things', () => {
    const decor = diorama.getObjectByName('Decor');
    for (const mesh of decor.children) {
      for (const v of vertices(mesh)) {
        expect(Math.hypot(v.x, v.z)).toBeLessThan(islandRadius(Math.atan2(v.z, v.x), GRASS_R) + 0.2);
        for (const a of avoid) expect(Math.hypot(v.x - a.x, v.z - a.z)).toBeGreaterThan(0.6);
      }
    }
  });

  it('casts and receives shadows on the island', () => {
    expect(diorama.getObjectByName('Grass').receiveShadow).toBe(true);
    expect(diorama.getObjectByName('Decor').children.every((m) => m.castShadow)).toBe(true);
  });
});

describe('buildTile', () => {
  it('is the rock and soil slabs and the sea, shared by every island', () => {
    const tile = buildTile();
    expect(tile.name).toBe('Tile');
    expect(tile.getObjectByName('Ground')).toBeTruthy();
    expect(tile.getObjectByName('Sea').material.transparent).toBe(true);
    expect(diorama.getObjectByName('Tile')).toBeTruthy();
  });
});
