// A thing's page (spec §8): the thing on a small piece of island, Ola beside it, a toy and a cut-away.
import * as THREE from 'three';
import { thingModel, restingSize } from '../island/models.js';
import { SEA_Y } from '../island/shape.js';
import { createIdle } from '../island/idle.js';
import { buildPlinth, scenery } from '../things/plinth.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { createTurntable } from '../earth/controls.js';
import { shortestAngle } from '../earth/geo.js';
import { easeInOut, easeOut } from '../core/trip.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';

// Each thing is scaled to fit the stage: about this tall, within this radius, and never more than MAX_SCALE.
const TARGET_HEIGHT = 3.0;
const MAX_RADIUS = 1.7;
const SEA_MAX_RADIUS = 2.0;                   // out at sea there are no trees, so a sea thing may spread wider
const MAX_SCALE = 1.9;
const FACE_CAMERA = Math.PI / 4;              // the camera looks from (+x, +z): this yaw turns +z toward it
const LOOK = new THREE.Vector3(0, 0.45, 0);
const CAMERA_DIR = new THREE.Vector3(1, 0.85, 1).normalize();
const DISTANCE = 12.5;                        // the whole round plinth stays in view
const SPIN_SECONDS = 1.2;
const POP_SECONDS = 0.3;
const OLA_SPOT = new THREE.Vector3(2.0, 0, 0.4);    // in front, on the right (screen-right is +x, −z), in stage space
const OLA_CLEAR = 0.35;                       // room between the thing and Ola
const SEA_BELOW = SEA_Y + 0.05;               // a resting box down at the sea is a sea thing (the crystal's box dips to −0.28)
// Turns on the stage (degrees) for long things: their ends go front-left and back-right, away from Ola.
const STAGE_TURN = { rainbow: 90, river: 90, ocean: 90 };
const OLA_HEAD = new THREE.Vector3(0, 1.0, 0);
const OLA_OUTLINE = 0.7;                      // Ola's outline (wings and all) reaches about 0.65 from her middle; a little more
const OLA_INSIDE_MAX = 2.35;                  // Look inside: Ola steps back at most this far, so her feet stay on the grass

/**
 * Look inside with a glass animal where the animal stood, shown bigger: how far out along Ola's line she stands
 * (`near` to `far`), and how much the glass shrinks (1 = not at all) if even that is too close.
 * `group` is the glass at full size (the stage is not turned yet, so world space is stage space); `line` is the unit direction of Ola's spot.
 */
function insideRoom(group, line, near, far) {
  const points = [];
  const v = new THREE.Vector3();
  group.updateWorldMatrix(true, true);
  group.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const along = v.x * line.x + v.z * line.z;
      points.push(along, v.x * v.x + v.z * v.z - along * along);   // along Ola's line, and squared off it
    }
  });
  // how far out Ola must stand with the glass scaled by k about the middle
  const need = (k) => {
    let most = 0;
    for (let i = 0; i < points.length; i += 2) {
      const off = k * k * points[i + 1];
      if (off < OLA_OUTLINE ** 2) most = Math.max(most, k * points[i] + Math.sqrt(OLA_OUTLINE ** 2 - off));
    }
    return most;
  };
  const full = need(1);
  const length = Math.min(far, Math.max(near, full));
  let shrink = 1;
  if (full > length) {
    let lo = 0.5;
    let hi = 1;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (need(mid) <= length) lo = mid;
      else hi = mid;
    }
    shrink = lo;
  }
  return { length, shrink };
}

/**
 * The scale that fits a model (standing at the origin, not scaled) to the stage, and whether it lives in the sea.
 * `size` is the module's full-grown size, for a toy that starts small or adds pieces later.
 */
