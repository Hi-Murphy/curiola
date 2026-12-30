// A section's island (spec §7): an isometric diorama you can turn, with its things,
// the leaf boat and Ola.
import * as THREE from 'three';
import { SECTIONS, THINGS } from '../content/client.js';
import { buildWaterways } from '../island/waterways.js';
import { buildDiorama } from '../island/diorama.js';
import { thingModel, restingBox } from '../island/models.js';
import { standSpot, dockFor, planTravel, pointOnPath, flyArc } from '../island/travel.js';
import { createTrip, easeInOut, easeOut } from '../core/trip.js';
import { zoomFrame, ZOOM_IN, ZOOM_SECONDS } from '../transitions/zoom-to-thing.js';
import { createTurntable } from '../earth/controls.js';
import { createLeafBoat } from '../actors/leaf-boat.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';
import { DEFAULT_SKY, skyLook } from '../island/sky.js';
import { setSnow, setRainGrey, setNightGlow } from '../island/looks.js';
import { createRain, createSnow } from '../island/weather.js';
import { createLantern, createNight } from '../island/night.js';
import { createSkyBlend } from '../island/sky-blend.js';
import { createIdle } from '../island/idle.js';
import { wind } from '../island/wind.js';
import { createRiverFlow } from '../island/water.js';
import { createFeather } from '../island/feather.js';
import { visibleFeathers, islandFeather } from '../app/quests.js';

const VIEW = 12.2;                                  // world units visible vertically on wide screens
const PORTRAIT = 1.2;                               // narrower than this (width / height), the island starts turned
const MIN_WIDTH = 13.5;                             // narrow screens show the whole island (tile corners may crop)
const LOOK = new THREE.Vector3(0.4, 0.1, 0.4);
const OLA_SCALE = 0.75;
const BOAT_SCALE = 0.42;
const HEAD = new THREE.Vector3(0, 0.95, 0);         // label point above Ola
const FACE_CAMERA = Math.PI / 4;                    // the camera looks from (+x, +y, +z)

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/** Visible height of the orthographic view for a screen aspect. */
export function viewHeight(aspect) {
  return Math.max(VIEW, MIN_WIDTH / aspect);
}

/** How far the island starts turned, in degrees clockwise: on narrow screens, by the section's portraitTurn. */
export function startTurn(aspect, island) {
  return aspect < PORTRAIT ? island.portraitTurn ?? 0 : 0;
}

