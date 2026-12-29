// The Earth home (spec §6): one globe, continents from section data, Ola beside it.
import * as THREE from 'three';
import { SECTIONS } from '../content/client.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../earth/places.js';
import { createGlobe, SUN_DIRECTION } from '../earth/globe.js';
import { buildContinentDecor } from '../earth/landmarks.js';
import { addFlatten } from '../earth/flatten.js';
import { createClouds } from '../earth/clouds.js';
import { createSpace } from '../earth/space.js';
import { createTurntable, TILT_LIMIT } from '../earth/controls.js';
import { EARTH_RADIUS as R, placeAt, faceAngles, orbitDistance, shortestAngle } from '../earth/geo.js';
import { diveFrame, introFrame, orbitCamera, DIVE_SECONDS, INTRO_SECONDS } from '../transitions/dive.js';
import { createTrip } from '../core/trip.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { projectAnchors } from '../ui/project.js';

const HOME = Object.freeze({ yaw: 0.25, tilt: 0.12 });   // Nature and Animals both in view
const OLA_HOME = new THREE.Vector3(-6.3, 2.2, 3.2);    // above the facts panel
const OLA_HEAD = new THREE.Vector3(0.1, 1.15, 0);
// Queried once, on first use (tests stub matchMedia after imports run).
let motionQuery;
const prefersReducedMotion = () => {
  if (motionQuery === undefined) motionQuery = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
  return motionQuery?.matches ?? false;
};

