import { describe, it, expect } from 'vitest';
import { searchItems, matchScore, findMatches, tripHops, hrefFor } from '../../src/app/search.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';
import { sectionsInOrder } from '../../src/content/order.js';

const items = searchItems(sectionsInOrder(SECTIONS), THINGS, '/curiola/');
const names = (list) => list.map((i) => i.name);
const EARTH = { level: 'earth' };
const NATURE = { level: 'section', section: 'nature' };
const ANIMALS = { level: 'section', section: 'animals' };
const thing = (slug, section = 'nature') => ({ level: 'thing', section, slug });

describe('searchItems', () => {
  it('lists the open sections’ things in order, then every place', () => {
    expect(items.filter((i) => i.kind === 'thing')).toHaveLength(57);   // 10 Nature things, then the 47 animals in habitat order
    expect(items[0]).toMatchObject({ kind: 'thing', id: 'volcano', section: 'nature', name: 'Volcano', note: 'Nature', href: '/curiola/things/volcano/' });
    expect(items.find((i) => i.id === 'nature')).toMatchObject({ kind: 'place', open: true, note: 'Place', href: '/curiola/nature/' });
    expect(items.find((i) => i.id === 'animals')).toMatchObject({ kind: 'place', open: true, note: 'Place', href: '/curiola/animals/' });
    expect(items.find((i) => i.id === 'city')).toMatchObject({ kind: 'place', open: false, note: 'Soon', href: null });
  });

  it('finds animals by name and by their search words', () => {
    expect(items.find((i) => i.id === 'polar-bear')).toMatchObject({ kind: 'thing', section: 'animals', note: 'Animals', href: '/curiola/things/polar-bear/' });
    expect(names(findMatches(items, 'giraffe'))[0]).toBe('Giraffe');
    expect(names(findMatches(items, 'pouch'))).toContain('Seahorse');
  });
});

describe('matchScore and findMatches', () => {
  it('ranks the name first, then a word in the name, then a search word', () => {
    const volcano = items.find((i) => i.id === 'volcano');
    expect(matchScore(volcano, 'Vol')).toBe(0);
    expect(matchScore(items.find((i) => i.id === 'station'), 'stat')).toBe(1);   // "Space station"
    expect(matchScore(volcano, 'lava')).toBe(2);
    expect(matchScore(volcano, 'whale')).toBeNull();
  });

  it('finds things by name or search word, best first, ignoring case and accents', () => {
    expect(names(findMatches(items, 'rain'))).toEqual(['Rainbow', 'Cloud', 'Monkey', 'Toucan', 'Sloth', 'Jaguar']);   // then the rainforest animals
    expect(names(findMatches(items, 'WHALE'))).toEqual(['Blue whale', 'Ocean', 'Narwhal']);
    expect(names(findMatches(items, 'ánim'))).toEqual(['Animals']);
    expect(findMatches(items, 'zzz')).toEqual([]);
  });

  it('lists every thing for an empty query', () => {
    expect(findMatches(items, '  ')).toHaveLength(57);
  });
});

describe('tripHops', () => {
  it('goes down from Earth: the island, then the thing', () => {
    expect(tripHops(EARTH, thing('volcano'))).toEqual([NATURE, thing('volcano')]);
    expect(tripHops(EARTH, NATURE)).toEqual([NATURE]);
  });

  it('goes back to the island before the next thing', () => {
    expect(tripHops(thing('rock'), thing('ocean'))).toEqual([NATURE, thing('ocean')]);
    expect(tripHops(thing('rock'), NATURE)).toEqual([NATURE]);
    expect(tripHops(NATURE, thing('ocean'))).toEqual([thing('ocean')]);
  });

  it('climbs to Earth to change sections or to reach Earth', () => {
    expect(tripHops(thing('rock'), EARTH)).toEqual([NATURE, EARTH]);
    expect(tripHops(NATURE, ANIMALS)).toEqual([EARTH, ANIMALS]);
    expect(tripHops(thing('rock'), thing('lion', 'animals'))).toEqual([NATURE, EARTH, ANIMALS, thing('lion', 'animals')]);
  });

  it('stays put when already there, and goes straight from pages without trips', () => {
    expect(tripHops(thing('rock'), thing('rock'))).toEqual([]);
    expect(tripHops({ level: 'list' }, thing('rock'))).toEqual([thing('rock')]);
  });
});

describe('habitats', () => {
  const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
  it('gives a habitat its page', () => {
    expect(hrefFor(SAVANNA, '/curiola/')).toBe('/curiola/animals/savanna/');
  });

  it('leaves a habitat for its whole island, or climbs to Earth for another section', () => {
    expect(tripHops(SAVANNA, ANIMALS)).toEqual([ANIMALS]);
    expect(tripHops(SAVANNA, NATURE)).toEqual([EARTH, NATURE]);
    expect(tripHops(SAVANNA, EARTH)).toEqual([EARTH]);
  });
});

describe('hrefFor', () => {
  it('gives each level its page', () => {
    expect(hrefFor(EARTH, '/curiola/')).toBe('/curiola/');
    expect(hrefFor(NATURE, '/curiola/')).toBe('/curiola/nature/');
    expect(hrefFor(thing('rock'), '/curiola/')).toBe('/curiola/things/rock/');
  });
});
