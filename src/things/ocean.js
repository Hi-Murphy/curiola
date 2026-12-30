// The Ocean (spec §9): hold Make waves and the wind blows; the waves grow the longer it blows, and when they are big,
// the whale leaps. Without wind the sea calms down. Look inside: dive from the sunny zone to the twilight zone and the deep dark.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { SEA_Y } from '../island/shape.js';
import { soften, softenColor } from '../core/soften.js';
import { mat, put, strip, flowDots, createBurst, approach, castShadows, REST_SECONDS } from './parts.js';

export const BLOW_RATE = 0.34;            // waves per second while the wind blows: about 3 s from calm to big waves
export const CALM_RATE = 0.12;            // without wind the waves die down this fast
export const NUDGE = 0.04;                // from each new hold
export const TAP = 0.12;                  // a gust from a click with no hold (a screen reader's press)
export const SHORT_HOLD = 0.4;            // seconds: a hold shorter than this counts as a tap
export const HINT_TAPS = 3;               // short holds in a row before Ola says to keep holding
export const LEAP_SECONDS = 1.6;
export const WAVE_R = 1.5;                // the wavy sea's radius
const WAVE_H = 0.26;                      // wave height at full strength
const RIPPLE = 0.012;                     // tiny ripples, even without wind
const SEA_COLOR = '#7ccbe2';              // the plinth's sea: the patch's rim, so it meets the calm sea without an edge
const DEEP = '#4fa6d3';                   // the wavy patch, a little deeper blue so it reads against the plinth's sea
const TROUGH = '#2a6ca2';                 // a wave's trough, darker
const FOAM = '#f4fbff';                   // a wave's crest, white with foam
const LOWEST = -0.012;                    // the troughs stay this far down at most: above the plinth's flat sea
const STREAKS = 8;
const AFTER_LEAP = 0.3;                   // the leap spends the waves: the next one needs a real blow
const FULL = 1 - 1e-9;

/** The sea's height at a point: waves rolling along +x with the wind, flat at the rim so they meet the calm sea around. */
export function waveHeight(x, z, time, strength) {
  const r = Math.hypot(x, z) / WAVE_R;
  const edge = Math.max(0, 1 - r ** 4);
  const roll = Math.sin(4.6 * x - 2.8 * time) + 0.35 * Math.sin(2.6 * z + 1.9 * x - 1.5 * time);
  return edge * (RIPPLE + WAVE_H * strength) * roll;
}

const clamp01 = (k) => Math.min(1, Math.max(0, k));

/** The wavy sea: a round grid whose points rise and fall, darker in the troughs and white with foam on the crests. */
function waves() {
  const geometry = new THREE.RingGeometry(0.02, WAVE_R, 96, 26);
  geometry.rotateX(-Math.PI / 2);
  const count = geometry.attributes.position.count;
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  // pulled toward the camera in the depth test, so the low troughs never flicker against the plinth's sea just below
  const mesh = new THREE.Mesh(geometry, mat('#ffffff', { roughness: 0.25, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  mesh.name = 'Waves';
  mesh.position.y = SEA_Y + 0.02;
  const position = geometry.attributes.position;
  const color = geometry.attributes.color;
  const [sea, deep, trough, foam] = [SEA_COLOR, DEEP, TROUGH, FOAM].map((c) => softenColor(new THREE.Color(c)));   // vertex colours get the palette pass by hand (the material is white)
  const base = Array.from({ length: count }, (_, i) => {   // the patch's own blue, fading to the plinth's sea at the rim
    const r = Math.hypot(position.getX(i), position.getZ(i)) / WAVE_R;
    return sea.clone().lerp(deep, clamp01((1 - r) / 0.3));
  });
  const mix = new THREE.Color();
  const sheet = {
    mesh,
    set(time, strength) {
      for (let i = 0; i < count; i++) {
        const h = waveHeight(position.getX(i), position.getZ(i), time, strength);
        position.setY(i, Math.max(h, LOWEST));
        const k = h / WAVE_H;                         // the height as a share of a full wave: calm ripples hardly change colour
        mix.copy(base[i]).lerp(trough, clamp01(-k / 0.6)).lerp(foam, clamp01((k - 0.45) / 0.4));
        color.setXYZ(i, mix.r, mix.g, mix.b);
      }
      position.needsUpdate = true;
      color.needsUpdate = true;
      geometry.computeBoundingSphere();
    },
  };
  sheet.set(0, 0);
  return sheet;
}

/** The island whale, with a pale belly that shows when it leaps. Its head is at −x; its tail stock runs from the body to the flukes at +x. */
function whale() {
  const g = new THREE.Group();
  g.name = 'Whale';
  const skin = mat('#6f8fc4');
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin);
  back.scale.set(1.6, 0.6, 0.8);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#dfe8f5'));
  belly.scale.set(1.6, 0.45, 0.8);
  const stock = put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.15, 0.5, 10), skin), 0.74, 0.08, 0);   // thick at the body, thin at the flukes
  stock.rotation.z = -(Math.PI / 2 - 0.22);          // its thin end toward +x, a little up
  stock.scale.z = 0.75;
  stock.name = 'TailStock';
  const fluke = put(new THREE.Group(), 0.98, 0.14, 0);
  fluke.name = 'Fluke';
  fluke.rotation.z = 0.22;
  for (const side of [-1, 1]) {
    const half = put(new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 0.28), skin), 0.05, 0, side * 0.12);
    half.rotation.y = side * 0.4;                    // out to each side from the stock's tip, swept back
    fluke.add(half);
  }
  g.add(back, belly, stock, fluke);
  g.position.y = SEA_Y;
  return g;
}