export function createScene({
  width,
  height,
  base = '/',
  start = null,
  onPick = () => {},
  reduceMotion = prefersReducedMotion,
  sections = SECTIONS,
}) {
  const rand = seeded(4);
  const places = toPlaces(sections);
  const onEarth = earthPlaces(places);
  const byId = new Map(places.map((p) => [p.id, p]));
  const fogLands = WILD_LANDS.filter((l) => l.fog);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#7f86c0', 0.8));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.6);
  sun.position.copy(SUN_DIRECTION).multiplyScalar(20);
  scene.add(sun);

  const globe = createGlobe([...onEarth, ...WILD_LANDS]);
  for (const place of onEarth) {
    const decor = buildContinentDecor(place, rand);
    decor.traverse((o) => { if (o.isMesh) addFlatten(o.material, globe.flatten, 'decor'); });
    globe.group.add(decor);
  }
  const clouds = createClouds(onEarth, WILD_LANDS, rand);
  globe.group.add(clouds.group);
  scene.add(globe.group);

  const space = createSpace(places.filter((p) => p.body).map((p) => p.body), rand);
  for (const p of places) {
    const body = p.body && space.objects.get(p.body);
    if (body) body.userData.place = p.id; // lets a tap on the Moon find its place
  }
  scene.add(space.group);

  const guide = createOla({ pose: 'wave' });
  guide.scale.setScalar(0.95);
  guide.position.copy(OLA_HOME);
  guide.rotation.y = 0.5;
  const flyer = createOla({ pose: 'fly' });
  flyer.name = 'OlaFlying';
  flyer.visible = false;
  const olaMotions = [guide, flyer].map((ola, i) => createOlaMotion(ola, { rand: seeded(31 + i) }));
  soften(guide);
  soften(flyer);
  scene.add(guide, flyer);
  const flight = new THREE.QuadraticBezierCurve3(
    OLA_HOME.clone().add(new THREE.Vector3(0, 0.5, 0)),
    new THREE.Vector3(-3, 3.5, 9),
    new THREE.Vector3(0.6, -0.5, R + 0.5),
  );

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 400);
  const raycaster = new THREE.Raycaster();
  const angles = { ...HOME };
  let aspect = width / height;
  let distance = orbitDistance(aspect);
  let altitude = 'earth';
  let trip = null;
  let controls = null;
  let dived = false;
  let target = null;    // angles to turn to while a label has keyboard focus
  let time = 0;
  let wasStill = false;

  function applyCamera({ position, target, fov }) {
    camera.position.copy(position);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
  }

  function setUnroll(place) {
    globe.flatten.uCenter.value.copy(place.center);
    globe.flatten.uReach.value = place.radius * 1.3;
  }

  function applyDive(frame) {
    angles.yaw = frame.yaw;
    angles.tilt = frame.tilt;
    applyCamera(frame);
    globe.flatten.uFlat.value = frame.flat;
    globe.setExtras(frame.extras);
    clouds.setOpacity(frame.clouds);
    altitude = frame.altitude;
    guide.visible = frame.ola === 0;
    flyer.visible = frame.ola > 0;
    if (flyer.visible) {
      flyer.position.copy(flight.getPoint(frame.ola));
      flyer.scale.setScalar(THREE.MathUtils.lerp(0.9, 0.3, frame.ola));
      // face the camera wherever the dive swings it, upright on screen, with the same small lean and turn
      flyer.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      flyer.lookAt(camera.position);
      flyer.rotateX(0.3);
      flyer.rotateY(-0.5 + frame.ola * 0.5);
    }
  }

  /** Jump a running trip to its end, so its last frame lands before anything new starts. */
  const skipTrip = () => trip?.skip();

  function run(next, onDone) {
    skipTrip();
    target = null;
    trip = next;
    if (controls) controls.enabled = false;
    next.done.then(() => {
      if (trip !== next) return;
      trip = null;
      onDone?.();
    });
    return next;
  }

  const placeFor = (id) => {
    const place = byId.get(id);
    return place?.center ? place : null;
  };

  if (start?.from && placeFor(start.from)) {
    const place = placeFor(start.from);
    const to = faceAngles(place.center);
    setUnroll(place);
    applyDive(diveFrame(1, { from: to, to, distance, aspect }));
    dived = true;
  } else {
    applyCamera(orbitCamera(distance, aspect));
  }

  function pickAt(clientX, clientY, rect) {
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const [hit] = raycaster.intersectObjects([globe.ground, ...space.objects.values()], true);
    if (!hit) return null;
    if (hit.object === globe.ground) {
      const dir = globe.group.worldToLocal(hit.point.clone()).normalize();
      return placeAt(dir, onEarth)?.id ?? null;
    }
    let object = hit.object;
    while (object && !object.userData.place) object = object.parent;
    return object?.userData.place ?? null;
  }

  const anchorDefs = [
    ...onEarth.map((p) => ({ id: p.id, dir: p.center, lift: p.status === 'open' ? 1.3 : 0.8 })),
    ...fogLands.map((l) => ({ id: l.id, dir: l.center, lift: 0.75 })),
  ];
  const normal = new THREE.Vector3();
  const toCamera = new THREE.Vector3();

  function anchors(size) {
    globe.group.updateMatrixWorld();
    camera.updateMatrixWorld();
    const list = anchorDefs.map(({ id, dir, lift }) => {
      const position = dir.clone().multiplyScalar(R + lift).applyMatrix4(globe.group.matrixWorld);
      normal.copy(dir).applyQuaternion(globe.group.quaternion);
      toCamera.copy(camera.position).sub(position).normalize();
      return { id, position, visible: !dived && normal.dot(toCamera) > 0.2 };
    });
    for (const p of places) {
      if (p.body && space.anchors.has(p.body)) list.push({ id: p.id, position: space.anchors.get(p.body), visible: !dived });
    }
    list.push({ id: 'ola', position: guide.position.clone().add(OLA_HEAD), visible: guide.visible });
    return projectAnchors(list, camera, size);
  }

  const labelItems = [
    ...places.map((p) => (p.status === 'open'
      ? { id: p.id, kind: 'open', text: `${p.emoji} ${p.name}`, href: `${base}${p.id}/` }
      : { id: p.id, kind: 'soon', text: `${p.emoji} ${p.name}` })),
    ...fogLands.map((l) => ({ id: l.id, kind: 'fog', text: '❓ Not explored yet' })),
  ];

  return {
    scene,
    camera,
    labelItems,
    anchors,
    pickAt,
    get altitude() { return altitude; },
    get unroll() { return globe.flatten.uFlat.value; },

    attach(element) {
      controls = createTurntable(element, angles, {
        onTap: (x, y) => { const id = pickAt(x, y, element.getBoundingClientRect()); if (id) onPick(id); },
        onZoomIn: (x, y) => { const id = pickAt(x, y, element.getBoundingClientRect()); if (id) onPick(id); },
        reduceMotion,
      });
      controls.enabled = !trip && !dived;
      return () => {
        controls?.detach();
        controls = null;
      };
    },

    /** A label got keyboard focus (or null: it lost it). Turn Earth so the place faces us and stop the idle spin. */
    focusPlace(id) {
      const place = placeFor(id);
      if (place) {
        const face = faceAngles(place.center);
        target = { yaw: face.yaw, tilt: THREE.MathUtils.clamp(face.tilt, -TILT_LIMIT, TILT_LIMIT) };
      } else {
        target = null;
      }
      controls?.hold(id != null);
    },

    /** Fly down into a place. Returns the trip, or null when the place is not on Earth. */
    dive(id) {
      const place = placeFor(id);
      if (!place) return null;
      skipTrip();
      setUnroll(place);
      const from = { ...angles };
      const to = faceAngles(place.center);
      return run(createTrip({ duration: DIVE_SECONDS, onUpdate: (t) => applyDive(diveFrame(t, { from, to, distance, aspect })) }), () => {
        dived = true;
      });
    },

    /** The dive in reverse: from the place's flat land back up to orbit. */
    rise(id) {
      const place = placeFor(id);
      if (!place) return null;
      skipTrip();
      setUnroll(place);
      const to = faceAngles(place.center);
      const back = { yaw: to.yaw, tilt: THREE.MathUtils.clamp(to.tilt, -TILT_LIMIT, TILT_LIMIT) };
      dived = false;
      return run(createTrip({ duration: DIVE_SECONDS, onUpdate: (t) => applyDive(diveFrame(1 - t, { from: back, to, distance, aspect })) }), () => {
        if (controls) controls.enabled = true;
      });
    },

    /** First visit: glide in from deep space. */
    intro() {
      skipTrip();
      const from = { ...angles };
      return run(createTrip({
        duration: INTRO_SECONDS,
        onUpdate: (t) => {
          const frame = introFrame(t, { from, distance, aspect });
          angles.yaw = frame.yaw;
          angles.tilt = frame.tilt;
          applyCamera(frame);
          altitude = frame.altitude;
        },
      }), () => {
        if (controls) controls.enabled = true;
      });
    },

    /** Back to orbit at once, with labels and controls (a dive was cut short by another page change). */
    reset() {
      skipTrip();
      target = null;
      trip = null;
      const here = { yaw: angles.yaw, tilt: THREE.MathUtils.clamp(angles.tilt, -TILT_LIMIT, TILT_LIMIT) };
      applyDive(diveFrame(0, { from: here, to: here, distance, aspect }));
      dived = false;
      if (controls) controls.enabled = true;
    },

    resize(w, h) {
      camera.aspect = w / h;
      aspect = w / h;
      distance = orbitDistance(aspect);
      if (!trip && !dived) applyCamera(orbitCamera(distance, aspect));
      else camera.updateProjectionMatrix();
    },

    update(dt) {
      time += dt;
      if (trip) trip.advance(dt);
      else {
        controls?.update(dt);
        if (target) {
          const k = reduceMotion() ? 1 : 1 - Math.exp(-6 * dt);
          angles.yaw += (shortestAngle(angles.yaw, target.yaw) - angles.yaw) * k;
          angles.tilt += (target.tilt - angles.tilt) * k;
        }
      }
      globe.group.rotation.set(angles.tilt, angles.yaw, 0);
      const still = reduceMotion();
      if (still && !wasStill) for (const m of olaMotions) m.rest();   // motion just went off: back to rest once
      wasStill = still;
      if (still) return;
      clouds.update(dt);
      space.update(dt);
      guide.position.y = OLA_HOME.y + Math.sin(time * 1.4) * 0.08;
      for (const m of olaMotions) m.update(dt);
    },

    dispose() {
      controls?.detach();
      disposeObject(scene);
    },
  };
}
