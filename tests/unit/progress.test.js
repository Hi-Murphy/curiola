import { describe, it, expect, vi } from 'vitest';
import { createProgress, PROGRESS_KEY } from '../../src/state/progress.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value); },
    removeItem: (key) => { delete data[key]; },
  };
}

describe('createProgress', () => {
  it('starts empty', () => {
    expect(createProgress({ storage: fakeStorage() }).get()).toEqual({
      v: 1, stamps: [], seen: [], things: [], lastThing: {}, quests: {}, feathers: [], stickers: [], met: [], found: [], sky: { weather: 'sun', time: 'day' }, last: null,
    });
  });

  it('keeps met animals, once each, and reads old saves without them', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.meet('lion')).toBe(true);
    expect(progress.meet('lion')).toBe(false);
    expect(progress.hasMet('lion')).toBe(true);
    expect(createProgress({ storage }).get().met).toEqual(['lion']);
    const old = fakeStorage();
    old.setItem('curiola:progress', JSON.stringify({ v: 1, stamps: ['nature'], seen: [], things: [] }));
    expect(createProgress({ storage: old }).get()).toMatchObject({ stamps: ['nature'], met: [] });
  });

  it('keeps found hidden animals, once each, apart from met ones', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    progress.meet('meerkat');
    expect(progress.hasFound('meerkat')).toBe(false);
    expect(progress.find('meerkat')).toBe(true);
    expect(progress.find('meerkat')).toBe(false);
    expect(progress.hasFound('meerkat')).toBe(true);
    expect(createProgress({ storage }).get().found).toEqual(['meerkat']);
  });

  it('starts an old save\'s found animals from the ones it had met', () => {
    const old = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ v: 1, stamps: [], seen: [], met: ['lion', 'meerkat'] }) });
    const progress = createProgress({ storage: old });
    expect(progress.get().found).toEqual(['lion', 'meerkat']);
    progress.find('owl');
    expect(progress.get().met).toEqual(['lion', 'meerkat']);   // a copy, not the same list
    const none = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ v: 1, stamps: [], seen: [] }) });
    expect(createProgress({ storage: none }).get().found).toEqual([]);
    const kept = fakeStorage({ [PROGRESS_KEY]: JSON.stringify({ v: 1, stamps: [], seen: [], met: ['lion'], found: [] }) });
    expect(createProgress({ storage: kept }).get().found).toEqual([]);   // a save that has `found` is left alone
  });

  it('remembers the last habitat on an island without visiting a thing', () => {
    const progress = createProgress({ storage: fakeStorage() });
    progress.setLastIn('animals', 'savanna');
    expect(progress.lastThingIn('animals')).toBe('savanna');
    expect(progress.get().things).toEqual([]);
  });

  it('keeps stickers, once each', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.hasSticker('volcano')).toBe(false);
    expect(progress.addSticker('volcano')).toBe(true);
    expect(progress.addSticker('volcano')).toBe(false);
    expect(progress.hasSticker('volcano')).toBe(true);
    expect(JSON.parse(storage.data[PROGRESS_KEY]).stickers).toEqual(['volcano']);
  });

  it('starts fresh when saved stickers are not a list', () => {
    const bad = JSON.stringify({ v: 1, stamps: ['nature'], seen: [], stickers: 'volcano' });
    const progress = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: bad }) });
    expect(progress.get().stamps).toEqual([]);
  });

  it('loads a save from before stickers with no stickers and keeps its stamps', () => {
    const old = JSON.stringify({ v: 1, stamps: ['nature'], seen: [] });
    const progress = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: old }) });
    expect(progress.get().stickers).toEqual([]);
    expect(progress.get().stamps).toEqual(['nature']);
  });

  it('remembers the sky, starting with a sunny day', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.sky()).toEqual({ weather: 'sun', time: 'day' });
    progress.setSky({ weather: 'rain', time: 'night' });
    expect(createProgress({ storage }).sky()).toEqual({ weather: 'rain', time: 'night' });
  });

  it('ignores a sky it does not know', () => {
    const progress = createProgress({ storage: fakeStorage() });
    progress.setSky({ weather: 'rain', time: 'night' });
    progress.setSky({ weather: 'fog', time: 'day' });
    progress.setSky(null);
    progress.setSky({ weather: 'snow' });
    expect(progress.sky()).toEqual({ weather: 'rain', time: 'night' });
  });

  it('starts fresh when saved quest steps are not lists', () => {
    const bad = JSON.stringify({ v: 1, stamps: ['nature'], seen: [], quests: { 'nature:rocky': 'volcano' } });
    const progress = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: bad }) });
    expect(progress.get().stamps).toEqual([]);
    expect(progress.questSteps('nature:rocky')).toEqual([]);
  });

  it('ignores a saved sky it does not know', () => {
    const bad = JSON.stringify({ v: 1, stamps: [], seen: [], sky: { weather: 'fog', time: 'day' } });
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: bad }) }).sky()).toEqual({ weather: 'sun', time: 'day' });
  });

  it('counts quest steps once each and keeps found feathers', () => {
    const progress = createProgress({ storage: fakeStorage() });
    expect(progress.questStep('nature:rocky', 'volcano')).toBe(true);
    expect(progress.questStep('nature:rocky', 'volcano')).toBe(false);
    expect(progress.questSteps('nature:rocky')).toEqual(['volcano']);
    expect(progress.questSteps('toString')).toEqual([]);
    expect(progress.addFeather('island:nature:snowman')).toBe(true);
    expect(progress.addFeather('island:nature:snowman')).toBe(false);
    expect(progress.hasFeather('island:nature:snowman')).toBe(true);
    expect(progress.get().feathers).toEqual(['island:nature:snowman']);
  });

  it('remembers discovered things and the last thing per section', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.visit('volcano', 'nature')).toBe(true);
    expect(progress.visit('volcano', 'nature')).toBe(false);
    progress.visit('crystal', 'nature');
    expect(progress.hasThing('volcano')).toBe(true);
    expect(progress.lastThingIn('nature')).toBe('crystal');
    expect(progress.lastThingIn('animals')).toBeNull();
    expect(progress.lastThingIn('toString')).toBeNull();
    expect(createProgress({ storage }).get().things).toEqual(['volcano', 'crystal']);
  });

  it('upgrades progress saved before things were tracked', () => {
    const old = JSON.stringify({ v: 1, stamps: ['nature'], seen: [], last: 'nature' });
    const progress = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: old }) });
    expect(progress.hasStamp('nature')).toBe(true);
    expect(progress.get().things).toEqual([]);
    expect(progress.lastThingIn('nature')).toBeNull();
  });

  it('ignores a broken things list', () => {
    const bad = JSON.stringify({ v: 1, stamps: [], seen: [], things: 'volcano', lastThing: [] });
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: bad }) }).get().things).toEqual([]);
  });

  it('stamps a place once and saves it', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.stamp('nature')).toBe(true);
    expect(progress.stamp('nature')).toBe(false);
    expect(progress.hasStamp('nature')).toBe(true);
    expect(JSON.parse(storage.data[PROGRESS_KEY]).stamps).toEqual(['nature']);
  });

  it('reads what an earlier visit saved', () => {
    const storage = fakeStorage();
    createProgress({ storage }).stamp('nature');
    expect(createProgress({ storage }).hasStamp('nature')).toBe(true);
  });

  it('firstTime() is true once per key', () => {
    const progress = createProgress({ storage: fakeStorage() });
    expect(progress.firstTime('greet:earth')).toBe(true);
    expect(progress.firstTime('greet:earth')).toBe(false);
  });

  it('remembers the last place', () => {
    const progress = createProgress({ storage: fakeStorage() });
    progress.setLast('nature');
    expect(progress.get().last).toBe('nature');
  });

  it('ignores broken or old saved data', () => {
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: '{ nope' }) }).get().stamps).toEqual([]);
    const bad = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: '{"v":1,"stamps":null}' }) });
    expect(bad.get().stamps).toEqual([]);
    expect(bad.hasStamp('x')).toBe(false);
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: '{"v":0,"stamps":["x"]}' }) }).get().stamps).toEqual([]);
    const corrupt = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: '{"v":1,"stamps":["nature"],"met":"x"}' }) });
    expect(corrupt.get().stamps).toEqual([]);
    expect(corrupt.get().met).toEqual([]);
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: '{"v":1,"stamps":[],"seen":[],"found":"x"}' }) }).get().found).toEqual([]);
  });

  it('keeps working in memory when storage is missing or throws', () => {
    const memory = createProgress({ storage: null });
    expect(memory.stamp('nature')).toBe(true);
    expect(memory.hasStamp('nature')).toBe(true);
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    const progress = createProgress({ storage: broken });
    expect(progress.stamp('nature')).toBe(true);
    expect(progress.hasStamp('nature')).toBe(true);
  });

  it('tells subscribers about changes and returns a copy', () => {
    const progress = createProgress({ storage: fakeStorage() });
    const listener = vi.fn();
    const stop = progress.subscribe(listener);
    progress.stamp('nature');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ stamps: ['nature'] }));
    stop();
    progress.stamp('animals');
    expect(listener).toHaveBeenCalledTimes(1);
    progress.get().stamps.push('hacked');
    expect(progress.hasStamp('hacked')).toBe(false);
  });
});
