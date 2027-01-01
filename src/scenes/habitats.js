// The Animals island (spec Animals §4): habitats that melt into each other, their animals, and Ola.
// Tap a habitat to glide in; inside, animals have name tags and hidden ones a 👀.
import * as THREE from 'three';
import { SECTIONS, ANIMALS } from '../content/client.js';
import { buildTile } from '../island/diorama.js';
import { createLand } from '../habitats/land.js';
import { buildGround } from '../habitats/ground.js';
import { buildProps } from '../habitats/props.js';
import { animalSpots, olaSpot } from '../habitats/layout.js';
import { createHerd } from '../animals/herd.js';
import { flyArc } from '../island/travel.js';
import { createTrip, easeInOut, easeOut } from '../core/trip.js';
import { createTurntable } from '../earth/controls.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';
import { DEFAULT_SKY, skyLook } from '../island/sky.js';
import { setSnow, setRainGrey } from '../island/looks.js';
import { createRain, createSnow } from '../island/weather.js';
import { createNight } from '../island/night.js';
import { createSkyBlend } from '../island/sky-blend.js';
import { createFeather } from '../island/feather.js';
import { visibleFeathers, islandFeather } from '../app/quests.js';
import { viewHeight, startTurn } from '../island/view.js';

const LOOK = new THREE.Vector3(0.4, 0.1, 0.4);
const CAMERA_OFFSET = new THREE.Vector3(20, 20, 20).sub(LOOK);
/** Zoom for the whole island: it is smaller than Nature's, so come a little closer on wide screens (narrow ones need the sea habitats in view). */
export const wholeZoom = (aspect) => (aspect < 1.2 ? 1 : 1.1);
export const HABITAT_ZOOM = 2.8;                      // orthographic zoom inside a habitat
export const GLIDE_SECONDS = 1.2;
const OLA_SCALE = 0.45;
const HEAD = new THREE.Vector3(0, 0.6, 0);
const FACE_CAMERA = Math.PI / 4;

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/**
 * @param habitat the habitat to start in (a habitat page), or null for the whole island
 * @param at where Ola last was: a habitat id (or an animal slug, then its habitat)
 * @param met animal slugs already met (found hidden animals stay found)
 */
