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
import { createTrip, easeInOut } from '../core/trip.js';
import { createTurntable } from '../earth/controls.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';
import { DEFAULT_SKY } from '../island/sky.js';
import { createRain, createSnow } from '../island/weather.js';
import { createNight } from '../island/night.js';
import { createSkyRig } from '../island/sky-rig.js';
import { createFeathers } from '../island/feathers.js';
import { viewHeight, startTurn } from '../island/view.js';

const LOOK = new THREE.Vector3(0.4, 0.1, 0.4);
const CAMERA_OFFSET = new THREE.Vector3(20, 20, 20).sub(LOOK);
/** Zoom for the whole island: it is smaller than Nature's, so come a little closer on wide screens (narrow ones need the sea habitats in view). */
export const wholeZoom = (aspect) => (aspect < 1.2 ? 1 : 1.1);
export const HABITAT_ZOOM = 2.8;                      // orthographic zoom inside a habitat
export const GLIDE_SECONDS = 1.2;
export const ANIMAL_ZOOM = 6.5;                       // close on an animal, before its page opens (and after Back)
export const ZOOM_SECONDS = 0.9;
const OLA_SCALE = 0.45;
const HEAD = new THREE.Vector3(0, 0.6, 0);
const FACE_CAMERA = Math.PI / 4;

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/**
 * @param habitat the habitat to start in (a habitat page), or null for the whole island
 * @param at where Ola last was: a habitat id (or an animal slug, then its habitat)
 * @param met animal slugs already met (their tags get a star)
 * @param foundAnimals slugs of hidden animals already found (they start popped up; meeting one on its page does not find it)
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
  foundAnimals = [],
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
  const herd = createHerd(placed, { found: foundAnimals, sky: startSky, rand: seeded(17) });
  world.add(herd.mesh);

  const night = createNight({ rand: seeded(11) });
  world.add(night.group);
  const onLand = (x, z) => land.inland(x, z) > 0.6 && land.heightAt(x, z) > -0.3;
  const skyRig = createSkyRig({
    scene,
    world,
    night,
    start: startSky,
    makeWeather: (kind) => {
      if (kind === 'rain') return createRain({ rand: seeded(9), onLand, heightAt: land.heightAt, keepOut });
      if (kind === 'snow') return createSnow({ rand: seeded(9) });
      return null;
    },
  });

  const feathers = createFeathers(data, world, feathersFound);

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

  function showStanding(position) {
    const sleepy = skyRig.sky.time === 'night';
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
  let focus = null;                                        // the animal the camera is close on (zoomTo), or null

  let turnTarget = null;
  let easedYaw = angles.yaw;
  let controls = null;
  let time = 0;
  let trip = null;
  let wasStill = false;

  // ---------- sky ----------
  function applySky(next, { instant = false } = {}) {
    const before = skyRig.set(next, { instant });
    const sky = skyRig.sky;
    herd.setSky(sky, { instant });
    feathers.show(sky, { instant });
    if (!trip) {
      showStanding(olaNow());
      if (!instant && (before.time === 'night') !== (sky.time === 'night')) bounce();   // wakes up or settles down with a bounce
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
        else items.push({ id: `animal:${a.slug}`, kind: 'animal', text: a.name, href: `${base}things/${a.slug}/`, found: metSet.has(a.slug) });
      }
    }
    return [...items, ...feathers.labelItems()];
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
    for (const p of feathers.points()) points.push({ ...p, position: p.position.applyMatrix4(world.matrixWorld) });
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
    const [feather] = raycaster.intersectObjects(feathers.models, true);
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
    focus = null;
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

  // ---------- close on an animal (its page) ----------
  /** Where the camera looks close on an animal (world space: the island may have turned). */
  function animalGoal(slug) {
    world.rotation.y = angles.yaw;
    world.updateMatrixWorld(true);
    return { zoom: ANIMAL_ZOOM, look: herd.top(slug).applyMatrix4(world.matrixWorld).add(new THREE.Vector3(0, -0.2, 0)) };
  }

  /** From wherever the camera is now, close on `slug` ('in', its page opens next) or back out to the view ('out'). */
  function zoomTrip(slug, toward) {
    const fromZoom = camera.zoom;                          // taken before the skip, so a cut-short trip does not jump
    const fromLook = lookNow.clone();
    quietLanding = true;
    landTrips();
    quietLanding = false;
    focus = toward === 'in' ? slug : null;
    if (controls) controls.enabled = false;
    const next = createTrip({
      duration: ZOOM_SECONDS,
      onUpdate: (t) => {
        const e = easeInOut(t);
        const goal = toward === 'in' ? animalGoal(slug) : goalFor(current);
        aim({ zoom: THREE.MathUtils.lerp(fromZoom, goal.zoom, e), look: fromLook.clone().lerp(goal.look, e) });
        if (t < 1) return;
        trip = null;
        if (toward === 'out' && controls) controls.enabled = true;
      },
    });
    trip = next;
    return next;
  }
  // Back from an animal's page: start close on it (zoomOut then glides out).
  if (start?.from && habitatOf.has(start.from)) {
    focus = start.from;
    aim(animalGoal(start.from));
  }

  return {
    scene,
    camera,
    get labelItems() { return labelItems(); },
    get section() { return section; },
    /** The habitat in view, or null on the whole island. */
    get habitat() { return current; },
    get sky() { return skyRig.sky; },
    get skyColors() { return skyRig.colors; },
    setSky(next) { applySky(next, { instant: reduceMotion() }); },
    collectFeather(id) { return feathers.collect(id); },
    /** Find a hidden animal (its 👀 was tapped). True the first time. */
    find(slugToFind) {
      const done = herd.find(slugToFind, { instant: reduceMotion() });
      if (done) metSet.add(slugToFind);
      return done;
    },
    /** An animal was met (a hidden one found): its tag gets the star. */
    meet(slugMet) {
      metSet.add(slugMet);
    },
    anchors,
    pickAt,
    goTo,
    /** Close on an animal; its page opens next. Null for an animal not on this island. */
    zoomTo(slug) {
      return habitatOf.has(slug) ? zoomTrip(slug, 'in') : null;
    },
    /** Back from an animal's page: from close on it out to the habitat (or the whole island). */
    zoomOut(slug) {
      return habitatOf.has(slug) ? zoomTrip(slug, 'out') : null;
    },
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
      focus = null;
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
      if (!trip && (focus || current)) aim(focus ? animalGoal(focus) : goalFor(current));   // the camera follows its habitat (or animal) round as the island turns
      guide.rotation.y = FACE_CAMERA - angles.yaw;
      resting.rotation.y = FACE_CAMERA - angles.yaw;
      const still = reduceMotion();
      skyRig.step(dt, still);
      if (still !== wasStill) herd.setStill(still);
      if (still && !wasStill) {
        for (const m of olaMotions) m.rest();
        night.rest();
        feathers.rest();
      }
      wasStill = still;
      if (!still) {
        herd.update(dt);
        for (let i = 0; i < olas.length; i++) if (olas[i].visible) olaMotions[i].update(dt);
        skyRig.animate(dt, time);
      } else herd.update(0);
      feathers.update(dt, time, still);
    },
    dispose() {
      trip?.skip();
      controls?.detach();
      herd.dispose();
      disposeObject(scene);
    },
  };
}
