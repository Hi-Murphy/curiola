import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { createScene } from '../../src/scenes/earth.js';
import { projectAnchors } from '../../src/ui/project.js';
import { latLon, EARTH_RADIUS, orbitDistance } from '../../src/earth/geo.js';
import { SECTIONS } from '../../src/content/client.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 800, height: 600 };
const RECT = { left: 0, top: 0, ...SIZE };
const make = (opts = {}) => createScene({ ...SIZE, base: '/curiola/', ...opts });
const run = (view, seconds) => { for (let t = 0; t < seconds; t += 0.1) view.update(0.1); };

describe('projectAnchors', () => {
  it('turns world points into pixels and hides points behind the camera', () => {
    const camera = new THREE.PerspectiveCamera(50, 800 / 600, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld();
    const [front, behind, offscreen] = projectAnchors([
      { id: 'a', position: new THREE.Vector3(0, 0, 0), visible: true },
      { id: 'b', position: new THREE.Vector3(0, 0, 20), visible: true },
      { id: 'c', position: new THREE.Vector3(50, 0, 0), visible: true },
    ], camera, SIZE);
    expect(front).toMatchObject({ id: 'a', visible: true });
    expect(front.x).toBeCloseTo(400);
    expect(front.y).toBeCloseTo(300);
    expect(behind.visible).toBe(false);
    expect(offscreen.x).toBeGreaterThan(SIZE.width);
    expect(offscreen.visible).toBe(false);
  });
});

describe('Earth scene', () => {
  let view;
  beforeAll(() => {
    view = make();
    view.update(0);
  });

  it('has the globe, clouds, space and Ola waving beside Earth', () => {
    for (const name of ['Globe', 'Clouds', 'Space', 'Ola', 'OlaFlying']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    expect(view.scene.getObjectByName('Ola').userData.pose).toBe('wave');
    expect(view.scene.getObjectByName('Decor:nature')).toBeTruthy();
    expect(view.altitude).toBe('earth');
  });

  it('offers a label for every place and for unexplored land', () => {
    expect(view.labelItems).toContainEqual({ id: 'nature', kind: 'open', text: '🌿 Nature', href: '/curiola/nature/' });
    expect(view.labelItems).toContainEqual({ id: 'animals', kind: 'open', text: '🐾 Animals', href: '/curiola/animals/' });
    expect(view.labelItems).toContainEqual({ id: 'city', kind: 'soon', text: '🏙️ City' });
    expect(view.labelItems).toContainEqual({ id: 'moon', kind: 'soon', text: '🌙 Moon' });
    expect(view.labelItems).toContainEqual({ id: 'wild-east', kind: 'fog', text: '❓ Not explored yet' });
  });

  it('gives screen positions for labels and Ola, hiding the far side', () => {
    const points = view.anchors(SIZE);
    const byId = Object.fromEntries(points.map((p) => [p.id, p]));
    expect(byId.nature.visible).toBe(true);
    expect(byId.nature.x).toBeGreaterThan(0);
    expect(byId.nature.x).toBeLessThan(800);
    expect(byId['wild-east'].visible).toBe(false);
  });

  it('shows Ola on a wide screen', () => {
    const wide = { width: 1280, height: 800 };
    const wideView = make(wide);
    wideView.update(0);
    expect(wideView.anchors(wide).find((p) => p.id === 'ola').visible).toBe(true);
  });

  it('picks the continent under a screen point', () => {
    const globe = view.scene.getObjectByName('Globe');
    globe.updateMatrixWorld(true);
    const { lat, lon } = SECTIONS.nature.globe;
    const point = globe.localToWorld(latLon(lat, lon).multiplyScalar(EARTH_RADIUS + 0.12));
    view.camera.updateMatrixWorld();
    const p = point.project(view.camera);
    expect(view.pickAt(((p.x + 1) / 2) * 800, ((1 - p.y) / 2) * 600, RECT)).toBe('nature');
    expect(view.pickAt(2, 2, RECT)).toBeNull();
  });

  it('keeps the camera at orbit distance after a resize', () => {
    view.resize(400, 800);
    expect(view.camera.aspect).toBe(0.5);
    expect(view.camera.position.z).toBeGreaterThan(30);
    view.resize(800, 600);
  });
});

describe('focusPlace', () => {
  it('turns the globe so a focused place faces the viewer', () => {
    const view = make();
    view.focusPlace('animals');
    run(view, 3);
    const animals = view.anchors(SIZE).find((p) => p.id === 'animals');
    expect(animals.visible).toBe(true);
    expect(animals.x).toBeGreaterThan(SIZE.width / 3);
    expect(animals.x).toBeLessThan((SIZE.width * 2) / 3);
    view.focusPlace(null);
  });
});

describe('Earth trips', () => {
  it('dives into a place: the land unrolls and Ola flies', async () => {
    const view = make();
    const trip = view.dive('nature');
    view.update(0.8);
    expect(view.scene.getObjectByName('OlaFlying').visible).toBe(true);
    expect(view.scene.getObjectByName('Ola').visible).toBe(false);
    run(view, 3);
    await trip.done;
    expect(view.unroll).toBe(1);
    expect(view.altitude).toBe('land');
    expect(view.anchors(SIZE).find((p) => p.id === 'nature').visible).toBe(false);
  });

  it('flying Ola faces the camera and stays upright on screen the whole dive', () => {
    const view = make();
    view.dive('nature');
    const flyer = view.scene.getObjectByName('OlaFlying');
    const forward = new THREE.Vector3();
    const up = new THREE.Vector3();
    const toCamera = new THREE.Vector3();
    const cameraUp = new THREE.Vector3();
    for (let t = 0; t < 2.1; t += 0.1) {
      view.update(0.1);
      if (!flyer.visible) continue;
      flyer.updateMatrixWorld();
      forward.set(0, 0, 1).applyQuaternion(flyer.quaternion);
      up.set(0, 1, 0).applyQuaternion(flyer.quaternion);
      toCamera.copy(view.camera.position).sub(flyer.position).normalize();
      cameraUp.set(0, 1, 0).applyQuaternion(view.camera.quaternion);
      expect(forward.dot(toCamera), `facing at ${t.toFixed(1)} s`).toBeGreaterThan(0.75);
      expect(up.dot(cameraUp), `upright at ${t.toFixed(1)} s`).toBeGreaterThan(0.9);
    }
  });

  it('reset() brings a finished dive back to orbit with labels and controls', async () => {
    const view = make();
    const trip = view.dive('nature');
    run(view, 3);
    await trip.done;
    view.reset();
    expect(view.unroll).toBe(0);
    expect(view.altitude).toBe('earth');
    expect(view.anchors(SIZE).find((p) => p.id === 'nature').visible).toBe(true);
    expect(view.scene.getObjectByName('Ola').visible).toBe(true);
  });

  it('reset() also stops a dive that is still running', async () => {
    const view = make();
    const trip = view.dive('nature');
    view.update(0.5);
    view.reset();
    await trip.done;
    view.update(0.1);
    expect(view.unroll).toBe(0);
    expect(view.anchors(SIZE).find((p) => p.id === 'nature').visible).toBe(true);
  });

  it('returns null for places it cannot dive into', () => {
    const view = make();
    expect(view.dive('moon')).toBeNull();
    expect(view.dive('nowhere')).toBeNull();
  });

  it('can start dived in and rise back to orbit', async () => {
    const view = make({ start: { from: 'nature' } });
    expect(view.unroll).toBe(1);
    const trip = view.rise('nature');
    run(view, 3);
    await trip.done;
    expect(view.unroll).toBe(0);
    expect(view.altitude).toBe('earth');
    expect(view.scene.getObjectByName('Ola').visible).toBe(true);
  });

  it('plays the intro from deep space', async () => {
    const view = make();
    const trip = view.intro();
    expect(view.camera.position.z).toBeGreaterThan(50);
    expect(view.altitude).toBe('space');
    trip.skip();
    await trip.done;
    expect(view.camera.position.z).toBeCloseTo(orbitDistance(800 / 600));
  });

  it('puts Ola back to rest when reduced motion comes on', () => {
    let reduce = false;
    const view = make({ reduceMotion: () => reduce });
    for (let i = 0; i < 5; i++) view.update(0.5);
    reduce = true;
    view.update(0.016);
    const rig = view.scene.getObjectByName('Ola').getObjectByName('OlaRig');
    expect(rig.scale.toArray()).toEqual([1, 1, 1]);
  });

  it('frees its GPU resources', () => {
    const view = make();
    const geometry = view.scene.getObjectByName('Ground').geometry;
    const dispose = vi.spyOn(geometry, 'dispose');
    view.dispose();
    expect(dispose).toHaveBeenCalled();
  });
});
