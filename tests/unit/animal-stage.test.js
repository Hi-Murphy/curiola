// The animal page's stage (spec Animals §6): the animal on its habitat's plinth, Look inside, Feed it and Hide it.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createScene } from '../../src/scenes/thing.js';
import { loadThing } from '../../src/things/index.js';
import { STAGE_HEIGHT, STAGE_LENGTH, stagePose } from '../../src/animals/stage.js';
import { FEEDS, shuffled } from '../../src/animals/toys/feed.js';
import { GROUNDS } from '../../src/animals/toys/hide.js';
import { SEA_Y } from '../../src/island/shape.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const page = (slug) => JSON.parse(readFileSync(`content/things/animals/${slug}.json`, 'utf8'));
const configFor = (slug) => ({ toy: { kind: page(slug).toy.kind, choices: page(slug).toy.choices }, spot: page(slug).inside[0].at });
const run = (view, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) view.update(dt); };

async function stage(slug, opts = {}) {
  const thing = await loadThing(slug);
  const events = { done: 0, hint: 0 };
  const view = createScene({
    width: 800, height: 600, slug, thing, reduceMotion: () => false,
    onToyDone: () => { events.done += 1; }, onToyHint: () => { events.hint += 1; }, ...opts,
  });
  return { view, events };
}

/** The place (0–2) of the right choice among the buttons now. */
const rightPlace = (view, slug) => view.toyOrder.findIndex((i) => page(slug).toy.choices[i].right);
const wrongPlace = (view, slug) => view.toyOrder.findIndex((i) => !page(slug).toy.choices[i].right);

describe('the animal stage', () => {
  it('stands the animal on its habitat’s plinth, with Ola beside it', async () => {
    const { view } = await stage('lion');
    for (const name of ['Animal:lion', 'Plinth', 'Props', 'Ola']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    view.scene.updateMatrixWorld(true);
    const body = view.scene.getObjectByName('AnimalBody');
    expect(new THREE.Box3().setFromObject(body).min.y).toBeGreaterThan(-0.05);   // on the ground
    body.geometry.computeBoundingBox();
    const size = body.geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(view.thingScale);
    expect(size.y).toBeLessThan(STAGE_HEIGHT + 0.01);
    expect(Math.max(size.x, size.z)).toBeLessThan(STAGE_LENGTH + 0.01);
    expect(Math.max(size.y / STAGE_HEIGHT, size.x / STAGE_LENGTH)).toBeCloseTo(1);  // as big as fits
    const ola = view.scene.getObjectByName('Ola').position;
    expect(Math.hypot(ola.x, ola.z)).toBeGreaterThan(view.thingScale * 0.2);
  });

  it('floats a sea animal at the water line, with a sand bank for Ola', async () => {
    const { view } = await stage('clownfish');
    view.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(view.scene.getObjectByName('AnimalBody'));
    expect(box.min.y).toBeLessThan(SEA_Y);
    expect(box.max.y).toBeGreaterThan(SEA_Y);
    expect(view.scene.getObjectByName('SandBank')).toBeTruthy();
    expect(view.scene.getObjectByName('Grass')).toBeUndefined();
  });

  it('hovers a flier above the plinth', async () => {
    const { view } = await stage('golden-eagle');
    view.scene.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(view.scene.getObjectByName('AnimalBody')).min.y).toBeGreaterThan(0.5);
  });

  it('has no toy until the page names one, and none at all for Make it move and Grow up (Part 5c)', async () => {
    const { view } = await stage('kangaroo');
    expect(view.hasToy).toBe(false);
    view.configure(configFor('kangaroo'));
    expect(view.hasToy).toBe(false);
    expect(view.toyKind).toBeNull();
    expect(view.press(0)).toBe(false);
    expect(view.hasInside).toBe(true);
  });

  it('breathes and looks about, and holds still with reduced motion', () => {
    expect(stagePose('stand', 3.1).sy).not.toBe(1);
    expect(stagePose('stand', 3.1, { still: true })).toEqual({ dy: 0, yaw: 0, sy: 1 });
    expect(stagePose('fly', 0, { still: true }).dy).toBe(0);
  });
});

