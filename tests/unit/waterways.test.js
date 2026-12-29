import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { islandRadius, coastRing, riverCurve, TILE, SEA_Y, SAND_R } from '../../src/island/shape.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { mergeByMaterial } from '../../src/core/merge.js';
import { SECTIONS } from '../../src/content/client.js';

const layout = SECTIONS.nature.island;
const ways = buildWaterways(layout);
const angleOf = (p) => Math.atan2(p.z, p.x);
const radiusOf = (p) => Math.hypot(p.x, p.z);

describe('shape', () => {
  it('wobbles the coastline around the sand radius', () => {
    const radii = Array.from({ length: 72 }, (_, k) => islandRadius((k / 72) * Math.PI * 2));
    expect(Math.min(...radii)).toBeGreaterThan(SAND_R - 0.55);
    expect(Math.max(...radii)).toBeLessThan(SAND_R + 0.55);
  });

  it('keeps the coast ring in the sea and on the tile', () => {
    for (let k = 0; k < 72; k++) {
      const theta = (k / 72) * Math.PI * 2;
      const p = coastRing(theta);
      expect(radiusOf(p)).toBeGreaterThan(islandRadius(theta) + 0.2);
      expect(Math.abs(p.x)).toBeLessThan(TILE / 2);
      expect(Math.abs(p.z)).toBeLessThan(TILE / 2);
      expect(p.y).toBe(SEA_Y);
    }
  });

  it('runs the river through the data points', () => {
    const curve = riverCurve(layout.river);
    expect(curve.getPointAt(0).x).toBeCloseTo(layout.river[0][0]);
    expect(curve.getPointAt(1).z).toBeCloseTo(layout.river.at(-1)[1]);
  });
});

describe('buildWaterways', () => {
  it('has every dock and one home', () => {
    expect([...ways.docks.keys()]).toEqual(['home', 'east', 'north', 'west', 'river-mid', 'river-top']);
    expect(ways.home.id).toBe('home');
  });

  it('puts coast boats in the sea and river boats on the river', () => {
    const east = ways.docks.get('east');
    expect(east.water).toBe('sea');
    expect(radiusOf(east.boat)).toBeGreaterThan(islandRadius(angleOf(east.boat)) + 0.2);
    const mid = ways.docks.get('river-mid');
    expect(mid.water).toBe('river');
    const fraction = layout.docks.find((d) => d.id === 'river-mid').river;
    expect(mid.boat.distanceTo(ways.river.getPointAt(fraction))).toBeLessThan(0.01);
  });

  it('gives each dock a pier and a spot where Ola waits', () => {
    for (const dock of ways.docks.values()) {
      expect(dock.pier.length).toBeGreaterThan(0.2);
      expect(dock.stand.distanceTo(dock.boat)).toBeLessThan(0.9);
    }
  });

  it('sails from the home dock up the river through its mouth', () => {
    const path = ways.path('home', 'river-top');
    expect(path[0].distanceTo(ways.home.boat)).toBeCloseTo(0);
    expect(path.at(-1).distanceTo(ways.docks.get('river-top').boat)).toBeCloseTo(0);
    expect(path.some((p) => p.distanceTo(ways.river.getPointAt(0)) < 0.01)).toBe(true);
  });

  it('sails around the island, never across it', () => {
    for (const p of ways.path('east', 'west')) {
      expect(radiusOf(p)).toBeGreaterThan(islandRadius(angleOf(p)) + 0.2);
    }
  });

  it('stays put when the dock is the same', () => {
    expect(ways.path('north', 'north')).toHaveLength(1);
  });
});

describe('mergeByMaterial', () => {
  it('merges meshes that share a material look into one mesh each', () => {
    const group = new THREE.Group();
    const red = () => new THREE.MeshStandardMaterial({ color: '#ff0000' });
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), red()), new THREE.Mesh(new THREE.SphereGeometry(), red()));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: '#00ff00' })));
    const merged = mergeByMaterial(group, { shadows: true });
    expect(merged.children).toHaveLength(2);
    expect(merged.children.every((m) => m.castShadow && m.receiveShadow)).toBe(true);
  });

  it('keeps differently tagged materials apart', () => {
    const group = new THREE.Group();
    const tagged = (userData) => {
      const material = new THREE.MeshStandardMaterial({ color: '#ffffff' });
      Object.assign(material.userData, userData);
      return new THREE.Mesh(new THREE.BoxGeometry(), material);
    };
    group.add(tagged({}), tagged({ snow: 0.5 }), tagged({ nightGlow: true }), tagged({ snow: 0.5 }));
    expect(mergeByMaterial(group).children).toHaveLength(3);
  });

  it('keeps shimmering bands apart', () => {
    const group = new THREE.Group();
    const band = (shimmer) => {
      const material = new THREE.MeshStandardMaterial({ color: '#ffffff' });
      material.userData.shimmer = shimmer;
      return new THREE.Mesh(new THREE.BoxGeometry(), material);
    };
    group.add(band(0), band(1), band(1));
    expect(mergeByMaterial(group).children).toHaveLength(2);
  });
});
