// The Animals island layout rules (spec Animals §4): animals in their habitats, Ola beside them, props out of the way.
import { describe, it, expect } from 'vitest';
import { SECTIONS, ANIMALS } from '../../src/content/client.js';
import { createLand } from '../../src/habitats/land.js';
import { animalSpots, olaSpot } from '../../src/habitats/layout.js';
import { buildProps, COUNTS } from '../../src/habitats/props.js';
import { seeded } from '../../src/core/random.js';

const section = SECTIONS.animals;
const land = createLand(section.island.habitats);
const spots = new Map(land.habitats.map((h) => [h.id, animalSpots(land, h, h.animals.length)]));
const olas = new Map(land.habitats.map((h) => [h.id, olaSpot(land, h, spots.get(h.id))]));

describe('animal spots', () => {
  it('give every animal a spot', () => {
    for (const h of land.habitats) expect(spots.get(h.id), h.id).toHaveLength(h.animals.length);
    expect([...spots.values()].flat()).toHaveLength(Object.keys(ANIMALS).length);
  });

  it('keep land animals well inside their habitat, and sea animals in their water', () => {
    for (const h of land.habitats) {
      for (const s of spots.get(h.id)) {
        if (h.sea) {
          expect(land.inland(s.x, s.z), h.id).toBeLessThan(-0.3);
        } else {
          expect(land.inland(s.x, s.z), h.id).toBeGreaterThan(0.5);
          expect(land.weightOf(h.id, s.x, s.z), h.id).toBeGreaterThanOrEqual(0.7);
        }
      }
    }
  });

  it('keep a habitat’s animals apart', () => {
    for (const [id, list] of spots) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) expect(Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z), id).toBeGreaterThan(0.3);
      }
    }
  });
});

describe('Ola’s spot', () => {
  it('is on land, beside the animals and not on top of them', () => {
    for (const h of land.habitats) {
      const o = olas.get(h.id);
      expect(land.inland(o.x, o.z), h.id).toBeGreaterThanOrEqual(0.35);
      for (const s of spots.get(h.id)) expect(Math.hypot(o.x - s.x, o.z - s.z), h.id).toBeGreaterThanOrEqual(0.4);
    }
  });

  it('is in or next to its habitat', () => {
    for (const h of land.land) expect(Math.hypot(olas.get(h.id).x - h.x, olas.get(h.id).z - h.z), h.id).toBeLessThanOrEqual(1.3);
  });
});

describe('props', () => {
  const realistic = [
    ...[...spots.values()].flat().map((a) => ({ x: a.x, z: a.z, r: 0.45 })),
    ...[...olas.values()].map((o) => ({ x: o.x, z: o.z, r: 0.55 })),
    ...section.feathers.map((f) => ({ x: f.x, z: f.z, r: 0.3 })),
  ];
  const props = buildProps(land, { rand: seeded(5), keepOut: realistic });

  it('merge into at most three meshes that whiten in snow', () => {
    const meshes = props.group.children;
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.length).toBeLessThanOrEqual(3);
    for (const m of meshes) expect(m.material.userData.paintSnow).toBeTruthy();
  });

  it('give every habitat some props', () => {
    for (const h of land.habitats) expect(props.spots.some((p) => p.habitat === h.id), h.id).toBe(true);
  });

  it('give every habitat with props at least half its count, with the animals, Ola and feathers in the way', () => {
    for (const seed of [5, 42, 99]) {
      const built = buildProps(land, { rand: seeded(seed), keepOut: realistic });
      for (const h of land.habitats.filter((x) => x.props)) {
        const got = built.spots.filter((p) => p.habitat === h.id).length;
        expect(got, `${h.id} (seed ${seed})`).toBeGreaterThanOrEqual((COUNTS[h.props] ?? 8) / 2);
      }
    }
  });

  it('stand well inside their habitat, in its back half, clear of the animals', () => {
    for (const p of props.spots) {
      const h = land.byId.get(p.habitat);
      if (h.sea) {
        expect(land.inland(p.x, p.z)).toBeLessThan(-0.3);
        continue;
      }
      expect(land.weightOf(h.id, p.x, p.z), h.id).toBeGreaterThanOrEqual(0.8);
      expect((p.x - h.x) + (p.z - h.z), h.id).toBeLessThanOrEqual(0.15);
      for (const k of realistic) expect(Math.hypot(k.x - p.x, k.z - p.z), h.id).toBeGreaterThan(k.r + p.r);
    }
  });

  it('keep wide-crowned trees a crown apart, so no two tops run into each other', () => {
    for (const seed of [5, 42, 99]) {
      const built = buildProps(land, { rand: seeded(seed), keepOut: realistic });
      for (const h of land.habitats.filter((x) => x.props === 'acacia' || x.props === 'jungle')) {
        const trees = built.spots.filter((p) => p.habitat === h.id);
        expect(trees.length, `${h.id} (seed ${seed})`).toBeGreaterThanOrEqual(3);
        for (let i = 0; i < trees.length; i++) {
          for (let j = i + 1; j < trees.length; j++) {
            expect(Math.hypot(trees[i].x - trees[j].x, trees[i].z - trees[j].z), `${h.id} (seed ${seed})`).toBeGreaterThanOrEqual(0.4);
          }
        }
      }
    }
  });
});

describe('golden feathers', () => {
  it('float half a unit over the ground, clear of the animals', () => {
    for (const f of section.feathers) {
      const lift = f.y - land.heightAt(f.x, f.z);
      expect(lift, f.id).toBeGreaterThanOrEqual(0.3);
      expect(lift, f.id).toBeLessThanOrEqual(1);
      for (const s of [...spots.values()].flat()) expect(Math.hypot(s.x - f.x, s.z - f.z), f.id).toBeGreaterThan(0.3);
    }
  });
});