/** Wind: thin white streaks flying across the sea, as see-through as the wind is weak. */
function wind(rand) {
  const material = mat('#ffffff', { transparent: true, opacity: 0, emissive: '#ffffff', emissiveIntensity: 0.3 });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.012, 0.012), material, STREAKS);
  mesh.name = 'Wind';
  mesh.visible = false;
  mesh.frustumCulled = false;                 // the streaks fly outside the mesh's bounds
  const streaks = Array.from({ length: STREAKS }, (_, i) => ({ z: -1 + (2 * (i + rand())) / STREAKS, y: SEA_Y + 0.35 + rand() * 0.45, phase: (i + rand()) / STREAKS }));
  const dummy = new THREE.Object3D();
  return {
    mesh,
    set(time, blow) {
      material.opacity = 0.75 * blow;
      mesh.visible = blow > 0.02;
      if (!mesh.visible) return;
      streaks.forEach((s, i) => {
        const k = (time * 0.7 + s.phase) % 1;
        dummy.position.set(-1.6 + 3.2 * k, s.y, s.z);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// The water in the cut-away, top to bottom: [colour, depth].
const ZONES = [['#8fd3ec', 0.55], ['#4a86b8', 0.6], ['#1d2f55', 0.7]];
const BLOCK_W = 4.2;
const BLOCK_D = 2.4;
const zoneTop = (i) => -ZONES.slice(0, i).reduce((depth, [, h]) => depth + h, 0);

/** A little fish facing +x. */
function fish(color, scale = 1) {
  const g = new THREE.Group();
  g.name = 'Fish';
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 6), mat(color));
  body.scale.set(1.5, 0.9, 0.5);
  const tail = put(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 3), mat(color)), -0.22, 0, 0);
  tail.rotation.z = -Math.PI / 2;            // its tip toward the body, its wide end behind
  g.add(body, tail);
  g.scale.setScalar(scale);
  return g;
}

/** A glowing jellyfish: a bell and three trailing lines. */
function jellyfish() {
  const g = new THREE.Group();
  g.name = 'Jellyfish';
  const glow = mat('#f2a7d8', { emissive: '#e889c7', emissiveIntensity: 0.6 });
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow));
  for (const x of [-0.08, 0, 0.08]) g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 4), glow), x, -0.14, 0));
  return g;
}