export function createScene({
  width,
  height,
  section = 'nature',
  base = '/',
  at = null,
  start = null,
  found = [],
  sky: startSky = DEFAULT_SKY,
  feathersFound = [],
  onPick = () => {},
  reduceMotion = prefersReducedMotion,
  sections = SECTIONS,
  things = THINGS,
}) {
  const data = sections[section];
  const list = data.things.map((slug) => things[slug]).filter(Boolean);
  const waterways = buildWaterways(data.island);

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 60 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const world = new THREE.Group();
  world.name = 'Island';
  scene.add(world);

  const models = new Map();
  const avoid = [];
  for (const thing of list) {
    const model = thingModel(thing.slug);
    model.position.set(thing.island.x, 0, thing.island.z);
    model.rotation.y = THREE.MathUtils.degToRad(thing.island.turn ?? 0);
    world.add(model);
    models.set(thing.slug, model);
    const box = restingBox(model);
    avoid.push({ x: thing.island.x, z: thing.island.z, r: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 0.2 });
  }
  const idle = createIdle([...models.values()], { rand: seeded(13) });
  const props = data.island.props ?? {};
  for (const spot of Object.values(props)) avoid.push({ x: spot.x, z: spot.z, r: 0.5 });
  for (const f of data.feathers ?? []) if (f.y < 1) avoid.push({ x: f.x, z: f.z, r: 0.4 });
  world.add(buildDiorama(data.island, waterways, { rand: seeded(5), avoid }));
  const flow = createRiverFlow(waterways.river, { rand: seeded(7) });
  world.add(flow.mesh);
  const fluff = world.getObjectByName('Fluff');

  const lantern = props.lantern ? createLantern(props.lantern) : null;
  if (lantern) world.add(lantern.group);
  const crystal = models.get('crystal');
  const night = createNight({ rand: seeded(11), crystalAt: crystal ? crystal.position.clone().setY(0.6) : null });
  world.add(night.group);

  const featherModels = new Map();
  for (const f of data.feathers ?? []) {
    const model = createFeather();
    model.position.set(f.x, f.y, f.z);
    model.userData.featherId = f.id;
    model.userData.baseY = f.y;
    model.visible = false;
    world.add(model);
    featherModels.set(f.id, model);
  }
  const collected = new Set(feathersFound);
  const sizeFeather = (model) => model.scale.setScalar(Math.max(easeOut(model.userData.grow ?? 1), 1e-3));

  const boat = createLeafBoat();
  boat.scale.setScalar(BOAT_SCALE);
  const guide = createOla({ pose: 'wave' });
  guide.scale.setScalar(OLA_SCALE);
  const flyer = createOla({ pose: 'fly' });
  flyer.name = 'OlaFlying';
  flyer.scale.setScalar(OLA_SCALE);
  flyer.visible = false;
  const resting = createOla({ pose: 'rest' });
  resting.name = 'OlaResting';
  resting.scale.setScalar(OLA_SCALE);
  resting.visible = false;
  for (const actor of [boat, guide, flyer, resting]) {
    soften(actor);
    actor.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    world.add(actor);
  }
  const olas = [guide, flyer, resting];
  const olaMotions = olas.map((ola, i) => createOlaMotion(ola, { rand: seeded(21 + i) }));
  const [guideMotion, , restingMotion] = olaMotions;
  let quietLanding = false;                          // a skipped trip lands without a bounce
  const bounce = () => {
    if (!reduceMotion() && !quietLanding) (resting.visible ? restingMotion : guideMotion).squash();
  };

  let olaAt = { dock: waterways.home.id, thing: null };
  if (at && models.has(at)) olaAt = { dock: dockFor(things[at], waterways).id, thing: at };
  let boatY = 0;

  function parkBoat(dockId) {
    const dock = waterways.docks.get(dockId);
    boat.position.copy(dock.boat);
    boat.rotation.y = -dock.pier.heading;
    boatY = dock.boat.y;
  }

  let sky = { ...DEFAULT_SKY };
  let weather = null;
  let weatherKind = 'sun';                          // which weather `weather` was built for
  let leaving = null;                               // { effect, kind }: the last weather, fading out
  const blend = createSkyBlend(startSky);

  /** Ola standing still: awake by day, resting at night. */
  function showStanding(position) {
    const sleepy = sky.time === 'night';
    guide.position.copy(position);
    resting.position.copy(position);
    guide.visible = !sleepy;
    resting.visible = sleepy;
    flyer.visible = false;
  }

  function placeOla() {
    parkBoat(olaAt.dock);
    const spot = olaAt.thing ? standSpot(things[olaAt.thing], waterways) : waterways.docks.get(olaAt.dock).stand;
    showStanding(spot);
  }
  placeOla();

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
  const CAMERA_OFFSET = new THREE.Vector3(20, 20, 20).sub(LOOK);   // the camera stays this far from what it looks at
  const lookNow = LOOK.clone();                      // the point the camera looks at now
  /** Point the camera: `look` in world space, `zoom` 1 for the whole island. */
  function aim({ zoom, look }) {
    lookNow.copy(look);
    camera.position.copy(look).add(CAMERA_OFFSET);
    camera.lookAt(look);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  aim({ zoom: 1, look: LOOK });
  function frame(w, h) {
    const aspect = w / h;
    const vh = viewHeight(aspect);
    Object.assign(camera, { left: (-vh * aspect) / 2, right: (vh * aspect) / 2, top: vh / 2, bottom: -vh / 2 });
    camera.updateProjectionMatrix();
  }
  frame(width, height);
  const angles = { yaw: 0, tilt: 0 };

  /** The middle of a thing's resting pieces, where it is now (the island may have turned). */
  function focusPoint(slug) {
    world.rotation.y = angles.yaw;
    world.updateMatrixWorld(true);
    return restingBox(models.get(slug)).getCenter(new THREE.Vector3());
  }

  /** A zoom trip from wherever the camera is now to close on `slug` ('in') or the whole island ('out'). */
  function zoomTrip(slug, toward) {
    const fromZoom = camera.zoom;                    // taken before the skip, so a cut-short zoom does not jump
    const fromLook = lookNow.clone();
    quietLanding = true;
    trip?.skip();
    quietLanding = false;
    if (turnTarget !== null) {                       // a button turn still easing lands first
      angles.yaw = turnTarget;
      turnTarget = null;
    }
    const goal = toward === 'in' ? { zoom: ZOOM_IN, look: focusPoint(slug) } : { zoom: 1, look: LOOK };
    if (controls) controls.enabled = false;
    const next = createTrip({
      duration: ZOOM_SECONDS,
      onUpdate: (t) => {
        const e = easeInOut(t);
        aim({ zoom: THREE.MathUtils.lerp(fromZoom, goal.zoom, e), look: fromLook.clone().lerp(goal.look, e) });
        if (t < 1) return;
        trip = null;
        if (toward === 'out' && controls) controls.enabled = true;
      },
    });
    trip = next;
    return next;
  }

  // Label points: just above each model, in island space (the island is not turned yet).
  world.updateMatrixWorld(true);
  const labelPoints = new Map();
  for (const [slug, model] of models) {
    const box = restingBox(model);
    labelPoints.set(slug, new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.25, (box.min.z + box.max.z) / 2));
  }
  const thingItems = list.map((t) => ({
    id: t.slug,
    kind: 'thing',
    text: `${t.emoji} ${t.name}`,
    href: `${base}things/${t.slug}/`,
    found: found.includes(t.slug),
  }));
  // On a narrow screen the island starts turned so every thing is in view. After a dive it lands unturned
  // and turns once it is on stage, so the cut from the unrolled land stays invisible.
  const turn = startTurn(width / height, data.island);
  let turnOnLanding = start?.dive ? turn : 0;
  if (!start?.dive) {
    angles.yaw = -THREE.MathUtils.degToRad(turn);
    world.rotation.y = angles.yaw;                   // so anchors and picks read the turned island before the first frame
    guide.rotation.y = FACE_CAMERA - angles.yaw;
    resting.rotation.y = FACE_CAMERA - angles.yaw;
  }
  if (start?.from && models.has(start.from)) aim(zoomFrame(1, { from: LOOK, to: focusPoint(start.from) }));

  let turnTarget = null;
  let easedYaw = angles.yaw;                         // yaw after the last frame's easing
  let controls = null;
  let time = 0;
  let trip = null;
  let wasStill = false;
  const ON_BOAT = new THREE.Vector3(0, 0.15, 0);

  /** Pose the boat and Ola at time t (0..1) of a travel plan that started at `startDock`. */
  function applyTravel(plan, startDock, t) {
    let left = t * plan.seconds;
    let index = plan.legs.length - 1;
    let k = 1;
    for (let i = 0; i < plan.legs.length; i++) {
      const legSeconds = plan.legs[i].seconds;
      if (left <= legSeconds || i === plan.legs.length - 1) {
        index = i;
        k = legSeconds > 0 ? Math.min(1, left / legSeconds) : 1;
        break;
      }
      left -= legSeconds;
    }
    const leg = plan.legs[index];
    const sailIndex = plan.legs.findIndex((l) => l.type === 'sail');

    if (leg.type === 'sail') {
      const { position, heading } = pointOnPath(leg.path, easeInOut(k));
      boat.position.copy(position);
      boat.rotation.y = heading;
      boatY = position.y;
    } else {
      parkBoat(sailIndex !== -1 && index > sailIndex ? plan.dock : startDock);
    }

    if (t >= 1) {
      showStanding(plan.legs.at(-1).to);
    } else if (leg.type === 'fly') {
      flyer.position.copy(flyArc(leg.from, leg.to, easeInOut(k)));
      flyer.rotation.y = Math.atan2(leg.to.x - leg.from.x, leg.to.z - leg.from.z);
      flyer.visible = true;
      guide.visible = false;
      resting.visible = false;
    } else {
      guide.position.copy(boat.position).add(ON_BOAT);
      guide.visible = true;
      flyer.visible = false;
      resting.visible = false;
    }
  }

  function anchors(size) {
    world.updateMatrixWorld();
    camera.updateMatrixWorld();
    const points = [...labelPoints].map(([id, p]) => ({ id, position: p.clone().applyMatrix4(world.matrixWorld), visible: true }));
    const ola = flyer.visible ? flyer : resting.visible ? resting : guide;
    points.push({ id: 'ola', position: ola.position.clone().add(HEAD).applyMatrix4(world.matrixWorld), visible: true });
    for (const [id, model] of featherModels) {
      if (!model.visible) continue;
      points.push({ id: `feather:${id}`, position: model.position.clone().add(new THREE.Vector3(0, 0.45, 0)).applyMatrix4(world.matrixWorld), visible: true });
    }
    return projectAnchors(points, camera, size);
  }

  const raycaster = new THREE.Raycaster();
  function pickAt(clientX, clientY, rect) {
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const targets = [...models.values(), ...[...featherModels.values()].filter((m) => m.visible)];
    const [hit] = raycaster.intersectObjects(targets, true);
    let object = hit?.object;
    while (object && !object.userData.slug && !object.userData.featherId) object = object.parent;
    if (object?.userData.featherId) return `feather:${object.userData.featherId}`;
    return object?.userData.slug ?? null;
  }

  function makeWeather(kind) {
    if (kind === 'rain') return createRain({ rand: seeded(9), waterways, keepOut: avoid });
    if (kind === 'snow') return createSnow({ rand: seeded(9), props });
    return null;
  }

  function dropWeather(effect) {
    world.remove(effect.group);
    disposeObject(effect.group);
  }

  /** Lights and looks for a sky state, which may be part-way between two skies. */
  function paintLook(state) {
    hemi.color.set(state.hemi.sky);
    hemi.groundColor.set(state.hemi.ground);
    hemi.intensity = state.hemi.intensity;
    sun.color.set(state.sun.color);
    sun.intensity = state.sun.intensity;
    sun.position.set(...state.sun.position);
    setSnow(world, state.snow);
    setRainGrey(world, state.rain);
    setNightGlow(world, state.night);
    lantern?.setLit(state.night);
    flow.mesh.material.opacity = 0.7 * (1 - 0.6 * state.night);   // foam does not glow at night
    night.setAmount(state.night, state.night * (1 - state.rain - state.snow));
    weather?.setAmount(state[weatherKind]);
    leaving?.effect.setAmount(state[leaving.kind]);
  }

  /** Change the sky. Feathers, Ola and new weather change at once; lights and looks ease. */
  function applySky(next, { instant = false } = {}) {
    const wasNight = sky.time === 'night';
    sky = { weather: next.weather, time: next.time };

    if (sky.weather !== weatherKind) {               // time-only changes keep the particles falling
      const back = leaving?.kind === sky.weather ? leaving.effect : null;   // changed back before it had gone
      if (leaving && !back) dropWeather(leaving.effect);
      leaving = weather ? { effect: weather, kind: weatherKind } : null;
      weatherKind = sky.weather;
      weather = back ?? makeWeather(sky.weather);
      if (weather && !back) world.add(weather.group);
    }
    blend.set(sky, { instant });
    if (instant && leaving) {
      dropWeather(leaving.effect);
      leaving = null;
    }
    paintLook(blend.state);

    const showing = new Set(visibleFeathers(data, sky, [...collected]).map((f) => f.id));
    for (const [id, model] of featherModels) {
      if (showing.has(id) && !model.visible) {
        model.userData.grow = instant ? 1 : 0;       // pops in (see update)
        sizeFeather(model);
      }
      model.visible = showing.has(id);
    }

    if (!trip) {
      showStanding((guide.visible ? guide : resting).position.clone());
      if (!instant && wasNight !== (sky.time === 'night')) bounce();   // wakes up or settles down with a bounce
    }
  }
  applySky(startSky, { instant: true });

  /** Turn the island by `degrees` (clockwise seen from above), eased. */
  function turnBy(degrees) {
    turnTarget = (turnTarget ?? angles.yaw) - THREE.MathUtils.degToRad(degrees);
    if (reduceMotion()) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  return {
    scene,
    camera,
    /** Labels: every thing, plus the hidden feathers that are showing right now. */
    get labelItems() {
      const feathers = [...featherModels]
        .filter(([, model]) => model.visible)
        .map(([id]) => ({ id: `feather:${id}`, kind: 'feather', text: '🪶', label: 'Golden feather' }));
      return [...thingItems, ...feathers];
    },
    get section() { return section; },
    get sky() { return { ...sky }; },
    get skyColors() {
      const { top, bottom } = skyLook(sky);
      return { top, bottom };
    },
    setSky(next) {
      applySky(next, { instant: reduceMotion() });
    },
    /** Collect a showing feather. True the first time. */
    collectFeather(id) {
      const model = featherModels.get(id);
      const key = islandFeather(data, { id });
      if (!model || collected.has(key)) return false;
      collected.add(key);
      model.visible = false;
      return true;
    },
    anchors,
    pickAt,
    get altitude() { return 'land'; },
    /** Compass heading in degrees: how far the island has turned clockwise. */
    get heading() { return THREE.MathUtils.radToDeg(-angles.yaw); },
    get olaAt() { return { ...olaAt }; },
    /** True while a button turn is still easing. */
    get turning() { return turnTarget !== null; },

    /** Turn the island by `degrees` (clockwise seen from above), eased. */
    rotateBy(degrees) {
      turnBy(degrees);
    },

    /** Travel to a thing by the island rule. Returns the trip, or null when there is nowhere to go. */
    travelTo(slug) {
      const target = things[slug];
      if (!target || !models.has(slug)) return null;
      quietLanding = true;
      trip?.skip();                                  // an unfinished trip lands first, so olaAt is current
      quietLanding = false;
      const wasZoomed = camera.zoom !== 1;
      if (wasZoomed) aim({ zoom: 1, look: LOOK });   // a zoom cut short does not stay
      const plan = planTravel({ olaAt, target, things, waterways });
      if (!plan) {
        if (wasZoomed && controls) controls.enabled = true;
        return null;
      }
      const startDock = olaAt.dock;
      if (controls) controls.enabled = false;
      const next = createTrip({
        duration: plan.seconds,
        onUpdate: (t) => {
          applyTravel(plan, startDock, t);
          if (t < 1) return;
          trip = null;
          olaAt = { dock: plan.dock, thing: slug };
          placeOla();
          bounce();   // a little squash as Ola lands
          if (controls) controls.enabled = true;
        },
      });
      trip = next;
      return next;
    },

    /** After travelling: zoom in on a thing (the page then swaps to it). */
    zoomTo(slug) {
      return models.has(slug) ? zoomTrip(slug, 'in') : null;
    },

    /** Back from a thing's page: from close on it out to the whole island. */
    zoomOut(slug) {
      return models.has(slug) ? zoomTrip(slug, 'out') : null;
    },

    /** The whole island in view again, with controls (a zoom was cut short). */
    reset() {
      quietLanding = true;
      trip?.skip();
      quietLanding = false;
      trip = null;
      aim({ zoom: 1, look: LOOK });
      if (controls) controls.enabled = true;
    },

    attach(element) {
      controls = createTurntable(element, angles, {
        tiltLimit: 0,
        idleSpin: 0,
        reduceMotion,
        onTap: (x, y) => {
          const slug = pickAt(x, y, element.getBoundingClientRect());
          if (slug) onPick(slug);
        },
      });
      controls.enabled = !trip;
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
      if (turnOnLanding) {
        turnBy(((turnOnLanding + 180) % 360) - 180);   // the short way round: 270 turns -90
        turnOnLanding = 0;
      }
      if (turnTarget !== null && angles.yaw !== easedYaw) turnTarget = null;   // the user dragged: let go of the turn
      if (trip) trip.advance(dt);
      else controls?.update(dt);
      if (turnTarget !== null) {
        angles.yaw += (turnTarget - angles.yaw) * (1 - Math.exp(-8 * dt));
        if (Math.abs(turnTarget - angles.yaw) < 1e-3) {
          angles.yaw = turnTarget;
          turnTarget = null;
        }
      }
      easedYaw = angles.yaw;
      world.rotation.y = angles.yaw;
      guide.rotation.y = FACE_CAMERA - angles.yaw;
      resting.rotation.y = FACE_CAMERA - angles.yaw;
      const still = reduceMotion();
      const landNow = still && blend.blending;         // reduced motion came on mid-blend: land now
      if (landNow) blend.set(sky, { instant: true });
      if (landNow || blend.step(dt)) {
        paintLook(blend.state);
        if (!blend.blending && leaving) {
          dropWeather(leaving.effect);
          leaving = null;
        }
      }
      if (still && !wasStill) {                        // motion just went off: everything back to rest once
        idle.reset();
        for (const m of olaMotions) m.rest();
        lantern?.setLit(blend.state.night);
        night.rest();
        if (fluff) fluff.position.x = 0;
        for (const model of featherModels.values()) {
          if (!model.visible) continue;
          model.userData.grow = 1;
          model.scale.setScalar(1);
        }
      }
      wasStill = still;
      if (!still) {
        idle.update(time);
        wind.value = time;
        flow.update(time);
        if (fluff) fluff.position.x = Math.sin(time * 0.15) * 0.4;
        lantern?.update(time);
        for (let i = 0; i < olas.length; i++) if (olas[i].visible) olaMotions[i].update(dt);
        weather?.update(dt, time);
        leaving?.effect.update(dt, time);
        if (night.group.visible) night.update(dt, time);
        for (const model of featherModels.values()) {
          if (!model.visible) continue;
          model.rotation.y += dt * 1.2;
          model.position.y = model.userData.baseY + Math.sin(time * 2) * 0.05;
        }
      }
      for (const model of featherModels.values()) {
        if (!model.visible) continue;
        model.userData.grow = Math.min(1, (model.userData.grow ?? 1) + dt / 0.4);
        sizeFeather(model);
      }
      if (!still && !trip) {
        boat.position.y = boatY + Math.sin(time * 1.6) * 0.02;
        boat.rotation.z = Math.sin(time * 1.3) * 0.04;     // a gentle roll at the dock
      } else boat.rotation.z = 0;
    },

    dispose() {
      trip?.skip();
      controls?.detach();
      disposeObject(scene);
    },
  };
}
