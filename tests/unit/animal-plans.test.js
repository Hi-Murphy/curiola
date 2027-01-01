// Animal bodies (spec Animals §5.1): every animal in the content builds from its body plan.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ANIMALS } from '../../src/content/client.js';
import { PLANS, buildAnimal, animalGeometry } from '../../src/animals/plans.js';

const FLOATING = new Set(['whale', 'fish', 'insect']);   // built round their middle: they swim or fly

describe('body plans', () => {
  it('cover every plan the animals use', () => {
    for (const a of Object.values(ANIMALS)) expect(PLANS[a.body.plan], a.slug).toBeTypeOf('function');
  });

  it('refuse an unknown plan', () => {
    expect(() => buildAnimal({ plan: 'dragon', color: '#ffffff', size: 1 })).toThrow('Unknown body plan "dragon"');
  });
});

describe.each(Object.values(ANIMALS).map((a) => [a.slug, a]))('%s', (slug, animal) => {
  const geometry = animalGeometry(animal.body);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = box.getSize(new THREE.Vector3());

  it('is one painted geometry: position, normal and colour', () => {
    expect(Object.keys(geometry.attributes).sort()).toEqual(['color', 'normal', 'position']);
    expect(geometry.index).toBeNull();
    expect(geometry.getAttribute('position').count).toBeLessThan(8000);
  });

  it('is animal-sized: about half a unit, never huge', () => {
    const longest = Math.max(size.x, size.y, size.z);
    expect(longest).toBeGreaterThan(0.12);
    expect(longest).toBeLessThan(1.7);
  });

  it('stands on the ground (swimmers and fliers are built round their middle)', () => {
    if (FLOATING.has(animal.body.plan) || animal.body.spread) expect(box.min.y).toBeLessThan(0);
    else expect(box.min.y).toBeGreaterThan(-0.03);
  });
});
