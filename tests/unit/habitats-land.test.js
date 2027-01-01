// The Animals island land (spec Animals §4.1): habitat weights, land shapes and the ground mesh.
import { describe, it, expect } from 'vitest';
import { SECTIONS } from '../../src/content/client.js';
import { SEA_Y } from '../../src/island/shape.js';
import { createLand, habitatCentre } from '../../src/habitats/land.js';
import { buildGround } from '../../src/habitats/ground.js';
import { setSnow } from '../../src/island/looks.js';

const land = createLand(SECTIONS.animals.island.habitats);
const samples = [];
for (let x = -5; x <= 5; x += 0.5) for (let z = -5; z <= 5; z += 0.5) if (land.inland(x, z) > 0) samples.push([x, z]);

describe('habitatCentre', () => {
  it('maps north–south / west–east to the island: north is away from the camera, east is to its right', () => {
    expect(habitatCentre([-1, 0]).x).toBeLessThan(0);                 // north: toward -x, -z
    expect(habitatCentre([-1, 0]).z).toBeLessThan(0);
    const east = habitatCentre([0, 1]);
    expect(east.x).toBeGreaterThan(0);                                // east: toward +x, -z (screen right)
    expect(east.z).toBeLessThan(0);
  });
});

describe('createLand', () => {
  it('puts every land habitat on land, and it owns its centre', () => {
    for (const h of land.land) {
      expect(land.inland(h.x, h.z), h.id).toBeGreaterThan(1);
      expect(land.weightOf(h.id, h.x, h.z), h.id).toBeGreaterThan(0.9);
      expect(land.habitatAt(h.x, h.z).id, h.id).toBe(h.id);
    }
  });

  it('puts every sea habitat out in the water, and it owns its centre', () => {
    for (const h of land.sea) {
      expect(land.inland(h.x, h.z), h.id).toBeLessThan(-0.3);
      expect(land.habitatAt(h.x, h.z).id, h.id).toBe(h.id);
      expect(land.weightOf(h.id, h.x, h.z), h.id).toBe(0);
    }
  });

  it('gives weights that sum to 1, so colours and hills blend', () => {
    for (const [x, z] of samples) {
      const sum = land.weights(x, z).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 6);
    }
  });

  it('blends borders: somewhere between two habitats both count', () => {
    const mixed = samples.filter(([x, z]) => {
      const ws = land.weights(x, z).sort((a, b) => b - a);
      return ws[1] > 0.25;
    });
    expect(mixed.length).toBeGreaterThan(10);
  });

  it('shapes the land: a snowy peak, a pond holding water, wet mangrove, a seabed under the sea', () => {
    const at = (id) => land.byId.get(id);
    const height = (id) => land.heightAt(at(id).x, at(id).z);
    expect(height('mountains')).toBeGreaterThan(1);
    expect(height('pond')).toBeLessThan(SEA_Y);                        // the sea slab shows through as pond water
    expect(Math.abs(height('mangrove') - SEA_Y)).toBeLessThan(0.15);
    expect(height('savanna')).toBeGreaterThan(SEA_Y);
    expect(land.heightAt(6.5, 6.5)).toBeGreaterThanOrEqual(-0.66);     // never through the soil slab
    expect(land.heightAt(6.5, 6.5)).toBeLessThan(SEA_Y);
  });
});

describe('buildGround', () => {
  const ground = buildGround(land);

  it('is one smooth, vertex-coloured mesh that takes shadows', () => {
    expect(ground.name).toBe('HabitatGround');
    expect(ground.geometry.getAttribute('color')).toBeTruthy();
    expect(ground.material.vertexColors).toBe(true);
    expect(ground.material.flatShading).toBe(false);
    expect(ground.receiveShadow).toBe(true);
  });

  it('follows the land heights', () => {
    const pos = ground.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i += 997) expect(pos.getY(i)).toBeCloseTo(land.heightAt(pos.getX(i), pos.getZ(i)), 5);
  });

  it('whitens in snow through its shader', () => {
    setSnow(ground, 1);
    expect(ground.material.userData.paintSnow.uniform.value).toBeCloseTo(0.82);
    setSnow(ground, 0);
    expect(ground.material.userData.paintSnow.uniform.value).toBe(0);
  });
});