describe('Look inside an animal', () => {
  it('turns the animal to glass on its plinth, with three steps: two from its group and its own spot', async () => {
    const { view } = await stage('giraffe');
    view.configure(configFor('giraffe'));
    view.setMode('inside');
    const inside = view.scene.getObjectByName('AnimalInside');
    expect(inside.visible).toBe(true);
    expect(view.scene.getObjectByName('Animal:giraffe').visible).toBe(false);
    expect(view.scene.getObjectByName('Plinth').visible).toBe(true);
    for (const name of ['Backbone', 'Lungs', 'Marker']) expect(inside.getObjectByName(name), name).toBeTruthy();
    inside.traverse((o) => {
      if (o.isMesh && o.parent.name !== 'Backbone' && o.parent.name !== 'Lungs' && o.name !== 'Marker') expect(o.material.transparent).toBe(true);
    });
    run(view, 0.5);
    expect(view.stepNumbers).toBe(true);                                 // the steps are close together: numbers only
    const anchors = view.anchors({ width: 800, height: 600 });
    expect(anchors.filter((a) => a.id.startsWith('step:')).map((a) => a.id)).toEqual(['step:1', 'step:2', 'step:3']);
    // step 3 sits on the neck: above the body, toward the front
    const marker = inside.getObjectByName('Marker').position;
    expect(marker.y).toBeGreaterThan(0.5);
  });

  it('keeps the bigger glass animal clear of Ola, with Ola still on the grass and in view', async () => {
    for (const slug of ['frog', 'golden-eagle', 'butterfly', 'dragonfly', 'giraffe', 'elephant']) {
      const { view } = await stage(slug);
      view.configure(configFor(slug));
      view.setMode('inside');
      run(view, 1);                                                      // the turn and the pop settle
      view.scene.updateMatrixWorld(true);
      const ola = view.scene.getObjectByName('Ola');
      const middle = ola.getWorldPosition(new THREE.Vector3());
      const v = new THREE.Vector3();
      const spread = (object, far) => {                                  // the nearest (or farthest) point from Ola's middle, across the ground
        let best = far ? 0 : Infinity;
        object.traverse((o) => {
          if (!o.isMesh) return;
          const p = o.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
            const d = Math.hypot(v.x - middle.x, v.z - middle.z);
            best = far ? Math.max(best, d) : Math.min(best, d);
          }
        });
        return best;
      };
      const outline = spread(ola, true);
      expect(spread(view.scene.getObjectByName('AnimalInside'), false), slug).toBeGreaterThan(outline + 0.03);
      const down = new THREE.Raycaster(middle.clone().setY(5), new THREE.Vector3(0, -1, 0));
      const ground = down.intersectObject(view.scene.getObjectByName('Grass'))[0];
      expect(ground?.point.y, `${slug}: Ola on the grass`).toBeGreaterThan(-0.01);
      view.camera.updateMatrixWorld();
      const seen = middle.clone().project(view.camera);
      expect(Math.abs(seen.x), slug).toBeLessThan(0.95);
      expect(Math.abs(seen.y), slug).toBeLessThan(0.95);
    }
  });

  it('leaves Ola on her sand bank for a sea animal', async () => {
    const { view } = await stage('blue-whale');
    view.setMode('inside');
    run(view, 1);
    const ola = view.scene.getObjectByName('Ola').position;
    const bank = view.scene.getObjectByName('SandBank').position;
    expect(Math.hypot(ola.x - bank.x, ola.z - bank.z)).toBeLessThan(0.01);
  });

  it('shows gills for a fish and a shell for an insect', async () => {
    const fish = (await stage('shark')).view.scene.getObjectByName('AnimalInside');
    expect(fish.getObjectByName('Gills')).toBeTruthy();
    expect(fish.getObjectByName('Lungs')).toBeUndefined();
    const insect = (await stage('butterfly')).view.scene.getObjectByName('AnimalInside');
    expect(insect.getObjectByName('Backbone')).toBeUndefined();
  });
});

