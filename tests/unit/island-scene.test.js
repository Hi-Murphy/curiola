import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { createScene } from '../../src/scenes/island.js';
import { viewHeight, startTurn } from '../../src/island/view.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { standSpot, dockFor, planTravel } from '../../src/island/travel.js';
import { skyLook } from '../../src/island/sky.js';
import { BLEND_SECONDS } from '../../src/island/sky-blend.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 1280, height: 800 };
const RECT = { left: 0, top: 0, ...SIZE };
const ways = buildWaterways(SECTIONS.nature.island);
const make = (opts = {}) => createScene({ ...SIZE, section: 'nature', base: '/curiola/', ...opts });

describe('viewHeight', () => {
  it('shows 12.2 units on wide screens and more on narrow ones', () => {
    expect(viewHeight(16 / 10)).toBe(12.2);
    expect(viewHeight(0.5)).toBe(27);
  });
});

describe('island scene', () => {
  let view;
  beforeAll(() => {
    view = make({ found: ['volcano'] });
    view.update(0);
  });

  it('has the diorama, all ten things, the boat and Ola', () => {
    expect(view.scene.getObjectByName('Diorama')).toBeTruthy();
    for (const slug of SECTIONS.nature.things) expect(view.scene.getObjectByName(`Thing:${slug}`), slug).toBeTruthy();
    expect(view.scene.getObjectByName('LeafBoat')).toBeTruthy();
    expect(view.scene.getObjectByName('Ola').userData.pose).toBe('wave');
    expect(view.camera).toBeInstanceOf(THREE.OrthographicCamera);
    expect(view.altitude).toBe('land');
  });

  it('offers a label per thing, starred when discovered', () => {
    expect(view.labelItems).toHaveLength(10);
    expect(view.labelItems[0]).toEqual({ id: 'volcano', kind: 'thing', text: '🌋 Volcano', href: '/curiola/things/volcano/', found: true });
    expect(view.labelItems[1].found).toBe(false);
  });

  it('puts every label and Ola on screen', () => {
    const points = view.anchors(SIZE);
    expect(points).toHaveLength(11);
    for (const p of points) {
      expect(p.visible, p.id).toBe(true);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(SIZE.width);
    }
  });

  it('starts with Ola at the home dock', () => {
    expect(view.olaAt).toEqual({ dock: 'home', thing: null });
    expect(view.scene.getObjectByName('Ola').position.distanceTo(ways.home.stand)).toBeLessThan(0.01);
  });

  it('picks the thing under a screen point', () => {
    const volcano = view.scene.getObjectByName('Thing:volcano');
    const p = volcano.localToWorld(new THREE.Vector3(0, 1, 0)).project(view.camera);
    expect(view.pickAt(((p.x + 1) / 2) * SIZE.width, ((1 - p.y) / 2) * SIZE.height, RECT)).toBe('volcano');
    expect(view.pickAt(5, 5, RECT)).toBeNull();
  });

  it('turns 90° with the buttons and reports the compass heading', () => {
    const turning = make();
    turning.rotateBy(90);
    for (let i = 0; i < 60; i++) turning.update(1 / 30);
    expect(turning.heading).toBeCloseTo(90, 1);
    expect(turning.scene.getObjectByName('Island').rotation.y).toBeCloseTo(-Math.PI / 2, 3);
  });

  it('lets go of a button turn when the user drags', () => {
    const dragging = make();
    const el = Object.assign(new EventTarget(), { getBoundingClientRect: () => RECT, setPointerCapture() {} });
    dragging.attach(el);
    const fire = (type, clientX) => el.dispatchEvent(Object.assign(new Event(type), { pointerId: 1, clientX, clientY: 0 }));
    dragging.rotateBy(90);
    dragging.update(0.016);
    expect(dragging.turning).toBe(true);
    fire('pointerdown', 100);
    fire('pointermove', 160);
    fire('pointerup', 160);
    dragging.update(0.016);
    expect(dragging.turning).toBe(false);
  });

  it('fits narrow screens', () => {
    const narrow = make();
    narrow.resize(400, 800);
    expect(narrow.camera.top).toBeCloseTo(viewHeight(0.5) / 2);
  });
});

