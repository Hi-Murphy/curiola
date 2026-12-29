// The Nature island's layout rules, checked against the real data and models.
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { buildWaterways } from '../../src/island/waterways.js';
import { standSpot } from '../../src/island/travel.js';
import { thingModel } from '../../src/island/models.js';
import { islandRadius } from '../../src/island/shape.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';
import { loadContent } from '../../src/content/load.js';

const layout = SECTIONS.nature.island;
const ways = buildWaterways(layout);
const things = SECTIONS.nature.things.map((slug) => THINGS[slug]);
const full = loadContent(resolve('content')).things;   // the browser copy has no quiz
const docks = [...ways.docks.values()];
const EDGE = 6.75;

// Each thing placed like src/scenes/island.js does, with its xz footprint.
const placed = things.map((thing) => {
  const model = thingModel(thing.slug);
  model.position.set(thing.island.x, 0, thing.island.z);
  model.rotation.y = THREE.MathUtils.degToRad(thing.island.turn ?? 0);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  return {
    slug: thing.slug,
    box,
    x: (box.min.x + box.max.x) / 2,
    z: (box.min.z + box.max.z) / 2,
    r: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2,
  };
});

const gap = (p, t) => Math.hypot(p.x - t.x, p.z - t.z) - t.r;
const onLand = (p) => Math.hypot(p.x, p.z) < islandRadius(Math.atan2(p.z, p.x));
const riverSamples = Array.from({ length: 2001 }, (_, i) => ways.river.getPointAt(i / 2000));
const toRiver = (p) => Math.min(...riverSamples.map((q) => q.distanceTo(p)));
const toRiverXZ = (p) => Math.min(...riverSamples.map((q) => Math.hypot(q.x - p.x, q.z - p.z)));

/** Points of a path plus the midpoint of each segment. */
const sampled = (points) => points.flatMap((p, i) => (i ? [points[i - 1].clone().lerp(p, 0.5), p] : [p]));

describe('Nature island layout', () => {
  it('stands Ola on land, out of the river and clear of every model', () => {
    for (const thing of things) {
      const spot = standSpot(thing, ways);
      expect(onLand(spot), `${thing.slug} stand on land`).toBe(true);
      expect(toRiverXZ(spot), `${thing.slug} stand out of the river`).toBeGreaterThanOrEqual(0.38);
      for (const t of placed) expect(gap(spot, t), `${thing.slug} stand vs ${t.slug}`).toBeGreaterThanOrEqual(0.15);
    }
  });

  it('parks the boat clear of every model', () => {
    for (const dock of docks) {
      for (const t of placed) expect(gap(dock.boat, t), `${dock.id} boat vs ${t.slug}`).toBeGreaterThanOrEqual(0.7);
    }
  });

  it('never sails through a model (or under the bridge)', () => {
    for (const a of docks) {
      for (const b of docks) {
        if (a === b) continue;
        for (const p of sampled(ways.path(a.id, b.id))) {
          for (const t of placed) {
            const min = t.slug === 'ocean' ? 0.15 : 0.35;
            expect(gap(p, t), `${a.id}→${b.id} vs ${t.slug}`).toBeGreaterThanOrEqual(min);
          }
        }
      }
    }
  });

  it('keeps coast piers short of the boat and on the tile', () => {
    for (const dock of docks.filter((d) => d.water === 'sea')) {
      const { start, heading, length } = dock.pier;
      const tip = start.clone().add(new THREE.Vector3(Math.cos(heading), 0, Math.sin(heading)).multiplyScalar(length));
      expect(Math.hypot(tip.x - dock.boat.x, tip.z - dock.boat.z), `${dock.id} tip to boat`).toBeGreaterThanOrEqual(0.3);
      for (const p of [start, tip]) {
        expect(Math.abs(p.x), `${dock.id} pier x`).toBeLessThan(6.7);
        expect(Math.abs(p.z), `${dock.id} pier z`).toBeLessThan(6.7);
      }
    }
  });

  it('keeps every model on the tile', () => {
    for (const { slug, box } of placed) {
      for (const v of [box.min.x, box.max.x, box.min.z, box.max.z]) expect(Math.abs(v), slug).toBeLessThanOrEqual(EDGE);
    }
  });

  it('parks river boats on the river and coast boats in the sea', () => {
    for (const dock of docks) {
      if (dock.water === 'river') expect(toRiver(dock.boat), dock.id).toBeLessThan(0.01);
      else expect(Math.hypot(dock.boat.x, dock.boat.z), dock.id).toBeGreaterThan(islandRadius(Math.atan2(dock.boat.z, dock.boat.x)) + 0.2);
    }
  });

  it('mixes up where the right quiz answer is', () => {
    expect(new Set(things.map((t) => full[t.slug].quiz.answer)).size).toBeGreaterThan(1);
  });

  it('rule 8: props and low feathers stand on land, clear of every model', () => {
    const spots = [
      ...Object.entries(layout.props).map(([id, s]) => ({ id, x: s.x, z: s.z, clear: 0.3 })),
      ...SECTIONS.nature.feathers.filter((f) => f.y < 1).map((f) => ({ id: `feather:${f.id}`, x: f.x, z: f.z, clear: 0.15 })),
    ];
    for (const s of spots) {
      expect(onLand(s), s.id).toBe(true);
      for (const t of placed) expect(gap(s, t), `${s.id} vs ${t.slug}`).toBeGreaterThan(s.clear);
    }
  });

  it('rule 9: high feathers float above whatever is under them', () => {
    for (const f of SECTIONS.nature.feathers.filter((f) => f.y >= 1)) {
      for (const t of placed) {
        if (gap(f, t) < 0) expect(f.y, `${f.id} over ${t.slug}`).toBeGreaterThan(t.box.max.y + 0.1);
      }
    }
  });
});