describe('Feed it', () => {
  it('fills the tummy a third with each right food, and is done after three', async () => {
    const { view, events } = await stage('lion');
    view.configure(configFor('lion'));
    expect(view.toyKind).toBe('choices');
    expect(view.meter).toBe(0);
    for (let i = 1; i <= FEEDS; i++) {
      expect(view.press(rightPlace(view, 'lion'))).toBe(true);
      run(view, 1.5);
      expect(view.meter).toBeCloseTo(i / FEEDS);
    }
    expect(events.done).toBe(1);
    expect(events.hint).toBe(0);
  });

  it('turns away from the wrong food and asks Ola for a hint, with no tummy', async () => {
    const { view, events } = await stage('lion');
    view.configure(configFor('lion'));
    view.press(wrongPlace(view, 'lion'));
    run(view, 0.9);
    const body = view.scene.getObjectByName('AnimalBody');
    expect(Math.abs(body.rotation.y)).toBeGreaterThan(0.3);              // turning away
    run(view, 1);
    expect(view.meter).toBe(0);
    expect(events.hint).toBe(1);
  });

  it('takes a new food straight after a wrong one', async () => {
    const { view } = await stage('lion');
    view.configure(configFor('lion'));
    view.press(wrongPlace(view, 'lion'));
    run(view, 0.2);
    expect(view.press(rightPlace(view, 'lion'))).toBe(true);
    run(view, 1.5);
    expect(view.meter).toBeCloseTo(1 / FEEDS);
  });

  it('waits for one food before the next, and shuffles the buttons after each meal', async () => {
    const { view } = await stage('lion');
    view.configure(configFor('lion'));
    const before = [...view.toyOrder];
    view.press(rightPlace(view, 'lion'));
    expect(view.press(0)).toBe(false);                                   // still eating
    run(view, 1.5);
    expect([...view.toyOrder].sort()).toEqual([0, 1, 2]);
    expect(shuffled([0, 1, 2], () => 0)).toEqual([1, 2, 0]);
    expect(before).toEqual([0, 1, 2]);
  });
});

describe('Hide it', () => {
  it('on the right ground the animal blends in, a 👀 and a ring show where, and it is done', async () => {
    const { view, events } = await stage('arctic-fox');
    view.configure(configFor('arctic-fox'));
    const choices = page('arctic-fox').toy.choices;
    view.press(choices.findIndex((c) => c.right));
    run(view, 1.5);
    expect(events.done).toBe(1);
    expect(view.scene.getObjectByName('AnimalBody').material.opacity).toBeLessThan(0.6);
    expect(view.scene.getObjectByName('HideRing').visible).toBe(true);
    const grass = view.scene.getObjectByName('Grass').material[0].color;
    expect(grass.r).toBeGreaterThan(0.8);                                  // snow white
  });

  it('on a wrong ground it stands out, hops and asks for a hint; the ground and props change', async () => {
    const { view, events } = await stage('arctic-fox');
    view.configure(configFor('arctic-fox'));
    const choices = page('arctic-fox').toy.choices;
    const sand = choices.findIndex((c) => c.ground === 'sand');
    view.press(sand);
    run(view, 0.2);
    expect(view.scene.getObjectByName('AnimalBody').position.y).toBeGreaterThan(0);
    run(view, 1);
    expect(events.hint).toBe(1);
    expect(events.done).toBe(0);
    expect(view.scene.getObjectByName('AnimalBody').material.opacity).toBe(1);
    expect(view.scene.getObjectByName('HideRing').visible).toBe(false);
    expect(view.scene.getObjectByName('Props')).toBeTruthy();             // cacti now
  });

  it('knows every ground the content uses; a sea animal hides in its anemone', async () => {
    for (const slug of ['arctic-fox', 'lynx', 'snow-leopard', 'hedgehog', 'red-panda', 'sloth', 'meerkat', 'crocodile', 'lizard', 'snow-petrel', 'clownfish']) {
      for (const c of page(slug).toy.choices) expect(GROUNDS[c.ground], `${slug}: ${c.ground}`).toBeTruthy();
    }
    const { view, events } = await stage('clownfish');
    view.configure(configFor('clownfish'));
    view.press(page('clownfish').toy.choices.findIndex((c) => c.right));
    run(view, 1);
    expect(events.done).toBe(1);
    expect(new THREE.Box3().setFromObject(view.scene.getObjectByName('Props')).max.y).toBeGreaterThan(SEA_Y);
  });
});