describe('starting beside a thing', () => {
  it('stands Ola at the last thing visited, with the boat at its dock', () => {
    const view = make({ at: 'crystal' });
    expect(view.olaAt).toEqual({ dock: dockFor(THINGS.crystal, ways).id, thing: 'crystal' });
    expect(view.scene.getObjectByName('Ola').position.distanceTo(standSpot(THINGS.crystal, ways))).toBeLessThan(0.01);
    expect(view.scene.getObjectByName('LeafBoat').position.distanceTo(dockFor(THINGS.crystal, ways).boat)).toBeLessThan(0.01);
  });

  it('ignores an unknown last thing', () => {
    expect(make({ at: 'castle' }).olaAt.thing).toBeNull();
  });
});

describe('travel', () => {
  const run = (view, seconds) => { for (let t = 0; t < seconds; t += 0.05) view.update(0.05); };

  it('sails and flies to a thing, then waits there', async () => {
    const view = make();
    const trip = view.travelTo('volcano');
    expect(trip).not.toBeNull();
    run(view, 3);
    await trip.done;
    expect(view.olaAt).toEqual({ dock: 'river-top', thing: 'volcano' });
    expect(view.scene.getObjectByName('Ola').position.distanceTo(standSpot(THINGS.volcano, ways))).toBeLessThan(0.01);
    expect(view.scene.getObjectByName('Ola').visible).toBe(true);
    expect(view.scene.getObjectByName('OlaFlying').visible).toBe(false);
    expect(view.scene.getObjectByName('LeafBoat').position.distanceTo(ways.docks.get('river-top').boat)).toBeLessThan(0.05);
  });

  it('carries Ola on the boat while sailing', () => {
    const view = make();
    const plan = planTravel({ olaAt: view.olaAt, target: THINGS.volcano, things: THINGS, waterways: ways });
    view.travelTo('volcano');
    view.update(plan.legs[0].seconds / 2);
    const ola = view.scene.getObjectByName('Ola');
    expect(ola.visible).toBe(true);
    expect(ola.position.distanceTo(view.scene.getObjectByName('LeafBoat').position)).toBeLessThan(0.3);
  });

  it('flies in the air on the last leg', () => {
    const view = make();
    const plan = planTravel({ olaAt: view.olaAt, target: THINGS.volcano, things: THINGS, waterways: ways });
    view.travelTo('volcano');
    view.update(plan.legs[0].seconds + plan.legs[1].seconds / 2);
    const flyer = view.scene.getObjectByName('OlaFlying');
    expect(flyer.visible).toBe(true);
    expect(flyer.position.y).toBeGreaterThan(0.5);
  });

  it('has nowhere to go for the thing Ola is at, or an unknown thing', () => {
    const view = make({ at: 'volcano' });
    expect(view.travelTo('volcano')).toBeNull();
    expect(view.travelTo('castle')).toBeNull();
  });

  it('finishes at the destination when skipped', async () => {
    const view = make();
    const trip = view.travelTo('ocean');
    trip.skip();
    await trip.done;
    expect(view.olaAt.thing).toBe('ocean');
    expect(view.scene.getObjectByName('Ola').position.distanceTo(standSpot(THINGS.ocean, ways))).toBeLessThan(0.01);
  });
});

