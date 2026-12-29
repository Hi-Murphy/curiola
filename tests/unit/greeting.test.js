import { describe, it, expect } from 'vitest';
import { earthGreeting, islandGreeting, soonText, travelText, QUEST_DONE, FEATHER_FOUND, GREETINGS, ISLAND_GREETINGS } from '../../src/app/greeting.js';
import { createProgress } from '../../src/state/progress.js';

const sections = [
  { id: 'moon', realm: 'space', status: 'soon', name: 'Moon' },
  { id: 'nature', realm: 'earth', status: 'open', name: 'Nature' },
  { id: 'animals', realm: 'earth', status: 'soon', name: 'Animals' },
];

describe('earthGreeting', () => {
  it('plays the intro and points at the first open place on the first visit only', () => {
    const progress = createProgress({ storage: null });
    expect(earthGreeting(progress, sections)).toEqual({ intro: true, text: GREETINGS.first, glow: 'nature' });
    expect(earthGreeting(progress, sections)).toEqual({ intro: false, text: GREETINGS.back, glow: null });
  });

  it('uses Ola’s words from the spec', () => {
    expect(GREETINGS.first).toBe('Hi, I’m Ola! Tap a place on Earth and we’ll fly there!');
    expect(GREETINGS.back).toBe('Welcome back! Where to next?');
  });
});

describe('soonText', () => {
  it('says a place is still under the clouds', () => {
    expect(soonText({ name: 'Animals' })).toBe('Animals is still under the clouds. Coming soon!');
  });
});

describe('islandGreeting', () => {
  const nature = { id: 'nature', things: ['volcano', 'mountain'] };

  it('asks you to tap something and points at the first thing on the first landing', () => {
    const progress = createProgress({ storage: null });
    expect(islandGreeting(progress, nature)).toEqual({ text: ISLAND_GREETINGS.first, glow: 'volcano' });
    expect(islandGreeting(progress, nature)).toEqual({ text: ISLAND_GREETINGS.back, glow: null });
  });

  it('uses Ola’s words', () => {
    expect(ISLAND_GREETINGS.first).toBe('Tap anything you want to explore.');
    expect(ISLAND_GREETINGS.back).toBe('Where to next?');
    expect(travelText({ name: 'Crystal' })).toBe('Wheee! To the Crystal!');
  });
});

describe('feather lines', () => {
  it('celebrates quests and found feathers', () => {
    expect(QUEST_DONE).toBe('Quest done! You earned a golden feather 🪶');
    expect(FEATHER_FOUND).toBe('You found a golden feather! 🪶');
  });
});
