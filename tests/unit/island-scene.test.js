import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { createScene, viewHeight } from '../../src/scenes/island.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { standSpot, dockFor } from '../../src/island/travel.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 1280, height: 800 };
const RECT = { left: 0, top: 0, ...SIZE };
const ways = buildWaterways(SECTIONS.nature.island);
const make = (opts = {}) => createScene({ ...SIZE, section: 'nature', base: '/curiola/', ...opts });

describe('viewHeight', () => {
  it('shows 12.2 units on wide screens and more on narrow ones', () => {
    expect(viewHeight(16 / 10)).toBe(12.2);
    expect(viewHeight(0.5)).toBe(34);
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
