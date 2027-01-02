import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createScene } from '../../src/scenes/thing.js';
import { buildPlinth, plinthProps } from '../../src/things/plinth.js';
import { restingBox, restingSize } from '../../src/island/models.js';
import { SEA_Y } from '../../src/island/shape.js';
import { loadThing } from '../../src/things/index.js';
import { GROUNDS } from '../../src/animals/toys/hide.js';
import ANIMALS_SECTION from '../../content/sections/animals.json';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 800, height: 600 };
const HABITATS = ANIMALS_SECTION.island.habitats;
const LAND_KINDS = HABITATS.filter((h) => !h.sea).map((h) => h.props);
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

/** A one-box model for stand-in modules. */
function boxModel(name) {
  const model = new THREE.Group();
  model.name = name;
  model.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
  return model;
}

describe('buildPlinth', () => {
  it('is a small piece of island: sea, soil, sand, grass and a few trees', () => {
    const plinth = buildPlinth();
    expect(plinth.name).toBe('Plinth');
    const box = new THREE.Box3().setFromObject(plinth);
    expect(box.max.y).toBeGreaterThan(0.2);          // trees stand above the grass
    expect(box.max.x - box.min.x).toBeLessThan(7);
    expect(plinth.getObjectByName('Grass')).toBeTruthy();
  });

  it('is round, so no corner is cut off when it turns', () => {
    const box = new THREE.Box3().setFromObject(buildPlinth());
    expect(box.max.x - box.min.x).toBeCloseTo(box.max.z - box.min.z, 1);
    expect(box.max.x).toBeLessThan(3.2);
  });

  it('without land is just the sea and a small sand bank for Ola', () => {
    const plinth = buildPlinth({ land: false, bank: new THREE.Vector3(2, 0, 0.5) });
    expect(plinth.getObjectByName('Grass')).toBeUndefined();
    expect(plinth.getObjectByName('Sand')).toBeUndefined();
    const bank = plinth.getObjectByName('SandBank');
    expect(bank).toBeTruthy();
    const box = new THREE.Box3().setFromObject(bank);
    expect(box.max.y).toBeCloseTo(0, 2);
    expect(box.getCenter(new THREE.Vector3()).x).toBeCloseTo(2, 1);
    expect((box.max.x - box.min.x) / 2).toBeLessThan(0.75);
  });
});

describe('buildPlinth for an animal', () => {
  it('takes its habitat’s ground colour and three of its props instead of the trees', () => {
    const plinth = buildPlinth({ ground: '#dcc66c', props: 'acacia' });
    const grass = plinth.getObjectByName('Grass');
    const savanna = new THREE.Color('#dcc66c');
    expect(grass.material[0].color.r).toBeGreaterThan(grass.material[0].color.b);   // sandy yellow, not Nature's green
    expect(grass.material[0].color.getHexString()).not.toBe(savanna.getHexString()); // softened, like every colour
    const props = plinth.getObjectByName('Props');
    expect(props).toBeTruthy();
    const box = new THREE.Box3().setFromObject(props);
    expect(box.max.y).toBeGreaterThan(0.6);                                          // tall acacias
    expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThan(2.9); // on the plinth
  });

  it('keeps props round the back, clear of the animal in the middle and of Ola in front on the right', () => {
    // every land kind: the habitats' and Hide it's grounds'; Ola's spot and her Look inside spot further out (up to 2.35)
    const kinds = new Set([...LAND_KINDS, ...Object.values(GROUNDS).map((g) => g.props)]);
    const olaLine = new THREE.Vector3(2.0, 0, 0.4).normalize();
    const p = new THREE.Vector3();
    for (const kind of kinds) {
      const props = buildPlinth({ ground: '#82c06c', props: kind }).getObjectByName('Props');
      props.updateMatrixWorld(true);
      for (const mesh of props.children) {
        const pos = mesh.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i += 3) {
          p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
          if (p.y < 0.3) expect(Math.hypot(p.x, p.z), kind).toBeGreaterThan(1.7);   // stands outside the animal (a crown may lean in overhead)
          expect(Math.hypot(p.x, p.z), kind).toBeLessThan(2.9);                     // on the plinth
          for (const r of [2.04, 2.35]) expect(Math.hypot(p.x - olaLine.x * r, p.z - olaLine.z * r), kind).toBeGreaterThan(1);
        }
      }
    }
  });

  it('keeps every land prop out of the camera’s view of the animal, and of the glass animal in Look inside', async () => {
    const land = HABITATS.filter((h) => !h.sea);
    const ray = new THREE.Raycaster();
    const v = new THREE.Vector3();
    /** Sample points on the meshes under `object` (every fifth vertex), in world space. */
    const samples = (object) => {
      const points = [];
      object.traverse((o) => {
        if (!o.isMesh) return;
        const pos = o.geometry.getAttribute('position');
        for (let i = 0; i < pos.count; i += 5) points.push(v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).clone());
      });
      return points;
    };
    for (const habitat of land) {
      for (const slug of habitat.animals) {
        // its habitat's props, and those of the grounds Hide it can take it to
        const toy = JSON.parse(readFileSync(`content/things/animals/${slug}.json`, 'utf8')).toy;
        const kinds = new Set([habitat.props, ...(toy.kind === 'hide' ? toy.choices.map((c) => GROUNDS[c.ground].props) : [])]);
        const view = createScene({ ...SIZE, slug, thing: await loadThing(slug), reduceMotion: () => false });
        for (const mode of ['play', 'inside']) {
          view.setMode(mode);
          run(view, 1.5);                                                // the turn to face the camera and the pop settle
          view.scene.updateMatrixWorld(true);
          view.camera.updateMatrixWorld();
          const eye = view.camera.position;
          const points = samples(view.scene.getObjectByName(mode === 'inside' ? 'AnimalInside' : 'AnimalBody'));
          const stage = view.scene.getObjectByName('ThingStage');
          for (const kind of kinds) {
            const props = plinthProps(kind);
            stage.add(props);                                            // turned with the stage, as on the plinth
            props.updateMatrixWorld(true);
            let blocked = 0;
            for (const p of points) {
              ray.set(eye, p.clone().sub(eye).normalize());
              ray.far = eye.distanceTo(p) - 0.01;
              if (ray.intersectObject(props).length) blocked += 1;
            }
            stage.remove(props);
            expect(blocked, `${slug} (${mode}) behind ${kind}`).toBe(0);
          }
        }
      }
    }
  });

  it('puts a sea habitat’s props in the water round the sand bank', () => {
    const plinth = buildPlinth({ land: false, bank: new THREE.Vector3(2, 0, 0.5), props: 'coral' });
    const box = new THREE.Box3().setFromObject(plinth.getObjectByName('Props'));
    expect(box.min.y).toBeLessThan(SEA_Y);
    expect(plinth.getObjectByName('Grass')).toBeUndefined();
  });
});