/** An anglerfish with a little light on a stalk. */
function anglerfish() {
  const group = new THREE.Group();
  group.name = 'Anglerfish';
  const skin = mat('#3b3f58');
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), skin);
  body.scale.set(1.3, 1, 0.7);
  const stalk = put(new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.22, 4), skin), -0.12, 0.22, 0);
  stalk.rotation.z = 0.6;
  const lure = put(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), mat('#fff3a0', { emissive: '#ffe066', emissiveIntensity: 0.9 })), -0.24, 0.3, 0);
  lure.name = 'Lure';
  group.add(body, stalk, lure);
  return { group, lure };
}

/** The cut-away: a deep column of sea cut open, getting darker going down, with what lives in each zone. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'OceanInside';
  ZONES.forEach(([color, depth], i) => {
    const zone = put(new THREE.Mesh(new THREE.BoxGeometry(BLOCK_W, depth, BLOCK_D), mat(color)), 0, zoneTop(i) - depth / 2, -BLOCK_D / 2);
    zone.name = 'Zone';
    g.add(zone);
  });
  const bottom = zoneTop(ZONES.length);
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(BLOCK_W, 0.15, BLOCK_D), mat('#d9c28f')), 0, bottom - 0.075, -BLOCK_D / 2));   // the sea floor
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.14, 16), mat('#f1dcae')), -1.55, 0.07, -0.6));               // a sandy islet for Ola
  for (const x of [-0.9, -0.2, 0.5]) g.add(strip([x, -0.02], [x + 0.25, -0.5], 0.1, '#cdeef7'));                                   // sunbeams
  g.add(put(fish('#f5b04a'), 0.55, -0.25, 0.08), put(fish('#f08a5d', 0.7), 1.05, -0.4, 0.08));
  const jelly = put(jellyfish(), 0.9, -0.85, 0.1);
  const angler = anglerfish();
  angler.group.position.set(0.7, -1.55, 0.1);
  g.add(jelly, angler.group);
  const bubbles = flowDots([[1.6, bottom + 0.1, 0.05], [1.55, -0.9, 0.05], [1.65, -0.05, 0.05]], { count: 5, color: '#e6f6ff', size: 0.03, speed: 0.25 });
  bubbles.group.name = 'Bubbles';
  g.add(bubbles.group);
  soften(g);
  return {
    group: g,
    jelly,
    lure: angler.lure.material,
    bubbles,
    steps: [new THREE.Vector3(-0.3, -0.27, 0.1), new THREE.Vector3(0, -0.85, 0.1), new THREE.Vector3(-0.2, -1.5, 0.1)],
    olaSpot: new THREE.Vector3(-1.55, 0.14, -0.6),        // on the islet
  };
}

/**
 * @param onDone called each time the waves get big and the whale leaps (the page awards the sticker the first time)
 * @param onHint called when the child taps Make waves instead of holding it
 * @param now a clock in milliseconds: a hold is timed with it, not with frame time, so slow frames can't turn a hold into a tap
 * @param reduceMotion the waves move slowly, no wind streaks fly, and the whale spouts instead of leaping, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, now = () => performance.now(), onDone = () => {}, onHint = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:ocean';
  const sea = waves();
  const body = whale();
  model.add(sea.mesh, body);
  const size = restingSize(model);                      // the sea patch and the whale: out at sea
  const gusts = wind(rand);
  const splash = createBurst({ name: 'Splash', count: 26, colors: [FOAM, '#bfe9f7'], size: 0.05, rise: 1.6, spread: 0.9, gravity: 4, seconds: 1.2, floor: SEA_Y, rand });
  const spout = createBurst({ name: 'Spout', count: 10, colors: [FOAM, '#ffffff'], size: 0.045, rise: 1.2, spread: 0.15, gravity: 2, seconds: 1, floor: SEA_Y, rand });
  model.add(gusts.mesh, splash.mesh, spout.mesh);
  soften(model);
  castShadows(model);
  sea.mesh.castShadow = false;                          // the sheet lies on the plinth's sea: it takes shadows, it doesn't throw them
  sea.mesh.receiveShadow = true;
  gusts.mesh.castShadow = false;
  const cut = cutAway();
  let strength = 0;       // 0..1: how big the waves should be
  let shown = 0;          // how big they look; it follows strength
  let blow = 0;           // 0..1: how hard the wind looks
  let waveTime = 0;       // the waves' clock: slower with reduced motion
  let holding = false;
  let heldFrom = 0;       // the clock when the current hold started
  let waiting = false;    // a hold began during the rest: it starts when the rest is over, if still down
  let shortHolds = 0;
  let done = false;
  let rest = 0;           // seconds left of the rest after the leap
  let leap = null;        // seconds into the whale's leap
  let landed = false;

  function finish() {
    done = true;
    rest = REST_SECONDS;
    if (reduceMotion()) {
      spout.start(new THREE.Vector3(0, SEA_Y + 0.3, 0), { calm: true });
    } else {
      leap = 0;
      landed = false;
      splash.start(new THREE.Vector3(0, SEA_Y + 0.05, 0));
    }
    onDone();
  }
  function add(amount) {
    if (done) return;
    strength = Math.min(1, strength + amount);
    if (strength >= FULL) finish();
  }
  function startOver() {          // after the leap, the next blow builds the waves up again: the leap spent the big ones
    done = false;
    strength = Math.min(strength, AFTER_LEAP);
  }
  function startHold() {
    holding = true;
    heldFrom = now();
    if (done) startOver();
    add(NUDGE);
  }
  function poseWhale(calm, dt) {
    if (leap !== null && !calm) {
      const s = leap / LEAP_SECONDS;                   // 0 → 1: out of the sea head first, and back in
      body.position.set(-s, SEA_Y + Math.sin(Math.PI * s), 0);
      body.rotation.z = approach(body.rotation.z, -0.6 + 1.2 * s, dt, 12);   // it tips up out of its riding pose
      return;
    }
    const rides = SEA_Y + 0.7 * Math.max(waveHeight(0, 0, waveTime, shown), 0);   // it rides up the crests and floats in the troughs; after a leap it swims back to them
    body.position.set(approach(body.position.x, 0, dt, 4), rides, 0);
    body.rotation.z = approach(body.rotation.z, calm ? 0 : 0.5 * waveHeight(0.4, 0, waveTime, shown), dt, 4);
  }

  return {
    model,
    kind: 'hold',
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return strength; },
    hold(on) {
      if (!on) waiting = false;
      if (on && !holding) {
        if (rest > 0) waiting = true;    // a quick extra press right after the leap waits; a hold kept down starts once the rest is over
        else startHold();
      } else if (!on && holding) {
        holding = false;
        shortHolds = now() - heldFrom < SHORT_HOLD * 1000 && !done ? shortHolds + 1 : 0;
        if (shortHolds >= HINT_TAPS) {
          shortHolds = 0;
          onHint();
        }
      }
    },
    press() {
      if (rest > 0) return false;
      if (done) startOver();
      add(TAP);
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      if (waiting && rest <= 0) {
        waiting = false;
        startHold();
      }
      if (holding && done && rest <= 0) {   // still held after the rest: the wind starts again, and the waves build up anew
        startOver();
        heldFrom = now();
      }
      if (holding && !done) add(BLOW_RATE * dt);
      else strength = Math.max(0, strength - CALM_RATE * dt);
      const calm = reduceMotion();
      shown = calm ? strength : approach(shown, strength, dt, 3);
      blow = calm ? 0 : approach(blow, holding && !done ? 1 : 0, dt, 6);
      waveTime += dt * (calm ? 0.3 : 1);
      sea.set(waveTime, shown);
      if (leap !== null) {
        leap += dt;
        if (!landed && leap >= LEAP_SECONDS * 0.85) {
          landed = true;
          splash.start(new THREE.Vector3(-0.9, SEA_Y + 0.05, 0));
        }
        if (leap >= LEAP_SECONDS) {
          leap = null;
        }
      }
      poseWhale(calm, dt);
      gusts.set(time, blow);
      splash.update(dt);
      spout.update(dt);
      if (cut.group.visible) {
        cut.jelly.position.y = -0.85 + (calm ? 0 : 0.04 * Math.sin(time * 1.5));
        cut.lure.emissiveIntensity = calm ? 0.9 : 0.6 + 0.3 * Math.sin(time * 3);
        cut.bubbles.update(time, calm);
      }
    },
  };
}
