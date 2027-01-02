// An animal's page stage (spec Animals §6): the animal on a round piece of its habitat, breathing and looking about,
// with Look inside and the toy its page names (Feed it and Hide it; Make it move and Grow up come in Part 5c).
// It is a thing module for scenes/thing.js (see src/things/index.js). The page hands it the toy and its own
// Look inside spot from the HTML (configure), so no page text is bundled.
import * as THREE from 'three';
import { animalGeometry, buildAnimal, spotOf } from './plans.js';
import { idlePose } from './motion.js';
import { createInside } from './inside.js';
import { createFeed } from './toys/feed.js';
import { createHide } from './toys/hide.js';
import { SEA_Y } from '../island/shape.js';

const TOYS = { feed: createFeed, hide: createHide };
export const STAGE_HEIGHT = 1.8;          // an animal is scaled to about this tall…
export const STAGE_LENGTH = 2.7;          // …or this long, whichever comes first
const FACING = -1.7;                      // three-quarters on: the camera sees its side and face; it looks left, away from Ola
const HOVER = 1.2;                        // fliers hover this high over the plinth
const SWIM_DEPTH = 0.15;                  // swimmers sit this share of their height below the water line
export const INSIDE_ZOOM = 1.5;           // Look inside shows the glass animal this much bigger, so its parts and steps spread out

/** How an animal's pose moves on its page: fliers hover and swimmers bob in place (on the island they circle). */
export function stagePose(moves, t, { still = false } = {}) {
  if (still) return { dy: 0, yaw: 0, sy: 1 };
  if (moves === 'fly') return { dy: Math.sin(t * 2) * 0.03, yaw: Math.sin(t * 0.6) * 0.15, sy: 1 };
  if (moves === 'swim') return { dy: Math.sin(t * 1.4) * 0.015, yaw: Math.sin(t * 0.5) * 0.12, sy: 1 };
  const { dy, yaw, sy } = idlePose(moves === 'hop' ? 'hop' : 'stand', t, 0.8);
  return { dy, yaw, sy };
}

/**
 * The stage for one animal.
 * @param animal its island data (ANIMALS[slug]: body, group, moves)
 * @param habitat its habitat (ground, props, sea)
 */
export function createAnimalStage({ animal, habitat, rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} }) {
  const sea = Boolean(habitat.sea);
  const moves = animal.moves ?? 'stand';
  const geometry = animalGeometry(animal.body);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = Math.min(STAGE_HEIGHT / size.y, STAGE_LENGTH / Math.max(size.x, size.z));

  const body = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true }));
  body.name = 'AnimalBody';
  body.castShadow = true;
  const model = new THREE.Group();
  model.name = `Animal:${animal.slug}`;
  model.add(body);
  model.rotation.y = FACING;
  // Standing on the plinth, hovering over it, or afloat (a sea animal's wrapper is scaled about the water line).
  if (sea) model.position.y = SEA_Y - center.y - SWIM_DEPTH * size.y;
  else if (moves === 'fly') model.position.y = HOVER / scale - center.y;
  else model.position.y = -box.min.y;
  const floor = (sea ? SEA_Y : 0) - model.position.y;        // the ground (or the water line) in the model's space
  const reach = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z));
  const toward = new THREE.Vector3(1, 0, 1).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -FACING);   // the camera, in the model's space

  const shape = buildAnimal(animal.body);
  const mouth = spotOf(shape, 'nose') ?? spotOf(shape, 'head') ?? center.clone();
  const inside = createInside(animal);
  inside.group.rotation.y = FACING;
  inside.group.scale.setScalar(INSIDE_ZOOM);
  // It stands where the animal stood; a sea animal comes up to sit on the water, to be seen.
  inside.group.position.y = INSIDE_ZOOM * (sea ? SEA_Y / INSIDE_ZOOM - box.min.y : model.position.y);

  let plinth = null;
  let toy = null;
  let time = 0;

  return {
    model,
    /** How the scene fits the animal: its scale, how far it reaches from the middle, and whether it is at sea. */
    fit: { scale, radius: reach * scale, sea },
    /** The plinth the scene builds: the habitat's ground colour and props. */
    plinth: { ground: habitat.ground ?? null, props: habitat.props ?? null },
    inside: { group: inside.group, steps: inside.steps, olaSpot: null, keepPlinth: true, numbers: true },
    /** The scene's plinth, once built (Hide it repaints it). */
    mount(built) {
      plinth = built.plinth;
    },
    /**
     * The page's toy and Look inside spot (from its HTML): toy { kind, choices } or null; spot a spotOf name.
     * Make it move and Grow up have no toy yet (Part 5c).
     */
    configure({ toy: config = null, spot = null } = {}) {
      inside.setSpot(spot);
      const make = TOYS[config?.kind];
      if (!make || toy || !config.choices?.length) return;
      toy = make({
        stage: { model, body, plinth, sea, scale, floor, toward, radius: reach, top: box.max.y, mouth, color: animal.body.color },
        choices: config.choices,
        rand,
        reduceMotion,
        onDone,
        onHint,
      });
    },
    get hasToy() { return toy !== null; },
    get kind() { return toy?.kind ?? 'tap'; },
    /** The toy buttons' order: indexes into the page's choices. */
    get order() { return toy?.order ?? null; },
    get meter() { return toy?.meter ?? null; },
    press(which) {
      return toy ? toy.press(Number(which)) : false;
    },
    update(dt, t) {
      time = t;
      const still = reduceMotion();
      toy?.update(dt);
      inside.update(time, still);
      const pose = stagePose(moves, time, { still });
      const m = toy?.motion ?? { dy: 0, yaw: 0, lean: 0, sy: 1 };
      body.position.y = pose.dy + m.dy;
      body.rotation.y = pose.yaw + m.yaw;
      body.rotation.z = -m.lean;
      body.scale.y = pose.sy * m.sy;
    },
  };
}