/** The scaled resting size of a thing on its stage: radius from the middle, height above the ground. */
function stageSize(view, slug) {
  const model = view.scene.getObjectByName(`Thing:${slug}`);
  view.scene.updateMatrixWorld(true);
  let radius = 0;
  const p = new THREE.Vector3();
  for (const child of model.children) {
    if (child.userData.motion === 'circle' || child.userData.motion === 'flutter') continue;
    child.traverse((o) => {
      if (!o.isMesh) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        radius = Math.max(radius, Math.hypot(p.x, p.z));
      }
    });
  }
  const box = restingBox(model);
  return { radius, height: box.max.y - Math.min(0, box.min.y), box };
}

describe('thing scene', () => {
  it('stands the island model on the plinth with Ola beside it', () => {
    const view = make();
    for (const name of ['ThingStage', 'Plinth', 'Thing:tree', 'Ola']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    expect(view.scene.getObjectByName('Thing:tree').scale.x).toBe(1);   // the scene scales a wrapper, not the model
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.altitude).toBe('land');
    expect(view.labelItems).toEqual([]);
  });

  it('fits each thing to the stage', () => {
    for (const slug of ['tree', 'river']) {
      const view = make({ slug });
      run(view, 0.5);
      const { radius, height } = stageSize(view, slug);
      expect(radius, slug).toBeLessThan(1.75);
      expect(height, slug).toBeLessThan(3.1);
      expect(height, slug).toBeGreaterThan(0.5);
    }
    const river = make({ slug: 'river' });
    expect(river.thingScale).toBeGreaterThan(1.1);   // the little bridge comes out bigger than before
  });

  it('keeps the module’s own model scale', () => {
    const { thing } = fakeThing();
    const view = make({ slug: 'volcano', thing });
    const model = view.scene.getObjectByName('Thing:fake');
    model.scale.setScalar(0.5);
    run(view, 0.5);
    expect(model.scale.x).toBe(0.5);
  });

  it('measures a model’s resting size: height, reach from the middle and its lowest point', () => {
    const model = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial());
    block.position.y = 1;
    model.add(block);
    const size = restingSize(model);
    expect(size.height).toBeCloseTo(2);
    expect(size.radius).toBeCloseTo(Math.SQRT1_2);
    expect(size.bottom).toBeCloseTo(0);
  });

  it('says which stage a staged toy is at, and null for other things', () => {
    const model = new THREE.Group();
    model.name = 'Thing:staged';
    model.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial()));
    const staged = { createThing: () => ({ model, press: () => true, stage: 1 }) };
    expect(make({ slug: 'volcano', thing: staged }).toyStage).toBe(1);
    expect(make({ slug: 'tree' }).toyStage).toBeNull();
  });

  it('fits a module’s model by the size the module gives (a toy that starts small)', () => {
    const tinyModel = () => {
      const model = new THREE.Group();
      model.name = 'Thing:tiny';
      model.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial()));
      return model;
    };
    const sized = { createThing: () => ({ model: tinyModel(), size: { height: 3, radius: 1, bottom: 0 } }) };
    expect(make({ slug: 'tree', thing: sized }).thingScale).toBeCloseTo(1);
    const plain = { createThing: () => ({ model: tinyModel() }) };
    expect(make({ slug: 'tree', thing: plain }).thingScale).toBeCloseTo(1.9);
  });

  it('shows a sea thing above the sea, on a plinth with no land', () => {
    const view = make({ slug: 'ocean' });
    run(view, 0.5);
    const ocean = view.scene.getObjectByName('Thing:ocean');
    expect(ocean.visible).toBe(true);
    expect(new THREE.Box3().setFromObject(ocean).max.y).toBeGreaterThan(SEA_Y + 0.1);
    const plinth = view.scene.getObjectByName('Plinth');
    expect(plinth.getObjectByName('Grass')).toBeUndefined();
    expect(plinth.getObjectByName('SandBank')).toBeTruthy();
    for (const slug of ['tree', 'crystal']) {    // the crystal dips a little into the ground, but it is no sea thing
      expect(make({ slug }).scene.getObjectByName('Plinth').getObjectByName('Grass'), slug).toBeTruthy();
    }
  });

  it('keeps Ola clear of the thing', () => {
    for (const slug of ['volcano', 'tree', 'rainbow', 'ocean']) {
      const view = make({ slug });
      run(view, 0.5);
      const { radius } = stageSize(view, slug);
      const ola = view.scene.getObjectByName('Ola');
      expect(Math.hypot(ola.position.x, ola.position.z), slug).toBeGreaterThanOrEqual(radius + 0.3);
    }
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

  it('tells the kind of toy and passes presses, holds and slides to the module', () => {
    const calls = [];
    let hint;
    const thing = {
      createThing: ({ onHint }) => {
        hint = onHint;
        return {
          model: boxModel('Thing:held'),
          kind: 'hold',
          press: (which) => { calls.push(['press', which]); return true; },
          hold: (on) => calls.push(['hold', on]),
          slide: (value) => calls.push(['slide', value]),
        };
      },
    };
    const onToyHint = vi.fn();
    const view = make({ slug: 'mountain', thing, onToyHint });
    expect(view.toyKind).toBe('hold');
    view.press('second');
    view.hold(true);
    view.slide(0.4);
    view.setMode('inside');                  // Look inside lets go of a hold
    expect(calls).toEqual([['press', 'second'], ['hold', true], ['slide', 0.4], ['hold', false]]);
    hint();
    expect(onToyHint).toHaveBeenCalledWith('mountain');
  });

  it('a module without a kind is a tap toy; a press is the main button; no module, no kind', () => {
    const { thing } = fakeThing();
    const view = make({ slug: 'volcano', thing });
    expect(view.toyKind).toBe('tap');
    expect(view.press()).toBe(true);
    expect(make().toyKind).toBeNull();
    expect(() => make().hold(true)).not.toThrow();
    expect(() => make().slide(1)).not.toThrow();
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
    const firstMaterial = (root) => {
      let found = null;
      root.traverse((o) => { if (!found && o.isMesh) found = [o.material].flat()[0]; });
      return found;
    };
    const plinth = vi.spyOn(firstMaterial(view.scene.getObjectByName('Plinth')), 'dispose');
    const ola = vi.spyOn(firstMaterial(view.scene.getObjectByName('Ola')), 'dispose');
    expect(() => view.dispose()).not.toThrow();
    expect(plinth).toHaveBeenCalled();
    expect(ola).toHaveBeenCalled();
  });

  it('stops a fling when Spin or Look inside is pressed', () => {
    const el = { addEventListener: vi.fn(), removeEventListener: vi.fn(), setPointerCapture: vi.fn() };
    const view = make();
    view.attach(el);
    expect(el.addEventListener.mock.calls.map(([type]) => type)).not.toContain('wheel');
    const handler = (type) => el.addEventListener.mock.calls.find(([t]) => t === type)[1];
    const ev = (x, t) => ({ pointerId: 1, clientX: x, clientY: 0, button: 0, timeStamp: t, type: 'pointerup' });
    handler('pointerdown')(ev(0, 0));
    handler('pointermove')(ev(30, 10));
    handler('pointermove')(ev(60, 20));
    handler('pointerup')(ev(60, 20));
    view.setMode('play');
    const stage = view.scene.getObjectByName('ThingStage');
    view.update(0.05);
    const yaw = stage.rotation.y;
    view.update(0.05);
    expect(stage.rotation.y).toBe(yaw);
  });

  it('adds water under the River and the Cloud when they have no toy (the fallback pictures)', () => {
    for (const slug of ['river', 'cloud']) expect(createScene({ ...SIZE, slug }).scene.getObjectByName('Scenery'), slug).toBeTruthy();
    expect(createScene({ ...SIZE, slug: 'volcano' }).scene.getObjectByName('Scenery')).toBeUndefined();
    expect(make({ slug: 'river', thing: fakeThing().thing }).scene.getObjectByName('Scenery')).toBeUndefined();
  });
});
