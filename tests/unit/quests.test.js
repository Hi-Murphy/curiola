import { describe, it, expect } from 'vitest';
import { matchesWhen, activeQuest, questProgress, recordVisit, visibleFeathers, questFeather, islandFeather } from '../../src/app/quests.js';
import { createProgress } from '../../src/state/progress.js';

const section = {
  id: 'nature',
  quests: [
    { id: 'rocky', text: 'Visit 3 rock things.', things: ['volcano', 'mountain', 'rock', 'crystal'], count: 3 },
    { id: 'rain-rainbow', text: 'Rain, then Rainbow.', things: ['rainbow'], when: { weather: 'rain' } },
  ],
  feathers: [
    { id: 'snowman', x: 0, y: 0.5, z: 0, when: { weather: 'snow' } },
    { id: 'lantern', x: 1, y: 0.5, z: 1, when: { time: 'night' } },
  ],
};
const sunnyDay = { weather: 'sun', time: 'day' };
const fresh = () => createProgress({ storage: null });

describe('matchesWhen', () => {
  it('matches the parts a condition names', () => {
    expect(matchesWhen(undefined, sunnyDay)).toBe(true);
    expect(matchesWhen({ weather: 'rain' }, { weather: 'rain', time: 'night' })).toBe(true);
    expect(matchesWhen({ weather: 'rain' }, sunnyDay)).toBe(false);
    expect(matchesWhen({ weather: 'snow', time: 'night' }, { weather: 'snow', time: 'day' })).toBe(false);
  });
});

describe('quests', () => {
  it('works through quests in order', () => {
    const progress = fresh();
    expect(activeQuest(section, progress).id).toBe('rocky');
    progress.addFeather(questFeather(section, section.quests[0]));
    expect(activeQuest(section, progress).id).toBe('rain-rainbow');
    progress.addFeather(questFeather(section, section.quests[1]));
    expect(activeQuest(section, progress)).toBeNull();
    expect(activeQuest({ id: 'empty' }, progress)).toBeNull();
  });

  it('counts visits to listed things and finishes with a feather', () => {
    const progress = fresh();
    expect(recordVisit({ section, slug: 'volcano', sky: sunnyDay, progress })).toMatchObject({ step: true, completed: false });
    expect(recordVisit({ section, slug: 'volcano', sky: sunnyDay, progress }).step).toBe(false);
    expect(recordVisit({ section, slug: 'tree', sky: sunnyDay, progress }).step).toBe(false);
    recordVisit({ section, slug: 'rock', sky: sunnyDay, progress });
    expect(questProgress(section, section.quests[0], progress)).toEqual({ done: 2, need: 3 });
    const last = recordVisit({ section, slug: 'crystal', sky: sunnyDay, progress });
    expect(last).toMatchObject({ step: true, completed: true });
    expect(last.quest.id).toBe('rocky');
    expect(progress.hasFeather('quest:nature:rocky')).toBe(true);
    expect(progress.questSteps('nature:rocky')).toEqual(['volcano', 'rock', 'crystal']);
  });

  it('only counts a visit when the weather and time match', () => {
    const progress = fresh();
    progress.addFeather('quest:nature:rocky');
    expect(recordVisit({ section, slug: 'rainbow', sky: sunnyDay, progress }).step).toBe(false);
    expect(recordVisit({ section, slug: 'rainbow', sky: { weather: 'rain', time: 'day' }, progress })).toMatchObject({ step: true, completed: true });
  });
});

describe('ids belong to their section', () => {
  it('keeps two islands apart', () => {
    expect(islandFeather(section, { id: 'lantern' })).toBe('island:nature:lantern');
    const other = { ...section, id: 'animals' };
    const progress = fresh();
    progress.addFeather(islandFeather(section, section.feathers[1]));
    expect(visibleFeathers(other, { weather: 'sun', time: 'night' }, progress.get().feathers).map((f) => f.id)).toEqual(['lantern']);
    recordVisit({ section, slug: 'volcano', sky: sunnyDay, progress });
    expect(questProgress(other, other.quests[0], progress)).toEqual({ done: 0, need: 3 });
  });
});

describe('visibleFeathers', () => {
  it('shows hidden feathers that match the sky and are not found yet', () => {
    expect(visibleFeathers(section, sunnyDay, [])).toEqual([]);
    expect(visibleFeathers(section, { weather: 'snow', time: 'night' }, []).map((f) => f.id)).toEqual(['snowman', 'lantern']);
    expect(visibleFeathers(section, { weather: 'snow', time: 'night' }, [islandFeather(section, section.feathers[0])]).map((f) => f.id)).toEqual(['lantern']);
  });
});