describe('sky', () => {
  const at = (view, name) => view.scene.getObjectByName(name);
  const grassColor = (view) => [at(view, 'Grass').material].flat()[0].color.getHexString();
  const settle = (view) => view.update(2);   // let a sky blend finish

  it('starts on a sunny day with no weather', () => {
    const view = make();
    expect(view.sky).toEqual({ weather: 'sun', time: 'day' });
    expect(at(view, 'Rain')).toBeUndefined();
    expect(at(view, 'Snow')).toBeUndefined();
    expect(at(view, 'Night').visible).toBe(false);
    expect(view.skyColors).toEqual({ top: '#a8d8ec', bottom: '#e8f4ee' });
  });

  it('can start in the saved sky', () => {
    const view = make({ sky: { weather: 'rain', time: 'sunset' } });
    expect(at(view, 'Rain')).toBeTruthy();
    expect(view.skyColors.top).toBe(skyLook({ weather: 'rain', time: 'sunset' }).top);
  });

  it('snows, then clears up again', () => {
    const view = make();
    const sunny = grassColor(view);
    view.setSky({ weather: 'snow', time: 'day' });
    settle(view);
    expect(at(view, 'Snow')).toBeTruthy();
    expect(at(view, 'Snowman')).toBeTruthy();
    expect(grassColor(view)).not.toBe(sunny);
    view.setSky({ weather: 'sun', time: 'day' });
    settle(view);
    expect(at(view, 'Snow')).toBeUndefined();
    expect(grassColor(view)).toBe(sunny);
  });

  it('keeps the falling rain when only the time changes', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' } });
    const rain = at(view, 'Rain');
    view.setSky({ weather: 'rain', time: 'night' });
    expect(at(view, 'Rain')).toBe(rain);
    view.setSky({ weather: 'snow', time: 'night' });
    settle(view);
    expect(at(view, 'Rain')).toBeUndefined();
    expect(at(view, 'Snow')).toBeTruthy();
  });

  it('dims the lights at night, lights the lantern and lets Ola rest', () => {
    const view = make();
    view.setSky({ weather: 'sun', time: 'night' });
    settle(view);
    const hemi = view.scene.children.find((c) => c.isHemisphereLight);
    expect(hemi.intensity).toBeCloseTo(skyLook({ weather: 'sun', time: 'night' }).hemi.intensity);
    expect(at(view, 'Night').visible).toBe(true);
    expect(at(view, 'Lantern').getObjectByName('Glow').visible).toBe(true);
    expect(at(view, 'OlaResting').visible).toBe(true);
    expect(at(view, 'Ola').visible).toBe(false);
    view.setSky({ weather: 'sun', time: 'day' });
    expect(at(view, 'Ola').visible).toBe(true);
    expect(at(view, 'OlaResting').visible).toBe(false);
  });

  it('eases into the new sky instead of jumping', () => {
    const view = make();
    const hemi = view.scene.children.find((c) => c.isHemisphereLight);
    const day = skyLook({ weather: 'sun', time: 'day' }).hemi.intensity;
    const night = skyLook({ weather: 'sun', time: 'night' }).hemi.intensity;
    view.setSky({ weather: 'sun', time: 'night' });
    expect(hemi.intensity).toBeCloseTo(day);
    view.update(BLEND_SECONDS / 2);
    expect(hemi.intensity).toBeCloseTo((day + night) / 2);
    view.update(BLEND_SECONDS);
    expect(hemi.intensity).toBeCloseTo(night);
  });

  it('fades the old weather out, then removes it', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' } });
    view.setSky({ weather: 'sun', time: 'day' });
    expect(at(view, 'Rain')).toBeTruthy();
    view.update(BLEND_SECONDS / 2);
    expect(at(view, 'Drops').material.opacity).toBeGreaterThan(0);
    expect(at(view, 'Drops').material.opacity).toBeLessThan(0.7);
    settle(view);
    expect(at(view, 'Rain')).toBeUndefined();
  });

  it('swaps rain for snow in the middle of a blend', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' } });
    view.setSky({ weather: 'sun', time: 'day' });
    view.update(BLEND_SECONDS / 3);
    view.setSky({ weather: 'snow', time: 'day' });
    expect(at(view, 'Rain')).toBeUndefined();
    expect(at(view, 'Snow')).toBeTruthy();
    settle(view);
    expect(at(view, 'Rain')).toBeUndefined();
    expect(at(view, 'Snow')).toBeTruthy();
  });

  it('keeps weather that comes back before it had gone', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' } });
    const rain = at(view, 'Rain');
    view.setSky({ weather: 'sun', time: 'day' });
    view.setSky({ weather: 'rain', time: 'day' });
    settle(view);
    expect(at(view, 'Rain')).toBe(rain);
  });

  it('lands at once when reduced motion comes on in the middle of a blend', () => {
    let reduce = false;
    const view = make({ reduceMotion: () => reduce });
    const hemi = view.scene.children.find((c) => c.isHemisphereLight);
    view.setSky({ weather: 'sun', time: 'night' });
    reduce = true;
    view.update(0.016);
    expect(hemi.intensity).toBeCloseTo(skyLook({ weather: 'sun', time: 'night' }).hemi.intensity);
  });

  it('changes at once with reduced motion', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' }, reduceMotion: () => true });
    const hemi = view.scene.children.find((c) => c.isHemisphereLight);
    view.setSky({ weather: 'sun', time: 'night' });
    expect(hemi.intensity).toBeCloseTo(skyLook({ weather: 'sun', time: 'night' }).hemi.intensity);
    expect(at(view, 'Rain')).toBeUndefined();
  });
});