export function fitModel(model, size = restingSize(model)) {
  const sea = size.bottom < SEA_BELOW;
  const reach = sea ? SEA_MAX_RADIUS : MAX_RADIUS;
  const scale = Math.min(MAX_SCALE, TARGET_HEIGHT / Math.max(size.height, 1e-3), reach / Math.max(size.radius, 1e-3));
  return { scale, radius: size.radius * scale, sea };
}

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/**
 * @param slug the thing
 * @param thing its module ({ createThing }) from src/things/, or null
 * @param onToyDone called with the slug each time the toy is finished
 * @param onToyHint called with the slug when the toy asks Ola for a hint
 */
export function createScene({
  width,
  height,
  slug,
  thing = null,
  reduceMotion = prefersReducedMotion,
  onToyDone = () => {},
  onToyHint = () => {},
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

  const made = thing?.createThing?.({
    rand: seeded(17),
    reduceMotion,
    onDone: () => onToyDone(slug),
    onHint: () => onToyHint(slug),
  }) ?? null;
  const model = made?.model ?? thingModel(slug);
  const fit = made?.fit ?? fitModel(model, made?.size);   // an animal's stage fits itself
  // Ola stands in front of the thing, pushed out along the same line when the thing is wide
  const olaSpot = OLA_SPOT.clone();
  if (fit.radius + OLA_CLEAR > olaSpot.length()) olaSpot.setLength(fit.radius + OLA_CLEAR);
  const plinth = buildPlinth({ land: !fit.sea, bank: fit.sea ? olaSpot : null, ...made?.plinth });   // an animal's: its habitat's ground and props
  stage.add(plinth);
  made?.mount?.({ plinth });

  // The scene scales wrappers, so a module stays free to scale or move its own model.
  // A sea thing is scaled about the sea level, so it stays afloat.
  const holder = new THREE.Group();
  holder.add(model);
  holder.userData.pivotY = fit.sea ? SEA_Y : 0;
  holder.rotation.y = THREE.MathUtils.degToRad(STAGE_TURN[slug] ?? 0);
  stage.add(holder);
  // without a toy (the fallback pictures), a little water the toy would have brought
  const water = made ? null : scenery(slug, fit.scale);
  if (water) {
    water.rotation.y = holder.rotation.y;   // turned like the model
    stage.add(water);
  }
  const inside = made?.inside ?? null;
  const insideHolder = new THREE.Group();
  insideHolder.userData.pivotY = inside?.keepPlinth ? holder.userData.pivotY : 0;   // a glass animal stays where the animal was
  if (inside) {
    inside.group.visible = false;
    insideHolder.add(inside.group);
    stage.add(insideHolder);
  }
  const setSize = (wrapper, scale) => {
    wrapper.scale.setScalar(scale);
    wrapper.position.y = wrapper.userData.pivotY * (1 - scale);
  };
  setSize(holder, fit.scale);
  setSize(insideHolder, fit.scale);
  // A glass animal shown bigger where the animal stood: Ola steps back from it (on the grass; at sea she keeps her bank),
  // and if that is not enough, the glass is shown a little smaller.
  let insideScale = fit.scale;
  let insideSpot = olaSpot;
  if (inside?.olaSpot) insideSpot = inside.olaSpot.clone().multiplyScalar(fit.scale);
  else if (inside?.keepPlinth) {
    const near = olaSpot.length();
    const room = insideRoom(inside.group, olaSpot.clone().normalize(), near, fit.sea ? near : Math.max(near, OLA_INSIDE_MAX));
    insideSpot = olaSpot.clone().setLength(room.length);
    insideScale = fit.scale * room.shrink;
    setSize(insideHolder, insideScale);
  }
  const idle = createIdle([model], { rand: seeded(13) });

  const ola = createOla({ pose: 'wave' });
  ola.scale.setScalar(0.85);
  soften(ola);
  ola.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  stage.add(ola);
  const olaMotion = createOlaMotion(ola, { rand: seeded(21) });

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
    ola.position.copy(mode === 'inside' && inside ? insideSpot : olaSpot);
  }
  placeOla();

  function setMode(next) {
    made?.hold?.(false);   // Look inside (or back) lets go of a held toy
    mode = next === 'inside' ? 'inside' : 'play';
    if (inside) {
      const cut = mode === 'inside';
      inside.group.visible = cut;
      model.visible = !cut;
      plinth.visible = !cut || Boolean(inside.keepPlinth);
      pop = reduceMotion() ? 1 : 0;
    }
    placeOla();
    spin = null;
    controls?.stop();
    turnTarget = mode === 'inside' && inside ? shortestAngle(angles.yaw, FACE_CAMERA) : null;   // the nearest yaw that faces the cut to us
    if (turnTarget !== null && reduceMotion()) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  // Anchor points, made once and moved each frame.
  const points = [{ id: 'ola', position: new THREE.Vector3(), visible: true }];
  inside?.steps.forEach((_, i) => points.push({ id: `step:${i + 1}`, position: new THREE.Vector3(), visible: false }));

  function anchors(size) {
    stage.rotation.y = angles.yaw;
    stage.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    points[0].position.copy(ola.position).add(OLA_HEAD).applyMatrix4(stage.matrixWorld);
    inside?.steps.forEach((p, i) => {
      const point = points[i + 1];
      point.position.copy(p).applyMatrix4(inside.group.matrixWorld);
      point.visible = mode === 'inside' && pop >= 1;
    });
    return projectAnchors(points, camera, size);
  }

  return {
    scene,
    camera,
    labelItems: [],            // the page adds the step labels (their words are in the HTML)
    anchors,
    get altitude() { return 'land'; },
    /** How much the thing is scaled to fit the stage. */
    thingScale: fit.scale,
    get mode() { return mode; },
    get hasToy() { return typeof made?.press === 'function' && made.hasToy !== false; },
    /** How the toy is played: 'tap', 'hold', 'two' (two buttons), 'slide' (with a slider) or 'choices' (Feed it, Hide it); null without a toy. */
    get toyKind() { return this.hasToy ? made.kind ?? 'tap' : null; },
    /** For a 'choices' toy, the buttons' order now: indexes into the page's choices. */
    get toyOrder() { return made?.order ?? null; },
    /** The page's toy and Look inside spot, for an animal (see src/animals/stage.js). */
    configure(config) {
      made?.configure?.(config);
    },
    /** Which of the page's toy stages the toy is at (0, 1, …), or null for a toy without stages. */
    get toyStage() { return typeof made?.stage === 'number' ? made.stage : null; },
    get hasInside() { return Boolean(inside); },
    /** Look inside labels its steps with just their numbers (an animal: the steps are close together on it). */
    get stepNumbers() { return Boolean(inside?.numbers); },
    /** The toy's meter 0..1, or null when it has none. */
    get meter() { return made && 'meter' in made ? made.meter : null; },
    setMode,

    /** Turn the thing all the way round once. False with reduced motion. */
    spin() {
      if (reduceMotion()) return false;
      controls?.stop();
      turnTarget = null;
      spin = { from: angles.yaw, t: 0 };
      return true;
    },

    /** Press a toy button: 'main', 'second' for a toy with two, or a choice's place (0–2). False when the thing has no toy. */
    press(which = 'main') {
      return made?.press ? made.press(which) !== false : false;
    },

    /** Hold the toy's button down (true) or let go (false), for a 'hold' toy. */
    hold(on) {
      made?.hold?.(on);
    },

    /** Move the toy's slider (0..1), for a 'slide' toy. */
    slide(value) {
      made?.slide?.(value);
    },

    attach(element) {
      controls = createTurntable(element, angles, { tiltLimit: 0, idleSpin: 0, reduceMotion, wheel: false });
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
      const cut = mode === 'inside' && inside;
      setSize(cut ? insideHolder : holder, (cut ? insideScale : fit.scale) * (0.85 + 0.15 * easeOut(pop)));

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
