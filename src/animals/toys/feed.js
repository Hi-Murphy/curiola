// Feed it (spec Animals §6.1): three food buttons, one right. The right food flies to the animal, it munches,
// and its tummy fills a third; a wrong one gets a sniff, a turn away and Ola's hint. Three right feeds: done.
import * as THREE from 'three';
import { createBurst, REST_SECONDS } from '../../things/parts.js';
import { emojiSprite, disposeSprite } from './emoji.js';

export const FEEDS = 3;                 // right feeds to fill the tummy
const FLY_SECONDS = 0.55;
const MUNCH_SECONDS = 0.7;
const SNIFF_SECONDS = 1.1;
const FOOD_SIZE = 0.75;                 // on the stage, whatever the animal's size
const ARC = 0.6;                        // the food flies up this high (stage units) on its way

/** The three choices in a new order (Fisher–Yates), as indexes into the toy's choices. */
export function shuffled(order, rand) {
  const next = [...order];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * @param stage { model, mouth (Vector3 in the model's space), scale (the stage's scale for the model), floor (ground height, model space), toward (unit Vector3 to the camera, model space) }
 * @param choices [{ icon, label, right? }] from the page
 */
export function createFeed({ stage, choices, rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} }) {
  let order = [0, 1, 2];
  let fed = 0;
  let act = null;          // { kind: 'eat' | 'sniff', t, food } while something is happening
  let restUntil = -1;      // after done, presses wait this long (so a quick extra tap can't undo the cheer)
  let time = 0;
  // The cheer bursts from the mouth in stage units (like the food), and falls to the ground.
  const burst = createBurst({
    name: 'FeedBurst', count: 24, colors: ['#f6c35a', '#f29a9a', '#ffffff'], size: 0.035, rise: 1.6, spread: 0.6,
    floor: (stage.floor - stage.mouth.y) * stage.scale, rand,
  });
  burst.mesh.position.copy(stage.mouth);
  burst.mesh.scale.setScalar(1 / stage.scale);
  stage.model.add(burst.mesh);
  // The food comes from in front (toward the camera, a little up) to the mouth; wrong food stops just short of it.
  const from = stage.mouth.clone().addScaledVector(stage.toward, 1.2 / stage.scale).add(new THREE.Vector3(0, 0.45 / stage.scale, 0));
  const sniffAt = stage.mouth.clone().addScaledVector(stage.toward, 0.35 / stage.scale);

  function throwFood(choice, kind) {
    const food = emojiSprite(choice.icon, { name: 'Food' });
    food.scale.setScalar(FOOD_SIZE / stage.scale);
    food.position.copy(from);
    stage.model.add(food);
    act = { kind, t: 0, food };
  }

  function dropFood() {
    if (!act) return;
    stage.model.remove(act.food);
    disposeSprite(act.food);
    act = null;
  }

  return {
    kind: 'choices',
    get meter() { return fed / FEEDS; },
    /** The buttons' order now: indexes into the choices. */
    get order() { return order; },
    /** Press the button in place `place` (0–2). */
    press(place) {
      const index = order[place];
      const choice = choices[index];
      if (!choice || act?.kind === 'eat' || time < restUntil) return false;   // a meal is eaten to the end…
      dropFood();                                                                // …but a sniff stops for a new food
      if (fed >= FEEDS) fed = 0;                  // done before: a new meal
      throwFood(choice, choice.right ? 'eat' : 'sniff');
      if (!choice.right) onHint();
      return true;
    },
    /** How the animal moves because of the toy now: { dy, yaw, lean, sy } (model space, radians). */
    motion: { dy: 0, yaw: 0, lean: 0, sy: 1 },
    update(dt) {
      time += dt;
      burst.update(dt);
      const m = this.motion;
      m.dy = 0; m.yaw = 0; m.lean = 0; m.sy = 1;
      if (!act) return;
      act.t += dt;
      const calm = reduceMotion();
      const fly = Math.min(1, act.t / FLY_SECONDS);
      const lift = Math.sin(fly * Math.PI) * (ARC / stage.scale);
      if (act.kind === 'eat') {
        act.food.position.lerpVectors(from, stage.mouth, fly);
        act.food.position.y += lift;
        act.food.visible = fly < 1;
        const chew = Math.max(0, act.t - FLY_SECONDS);
        if (!calm && chew > 0) m.sy = 1 - Math.abs(Math.sin(chew * 14)) * 0.05;   // munch, munch
        if (act.t < FLY_SECONDS + MUNCH_SECONDS) return;
        dropFood();
        fed += 1;
        order = shuffled(order, rand);
        if (fed >= FEEDS) {
          burst.start(new THREE.Vector3(), { calm });
          restUntil = time + REST_SECONDS;
          onDone();
        }
        return;
      }
      act.food.position.lerpVectors(from, sniffAt, fly);
      act.food.position.y += lift;
      const k = Math.max(0, act.t - FLY_SECONDS) / (SNIFF_SECONDS - FLY_SECONDS);
      if (!calm) {
        m.lean = k < 0.4 ? Math.sin((k / 0.4) * Math.PI) * 0.12 : 0;               // a sniff…
        m.yaw = k >= 0.4 ? Math.sin(((k - 0.4) / 0.6) * Math.PI) * 0.9 : 0;        // …and a turn away
      }
      if (act.t >= SNIFF_SECONDS) dropFood();
    },
  };
}