describe('golden feathers', () => {
  const featherIds = (view) => view.labelItems.filter((i) => i.kind === 'feather').map((i) => i.id);

  it('shows a hidden feather only when its sky comes, with a label', () => {
    const view = make();
    expect(featherIds(view)).toEqual([]);
    view.setSky({ weather: 'sun', time: 'night' });
    expect(featherIds(view)).toEqual(['feather:lantern']);
    expect(view.labelItems.find((i) => i.id === 'feather:lantern')).toEqual({ id: 'feather:lantern', kind: 'feather', text: '🪶', label: 'Golden feather' });
    expect(view.anchors(SIZE).find((p) => p.id === 'feather:lantern').visible).toBe(true);
  });

  it('pops in small and grows to full size', () => {
    const view = make();
    view.setSky({ weather: 'sun', time: 'night' });
    const feather = view.scene.getObjectByName('Island').children.find((c) => c.userData.featherId === 'lantern');
    expect(feather.scale.x).toBeLessThan(1);
    view.update(0.5);
    expect(feather.scale.x).toBeCloseTo(1);
  });

  it('is full size at once with reduced motion', () => {
    const view = make({ reduceMotion: () => true });
    view.setSky({ weather: 'sun', time: 'night' });
    const feather = view.scene.getObjectByName('Island').children.find((c) => c.userData.featherId === 'lantern');
    expect(feather.scale.x).toBeCloseTo(1);
    view.update(0.016);
    expect(feather.scale.x).toBeCloseTo(1);
  });

  it('can be picked and collected, and stays found', () => {
    const view = make({ sky: { weather: 'snow', time: 'day' } });
    const feather = view.scene.children.find((c) => c.name === 'Island').children.find((c) => c.userData.featherId === 'snowman');
    view.update(0);
    view.camera.updateMatrixWorld();
    const p = feather.localToWorld(new THREE.Vector3(0, 0.25, 0)).project(view.camera);
    expect(view.pickAt(((p.x + 1) / 2) * SIZE.width, ((1 - p.y) / 2) * SIZE.height, RECT)).toBe('feather:snowman');
    expect(view.collectFeather('snowman')).toBe(true);
    expect(view.collectFeather('snowman')).toBe(false);
    expect(featherIds(view)).toEqual([]);
    expect(make({ sky: { weather: 'snow', time: 'day' }, feathersFound: ['island:nature:snowman'] }).labelItems.some((i) => i.kind === 'feather')).toBe(false);
  });
});

