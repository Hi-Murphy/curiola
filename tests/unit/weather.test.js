import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createRain, createSnow } from '../../src/island/weather.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { drawCalls } from '../../src/core/draw-calls.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

const layout = SECTIONS.nature.island;
const ways = buildWaterways(layout);
const yOf = (mesh, i) => {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixPosition(m).y;
};

describe('createRain', () => {
  const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });

  it('has drops, grey clouds, ripples and puddles', () => {
    for (const name of ['Drops', 'RainClouds', 'Ripples', 'Puddles']) expect(rain.group.getObjectByName(name), name).toBeTruthy();
    expect(rain.group.getObjectByName('Drops').count).toBe(600);
  });

  it('draws its drops, clouds, ripples and puddles in one call each', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    expect(rain.group.getObjectByName('Ripples').isInstancedMesh).toBe(true);
    expect(rain.group.getObjectByName('Puddles').isInstancedMesh).toBe(true);
    expect(drawCalls(rain.group)).toBe(4);
  });

  it('grows each ripple and fades it out by going dark', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    const ripples = rain.group.getObjectByName('Ripples');
    rain.update(0.016, 0.3);
    const shades = Array.from({ length: ripples.count }, (_, i) => ripples.instanceColor.getX(i));
    expect(Math.max(...shades)).toBeLessThanOrEqual(0.75);
    expect(Math.min(...shades)).toBeGreaterThanOrEqual(0);
    rain.setAmount(0);
    rain.update(0.016, 0.4);
    expect(Array.from({ length: ripples.count }, (_, i) => ripples.instanceColor.getX(i)).every((s) => s === 0)).toBe(true);
  });

  it('makes the drops fall and start again at the top', () => {
    const drops = rain.group.getObjectByName('Drops');
    const before = Array.from({ length: drops.count }, (_, i) => yOf(drops, i));
    rain.update(0.05, 1);
    const fell = before.filter((y, i) => yOf(drops, i) < y).length;
    expect(fell).toBeGreaterThan(drops.count * 0.9);
    for (let i = 0; i < 100; i++) rain.update(0.1, 1 + i * 0.1);
    for (let i = 0; i < drops.count; i += 50) {
      expect(yOf(drops, i)).toBeGreaterThan(0);
      expect(yOf(drops, i)).toBeLessThan(5);
    }
  });
});

describe('falling with a long frame', () => {
  it('wraps around the top however far a frame falls', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    const drops = rain.group.getObjectByName('Drops');
    rain.update(5, 1);                                  // 30 units in one step: several laps
    for (let i = 0; i < drops.count; i++) {
      expect(yOf(drops, i)).toBeGreaterThanOrEqual(0.1 - 1e-6);
      expect(yOf(drops, i)).toBeLessThan(4.5 + 1e-6);
    }
  });
});

describe('createSnow', () => {
  it('has flakes and a snowman at the island prop', () => {
    const snow = createSnow({ rand: seeded(9), props: layout.props });
    expect(snow.group.getObjectByName('Flakes').count).toBe(500);
    const snowman = snow.group.getObjectByName('Snowman');
    expect(snowman.position.x).toBeCloseTo(layout.props.snowman.x);
    expect(snowman.position.z).toBeCloseTo(layout.props.snowman.z);
    const flakes = snow.group.getObjectByName('Flakes');
    const before = Array.from({ length: flakes.count }, (_, i) => yOf(flakes, i));
    snow.update(0.1, 0);
    expect(before.filter((y, i) => yOf(flakes, i) < y).length).toBeGreaterThan(flakes.count * 0.9);
  });

  it('draws the snowman in one call', () => {
    const snow = createSnow({ rand: seeded(9), props: layout.props });
    expect(drawCalls(snow.group.getObjectByName('Snowman'))).toBe(1);
  });

  it('skips the snowman when the island has no spot for it', () => {
    expect(createSnow({ rand: seeded(9), props: undefined }).group.getObjectByName('Snowman')).toBeUndefined();
  });
});

describe('weather fades', () => {
  it('fades rain and snow in and out', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    rain.setAmount(0.5);
    expect(rain.group.getObjectByName('Drops').material.opacity).toBeCloseTo(0.35);
    const puddle = new THREE.Matrix4();
    rain.group.getObjectByName('Puddles').getMatrixAt(0, puddle);
    expect(new THREE.Vector3().setFromMatrixScale(puddle).x).toBeCloseTo(0.7);
    const snow = createSnow({ rand: seeded(9), props: layout.props });
    snow.setAmount(0.25);
    expect(snow.group.getObjectByName('Flakes').material.opacity).toBeCloseTo(0.25);
    expect(snow.group.getObjectByName('Snowman').scale.x).toBeCloseTo(0.25);
  });

  it('drifts the rain clouds', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    const clouds = rain.group.getObjectByName('RainClouds');
    rain.update(0.1, 2);
    expect(clouds.position.x).not.toBe(0);
  });
});

describe('rain on an island without a river', () => {
  it('ripples the sea and lays puddles only where the island says, at its ground height', () => {
    const onLand = (x, z) => x > 0 && Math.hypot(x, z) < 4;
    const rain = createRain({ rand: seeded(9), onLand, heightAt: () => 0.3 });
    const puddles = rain.group.getObjectByName('Puddles');
    expect(puddles.count).toBe(3);
    for (let i = 0; i < puddles.count; i++) {
      const m = new THREE.Matrix4();
      puddles.getMatrixAt(i, m);
      const p = new THREE.Vector3().setFromMatrixPosition(m);
      expect(onLand(p.x, p.z)).toBe(true);
      expect(p.y).toBeCloseTo(0.312);
    }
    expect(rain.group.getObjectByName('Ripples')).toBeTruthy();
  });
});
