import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createScene, THING_SCALE } from '../../src/scenes/thing.js';
import { buildPlinth } from '../../src/things/plinth.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 800, height: 600 };
const make = (opts = {}) => createScene({ ...SIZE, slug: 'tree', reduceMotion: () => false, ...opts });
const run = (view, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) view.update(dt); };

/** A stand-in thing module: a toy that is done after two presses, and a cut-away with three steps. */
function fakeThing() {
  const calls = { press: 0, update: [] };
  const thing = {
    createThing: vi.fn(({ onDone }) => {
      const model = new THREE.Group();
      model.name = 'Thing:fake';
      model.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
      const group = new THREE.Group();
      group.name = 'FakeInside';
      return {
        model,
        inside: { group, steps: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 2, 0)], olaSpot: new THREE.Vector3(-1.5, 0, -0.5) },
        get meter() { return calls.press / 2; },
        press() { calls.press += 1; if (calls.press === 2) onDone(); return true; },
        update(dt) { calls.update.push(dt); },
      };
    }),
  };
  return { thing, calls };
}

describe('buildPlinth', () => {
  it('is a small piece of island: sea, soil, sand, grass and a few trees', () => {
    const plinth = buildPlinth();
    expect(plinth.name).toBe('Plinth');
    const box = new THREE.Box3().setFromObject(plinth);
    expect(box.max.y).toBeGreaterThan(0.2);          // trees stand above the grass
    expect(box.max.x - box.min.x).toBeLessThan(7);
  });
});

describe('thing scene', () => {
  it('stands the island model on the plinth with Ola beside it', () => {
    const view = make();
    for (const name of ['ThingStage', 'Plinth', 'Thing:tree', 'Ola']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    expect(view.scene.getObjectByName('Thing:tree').scale.x).toBe(THING_SCALE);
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.altitude).toBe('land');
    expect(view.labelItems).toEqual([]);
  });

  it('has no toy and no cut-away without a thing module', () => {
    const view = make();
    expect(view.hasToy).toBe(false);
    expect(view.meter).toBeNull();
    expect(view.press()).toBe(false);
    view.setMode('inside');
    expect(view.mode).toBe('inside');
    expect(view.scene.getObjectByName('Thing:tree').visible).toBe(true);
    expect(view.scene.getObjectByName('Plinth').visible).toBe(true);
  });

  it('gives a screen point for Ola’s bubble', () => {
    const view = make();
    view.update(0);
    const ola = view.anchors(SIZE).find((p) => p.id === 'ola');
    expect(ola.visible).toBe(true);
    expect(ola.x).toBeGreaterThan(0);
    expect(ola.x).toBeLessThan(SIZE.width);
  });

  it('spins all the way round once, then stops', () => {
    const view = make();
    const stage = view.scene.getObjectByName('ThingStage');
    expect(view.spin()).toBe(true);
    run(view, 0.6);
    expect(stage.rotation.y).toBeGreaterThan(0.5);
    run(view, 1.2);
    expect(stage.rotation.y).toBeCloseTo(Math.PI * 2, 3);
  });

  it('does not spin with reduced motion', () => {
    const view = make({ reduceMotion: () => true });
    expect(view.spin()).toBe(false);
  });

  it('plays the module’s toy and passes on that it is done', () => {
    const { thing, calls } = fakeThing();
    const onToyDone = vi.fn();
    const view = make({ slug: 'volcano', thing, onToyDone });
    expect(view.hasToy).toBe(true);
    expect(view.scene.getObjectByName('Thing:fake')).toBeTruthy();
    expect(view.press()).toBe(true);
    expect(view.meter).toBe(0.5);
    view.press();
    expect(onToyDone).toHaveBeenCalledWith('volcano');
    view.update(0.05);
    expect(calls.update).toContain(0.05);
  });

  it('Look inside swaps the model and plinth for the cut-away, faces it to the camera and shows numbered points', () => {
    const { thing } = fakeThing();
    const view = make({ slug: 'volcano', thing });
    const steps = () => view.anchors(SIZE).filter((p) => p.id.startsWith('step:'));
    view.update(0);
    expect(steps().map((p) => p.id)).toEqual(['step:1', 'step:2', 'step:3']);
    expect(steps().every((p) => !p.visible)).toBe(true);
    view.setMode('inside');
    run(view, 1);
    expect(view.scene.getObjectByName('FakeInside').visible).toBe(true);
    expect(view.scene.getObjectByName('Thing:fake').visible).toBe(false);
    expect(view.scene.getObjectByName('Plinth').visible).toBe(false);
    expect(steps().every((p) => p.visible)).toBe(true);
    const yaw = view.scene.getObjectByName('ThingStage').rotation.y;
    expect(Math.cos(yaw - Math.PI / 4)).toBeCloseTo(1, 2);   // the cut face (+z) looks at the camera
    view.setMode('play');
    expect(view.scene.getObjectByName('Thing:fake').visible).toBe(true);
    expect(view.scene.getObjectByName('FakeInside').visible).toBe(false);
  });

  it('keeps Ola facing the camera however the stage turns', () => {
    const view = make();
    const ola = view.scene.getObjectByName('Ola');
    const forward = new THREE.Vector3();
    const toCamera = new THREE.Vector3();
    view.spin();
    for (let i = 0; i < 30; i++) {
      view.update(0.05);
      ola.updateWorldMatrix(true, false);
      forward.set(0, 0, 1).transformDirection(ola.matrixWorld).setY(0).normalize();
      toCamera.copy(view.camera.position).sub(ola.getWorldPosition(new THREE.Vector3())).setY(0).normalize();
      expect(forward.dot(toCamera)).toBeGreaterThan(0.9);
    }
  });

  it('frees its GPU resources', () => {
    const view = make();
    expect(() => view.dispose()).not.toThrow();
  });
});
