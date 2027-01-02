// Feed it and Hide it (spec Animals §6.1), on a hand-built stage.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createFeed, FEEDS, shuffled } from '../../src/animals/toys/feed.js';
import { createHide, GROUNDS } from '../../src/animals/toys/hide.js';
import { buildPlinth } from '../../src/things/plinth.js';

const FOODS = [{ icon: '🍖', label: 'Meat', right: true }, { icon: '🌿', label: 'Grass' }, { icon: '🍌', label: 'Fruit' }];
const PLACES = [{ icon: '❄️', label: 'Snow', ground: 'snow', right: true }, { icon: '🌿', label: 'Grass', ground: 'grass' }, { icon: '🏜️', label: 'Sand', ground: 'sand' }];

/** What a toy gets from the animal stage (see src/animals/stage.js), for a small animal at the middle of a plinth. */
function fakeStage({ sea = false } = {}) {
  const model = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.2), new THREE.MeshStandardMaterial());
  model.add(body);
  const plinth = buildPlinth(sea ? { land: false, props: 'coral' } : { ground: '#f4f8fb', props: 'ice' });
  return {
    model, body, plinth, sea, scale: 5, floor: 0, top: 0.3, radius: 0.25, color: '#f6f5f1',
    mouth: new THREE.Vector3(0.2, 0.25, 0), toward: new THREE.Vector3(0, 0, 1),
  };
}
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt); };
const place = (toy, choices, right) => toy.order.findIndex((i) => Boolean(choices[i].right) === right);

describe('Feed it', () => {
  it('flies the right food to the mouth, munches, and fills the tummy a third', () => {
    const stage = fakeStage();
    const toy = createFeed({ stage, choices: FOODS, rand: () => 0.3 });
    expect(toy.kind).toBe('choices');
    expect(toy.press(place(toy, FOODS, true))).toBe(true);
    const food = stage.model.getObjectByName('Food');
    expect(food).toBeTruthy();
    const start = food.position.distanceTo(stage.mouth);
    run(toy, 0.3);
    expect(food.position.distanceTo(stage.mouth)).toBeLessThan(start);
    run(toy, 1.2);
    expect(stage.model.getObjectByName('Food')).toBeUndefined();        // eaten
    expect(toy.meter).toBeCloseTo(1 / FEEDS);
  });

  it('is done after three meals, once, and starts a new meal after a rest', () => {
    const onDone = vi.fn();
    const toy = createFeed({ stage: fakeStage(), choices: FOODS, onDone });
    for (let i = 0; i < FEEDS; i++) {
      toy.press(place(toy, FOODS, true));
      run(toy, 1.5);
    }
    expect(onDone).toHaveBeenCalledOnce();
    expect(toy.meter).toBe(1);
    run(toy, 1.6);                                                     // the rest after the cheer
    toy.press(place(toy, FOODS, true));
    expect(toy.meter).toBe(0);
  });

  it('cheers from the mouth after the third meal, in bits small beside the food', () => {
    const stage = fakeStage();
    const holder = new THREE.Group();                                  // the scene scales the model's wrapper
    holder.scale.setScalar(stage.scale);
    holder.add(stage.model);
    const toy = createFeed({ stage, choices: FOODS, rand: () => 0.5 });
    let foodSize = 0;
    for (let i = 0; i < FEEDS; i++) {
      toy.press(place(toy, FOODS, true));
      holder.updateMatrixWorld(true);
      foodSize = stage.model.getObjectByName('Food').getWorldScale(new THREE.Vector3()).x;
      run(toy, 1.3);
    }
    const burst = stage.model.getObjectByName('FeedBurst');
    expect(burst.visible).toBe(true);
    holder.updateMatrixWorld(true);
    const mouth = stage.mouth.clone().applyMatrix4(stage.model.matrixWorld);
    const matrix = new THREE.Matrix4();
    const piece = new THREE.Vector3();
    const pieceScale = new THREE.Vector3();
    burst.geometry.computeBoundingSphere();
    for (let i = 0; i < burst.count; i++) {
      burst.getMatrixAt(i, matrix);
      matrix.premultiply(burst.matrixWorld);
      matrix.decompose(piece, new THREE.Quaternion(), pieceScale);
      expect(piece.distanceTo(mouth)).toBeLessThan(0.4);                 // just out of the mouth
      const across = 2 * burst.geometry.boundingSphere.radius * pieceScale.x;
      expect(across).toBeLessThan(foodSize / 4);                          // confetti beside the food, not pebbles
      expect(across).toBeGreaterThan(foodSize / 30);
    }
  });

  it('lets the cheer fall to the ground, not stop at the mouth', () => {
    const stage = fakeStage();
    const holder = new THREE.Group();
    holder.scale.setScalar(stage.scale);
    holder.add(stage.model);
    const toy = createFeed({ stage, choices: FOODS, rand: () => 0.5 });
    for (let i = 0; i < FEEDS; i++) {
      toy.press(place(toy, FOODS, true));
      run(toy, 1.3);
    }
    run(toy, 1.4);                                                     // near the end of the cheer: the pieces have landed
    holder.updateMatrixWorld(true);
    const burst = stage.model.getObjectByName('FeedBurst');
    const matrix = new THREE.Matrix4();
    const mouth = stage.mouth.clone().applyMatrix4(stage.model.matrixWorld);
    const floor = new THREE.Vector3(0, stage.floor, 0).applyMatrix4(stage.model.matrixWorld).y;
    for (let i = 0; i < burst.count; i++) {
      burst.getMatrixAt(i, matrix);
      const piece = new THREE.Vector3().setFromMatrixPosition(matrix.premultiply(burst.matrixWorld));
      expect(piece.y).toBeLessThan(mouth.y);
      expect(piece.y).toBeCloseTo(floor, 5);                           // resting on the ground, not under it
    }
  });

  it('sniffs and turns away from a wrong food, and asks for a hint', () => {
    const onHint = vi.fn();
    const toy = createFeed({ stage: fakeStage(), choices: FOODS, onHint });
    toy.press(place(toy, FOODS, false));
    expect(onHint).toHaveBeenCalledOnce();
    run(toy, 0.7);
    expect(toy.motion.lean).toBeGreaterThan(0);                        // a sniff
    run(toy, 0.2);
    expect(Math.abs(toy.motion.yaw)).toBeGreaterThan(0.3);             // a turn away
    run(toy, 0.5);
    expect(toy.meter).toBe(0);
  });

  it('holds still with reduced motion, but still eats', () => {
    const toy = createFeed({ stage: fakeStage(), choices: FOODS, reduceMotion: () => true });
    toy.press(place(toy, FOODS, false));
    run(toy, 0.9);
    expect(toy.motion).toEqual({ dy: 0, yaw: 0, lean: 0, sy: 1 });
    run(toy, 0.5);
    toy.press(place(toy, FOODS, true));
    run(toy, 1.5);
    expect(toy.meter).toBeCloseTo(1 / FEEDS);
  });

  it('shuffles the three choices', () => {
    expect(shuffled([0, 1, 2], () => 0)).toEqual([1, 2, 0]);
    expect(shuffled([0, 1, 2], () => 0.99)).toEqual([0, 1, 2]);
  });
});

