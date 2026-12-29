// A thing's page (spec §8): the thing on a small piece of island, Ola beside it, a toy and a cut-away.
import * as THREE from 'three';
import { thingModel } from '../island/models.js';
import { createIdle } from '../island/idle.js';
import { buildPlinth } from '../things/plinth.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { createTurntable } from '../earth/controls.js';
import { shortestAngle } from '../earth/geo.js';
import { easeInOut, easeOut } from '../core/trip.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';

export const THING_SCALE = 1.1;               // island models are small; the stage shows them a little bigger
const FACE_CAMERA = Math.PI / 4;              // the camera looks from (+x, +z): this yaw turns +z toward it
const LOOK = new THREE.Vector3(0, 0.95, 0);
const CAMERA_DIR = new THREE.Vector3(1, 0.85, 1).normalize();
const DISTANCE = 11;
const SPIN_SECONDS = 1.2;
const POP_SECONDS = 0.3;
const OLA_SPOT = new THREE.Vector3(1.5, 0, 1.5);   // front right on the grass, in stage space
const OLA_HEAD = new THREE.Vector3(0, 1.0, 0);

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/**
 * @param slug the thing
 * @param thing its module ({ createThing }) from src/things/, or null
 * @param onToyDone called with the slug each time the toy is finished
 */
export function createScene({
  width,
  height,
  slug,
  thing = null,
  reduceMotion = prefersReducedMotion,
  onToyDone = () => {},
}) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.position.set(5, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 0.5, far: 30 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const stage = new THREE.Group();
  stage.name = 'ThingStage';
  scene.add(stage);
  const plinth = buildPlinth();
  stage.add(plinth);

  const made = thing?.createThing?.({ rand: seeded(17), reduceMotion, onDone: () => onToyDone(slug) }) ?? null;
  const model = made?.model ?? thingModel(slug);
  model.scale.setScalar(THING_SCALE);
  stage.add(model);
  const inside = made?.inside ?? null;
  if (inside) {
    inside.group.scale.setScalar(THING_SCALE);
    inside.group.visible = false;
    stage.add(inside.group);
  }
  const idle = createIdle([model], { rand: seeded(13) });

  const ola = createOla({ pose: 'wave' });
  ola.scale.setScalar(0.85);
  soften(ola);
  ola.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  stage.add(ola);
  const olaMotion = createOlaMotion(ola, { rand: seeded(21) });
  const insideSpot = inside?.olaSpot ? inside.olaSpot.clone().multiplyScalar(THING_SCALE) : OLA_SPOT;

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
  function frame(w, h) {
    camera.aspect = w / h;
    // narrow screens: step back so the whole plinth stays in view
    camera.position.copy(CAMERA_DIR).multiplyScalar(DISTANCE * Math.max(1, 1.1 / camera.aspect)).add(LOOK);
    camera.lookAt(LOOK);
    camera.updateProjectionMatrix();
  }
  frame(width, height);

  const angles = { yaw: 0, tilt: 0 };
  let controls = null;
  let mode = 'play';
  let spin = null;            // { from, t } while a Spin is running
  let turnTarget = null;      // yaw to ease to (Look inside faces the cut to the camera)
  let lastYaw = 0;            // yaw after the last frame, to notice a drag
  let pop = 1;                // 0 → 1: the cut-away (or model) pops in after a mode change
  let time = 0;
  let wasStill = false;

  function placeOla() {
    ola.position.copy(mode === 'inside' && inside ? insideSpot : OLA_SPOT);
  }
  placeOla();

  function setMode(next) {
    mode = next === 'inside' ? 'inside' : 'play';
    if (inside) {
      const cut = mode === 'inside';
      inside.group.visible = cut;
      model.visible = !cut;
      plinth.visible = !cut;
      pop = reduceMotion() ? 1 : 0;
    }
    placeOla();
    spin = null;
    turnTarget = mode === 'inside' && inside ? shortestAngle(angles.yaw, FACE_CAMERA) : null;   // the nearest yaw that faces the cut to us
    if (turnTarget !== null && reduceMotion()) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  function anchors(size) {
    stage.rotation.y = angles.yaw;
    stage.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const points = [{ id: 'ola', position: ola.position.clone().add(OLA_HEAD).applyMatrix4(stage.matrixWorld), visible: true }];
    if (inside) {
      inside.steps.forEach((p, i) => points.push({
        id: `step:${i + 1}`,
        position: p.clone().applyMatrix4(inside.group.matrixWorld),
        visible: mode === 'inside' && pop >= 1,
      }));
    }
    return projectAnchors(points, camera, size);
  }

  return {
    scene,
    camera,
    labelItems: [],            // the page adds the step labels (their words are in the HTML)
    anchors,
    get altitude() { return 'land'; },
    get mode() { return mode; },
    get hasToy() { return typeof made?.press === 'function'; },
    get hasInside() { return Boolean(inside); },
    /** The toy's meter 0..1, or null when it has none. */
    get meter() { return made && 'meter' in made ? made.meter : null; },
    setMode,

    /** Turn the thing all the way round once. False with reduced motion. */
    spin() {
      if (reduceMotion()) return false;
      turnTarget = null;
      spin = { from: angles.yaw, t: 0 };
      return true;
    },

    /** Press the toy's button. False when the thing has no toy. */
    press() {
      return made?.press ? made.press() !== false : false;
    },

    attach(element) {
      controls = createTurntable(element, angles, { tiltLimit: 0, idleSpin: 0, reduceMotion });
      return () => {
        controls?.detach();
        controls = null;
      };
    },

    resize(w, h) {
      frame(w, h);
    },

    update(dt) {
      time += dt;
      if (angles.yaw !== lastYaw) {                 // the visitor dragged: let go of Spin and the turn
        spin = null;
        turnTarget = null;
      }
      controls?.update(dt);
      if (spin) {
        spin.t = Math.min(1, spin.t + dt / SPIN_SECONDS);
        angles.yaw = spin.from + Math.PI * 2 * easeInOut(spin.t);
        if (spin.t >= 1) spin = null;
      } else if (turnTarget !== null) {
        angles.yaw += (turnTarget - angles.yaw) * (1 - Math.exp(-8 * dt));
        if (Math.abs(turnTarget - angles.yaw) < 1e-3) {
          angles.yaw = turnTarget;
          turnTarget = null;
        }
      }
      lastYaw = angles.yaw;
      stage.rotation.y = angles.yaw;
      ola.rotation.y = FACE_CAMERA - angles.yaw;     // Ola turns with the stage but keeps facing us

      pop = Math.min(1, pop + dt / POP_SECONDS);
      const shown = mode === 'inside' && inside ? inside.group : model;
      shown.scale.setScalar(THING_SCALE * (0.85 + 0.15 * easeOut(pop)));

      made?.update?.(dt, time);                      // the toy calms itself down with reduced motion
      const still = reduceMotion();
      if (still && !wasStill) {
        idle.reset();
        olaMotion.rest();
      }
      wasStill = still;
      if (still) return;
      idle.update(time);
      olaMotion.update(dt);
    },

    dispose() {
      controls?.detach();
      disposeObject(scene);
    },
  };
}
