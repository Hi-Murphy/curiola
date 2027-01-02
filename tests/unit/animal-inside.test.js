// Look inside an animal (spec Animals §6.2): glass, the group's inner parts, and three steps.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ANIMALS } from '../../src/content/client.js';
import { createInside } from '../../src/animals/inside.js';
import { spotOf, buildAnimal } from '../../src/animals/plans.js';

const parts = (inside) => ['Backbone', 'Lungs', 'Gills', 'Marker'].filter((name) => inside.group.getObjectByName(name));

describe('createInside', () => {
  it('shows a mammal’s backbone and lungs, the rest of it as glass', () => {
    const inside = createInside(ANIMALS.lion);
    expect(parts(inside)).toEqual(['Backbone', 'Lungs', 'Marker']);
    const glass = [];
    inside.group.traverse((o) => { if (o.isMesh && o.material.transparent) glass.push(o); });
    expect(glass.length).toBeGreaterThan(10);
    expect(glass.every((o) => o.material.opacity < 0.6 && o.material.depthWrite === false)).toBe(true);
    expect(inside.keepPlinth).toBe(true);
  });

  it('gives a fish gills instead of lungs, and an insect only its shell', () => {
    expect(parts(createInside(ANIMALS.shark))).toEqual(['Backbone', 'Gills', 'Marker']);
    expect(parts(createInside(ANIMALS.butterfly))).toEqual(['Marker']);
  });

  it('has three steps inside the animal: its group’s two, then its own spot', () => {
    const inside = createInside(ANIMALS.giraffe, { spot: 'neck' });
    expect(inside.steps).toHaveLength(3);
    const bounds = new THREE.Box3().setFromObject(buildAnimal(ANIMALS.giraffe.body)).expandByScalar(0.02);
    for (const step of inside.steps) expect(bounds.containsPoint(step)).toBe(true);
    expect(inside.steps[2]).toEqual(spotOf(buildAnimal(ANIMALS.giraffe.body), 'neck'));
    expect(inside.group.getObjectByName('Marker').position).toEqual(inside.steps[2]);
  });

  it('moves its own step when the page names the spot later', () => {
    const inside = createInside(ANIMALS.camel);
    const before = inside.steps[2].clone();
    inside.setSpot('hump');
    expect(inside.steps[2].y).toBeGreaterThan(before.y);
    inside.setSpot('wheels');                               // not a spot: the middle of the body
    expect(inside.steps[2]).toEqual(before);
  });

  it('puts a bird’s feathers step on its back, and a reptile’s scaly skin too', () => {
    const duck = createInside(ANIMALS.duck);
    expect(duck.steps[1]).toEqual(spotOf(buildAnimal(ANIMALS.duck.body), 'back'));
    const croc = createInside(ANIMALS.crocodile);
    expect(croc.steps[0]).toEqual(spotOf(buildAnimal(ANIMALS.crocodile.body), 'back'));
  });

  it('pulses the marker, and holds it steady with reduced motion', () => {
    const inside = createInside(ANIMALS.lion);
    const marker = inside.group.getObjectByName('Marker');
    inside.update(0.5);
    const a = marker.material.emissiveIntensity;
    inside.update(1.1);
    expect(marker.material.emissiveIntensity).not.toBe(a);
    inside.update(1.7, true);
    expect(marker.material.emissiveIntensity).toBe(0.6);
  });
});
