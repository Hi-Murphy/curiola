import { describe, it, expect } from 'vitest';
import { sectionsInOrder } from '../../src/content/order.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

describe('sectionsInOrder', () => {
  it('sorts by order, then id', () => {
    const sections = { b: { id: 'b', order: 2 }, a: { id: 'a', order: 2 }, c: { id: 'c', order: 1 } };
    expect(sectionsInOrder(sections).map((s) => s.id)).toEqual(['c', 'a', 'b']);
  });
});

describe('SECTIONS (browser copy of the content)', () => {
  it('has every section keyed by id', () => {
    expect(sectionsInOrder(SECTIONS).map((s) => s.id)).toEqual(['nature', 'animals', 'city', 'home', 'moon', 'station']);
    expect(SECTIONS.nature.globe.lat).toBe(28);
  });
});

describe('THINGS (browser copy of the content)', () => {
  it('has every thing keyed by slug', () => {
    expect(THINGS.volcano.name).toBe('Volcano');
    expect(THINGS.volcano.island).toEqual({ x: -2.1, z: -1.9, stand: { x: -0.3, z: -1.5 } });
    expect(THINGS.volcano.slug).toBe('volcano');
    expect(THINGS.volcano.section).toBe('nature');
  });

  it('keeps only the fields the browser needs', () => {
    expect(Object.keys(THINGS.volcano).sort()).toEqual(['emoji', 'island', 'keywords', 'name', 'section', 'slug']);
    expect(THINGS.volcano).not.toHaveProperty('quiz');
  });
});
