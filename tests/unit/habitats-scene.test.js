// The Animals island scene (spec Animals §4).
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createScene, HABITAT_ZOOM, GLIDE_SECONDS, ANIMAL_ZOOM, ZOOM_SECONDS, wholeZoom } from '../../src/scenes/habitats.js';
import { drawCalls } from '../../src/core/draw-calls.js';
import { SECTIONS } from '../../src/content/client.js';
import { createLand } from '../../src/habitats/land.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 1280, height: 800 };
const RECT = { left: 0, top: 0, ...SIZE };
const land = createLand(SECTIONS.animals.island.habitats);
const make = (opts = {}) => createScene({ ...SIZE, section: 'animals', base: '/curiola/', ...opts });
const ids = (view) => view.labelItems.map((i) => i.id);

/** Screen point of an island point in the view's camera (client coordinates for pickAt). */
function screenOf(view, x, y, z) {
  view.scene.updateMatrixWorld(true);
  view.camera.updateMatrixWorld();
  const p = new THREE.Vector3(x, y, z).applyMatrix4(view.scene.getObjectByName('AnimalsIsland').matrixWorld).project(view.camera);
  return [((p.x + 1) / 2) * SIZE.width, ((1 - p.y) / 2) * SIZE.height];
}

describe('the whole island', () => {
  const view = make();
  view.update(0);

  it('has the tile, the ground, props, the herd and Ola', () => {
    for (const name of ['Tile', 'HabitatGround', 'HabitatProps', 'Herd', 'Ola']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    expect(view.altitude).toBe('land');
    expect(view.habitat).toBeNull();
    expect(view.camera.zoom).toBe(wholeZoom(SIZE.width / SIZE.height));
  });

  it('labels every habitat with an emoji pin that links to its page', () => {
    const pins = view.labelItems.filter((i) => i.kind === 'pin');
    expect(pins).toHaveLength(14);
    expect(pins.find((p) => p.id === 'habitat:savanna')).toEqual({ id: 'habitat:savanna', kind: 'pin', text: '🌾', label: 'Savanna', href: '/curiola/animals/savanna/' });
  });

  it('anchors a point for every pin and for Ola', () => {
    const points = view.anchors(SIZE);
    for (const id of ids(view)) expect(points.find((p) => p.id === id), id).toBeTruthy();
    expect(points.find((p) => p.id === 'ola').visible).toBe(true);
  });

  it('knows which habitat a tap on the ground is', () => {
    const h = land.byId.get('desert');
    expect(view.pickAt(...screenOf(view, h.x, land.heightAt(h.x, h.z), h.z), RECT)).toBe('habitat:desert');
  });
});

describe('gliding into a habitat', () => {
  it('zooms in over the glide, names the animals that are out, and 👀 marks the hidden one', () => {
    const view = make();
    view.update(0);
    const trip = view.goTo('savanna');
    expect(trip).toBeTruthy();
    expect(view.habitat).toBe('savanna');
    view.update(GLIDE_SECONDS / 2);
    expect(view.camera.zoom).toBeGreaterThan(1.1);
    expect(view.camera.zoom).toBeLessThan(HABITAT_ZOOM);
    view.update(GLIDE_SECONDS);
    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
    expect(ids(view)).toEqual(['animal:lion', 'animal:giraffe', 'animal:elephant', 'animal:zebra', 'peek:meerkat']);
    expect(view.goTo('savanna')).toBeNull();                 // already there
  });

  it('starts in a habitat on its page, and glides back out', () => {
    const view = make({ level: 'habitat', slug: 'woodland' });
    view.update(0);
    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
    expect(ids(view)).not.toContain('animal:owl');            // the owl sleeps by day
    view.goTo(null);
    view.update(GLIDE_SECONDS + 0.1);
    expect(view.habitat).toBeNull();
    expect(ids(view)).toContain('habitat:woodland');
  });

  it('brings night animals out when the sky turns to night', () => {
    const view = make({ level: 'habitat', slug: 'woodland', sky: { weather: 'sun', time: 'night' } });
    view.update(0);
    expect(ids(view)).toContain('animal:owl');
  });

  it('finds a hidden animal: its 👀 becomes its name', () => {
    const view = make({ level: 'habitat', slug: 'savanna' });
    view.update(0);
    expect(view.find('meerkat')).toBe(true);
    expect(view.find('meerkat')).toBe(false);
    expect(ids(view)).toContain('animal:meerkat');
    expect(view.labelItems.find((i) => i.id === 'animal:meerkat').found).toBe(true);
  });

  it('remembers met animals: found hidden ones start found, tapped ones get a star', () => {
    const view = make({ level: 'habitat', slug: 'savanna', met: ['meerkat', 'lion'], foundAnimals: ['meerkat'] });
    view.update(0);
    expect(ids(view)).toContain('animal:meerkat');
    expect(view.labelItems.find((i) => i.id === 'animal:lion').found).toBe(true);
  });

  it('keeps a hidden animal hiding when it was only met, not found', () => {
    const view = make({ level: 'habitat', slug: 'savanna', met: ['meerkat'] });
    view.update(0);
    expect(ids(view)).toContain('peek:meerkat');
    expect(ids(view)).not.toContain('animal:meerkat');
  });

  it('puts Ola in the last habitat visited, or an animal’s habitat', () => {
    const at = (view) => view.anchors(SIZE).find((p) => p.id === 'ola');
    const home = make();
    const desert = make({ at: 'desert' });
    const camel = make({ at: 'camel' });
    for (const v of [home, desert, camel]) v.update(0);
    expect(at(desert)).toEqual(at(camel));
    expect(at(desert)).not.toEqual(at(home));
  });
});

describe('an animal’s page', () => {
  /** Where the camera looks now, on the ground plane under it. */
  const lookAt = (view) => {
    const dir = new THREE.Vector3();
    view.camera.getWorldDirection(dir);
    const p = view.camera.position.clone();
    return p.addScaledVector(dir, -p.y / dir.y);
  };

  it('tags an animal with a link to its page', () => {
    const view = make({ level: 'habitat', slug: 'savanna' });
    expect(view.labelItems.find((i) => i.id === 'animal:lion')).toMatchObject({ kind: 'animal', href: '/curiola/things/lion/' });
    expect(view.labelItems.find((i) => i.id === 'peek:meerkat').href).toBeUndefined();   // a hidden one must be found first
  });

  it('zooms in close on the animal before its page opens, and stays there', () => {
    const view = make({ level: 'habitat', slug: 'savanna' });
    view.update(0);
    const trip = view.zoomTo('lion');
    expect(trip).toBeTruthy();
    view.update(ZOOM_SECONDS / 2);
    expect(view.camera.zoom).toBeGreaterThan(HABITAT_ZOOM);
    view.update(ZOOM_SECONDS);
    expect(view.camera.zoom).toBe(ANIMAL_ZOOM);
    view.update(0.5);                                           // no trip now: the camera stays on the lion
    expect(view.camera.zoom).toBe(ANIMAL_ZOOM);
    expect(view.zoomTo('volcano')).toBeNull();
  });

  it('starts close on the animal after Back, then zooms out to its habitat', () => {
    const view = make({ level: 'habitat', slug: 'savanna', start: { from: 'lion' } });
    view.update(0);
    expect(view.camera.zoom).toBe(ANIMAL_ZOOM);
    view.zoomOut('lion');
    view.update(ZOOM_SECONDS + 0.1);
    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
    const savanna = land.byId.get('savanna');
    const look = lookAt(view);
    expect(Math.hypot(look.x - savanna.x, look.z - savanna.z)).toBeLessThan(1.5);   // framed on the Savanna again
  });

  it('lets go of the animal when a glide or a reset comes first', () => {
    const view = make({ level: 'habitat', slug: 'savanna' });
    view.update(0);
    view.zoomTo('lion');
    view.update(ZOOM_SECONDS + 0.1);
    view.reset();
    view.update(0.1);
    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
    view.zoomTo('lion');
    view.update(ZOOM_SECONDS + 0.1);
    view.goTo(null);
    view.update(GLIDE_SECONDS + 0.1);
    expect(view.camera.zoom).toBe(wholeZoom(SIZE.width / SIZE.height));
  });
});

describe('Ola in a habitat', () => {
  it('has her bubble open away from the habitat’s middle, over open ground', () => {
    for (const slug of ['savanna', 'desert', 'reef']) {
      const view = make({ level: 'habitat', slug });
      view.update(0);
      const h = land.byId.get(slug);
      const [middleX] = screenOf(view, h.x, 0, h.z);
      const ola = view.anchors(SIZE).find((p) => p.id === 'ola');
      expect(ola.side, slug).toBe(ola.x < middleX ? 'left' : 'right');
    }
    const island = make();
    island.update(0);
    expect(island.anchors(SIZE).find((p) => p.id === 'ola').side).toBeUndefined();   // on the whole island: as before
  });
});

describe('changes mid-session', () => {
  const olaAt = (view) => view.anchors(SIZE).find((p) => p.id === 'ola');
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  it('reframes the whole island when the screen turns', () => {
    const view = make();
    view.update(0);
    expect(view.camera.zoom).toBe(wholeZoom(SIZE.width / SIZE.height));
    view.resize(600, 800);
    expect(view.camera.zoom).toBe(wholeZoom(600 / 800));
  });

  it('redirects a glide without a jump: camera and Ola carry on from where they are', () => {
    const view = make();
    view.update(0);
    view.goTo('savanna');
    view.update(GLIDE_SECONDS / 2);
    const zoom = view.camera.zoom;
    const position = view.camera.position.clone();
    const ola = olaAt(view);
    view.goTo('desert');
    expect(view.camera.zoom).toBeCloseTo(zoom);
    expect(view.camera.position.distanceTo(position)).toBeLessThan(1e-6);
    expect(apart(olaAt(view), ola)).toBeLessThan(1e-6);
    view.update(0.01);
    expect(Math.abs(view.camera.zoom - zoom)).toBeLessThan(0.05);
    expect(view.camera.position.distanceTo(position)).toBeLessThan(0.1);
    expect(apart(olaAt(view), ola)).toBeLessThan(5);                 // pixels
    view.update(GLIDE_SECONDS);
    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
    expect(view.habitat).toBe('desert');
  });

  it('keeps its own copy of the met animals', () => {
    const met = ['lion'];
    const view = make({ level: 'habitat', slug: 'savanna', met });
    view.update(0);
    view.find('meerkat');
    view.meet('zebra');
    expect(met).toEqual(['lion']);
    expect(view.labelItems.find((i) => i.id === 'animal:zebra').found).toBe(true);
  });

  it('brings the owl out and lets Ola rest when night falls', () => {
    const view = make({ level: 'habitat', slug: 'woodland' });
    view.update(0);
    expect(ids(view)).not.toContain('animal:owl');
    view.setSky({ weather: 'sun', time: 'night' });
    view.update(1);
    expect(ids(view)).toContain('animal:owl');
    expect(view.scene.getObjectByName('OlaResting').visible).toBe(true);
  });

  it('lets Ola rest when night falls during a glide out', () => {
    const view = make({ level: 'habitat', slug: 'woodland' });
    view.update(0);
    view.goTo(null);
    view.update(0.1);
    view.setSky({ weather: 'sun', time: 'night' });
    view.update(GLIDE_SECONDS);
    expect(view.scene.getObjectByName('OlaResting').visible).toBe(true);
  });
});

describe('feathers and sky', () => {
  it('shows a feather only in its sky, and collects it once', () => {
    const view = make({ sky: { weather: 'snow', time: 'day' } });
    view.update(0);
    expect(ids(view)).toContain('feather:peak');
    expect(ids(view)).not.toContain('feather:cactus');
    expect(view.collectFeather('peak')).toBe(true);
    expect(view.collectFeather('peak')).toBe(false);
    expect(ids(view)).not.toContain('feather:peak');
  });

  it('paints the page sky', () => {
    const view = make({ sky: { weather: 'sun', time: 'night' } });
    expect(view.sky).toEqual({ weather: 'sun', time: 'night' });
    expect(view.skyColors.top).toMatch(/^#/);
  });
});

const SKIES = ['morning', 'day', 'sunset', 'night'].flatMap((time) => ['sun', 'rain', 'snow'].map((weather) => [time, weather]));

describe('the Animals island (spec §14: at most 60 draw calls)', () => {
  it.each(SKIES)('stays within budget at %s in %s, whole and in a habitat', (time, weather) => {
    for (const opts of [{}, { level: 'habitat', slug: 'rainforest' }]) {
      const view = make({ sky: { time, weather }, ...opts });
      view.update(0);
      view.update(2);
      expect(drawCalls(view.scene)).toBeLessThanOrEqual(60);
      view.dispose();
    }
  });
});