describe('Hide it', () => {
  it('repaints the ground and swaps the props for the chosen place', () => {
    const stage = fakeStage();
    const toy = createHide({ stage, choices: PLACES });
    const props = stage.plinth.getObjectByName('Props');
    toy.press(2);                                                      // sand
    expect(stage.plinth.getObjectByName('Props')).not.toBe(props);
    const grass = stage.plinth.getObjectByName('Grass').material[0].color;
    expect(grass.r).toBeGreaterThan(grass.b);                          // sandy
  });

  it('blends the animal in on the right ground, with a ring and a 👀; done', () => {
    const stage = fakeStage();
    const onDone = vi.fn();
    const toy = createHide({ stage, choices: PLACES, onDone });
    toy.press(0);
    expect(onDone).toHaveBeenCalledOnce();
    expect(toy.hidden).toBe(true);
    run(toy, 1);
    expect(stage.body.material.opacity).toBeLessThan(0.5);
    expect(stage.model.getObjectByName('HideRing').visible).toBe(true);
    expect(stage.model.getObjectByName('Peek').visible).toBe(true);
  });

  it('on a wrong ground the animal stands out with a hop, and Ola gets a hint', () => {
    const stage = fakeStage();
    const onHint = vi.fn();
    const toy = createHide({ stage, choices: PLACES, onHint });
    toy.press(0);
    run(toy, 1);
    toy.press(1);
    expect(onHint).toHaveBeenCalledOnce();
    run(toy, 0.2);
    expect(toy.motion.dy).toBeGreaterThan(0);
    run(toy, 1);
    expect(stage.body.material.opacity).toBe(1);
    expect(stage.model.getObjectByName('HideRing').visible).toBe(false);
  });

  it('recompiles the body when it turns see-through and back (Three bakes opaque into the shader)', () => {
    const stage = fakeStage();
    const material = stage.body.material;
    const toy = createHide({ stage, choices: PLACES });
    run(toy, 0.2);
    const start = material.version;
    toy.press(0);
    run(toy, 1);
    expect(material.transparent).toBe(true);
    expect(material.depthWrite).toBe(true);                            // one merged body: its parts mustn't show through each other
    expect(material.version).toBeGreaterThan(start);
    const hiddenVersion = material.version;
    run(toy, 1);
    expect(material.version).toBe(hiddenVersion);                      // only when it changes
    toy.press(1);
    run(toy, 1.5);
    expect(material.transparent).toBe(false);
    expect(material.version).toBeGreaterThan(hiddenVersion);
  });

  it('pressing the right ground again while hidden there does nothing', () => {
    const stage = fakeStage();
    const onDone = vi.fn();
    const toy = createHide({ stage, choices: PLACES, onDone });
    toy.press(0);
    const props = stage.plinth.getObjectByName('Props');
    expect(toy.press(0)).toBe(false);
    expect(onDone).toHaveBeenCalledOnce();
    expect(stage.plinth.getObjectByName('Props')).toBe(props);
  });

  it('at sea, changes only the props: an anemone grows round the animal', () => {
    const stage = fakeStage({ sea: true });
    const toy = createHide({ stage, choices: [
      { icon: '🪸', label: 'Anemone', ground: 'anemone', right: true }, { icon: '🏖️', label: 'Sand', ground: 'sand' }, { icon: '🌊', label: 'Open water', ground: 'water' },
    ] });
    toy.press(1);
    expect(stage.plinth.getObjectByName('Props')).toBeUndefined();     // bare sand: nothing to hide in
    toy.press(0);
    const box = new THREE.Box3().setFromObject(stage.plinth.getObjectByName('Props'));
    expect(box.min.x).toBeLessThan(0.3);                               // one right round the animal in the middle
    expect(box.max.x).toBeGreaterThan(-0.3);
  });

  it('knows a look for every ground', () => {
    for (const [name, look] of Object.entries(GROUNDS)) expect(look.props, name).toBeTruthy();
  });
});
