// All the island's animals in one BatchedMesh (spec Animals §4.4–4.6).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ANIMALS } from '../../src/content/client.js';
import { createHerd, ISLAND_SCALE } from '../../src/animals/herd.js';
import { drawCalls } from '../../src/core/draw-calls.js';
import { seeded } from '../../src/core/random.js';

const DAY = { weather: 'sun', time: 'day' };
const NIGHT = { weather: 'sun', time: 'night' };
const list = Object.values(ANIMALS).map((a, i) => ({ ...a, hidden: Boolean(a.hidden), x: (i % 7) * 1.5, z: Math.floor(i / 7) * 1.5, ground: 0 }));
const make = (opts = {}) => createHerd(list, { sky: DAY, rand: seeded(3), ...opts });
const down = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));

describe('createHerd', () => {
  it('draws every animal in one call', () => {
    const herd = make();
    expect(herd.mesh).toBeInstanceOf(THREE.BatchedMesh);
    expect(herd.animals).toHaveLength(list.length);
    expect(drawCalls(herd.mesh)).toBe(1);
  });

  it('keeps night animals away by day, and brings them out at night over a moment', () => {
    const herd = make();
    expect(herd.isOut('owl')).toBe(false);
    expect(herd.isOut('lion')).toBe(true);
    herd.setSky(NIGHT);
    expect(herd.isOut('owl')).toBe(true);
    herd.update(0.3);
    const owl = herd.animals.find((a) => a.slug === 'owl');
    expect(owl.out).toBeGreaterThan(0);
    expect(owl.out).toBeLessThan(1);
    herd.update(1);
    expect(owl.out).toBe(1);
  });

  it('brings the frog out in the rain', () => {
    const herd = make();
    expect(herd.isOut('frog')).toBe(false);
    herd.setSky({ weather: 'rain', time: 'day' }, { instant: true });
    expect(herd.isOut('frog')).toBe(true);
  });

  it('tucks hidden animals down until found, and remembers found ones', () => {
    const herd = make({ found: ['lynx'] });
    expect(herd.isHiding('arctic-fox')).toBe(true);
    expect(herd.isHiding('lynx')).toBe(false);
    expect(herd.isHiding('lion')).toBe(false);
    const before = herd.top('arctic-fox').y;
    expect(herd.find('arctic-fox', { instant: true })).toBe(true);
    expect(herd.find('arctic-fox')).toBe(false);
    expect(herd.isHiding('arctic-fox')).toBe(false);
    expect(herd.top('arctic-fox').y).toBeGreaterThan(before);
  });

  it('picks the animal under a ray, but not one that is away', () => {
    const herd = make();
    herd.update(0);
    const lion = herd.animals.find((a) => a.slug === 'lion');
    expect(herd.pick(down(lion.x, lion.z))).toBe('lion');
    const owl = herd.animals.find((a) => a.slug === 'owl');
    expect(herd.pick(down(owl.x, owl.z))).toBeNull();
  });

  it('refreshes its bounding sphere when picking, as fliers circle and animals grow', () => {
    const herd = make();
    herd.update(0);
    herd.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(1e3, 1e3, 1e3), 0.01);   // stale
    const lion = herd.animals.find((a) => a.slug === 'lion');
    expect(herd.pick(down(lion.x, lion.z))).toBe('lion');
  });

  it('gives a label point just above each animal', () => {
    const herd = make();
    const lion = herd.animals.find((a) => a.slug === 'lion');
    const top = herd.top('lion');
    expect(top.y).toBeGreaterThan(lion.height * lion.scale * 0.9);
    expect(lion.scale).toBeCloseTo(lion.body.size * ISLAND_SCALE);
  });

  it('rests every animal with reduced motion', () => {
    const herd = make();
    herd.setStill(true);
    const a = herd.top('golden-eagle');
    herd.update(3);
    expect(herd.top('golden-eagle')).toEqual(a);
  });

  it('lands animals coming, going or popping up when reduced motion turns on', () => {
    const herd = make();
    herd.setSky(NIGHT);
    herd.find('arctic-fox');
    herd.update(0.2);
    herd.setStill(true);
    const owl = herd.animals.find((a) => a.slug === 'owl');
    const fox = herd.animals.find((a) => a.slug === 'arctic-fox');
    expect(owl.out).toBe(1);
    expect(fox.pop).toBe(1);
  });
});
