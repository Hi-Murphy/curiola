// The Animals island layout rules (spec Animals §4): animals in their habitats, Ola beside them, props out of the way.
import { describe, it, expect } from 'vitest';
import { SECTIONS, ANIMALS } from '../../src/content/client.js';
import { createLand, frontOf, viewOffset } from '../../src/habitats/land.js';
import { animalSpots, olaSpot } from '../../src/habitats/layout.js';
import { buildProps, blocksView, COUNTS, FILL } from '../../src/habitats/props.js';
import { TILE } from '../../src/island/shape.js';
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

  it('stands beside the animals as the camera first sees them (more to the side than in front or behind), on wide and narrow screens', () => {
    for (const turn of [0, section.island.portraitTurn]) {
      for (const h of land.land) {
        const o = olaSpot(land, h, spots.get(h.id), { turn });
        const { along, across } = viewOffset(frontOf(turn), h, o.x, o.z);
        expect(Math.abs(across), `${h.id} (turn ${turn})`).toBeGreaterThan(Math.abs(along));
        expect(land.inland(o.x, o.z), h.id).toBeGreaterThanOrEqual(0.35);
        for (const s of spots.get(h.id)) expect(Math.hypot(o.x - s.x, o.z - s.z), h.id).toBeGreaterThanOrEqual(0.4);
      }
    }
  });
});

describe('props', () => {
  const keepOutFor = (olaSpots) => [
    ...[...spots.values()].flat().map((a) => ({ x: a.x, z: a.z, r: 0.45 })),
    ...olaSpots.map((o) => ({ x: o.x, z: o.z, r: 0.55 })),
    ...section.feathers.map((f) => ({ x: f.x, z: f.z, r: 0.3 })),
  ];
  const seenFor = (olaSpots) => [...[...spots.values()].flat(), ...olaSpots];
  const realistic = keepOutFor([...olas.values()]);
  const seen = seenFor([...olas.values()]);
  const props = buildProps(land, { rand: seeded(5), keepOut: realistic, seen });

  it('merge into at most three meshes that whiten in snow', () => {
    const meshes = props.group.children;
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.length).toBeLessThanOrEqual(3);
    for (const m of meshes) expect(m.material.userData.paintSnow).toBeTruthy();
  });

  it('give every habitat some props', () => {
    for (const h of land.habitats) expect(props.spots.some((p) => p.habitat === h.id), h.id).toBe(true);
  });

  it('give every habitat with props at least half its count of each kind, with the animals, Ola and feathers in the way', () => {
    for (const turn of [0, section.island.portraitTurn]) {
      const turned = land.habitats.map((h) => olaSpot(land, h, spots.get(h.id), { turn }));
      for (const seed of [5, 42, 99]) {
        const built = buildProps(land, { rand: seeded(seed), keepOut: keepOutFor(turned), seen: seenFor(turned), turn });
        for (const h of land.habitats.filter((x) => x.props)) {
          for (const kind of [h.props, FILL[h.props]].filter(Boolean)) {
            const got = built.spots.filter((p) => p.habitat === h.id && p.kind === kind).length;
            expect(got, `${h.id} ${kind} (seed ${seed}, turn ${turn})`).toBeGreaterThanOrEqual((COUNTS[kind] ?? 8) / 2);
          }
        }
      }
    }
  });

  it('stand well inside their habitat, clear of the animals, Ola and feathers (closer only behind them)', () => {
    for (const p of props.spots) {
      const h = land.byId.get(p.habitat);
      if (h.sea) {
        expect(land.inland(p.x, p.z)).toBeLessThan(-0.3);
        continue;
      }
      expect(land.weightOf(h.id, p.x, p.z), h.id).toBeGreaterThanOrEqual(0.8);
      for (const k of realistic) {
        const behind = viewOffset(frontOf(0), k, p.x, p.z).along < -0.15;
        expect(Math.hypot(k.x - p.x, k.z - p.z), h.id).toBeGreaterThan((behind ? 0.6 : 1) * k.r + p.r);
      }
    }
  });

  it('never stand just in front of an animal or Ola, of any habitat, so none hides them', () => {
    for (const p of props.spots) {
      for (const s of seen) expect(blocksView(p.kind, p.x, p.z, p.c, s), `${p.habitat} ${p.kind}`).toBe(false);
    }
    const duck = spots.get('pond')[section.island.habitats.find((h) => h.id === 'pond').animals.indexOf('duck')];
    expect(blocksView('cactus', duck.x + 0.4, duck.z + 0.4, 0.12, duck)).toBe(true);   // a cactus just in front of the Duck would
  });

  it('keep sea props well inside the tile, off its edge', () => {
    const sea = props.spots.filter((p) => land.byId.get(p.habitat).sea);
    expect(sea.length).toBeGreaterThan(0);
    for (const p of sea) expect(Math.max(Math.abs(p.x), Math.abs(p.z)), p.habitat).toBeLessThanOrEqual(TILE / 2 - 0.6);
  });

  it('keep wide-crowned trees a crown apart, so no two tops run into each other', () => {
    for (const seed of [5, 42, 99]) {
      const built = buildProps(land, { rand: seeded(seed), keepOut: realistic, seen });
      for (const h of land.habitats.filter((x) => x.props === 'acacia' || x.props === 'jungle')) {
        const trees = built.spots.filter((p) => p.habitat === h.id && p.kind === h.props);
        expect(trees.length, `${h.id} (seed ${seed})`).toBeGreaterThanOrEqual(h.props === 'acacia' ? 3 : 1);
        const others = built.spots.filter((p) => !trees.includes(p));
        for (let i = 0; i < trees.length; i++) {
          for (let j = i + 1; j < trees.length; j++) {
            expect(Math.hypot(trees[i].x - trees[j].x, trees[i].z - trees[j].z), `${h.id} (seed ${seed})`).toBeGreaterThanOrEqual(0.4);
          }
          for (const o of others) expect(Math.hypot(trees[i].x - o.x, trees[i].z - o.z), `${h.id} (seed ${seed})`).toBeGreaterThan(trees[i].c + o.c);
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
