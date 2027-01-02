import { describe, it, expect } from 'vitest';
import { SECTIONS, ANIMALS } from '../../src/content/client.js';
import { habitatState, habitatGreeting, meetText, foundText, cameOutText, clueFor, fieldGuide } from '../../src/app/animals.js';

const habitat = (id) => SECTIONS.animals.island.habitats.find((h) => h.id === id);
const DAY = { weather: 'sun', time: 'day' };
const NIGHT = { weather: 'sun', time: 'night' };

describe('habitatState', () => {
  it('counts hidden animals not found yet, and who waits for night or rain', () => {
    expect(habitatState(habitat('woodland'), ANIMALS, { found: [], sky: DAY })).toEqual({ hiding: 1, waiting: [{ time: 'night' }], out: [] });
    expect(habitatState(habitat('woodland'), ANIMALS, { found: ['hedgehog'], sky: NIGHT })).toEqual({ hiding: 0, waiting: [], out: ['owl'] });
    expect(habitatState(habitat('pond'), ANIMALS, { found: [], sky: DAY }).waiting).toEqual([{ weather: 'rain' }]);
  });
});

describe('what Ola says', () => {
  it('greets a habitat with what it is like, who hides and who waits', () => {
    expect(habitatGreeting(habitat('woodland'), { hiding: 1, waiting: [{ time: 'night' }] }))
      .toBe('Welcome to the Woodland! Leafy trees that change colour in autumn. 1 animal is hiding. Can you find it? 🌙 Someone only comes out at night.');
    expect(habitatGreeting(habitat('pond'), { hiding: 0, waiting: [{ weather: 'rain' }] }))
      .toBe('Welcome to the Pond! Still, fresh water with reeds all around. 🌧️ Someone only comes out in the rain.');
    expect(habitatGreeting(habitat('antarctica'), { hiding: 0, waiting: [] })).toBe('Welcome to Antarctica! The coldest place on Earth, all ice.');
    expect(habitatGreeting(habitat('savanna'), { hiding: 2, waiting: [] })).toContain('2 animals are hiding. Can you find them?');
  });

  it('says an animal’s fact when it is tapped, and how it hides when it is found', () => {
    expect(meetText(ANIMALS.lion)).toBe('🦁 Lions live in family groups called prides.');
    expect(foundText(ANIMALS.meerkat)).toBe('You found the Meerkat! It pops out of its burrow to look around.');
  });

  it('names the animals that came out', () => {
    expect(cameOutText([ANIMALS.owl])).toBe('🌙 Look who came out: the Owl!');
    expect(cameOutText([ANIMALS.frog])).toBe('🌧️ Look who came out: the Frog!');
    expect(cameOutText([ANIMALS.lion])).toBe('👀 Look who came out: the Lion!');
  });
});

describe('fieldGuide', () => {
  it('has a row per habitat and counts met animals', () => {
    const guide = fieldGuide(SECTIONS.animals, ANIMALS, { met: ['lion', 'owl'], stickers: ['lion'] });
    expect(guide.rows).toHaveLength(14);
    expect(guide.total).toBe(Object.keys(ANIMALS).length);
    expect(guide.met).toBe(2);
    const savanna = guide.rows.find((r) => r.id === 'savanna');
    expect(savanna.animals[0]).toEqual({ slug: 'lion', name: 'Lion', emoji: '🦁', met: true, sticker: true, clue: 'Lives in the Savanna' });
  });

  it('is empty for a section without habitats', () => {
    expect(fieldGuide(SECTIONS.nature, ANIMALS, { met: [], stickers: [] })).toEqual({ rows: [], met: 0, total: 0 });
  });

  it('gives a clue for animals not met yet', () => {
    expect(clueFor(ANIMALS.owl, habitat('woodland'))).toBe('Comes out at night');
    expect(clueFor(ANIMALS.frog, habitat('pond'))).toBe('Comes out in the rain');
    expect(clueFor(ANIMALS['arctic-fox'], habitat('arctic'))).toBe('Hiding in the Arctic');
    expect(clueFor(ANIMALS.walrus, habitat('arctic'))).toBe('Lives in the Arctic');
    expect(clueFor({ name: 'Seal' }, habitat('antarctica'))).toBe('Lives in Antarctica');
    expect(clueFor({ name: 'Petrel', hidden: {} }, habitat('antarctica'))).toBe('Hiding in Antarctica');
  });
});
