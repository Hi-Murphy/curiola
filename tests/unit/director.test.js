// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createDirector, tripKind, sceneKey } from '../../src/app/director.js';

const EARTH = { level: 'earth' };
const NATURE = { level: 'section', section: 'nature' };
const VOLCANO = { level: 'thing', section: 'nature', slug: 'volcano' };
const LIST = { level: 'list' };

function fakeTrip() {
  let finish;
  const done = new Promise((r) => { finish = r; });
  return { done, skip: vi.fn(() => finish()), finish };
}

let stage, built, loadScene, world;
function makeView(level, opts) {
  const view = { level, opts, dispose: vi.fn() };
  if (level === 'earth') {
    view.dive = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    view.rise = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    view.intro = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
  }
  built.push(view);
  return view;
}

beforeEach(() => {
  document.body.innerHTML = '<div class="world"></div><main id="panel"></main>';
  delete document.documentElement.dataset.scene;
  delete document.documentElement.dataset.lastTrip;
  delete document.documentElement.dataset.arrive;
  world = document.querySelector('.world');
  built = [];
  stage = { size: () => ({ width: 800, height: 600 }), setScene: vi.fn() };
  loadScene = vi.fn(async (level) => (level === 'list' ? null : (opts) => makeView(level, opts)));
});

const make = (overrides = {}) => createDirector({
  stage, loadScene, world, wait: () => Promise.resolve(), reduceMotion: () => false, ...overrides,
});
const root = () => document.documentElement;

describe('tripKind', () => {
  it('dives from Earth into a section, rises back, and fades otherwise', () => {
    expect(tripKind(EARTH, NATURE, { reduce: false, canDive: true })).toBe('dive');
    expect(tripKind(NATURE, EARTH, { reduce: false, canDive: false })).toBe('rise');
    expect(tripKind(NATURE, VOLCANO, { reduce: false, canDive: false })).toBe('fade');
    expect(tripKind(EARTH, NATURE, { reduce: true, canDive: true })).toBe('fade');
    expect(tripKind(EARTH, NATURE, { reduce: false, canDive: false })).toBe('fade');
    expect(tripKind(NATURE, VOLCANO, { reduce: false, canTravel: true })).toBe('travel');
    expect(tripKind(NATURE, VOLCANO, { reduce: true, canTravel: true })).toBe('fade');
    expect(tripKind(VOLCANO, NATURE, { reduce: false })).toBe('back');
    expect(tripKind(VOLCANO, NATURE, { reduce: true })).toBe('fade');
    expect(tripKind(VOLCANO, { level: 'section', section: 'animals' }, { reduce: false })).toBe('fade');
  });

  it('glides between the whole island and its habitats when the scene can', () => {
    const ANIMALS = { level: 'section', section: 'animals' };
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const DESERT = { level: 'habitat', section: 'animals', slug: 'desert' };
    expect(tripKind(ANIMALS, SAVANNA, { reduce: false, canGlide: true })).toBe('glide');
    expect(tripKind(SAVANNA, ANIMALS, { reduce: false, canGlide: true })).toBe('glide');
    expect(tripKind(SAVANNA, DESERT, { reduce: false, canGlide: true })).toBe('glide');
    expect(tripKind(ANIMALS, SAVANNA, { reduce: true, canGlide: true })).toBe('fade');
    expect(tripKind(ANIMALS, SAVANNA, { reduce: false })).toBe('fade');
    expect(tripKind(NATURE, SAVANNA, { reduce: false, canGlide: true })).toBe('fade');
    expect(tripKind(SAVANNA, EARTH, { reduce: false })).toBe('rise');
  });

  it('zooms from a habitat to an animal’s page, and goes back to the habitat', () => {
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const LION = { level: 'thing', section: 'animals', slug: 'lion' };
    expect(tripKind(SAVANNA, LION, { reduce: false, canTravel: true })).toBe('travel');
    expect(tripKind(SAVANNA, LION, { reduce: false })).toBe('fade');
    expect(tripKind(SAVANNA, VOLCANO, { reduce: false, canTravel: true })).toBe('fade');   // another island's thing
    expect(tripKind(LION, SAVANNA, { reduce: false })).toBe('back');
    expect(tripKind(LION, { level: 'section', section: 'animals' }, { reduce: false })).toBe('back');
    expect(tripKind(LION, SAVANNA, { reduce: true })).toBe('fade');
  });

  it('keys scenes by level, section and slug', () => {
    expect(sceneKey(VOLCANO)).toBe('thing|nature|volcano');
    expect(sceneKey(EARTH)).toBe('earth||');
  });
});