describe('idle motion', () => {
  const crownOf = (view) => view.scene.getObjectByName('Thing:tree').children.find((c) => c.userData.motion === 'sway');

  it('moves the things', () => {
    const view = make();
    view.update(1.3);
    expect(Math.abs(crownOf(view).rotation.z)).toBeGreaterThan(0);
  });

  it('keeps them still with reduced motion', () => {
    const view = make({ reduceMotion: () => true });
    view.update(1.3);
    expect(Math.abs(crownOf(view).rotation.z)).toBe(0);
  });

  it('puts everything back to rest when reduced motion comes on mid-session', () => {
    let reduce = false;
    const view = make({ reduceMotion: () => reduce });
    view.update(1.3);
    expect(Math.abs(crownOf(view).rotation.z)).toBeGreaterThan(0);
    expect(Math.abs(view.scene.getObjectByName('LeafBoat').rotation.z)).toBeGreaterThan(0);
    reduce = true;
    view.update(0.016);
    expect(Math.abs(crownOf(view).rotation.z)).toBe(0);
    expect(Math.abs(view.scene.getObjectByName('LeafBoat').rotation.z)).toBe(0);
  });

  it('keeps the foam from glowing at night', () => {
    const view = make({ sky: { weather: 'sun', time: 'night' } });
    const foam = view.scene.getObjectByName('RiverFlow').material;
    expect(foam.opacity).toBeCloseTo(0.28);
  });
});

describe('Ola landing bounce', () => {
  const rigOf = (view, name) => view.scene.getObjectByName(name).getObjectByName('OlaRig');
  const worstSquash = (view, seconds) => {
    let worst = 0;
    for (let t = 0; t < seconds; t += 0.02) {
      view.update(0.02);
      for (const name of ['Ola', 'OlaFlying', 'OlaResting']) worst = Math.max(worst, Math.abs(rigOf(view, name).scale.y - 1));
    }
    return worst;
  };

  it('squashes the Ola who landed', async () => {
    const view = make();
    const trip = view.travelTo('volcano');
    while (!trip.finished) view.update(0.02);   // just to the landing, so the squash is still fresh
    await trip.done;
    expect(worstSquash(view, 0.4)).toBeGreaterThan(0.06);
  });

  it('does not bounce when a new tap skips the trip in progress', () => {
    const view = make();
    view.travelTo('volcano');
    view.update(0.3);
    view.travelTo('ocean');
    expect(worstSquash(view, 0.3)).toBeLessThan(0.06);
  });
});

describe('label points', () => {
  it('ignore the bird that circles the mountain top', () => {
    const view = make();
    view.update(0);
    view.scene.updateMatrixWorld(true);
    const mountain = view.scene.getObjectByName('Thing:mountain');
    const box = new THREE.Box3();
    for (const child of mountain.children) if (child.userData.motion !== 'circle') box.expandByObject(child);
    view.camera.updateMatrixWorld();
    const rest = new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.25, (box.min.z + box.max.z) / 2).project(view.camera);
    const restY = ((1 - rest.y) / 2) * SIZE.height;
    const label = view.anchors(SIZE).find((p) => p.id === 'mountain');
    expect(label.y).toBeGreaterThanOrEqual(restY - 0.5);   // screen y grows downward: not higher than the resting box
  });
});

describe('narrow screens', () => {
  it('start turned by the section’s portraitTurn, so every thing is in view', () => {
    expect(startTurn(390 / 700, SECTIONS.nature.island)).toBe(90);
    expect(startTurn(1280 / 800, SECTIONS.nature.island)).toBe(0);
    expect(createScene({ width: 390, height: 700, section: 'nature', base: '/curiola/' }).heading).toBeCloseTo(90);
    expect(createScene({ width: 1280, height: 800, section: 'nature', base: '/curiola/' }).heading).toBeCloseTo(0);
  });

  it('turn once landed after a dive, so the cut from the unrolled land stays invisible', () => {
    const view = createScene({ width: 390, height: 700, section: 'nature', base: '/curiola/', start: { dive: true } });
    expect(view.heading).toBeCloseTo(0);
    for (let i = 0; i < 120; i++) view.update(1 / 60);
    expect(view.heading).toBeCloseTo(90, 0);
  });

  it('take the short way round after a dive: a 270 degree turn lands as -90', () => {
    const sections = { nature: { ...SECTIONS.nature, island: { ...SECTIONS.nature.island, portraitTurn: 270 } } };
    const view = createScene({ width: 390, height: 700, section: 'nature', base: '/curiola/', sections, start: { dive: true } });
    for (let i = 0; i < 120; i++) view.update(1 / 60);
    expect(view.heading).toBeCloseTo(-90, 0);
  });
});
