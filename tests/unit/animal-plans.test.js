// Animal bodies (spec Animals §5.1): every animal in the content builds from its body plan.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { ANIMALS } from '../../src/content/client.js';
import { PLANS, buildAnimal, animalGeometry, spotOf } from '../../src/animals/plans.js';

const ownStep = (slug) => JSON.parse(readFileSync(`content/things/animals/${slug}.json`, 'utf8')).inside[0];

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

  it('has a body, and the part its own Look inside step points at, on the animal', () => {
    const model = buildAnimal(animal.body);
    const bounds = new THREE.Box3().setFromObject(model).expandByScalar(0.01);
    expect(model.getObjectByName('body') ?? model.getObjectByName('shell')).toBeTruthy();
    const point = spotOf(model, ownStep(slug).at);
    expect(point, ownStep(slug).at).not.toBeNull();
    expect(bounds.containsPoint(point)).toBe(true);
  });
});

describe('spotOf', () => {
  const lion = buildAnimal(ANIMALS.lion.body);

  it('finds a part’s middle, the top of the body for its back and its underside for the belly', () => {
    const body = new THREE.Box3().setFromObject(lion.getObjectByName('body'));
    expect(spotOf(lion, 'back').y).toBeCloseTo(body.max.y);
    expect(spotOf(lion, 'belly').y).toBeCloseTo(body.min.y);
    expect(spotOf(lion, 'mane').x).toBeGreaterThan(body.max.x - 0.1);   // the mane is at the front
    expect(spotOf(lion, 'tail').x).toBeLessThan(body.min.x + 0.05);    // the tail at the back
  });

  it('falls back to a nearby part, and gives null when the animal has none', () => {
    const duck = buildAnimal(ANIMALS.duck.body);
    expect(spotOf(duck, 'nose')).toEqual(spotOf(duck, 'beak'));       // a bird's nose is its beak
    expect(spotOf(lion, 'feet').y).toBeLessThan(0.05);                 // a four-legged animal's feet: the bottom of a leg
    expect(spotOf(lion, 'wings')).toBeNull();
  });

  it('points at a walking fish’s walking fins, not its side fins', () => {
    const mudskipper = buildAnimal(ANIMALS.mudskipper.body);
    const body = new THREE.Box3().setFromObject(mudskipper.getObjectByName('body'));
    expect(spotOf(mudskipper, 'fins').y).toBeLessThan(body.min.y);      // the walking fins reach below the body
  });
});