describe('createDirector', () => {
  it('show() mounts the scene for a page once', async () => {
    const d = make({ sceneOptions: () => ({ base: '/curiola/' }) });
    await d.show(EARTH);
    await d.show(EARTH);
    expect(loadScene).toHaveBeenCalledTimes(1);
    expect(stage.setScene).toHaveBeenCalledWith(built[0]);
    expect(built[0].opts).toMatchObject({ width: 800, height: 600, level: 'earth', base: '/curiola/' });
    expect(root().dataset.scene).toBe('earth');
    expect(d.view).toBe(built[0]);
  });

  it('travels on the island before opening a thing', async () => {
    const swap = vi.fn();
    const d = make();
    await d.show(NATURE);
    built[0].travelTo = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    built[0].zoomTo = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    await d.travel(NATURE, VOLCANO, swap);
    expect(built[0].travelTo).toHaveBeenCalledWith('volcano');
    expect(built[0].zoomTo).toHaveBeenCalledWith('volcano');
    expect(root().dataset.arrive).toBe('travel');
    expect(swap).toHaveBeenCalledOnce();
    expect(root().dataset.lastTrip).toBe('travel');
    expect(root().dataset.scene).toBe('thing');
  });

  it('zooms in on an animal (no boat on the Animals island) before opening its page', async () => {
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const LION = { level: 'thing', section: 'animals', slug: 'lion' };
    const swap = vi.fn();
    const d = make();
    await d.show(SAVANNA);
    built[0].zoomTo = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    await d.travel(SAVANNA, LION, swap);
    expect(built[0].zoomTo).toHaveBeenCalledWith('lion');
    expect(swap).toHaveBeenCalledOnce();
    expect(root().dataset.lastTrip).toBe('travel');
    expect(root().dataset.scene).toBe('thing');
  });

  it('goes back from an animal to its habitat, zoomed in on it first', async () => {
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const LION = { level: 'thing', section: 'animals', slug: 'lion' };
    const d = make();
    await d.show(LION);
    loadScene.mockImplementation(async (level) => (opts) => {
      const view = makeView(level, opts);
      view.zoomOut = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
      return view;
    });
    await d.travel(LION, SAVANNA, vi.fn());
    const island = built.at(-1);
    expect(island.opts).toMatchObject({ level: 'habitat', slug: 'savanna', start: { from: 'lion' } });
    expect(island.zoomOut).toHaveBeenCalledWith('lion');
    expect(root().dataset.scene).toBe('habitat');
  });

  it('goes back from a thing by building the island zoomed in and zooming out', async () => {
    const swap = vi.fn();
    const d = make();
    await d.show(VOLCANO);
    loadScene.mockImplementation(async (level) => (opts) => {
      const view = makeView(level, opts);
      view.zoomOut = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
      return view;
    });
    await d.travel(VOLCANO, NATURE, swap);
    const island = built.at(-1);
    expect(island.opts.start).toEqual({ from: 'volcano' });
    expect(island.zoomOut).toHaveBeenCalledWith('volcano');
    expect(swap).toHaveBeenCalledTimes(1);
    expect(root().dataset.lastTrip).toBe('back');
    expect(root().dataset.scene).toBe('section');
  });

  it('starts building the thing scene before the island trip ends', async () => {
    const trip = fakeTrip();
    const d = make();
    await d.show(NATURE);
    built[0].travelTo = vi.fn(() => trip);
    const going = d.travel(NATURE, VOLCANO, vi.fn());
    await Promise.resolve();
    expect(loadScene).toHaveBeenCalledWith('thing', VOLCANO);
    expect(root().dataset.trip).toBe('travel');      // the trip is still running
    trip.finish();
    await going;
    expect(root().dataset.scene).toBe('thing');
  });

  it('skips the zoom-out and swaps each page once when the page changes mid-back', async () => {
    const zoom = fakeTrip();
    const swapBack = vi.fn();
    const swapAway = vi.fn();
    const d = make();
    await d.show(VOLCANO);
    loadScene.mockImplementation(async (level) => (opts) => {
      const view = makeView(level, opts);
      view.zoomOut = vi.fn(() => zoom);
      return view;
    });
    const back = d.travel(VOLCANO, NATURE, swapBack);
    await vi.waitFor(() => expect(root().dataset.trip).toBe('back'));
    const away = d.travel(NATURE, EARTH, swapAway);
    await Promise.all([back, away]);
    expect(zoom.skip).toHaveBeenCalled();
    expect(swapBack).toHaveBeenCalledOnce();
    expect(swapAway).toHaveBeenCalledOnce();
  });

  it('dives from Earth into a section', async () => {
    const swap = vi.fn();
    const onScene = vi.fn();
    const d = make({ onScene });
    await d.show(EARTH);
    await d.travel(EARTH, NATURE, swap);
    expect(built[0].dive).toHaveBeenCalledWith('nature');
    expect(built[1].opts.start).toEqual({ dive: true });
    expect(swap).toHaveBeenCalledOnce();
    expect(stage.setScene).toHaveBeenLastCalledWith(built[1]);
    expect(onScene).toHaveBeenLastCalledWith(NATURE, built[1]);
    expect(root().dataset.lastTrip).toBe('dive');
    expect(root().dataset.scene).toBe('section');
    expect(world.querySelector('.cover').classList.contains('on')).toBe(false);
  });

  it('loads the section during the dive but builds it under the cover, so a slow build cannot stutter the dive', async () => {
    const trip = fakeTrip();
    const d = make();
    await d.show(EARTH);
    built[0].dive = vi.fn(() => trip);
    let coverOnAtBuild = null;
    loadScene.mockImplementation(async (level) => (opts) => {
      coverOnAtBuild = world.querySelector('.cover').classList.contains('on');
      return makeView(level, opts);
    });
    const travel = d.travel(EARTH, NATURE, vi.fn());
    await vi.waitFor(() => expect(loadScene).toHaveBeenCalledWith('section', NATURE));   // the code loads while diving
    await Promise.resolve();
    expect(built).toHaveLength(1);                                                       // but nothing is built yet
    trip.finish();
    await travel;
    expect(coverOnAtBuild).toBe(true);
    expect(built[1].opts.start).toEqual({ dive: true });
  });

  it('builds nothing when the dive is cut short by another trip', async () => {
    const trip = fakeTrip();
    const d = make();
    await d.show(EARTH);
    built[0].dive = vi.fn(() => trip);
    const diving = d.travel(EARTH, NATURE, vi.fn());
    await vi.waitFor(() => expect(root().dataset.trip).toBe('dive'));
    const away = d.travel(EARTH, LIST, vi.fn());   // skips the dive
    await Promise.all([diving, away]);
    expect(built.filter((v) => v.level === 'section')).toHaveLength(0);
  });

  it('glides into a habitat on the same scene: no rebuild, one swap, the new level', async () => {
    const ANIMALS = { level: 'section', section: 'animals' };
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const swap = vi.fn();
    const onScene = vi.fn();
    const d = make({ onScene });
    await d.show(ANIMALS);
    const trip = fakeTrip();
    built[0].goTo = vi.fn(() => trip);
    const going = d.travel(ANIMALS, SAVANNA, swap);
    await Promise.resolve();
    expect(built[0].goTo).toHaveBeenCalledWith('savanna');
    expect(swap).toHaveBeenCalledTimes(1);
    expect(root().dataset.trip).toBe('glide');
    trip.finish();
    await going;
    expect(loadScene).toHaveBeenCalledTimes(1);
    expect(root().dataset.scene).toBe('habitat');
    expect(root().dataset.lastTrip).toBe('glide');
    expect(onScene).toHaveBeenLastCalledWith(SAVANNA, built[0]);
    built[0].goTo.mockClear();
    const out = d.travel(SAVANNA, ANIMALS, vi.fn());
    await out;
    expect(built[0].goTo).toHaveBeenCalledWith(null);
  });

  describe('on the Animals island', () => {
    const ANIMALS = { level: 'section', section: 'animals' };
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const DESERT = { level: 'habitat', section: 'animals', slug: 'desert' };
    const cover = () => world.querySelector('.cover');

    it('lifts the cover for a glide that starts while the screen is covered', async () => {
      let release;
      const gate = new Promise((r) => { release = r; });
      const d = make();
      await d.show(ANIMALS);
      const trip = fakeTrip();
      built[0].goTo = vi.fn(() => trip);
      loadScene.mockImplementationOnce(async (level) => { await gate; return (opts) => makeView(level, opts); });
      const rising = d.travel(SAVANNA, EARTH, vi.fn());   // rise: cover on, Earth still loading
      await vi.waitFor(() => expect(cover().classList.contains('on')).toBe(true));
      const gliding = d.travel(SAVANNA, ANIMALS, vi.fn());   // Back pressed meanwhile
      await vi.waitFor(() => expect(root().dataset.trip).toBe('glide'));
      expect(cover().classList.contains('on')).toBe(false);
      trip.finish();
      release();
      await Promise.all([rising, gliding]);
    });

    it('ends on the new habitat when another navigation cuts a glide short', async () => {
      const onScene = vi.fn();
      const d = make({ onScene });
      await d.show(ANIMALS);
      const first = fakeTrip();
      built[0].goTo = vi.fn((slug) => (slug === 'savanna' ? first : (() => { const t = fakeTrip(); t.finish(); return t; })()));
      const toSavanna = d.travel(ANIMALS, SAVANNA, vi.fn());
      await vi.waitFor(() => expect(root().dataset.trip).toBe('glide'));
      await d.travel(SAVANNA, DESERT, vi.fn());
      await toSavanna;
      expect(first.skip).toHaveBeenCalled();
      expect(built[0].goTo).toHaveBeenLastCalledWith('desert');
      expect(onScene).toHaveBeenLastCalledWith(DESERT, built[0]);
      expect(root().dataset.scene).toBe('habitat');
      expect(root().dataset.lastTrip).toBe('glide');
      expect(root().dataset.trip).toBeUndefined();
    });

    it('goes to a habitat by a fade, rebuilding the scene there, when motion is reduced', async () => {
      const swap = vi.fn();
      const d = make({ reduceMotion: () => true });
      await d.show(ANIMALS);
      built[0].goTo = vi.fn();
      await d.travel(ANIMALS, SAVANNA, swap);
      expect(built[0].goTo).not.toHaveBeenCalled();
      expect(built).toHaveLength(2);
      expect(built[1].level).toBe('habitat');
      expect(built[1].opts.slug).toBe('savanna');
      expect(swap).toHaveBeenCalledOnce();
      expect(root().dataset.lastTrip).toBe('fade');
    });

    it('does not glide to a habitat in another section', async () => {
      const d = make();
      await d.show(NATURE);
      built[0].goTo = vi.fn();
      await d.travel(NATURE, SAVANNA, vi.fn());
      expect(built[0].goTo).not.toHaveBeenCalled();
      expect(built[1].level).toBe('habitat');
      expect(root().dataset.lastTrip).toBe('fade');
    });
  });

  it('rises from a section back to Earth', async () => {
    const swap = vi.fn();
    const d = make();
    await d.show(NATURE);
    await d.travel(NATURE, EARTH, swap);
    const earth = built[1];
    expect(earth.opts.start).toEqual({ from: 'nature' });
    expect(earth.rise).toHaveBeenCalledWith('nature');
    expect(swap).toHaveBeenCalledOnce();
    expect(root().dataset.lastTrip).toBe('rise');
  });

  it('fades between other pages and when motion is reduced', async () => {
    const d = make({ reduceMotion: () => true });
    await d.show(EARTH);
    const swap = vi.fn();
    await d.travel(EARTH, NATURE, swap);
    expect(built[0].dive).not.toHaveBeenCalled();
    expect(swap).toHaveBeenCalledOnce();
    expect(root().dataset.lastTrip).toBe('fade');
    expect(root().dataset.scene).toBe('section');
  });

  it('resets the scene when a fade keeps the same scene', async () => {
    const d = make();
    await d.show(EARTH);
    built[0].reset = vi.fn();
    const swap = vi.fn();
    await d.travel(EARTH, EARTH, swap);
    expect(built[0].reset).toHaveBeenCalledOnce();
    expect(swap).toHaveBeenCalledOnce();
    expect(loadScene).toHaveBeenCalledTimes(1);
  });

  it('clears the stage for pages without 3D', async () => {
    const d = make();
    await d.show(NATURE);
    await d.travel(NATURE, LIST, vi.fn());
    expect(stage.setScene).toHaveBeenLastCalledWith(null);
    expect(root().dataset.scene).toBe('none');
  });

  it('only swaps the panel when there is no stage', async () => {
    const d = make({ stage: null });
    const swap = vi.fn();
    await d.travel(EARTH, NATURE, swap);
    expect(swap).toHaveBeenCalledOnce();
    expect(loadScene).not.toHaveBeenCalled();
  });

  it('reports a scene that fails to load', async () => {
    const onFail = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    loadScene = vi.fn(async () => { throw new Error('chunk failed'); });
    const d = make({ onFail });
    await d.show(EARTH);
    expect(onFail).toHaveBeenCalledWith(expect.objectContaining({ message: 'chunk failed' }));
  });

  it('lets a newer navigation win and throws away the older scene', async () => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const d = make();
    await d.show(NATURE);
    loadScene.mockImplementationOnce(async (level) => { await gate; return (opts) => makeView(level, opts); });
    const older = d.travel(NATURE, VOLCANO, vi.fn());
    const newer = d.travel(NATURE, LIST, vi.fn());
    release();
    await Promise.all([older, newer]);
    const volcano = built.find((v) => v.level === 'thing');
    expect(volcano.dispose).toHaveBeenCalled();
    expect(stage.setScene).not.toHaveBeenCalledWith(volcano);
    expect(root().dataset.scene).toBe('none');
  });

  it('skips a running trip on a key press', async () => {
    const trip = fakeTrip();
    const d = make();
    await d.show(EARTH);
    built[0].dive = vi.fn(() => trip);
    const travel = d.travel(EARTH, NATURE, vi.fn());
    await vi.waitFor(() => expect(root().dataset.trip).toBe('dive'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
    await travel;
    expect(trip.skip).toHaveBeenCalled();
    expect(root().dataset.trip).toBeUndefined();
  });

  it('plays the intro on Earth, but not with reduced motion', async () => {
    const d = make();
    await d.show(EARTH);
    await d.intro();
    expect(built[0].intro).toHaveBeenCalled();
    const calm = make({ reduceMotion: () => true });
    await calm.show(EARTH);
    await calm.intro();
    expect(built[1].intro).not.toHaveBeenCalled();
  });

  it('stop() lets go of the stage', async () => {
    const d = make();
    d.stop();
    const swap = vi.fn();
    await d.travel(EARTH, NATURE, swap);
    expect(swap).toHaveBeenCalledOnce();
    expect(loadScene).not.toHaveBeenCalled();
  });
});