export function createScene({
  width,
  height,
  section = 'animals',
  level = 'section',
  slug = null,
  base = '/',
  at = null,
  start = null,
  met = [],
  sky: startSky = DEFAULT_SKY,
  feathersFound = [],
  onPick = () => {},
  reduceMotion = prefersReducedMotion,
  sections = SECTIONS,
  animals = ANIMALS,
}) {
  const data = sections[section];
  const land = createLand(data.island.habitats);
  const habitatOf = new Map(data.island.habitats.flatMap((h) => h.animals.map((a) => [a, h.id])));

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 60 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun);

  const world = new THREE.Group();
  world.name = 'AnimalsIsland';
  scene.add(world);
  world.add(soften(buildTile()));
  const ground = buildGround(land);
  world.add(ground);

  // Animals first, so props keep clear of them.
  const placed = [];
  for (const h of land.habitats) {
    const spots = animalSpots(land, h, h.animals.length);
    h.animals.forEach((s, i) => {
      const a = animals[s];
      placed.push({ ...a, slug: s, habitat: h.id, x: spots[i].x, z: spots[i].z, ground: land.heightAt(spots[i].x, spots[i].z), hidden: Boolean(a.hidden) });
    });
  }
  // Ola and the props are placed for the way the island is first seen (narrow screens start it turned).
  const turn = startTurn(width / height, data.island);
  const olaSpots = new Map(land.habitats.map((h) => [h.id, olaSpot(land, h, placed.filter((a) => a.habitat === h.id), { turn })]));
  const keepOut = [
    ...placed.map((a) => ({ x: a.x, z: a.z, r: 0.45 })),
    ...[...olaSpots.values()].map((p) => ({ x: p.x, z: p.z, r: 0.55 })),
    ...(data.feathers ?? []).map((f) => ({ x: f.x, z: f.z, r: 0.3 })),
  ];
  world.add(buildProps(land, { rand: seeded(5), keepOut, seen: [...placed, ...olaSpots.values()], turn }).group);
  const metSet = new Set(met);                             // the scene's own copy: the caller's array stays as it was
  const herd = createHerd(placed, { met: metSet, sky: startSky, rand: seeded(17) });
  world.add(herd.mesh);

  const night = createNight({ rand: seeded(11) });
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

  // Ola: standing (awake or resting at night) or flying between habitats.
  const guide = createOla({ pose: 'wave' });
  const flyer = createOla({ pose: 'fly' });
  flyer.name = 'OlaFlying';
  flyer.visible = false;
  const resting = createOla({ pose: 'rest' });
  resting.name = 'OlaResting';
  resting.visible = false;
  for (const ola of [guide, flyer, resting]) {
    ola.scale.setScalar(OLA_SCALE);
    soften(ola);
    ola.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    world.add(ola);
  }
  const olas = [guide, flyer, resting];
  const olaMotions = olas.map((ola, i) => createOlaMotion(ola, { rand: seeded(21 + i) }));
  let quietLanding = false;                                // a skipped glide lands without a bounce
  const bounce = () => {
    if (!reduceMotion() && !quietLanding) (resting.visible ? olaMotions[2] : olaMotions[0]).squash();
  };
  const olaNow = () => (flyer.visible ? flyer : guide.visible ? guide : resting).position.clone();

  const habitatIds = new Set(land.habitats.map((h) => h.id));
  const startHabitat = level === 'habitat' && habitatIds.has(slug) ? slug : null;
  const lastHabitat = habitatIds.has(at) ? at : habitatOf.get(at) ?? null;
  let current = startHabitat;                              // the habitat in view, or null for the whole island
  let olaHabitat = current ?? lastHabitat ?? data.island.home.habitat;
  const standAt = (id) => {
    const p = olaSpots.get(id);
    return new THREE.Vector3(p.x, Math.max(land.heightAt(p.x, p.z), land.inland(p.x, p.z) > 0 ? 0 : -0.3), p.z);
  };

  let sky = { ...DEFAULT_SKY };
  function showStanding(position) {
    const sleepy = sky.time === 'night';
    guide.position.copy(position);
    resting.position.copy(position);
    guide.visible = !sleepy;
    resting.visible = sleepy;
    flyer.visible = false;
  }
  showStanding(standAt(olaHabitat));

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
  const lookNow = LOOK.clone();
  function aim({ zoom, look }) {
    lookNow.copy(look);
    camera.position.copy(look).add(CAMERA_OFFSET);
    camera.lookAt(look);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  let whole = wholeZoom(width / height);
  function frame(w, h) {
    const aspect = w / h;
    whole = wholeZoom(aspect);
    const vh = viewHeight(aspect);
    Object.assign(camera, { left: (-vh * aspect) / 2, right: (vh * aspect) / 2, top: vh / 2, bottom: -vh / 2 });
    camera.updateProjectionMatrix();
  }
  frame(width, height);
  const angles = { yaw: 0, tilt: 0 };

  /** Where the camera looks for a habitat (world space: the island may have turned), or the whole island. */
  function goalFor(id) {
    if (!id) return { zoom: whole, look: LOOK.clone() };
    const h = land.byId.get(id);
    world.rotation.y = angles.yaw;
    world.updateMatrixWorld(true);
    const y = h.sea ? 0 : Math.max(0, land.heightAt(h.x, h.z)) * 0.6;
    return { zoom: HABITAT_ZOOM, look: new THREE.Vector3(h.x, y, h.z).applyMatrix4(world.matrixWorld) };
  }

  let turnOnLanding = start?.dive ? turn : 0;
  if (!start?.dive) {
    angles.yaw = -THREE.MathUtils.degToRad(turn);
    world.rotation.y = angles.yaw;
  }
  aim(goalFor(current));

  let turnTarget = null;
  let easedYaw = angles.yaw;
  let controls = null;
  let time = 0;
  let trip = null;
  let wasStill = false;

  // ---------- sky ----------
  let weather = null;
  let weatherKind = 'sun';
  let leaving = null;
  const blend = createSkyBlend(startSky);
  const onLand = (x, z) => land.inland(x, z) > 0.6 && land.heightAt(x, z) > -0.3;
  function makeWeather(kind) {
    if (kind === 'rain') return createRain({ rand: seeded(9), onLand, heightAt: land.heightAt, keepOut });
    if (kind === 'snow') return createSnow({ rand: seeded(9) });
    return null;
  }
  function dropWeather(effect) {
    world.remove(effect.group);
    disposeObject(effect.group);
  }
  function paintLook(state) {
    hemi.color.set(state.hemi.sky);
    hemi.groundColor.set(state.hemi.ground);
    hemi.intensity = state.hemi.intensity;
    sun.color.set(state.sun.color);
    sun.intensity = state.sun.intensity;
    sun.position.set(...state.sun.position);
    setSnow(world, state.snow);
    setRainGrey(world, state.rain);
    night.setAmount(state.night, state.night * (1 - state.rain - state.snow));
    weather?.setAmount(state[weatherKind]);
    leaving?.effect.setAmount(state[leaving.kind]);
  }
  function applySky(next, { instant = false } = {}) {
    const wasNight = sky.time === 'night';
    sky = { weather: next.weather, time: next.time };
    if (sky.weather !== weatherKind) {
      const back = leaving?.kind === sky.weather ? leaving.effect : null;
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
    herd.setSky(sky, { instant });
    const showing = new Set(visibleFeathers(data, sky, [...collected]).map((f) => f.id));
    for (const [id, model] of featherModels) {
      if (showing.has(id) && !model.visible) {
        model.userData.grow = instant ? 1 : 0;
        sizeFeather(model);
      }
      model.visible = showing.has(id);
    }
    if (!trip) {
      showStanding(olaNow());
      if (!instant && wasNight !== (sky.time === 'night')) bounce();   // wakes up or settles down with a bounce
    }
  }
  applySky(startSky, { instant: true });

  function turnBy(degrees) {
    turnTarget = (turnTarget ?? angles.yaw) - THREE.MathUtils.degToRad(degrees);
    if (reduceMotion()) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  // ---------- labels ----------
  const habitatName = (h) => `${h.name}`;
  function labelItems() {
    const items = [];
    if (!current) {
      for (const h of land.habitats) {
        items.push({ id: `habitat:${h.id}`, kind: 'pin', text: h.emoji, label: habitatName(h), href: `${base}${section}/${h.id}/` });
      }
    } else {
      for (const a of placed) {
        if (a.habitat !== current || !herd.isOut(a.slug)) continue;
        if (herd.isHiding(a.slug)) items.push({ id: `peek:${a.slug}`, kind: 'peek', text: '👀', label: 'Someone is hiding here' });
        else items.push({ id: `animal:${a.slug}`, kind: 'animal', text: a.name, found: metSet.has(a.slug) });
      }
    }
    for (const [id, model] of featherModels) {
      if (model.visible) items.push({ id: `feather:${id}`, kind: 'feather', text: '🪶', label: 'Golden feather' });
    }
    return items;
  }
  const pinPoints = new Map(land.habitats.map((h) => [h.id, new THREE.Vector3(h.x, h.sea ? 0.35 : Math.max(0, land.heightAt(h.x, h.z)) + 0.6, h.z)]));

  function anchors(size) {
    world.updateMatrixWorld();
    camera.updateMatrixWorld();
    const points = [];
    if (!current) {
      for (const [id, p] of pinPoints) points.push({ id: `habitat:${id}`, position: p.clone().applyMatrix4(world.matrixWorld), visible: true });
    } else {
      for (const a of placed) {
        if (a.habitat !== current) continue;
        const position = herd.top(a.slug).applyMatrix4(world.matrixWorld);
        points.push({ id: `${herd.isHiding(a.slug) ? 'peek' : 'animal'}:${a.slug}`, position, visible: herd.isOut(a.slug) });
      }
    }
    const ola = flyer.visible ? flyer : resting.visible ? resting : guide;
    points.push({ id: 'ola', position: ola.position.clone().add(HEAD).applyMatrix4(world.matrixWorld), visible: true });
    for (const [id, model] of featherModels) {
      if (!model.visible) continue;
      points.push({ id: `feather:${id}`, position: model.position.clone().add(new THREE.Vector3(0, 0.45, 0)).applyMatrix4(world.matrixWorld), visible: true });
    }
    const projected = projectAnchors(points, camera, size);
    if (current && !flyer.visible) {
      // Ola's bubble opens away from the habitat's middle, over open ground instead of over the animals.
      const h = land.byId.get(current);
      const [middle] = projectAnchors([{ id: 'middle', position: new THREE.Vector3(h.x, 0, h.z).applyMatrix4(world.matrixWorld), visible: true }], camera, size);
      const olaPoint = projected.find((p) => p.id === 'ola');
      olaPoint.side = olaPoint.x < middle.x ? 'left' : 'right';
    }
    return projected;
  }

  // ---------- taps ----------
  const raycaster = new THREE.Raycaster();
  /** What is under a tap: a feather, an animal (in the open habitat), or a habitat's ground. */
  function pickAt(clientX, clientY, rect) {
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const [feather] = raycaster.intersectObjects([...featherModels.values()].filter((m) => m.visible), true);
    if (feather) {
      let o = feather.object;
      while (o && !o.userData.featherId) o = o.parent;
      if (o) return `feather:${o.userData.featherId}`;
    }
    const animal = herd.pick(raycaster);
    if (animal && habitatOf.get(animal) === current) return `${herd.isHiding(animal) ? 'peek' : 'animal'}:${animal}`;
    const [hit] = raycaster.intersectObject(ground, false);
    if (!hit) return null;
    const p = world.worldToLocal(hit.point.clone());
    const h = land.habitatAt(p.x, p.z);
    return h && h.id !== current ? `habitat:${h.id}` : null;
  }

  // ---------- gliding between the whole island and habitats ----------
  function landTrips() {
    trip?.skip();
    if (turnTarget !== null) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  /** Glide to a habitat (id) or out to the whole island (null). Ola flies there too. Returns the trip, or null when already there. */
  function goTo(id) {
    if (id === current && trip === null && camera.zoom === (id ? HABITAT_ZOOM : whole)) return null;
    const fromZoom = camera.zoom;                          // taken before the skip, so a redirected glide does not jump
    const fromLook = lookNow.clone();
    const from = olaNow();                                 // mid-flight Ola carries on from where she is
    const wasFlying = flyer.visible;
    quietLanding = true;
    landTrips();
    quietLanding = false;
    current = id;
    const flight = (id && id !== olaHabitat) || wasFlying ? { from, to: standAt(id ?? olaHabitat) } : null;
    if (id) olaHabitat = id;
    if (controls) controls.enabled = false;
    const next = createTrip({
      duration: GLIDE_SECONDS,
      onUpdate: (t) => {
        const e = easeInOut(t);
        const goal = goalFor(current);
        aim({ zoom: THREE.MathUtils.lerp(fromZoom, goal.zoom, e), look: fromLook.clone().lerp(goal.look, e) });
        if (flight && t < 1) {
          flyer.position.copy(flyArc(flight.from, flight.to, e));
          flyer.rotation.y = Math.atan2(flight.to.x - flight.from.x, flight.to.z - flight.from.z);
          flyer.visible = true;
          guide.visible = false;
          resting.visible = false;
        }
        if (t < 1) return;
        trip = null;
        showStanding(flight ? flight.to : olaNow());       // awake or resting for the sky she lands in
        if (flight) bounce();
        if (controls) controls.enabled = true;
      },
    });
    trip = next;
    return next;
  }

  return {
    scene,
    camera,
    get labelItems() { return labelItems(); },
    get section() { return section; },
    /** The habitat in view, or null on the whole island. */
    get habitat() { return current; },
    get sky() { return { ...sky }; },
    get skyColors() {
      const { top, bottom } = skyLook(sky);
      return { top, bottom };
    },
    setSky(next) { applySky(next, { instant: reduceMotion() }); },
    collectFeather(id) {
      const model = featherModels.get(id);
      const key = islandFeather(data, { id });
      if (!model || collected.has(key)) return false;
      collected.add(key);
      model.visible = false;
      return true;
    },
    /** Find a hidden animal (its 👀 was tapped). True the first time. */
    find(slugToFind) {
      const done = herd.find(slugToFind, { instant: reduceMotion() });
      if (done) metSet.add(slugToFind);
      return done;
    },
    /** An animal was met (tapped): its tag gets the found look. */
    meet(slugMet) {
      metSet.add(slugMet);
    },
    anchors,
    pickAt,
    goTo,
    get altitude() { return 'land'; },
    get heading() { return THREE.MathUtils.radToDeg(-angles.yaw); },
    get turning() { return turnTarget !== null; },
    rotateBy(degrees) { turnBy(degrees); },
    /** Land any glide and show the current view (a page change was cut short). */
    reset() {
      quietLanding = true;
      landTrips();
      quietLanding = false;
      trip = null;
      aim(goalFor(current));
      if (controls) controls.enabled = true;
    },
    attach(element) {
      controls = createTurntable(element, angles, {
        tiltLimit: 0,
        idleSpin: 0,
        reduceMotion,
        onTap: (x, y) => {
          const id = pickAt(x, y, element.getBoundingClientRect());
          if (id) onPick(id);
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
      if (!trip && !current) aim(goalFor(null));           // the whole island's zoom depends on the screen's shape
    },
    update(dt) {
      time += dt;
      if (turnOnLanding) {
        turnBy(((turnOnLanding + 180) % 360) - 180);
        turnOnLanding = 0;
      }
      if (turnTarget !== null && angles.yaw !== easedYaw) turnTarget = null;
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
      if (!trip && current) aim(goalFor(current));            // inside a habitat the camera follows it round as the island turns
      guide.rotation.y = FACE_CAMERA - angles.yaw;
      resting.rotation.y = FACE_CAMERA - angles.yaw;
      const still = reduceMotion();
      const landNow = still && blend.blending;
      if (landNow) blend.set(sky, { instant: true });
      if (landNow || blend.step(dt)) {
        paintLook(blend.state);
        if (!blend.blending && leaving) {
          dropWeather(leaving.effect);
          leaving = null;
        }
      }
      if (still !== wasStill) herd.setStill(still);
      if (still && !wasStill) {
        for (const m of olaMotions) m.rest();
        night.rest();
        for (const model of featherModels.values()) {
          model.userData.grow = 1;
          model.scale.setScalar(1);
        }
      }
      wasStill = still;
      if (!still) {
        herd.update(dt);
        for (let i = 0; i < olas.length; i++) if (olas[i].visible) olaMotions[i].update(dt);
        weather?.update(dt, time);
        leaving?.effect.update(dt, time);
        if (night.group.visible) night.update(dt, time);
        for (const model of featherModels.values()) {
          if (!model.visible) continue;
          model.rotation.y += dt * 1.2;
          model.position.y = model.userData.baseY + Math.sin(time * 2) * 0.05;
        }
      } else herd.update(0);
      for (const model of featherModels.values()) {
        if (!model.visible) continue;
        model.userData.grow = Math.min(1, (model.userData.grow ?? 1) + dt / 0.4);
        sizeFeather(model);
      }
    },
    dispose() {
      trip?.skip();
      controls?.detach();
      herd.dispose();
      disposeObject(scene);
    },
  };
}
