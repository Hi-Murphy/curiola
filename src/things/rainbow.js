// The Rainbow (spec §9): make rain, then slide the sun behind you, and a rainbow appears in the rain.
// Look inside: white light goes into a raindrop, bends, bounces off the back and comes out split into colours.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften, softenColor } from '../core/soften.js';
import { mat, put, cutBlock, strip, flowDots, approach, castShadows, GROUND, OLA_ON_BLOCK, REST_SECONDS } from './parts.js';

export const RAIN_SECONDS = 12;
export const BEHIND = 0.75;           // the sun counts as behind you from here on the slider
export const SHOW_SECONDS = 1.2;      // the rainbow fades in (and out) this long
export const CALM_SHOW_SECONDS = 0.3;
export const HINT_SECONDS = 4;        // this long played the wrong way, and Ola gives a hint
const DROPS = 40;
const CLOUD_Y = 1.75;
const RAIN_TOP = CLOUD_Y - 0.25;
const BANDS = ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'];

// The sun's path runs to the right of the cloud and above Ola in the first view, so it never covers them or the rainbow.
const SUN_FROM = new THREE.Vector3(3.3, 1.0, -1.2);   // in front of you: far off past the rain, low
const SUN_TO = new THREE.Vector3(0, 2.0, 2.3);        // behind you: high up on your side, facing the middle of the rainbow

/** Where the sun is for a slider value: 0 is in front of you (beyond the rainbow), 1 is behind you (on your side of it). */
export function sunPosition(value, target = new THREE.Vector3()) {
  return target.lerpVectors(SUN_FROM, SUN_TO, value);
}

/** The island rainbow's six bands, see-through until it appears. */
function bands() {
  const g = new THREE.Group();
  g.name = 'RainbowBands';
  BANDS.forEach((color, i) => {
    const band = mat(color, { roughness: 0.6, transparent: true, opacity: 0 });
    g.add(put(new THREE.Mesh(new THREE.TorusGeometry(1.2 - i * 0.12, 0.06, 6, 28, Math.PI), band), 0, 0.06, 0));
  });
  g.visible = false;
  return g;
}

/** A rain cloud over the rainbow; it greys while it rains. */
function cloud() {
  const g = new THREE.Group();
  g.name = 'RainCloud';
  const puff = mat('#eef2f7');
  for (const [x, y, z, r] of [[-0.45, 0, 0, 0.32], [0, 0.12, 0, 0.42], [0.45, 0, 0, 0.34], [0.1, -0.05, 0.22, 0.3]]) {
    g.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), puff), x, y, z));
  }
  g.position.set(0, CLOUD_Y, -0.35);
  return { group: g, puff };
}

/** The sun: a glowing ball with rays, facing the same way as the rainbow. */
function sun() {
  const g = new THREE.Group();
  g.name = 'Sun';
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), mat('#ffd34d', { emissive: '#ffb81c', emissiveIntensity: 0.7 })));
  const ray = mat('#ffe58a', { emissive: '#ffcf4a', emissiveIntensity: 0.5 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = put(new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 4), ray), Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0);
    r.rotation.z = a - Math.PI / 2;      // pointing out
    g.add(r);
  }
  return g;
}

/** Rain: thin drops falling from the cloud to the ground behind the rainbow, again and again. */
function rain(rand) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.14, 0.018), mat('#8fc6f0', { roughness: 0.3 }), DROPS);
  mesh.name = 'Rain';
  mesh.visible = false;
  mesh.frustumCulled = false;
  const drops = Array.from({ length: DROPS }, () => ({ x: -1.1 + rand() * 2.2, z: -0.7 + rand() * 0.65, phase: rand(), speed: 0.9 + rand() * 0.4 }));
  const dummy = new THREE.Object3D();
  return {
    mesh,
    pose(time, pace) {
      drops.forEach((d, i) => {
        const k = (time * d.speed * pace + d.phase) % 1;
        dummy.position.set(d.x, RAIN_TOP * (1 - k), d.z);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The cut-away: a giant raindrop on the block; a white beam goes in, bounces off the back and comes out as six colours. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'RainbowInside';
  const R = 0.6;
  g.add(cutBlock());
  const middle = [-0.25, GROUND + R];   // the drop sits on the grass, left of the middle, so the colours have room on the right
  const at = (dx, dy) => [middle[0] + R * dx, middle[1] + R * dy];
  // the light comes in from the upper right, bounces off the back on the left and comes out on the right, away from Ola
  const enter = at(0.72, 0.55);
  const back = at(-0.78, 0.1);
  const exit = at(0.8, -0.6);
  const Z = -1.0;                     // the drop and its light stand back from the cut face (it is R wide), over the block
  // a drop: round below, pointed on top, see-through
  const profile = [];
  for (let i = 0; i <= 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2);
    profile.push(new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R));
  }
  for (const [x, y] of [[0.85, 0.45], [0.55, 0.95], [0.25, 1.35], [0, 1.65]]) profile.push(new THREE.Vector2(x * R, y * R));
  const drop = put(new THREE.Mesh(new THREE.LatheGeometry(profile, 24), mat('#bfe3ff', { transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.2 })), middle[0], middle[1], Z);
  drop.name = 'Raindrop';
  g.add(drop);
  const white = '#fffbe8';
  const from = [2.1, GROUND + 1.45];
  g.add(strip(from, enter, 0.07, white, Z), strip(enter, back, 0.05, white, Z), strip(back, exit, 0.05, white, Z));
  const fanEnd = (i) => [2.2, exit[1] + 0.62 - i * 0.16];     // a wide fan out past the block's right edge, red on top
  BANDS.forEach((color, i) => {
    const beam = strip(exit, fanEnd(i), 0.08, color, Z + 0.001 * i);
    beam.material.emissive.set(color);                         // coloured light glows, so it shows against the grass
    beam.material.emissiveIntensity = 0.35;
    g.add(beam);
  });
  const light = flowDots(
    [[...from, Z + 0.02], [...enter, Z + 0.02], [...back, Z + 0.02], [...exit, Z + 0.02], [...fanEnd(2.5), Z + 0.02]],
    { count: 4, color: white, size: 0.05, speed: 0.3 },
  );
  light.group.name = 'LightDots';
  g.add(light.group);
  soften(g);
  return {
    group: g,
    light,
    steps: [new THREE.Vector3(1.8, 1.47, Z + 0.05), new THREE.Vector3(0.35, 1.06, Z + 0.05), new THREE.Vector3(0.9, 0.58, Z + 0.05)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time the rainbow comes all the way out (the page awards the sticker the first time)
 * @param onHint called when it rains with the sun in front, or the sun is behind with no rain, for a while
 * @param reduceMotion the sun jumps, the rainbow shows quickly and the rain falls slower, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:rainbow';
  const arc = bands();
  model.add(arc);
  const size = restingSize(model);              // the rainbow alone: the sun and the cloud may reach further
  const sky = cloud();
  const shower = rain(rand);
  const sunBall = sun();
  model.add(sky.group, shower.mesh, sunBall);
  soften(model);
  castShadows(sky.group);
  const light = sky.puff.color.clone();
  const grey = softenColor(new THREE.Color('#b9c4d0'));
  const cut = cutAway();
  let rainLeft = 0;
  let sunTarget = 0;
  let sunAt = 0;
  let show = 0;
  let shown = false;      // the rainbow is all the way out (onDone was called for it)
  let gloom = 0;          // 0 → 1: the cloud greys while it rains
  let wrong = 0;          // seconds of rain with the sun in front, or the sun behind with no rain
  let hinted = false;     // one hint, then wait for the child to do something
  let rest = 0;           // seconds left of the rest after the rainbow came out
  sunPosition(0, sunBall.position);

  return {
    model,
    kind: 'slide',
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    /** Make rain: it rains for RAIN_SECONDS. */
    press() {
      if (rest > 0 && rainLeft <= 0) return false;   // a quick extra tap right after the rainbow: no restart (rain still falling just gets longer)
      rainLeft = RAIN_SECONDS;
      hinted = false;
      wrong = 0;
      return true;
    },
    /** Move the sun: 0 in front of you, 1 behind you. */
    slide(value) {
      sunTarget = Math.min(1, Math.max(0, value));
      hinted = false;
      wrong = 0;
    },
    update(dt, time) {
      const calm = reduceMotion();
      rainLeft = Math.max(0, rainLeft - dt);
      const raining = rainLeft > 0;
      rest = Math.max(0, rest - dt);
      sunAt = calm || Math.abs(sunTarget - sunAt) < 1e-3 ? sunTarget : approach(sunAt, sunTarget, dt, 8);   // approach() never quite arrives
      sunPosition(sunAt, sunBall.position);
      const behind = sunAt >= BEHIND;
      const step = dt / (calm ? CALM_SHOW_SECONDS : SHOW_SECONDS);
      show = raining && behind ? Math.min(1, show + step) : Math.max(0, show - step);
      if (show >= 1 && !shown) {
        shown = true;
        rest = REST_SECONDS;
        hinted = true;       // no hint when the rain stops later; wait for a new press or slide
        onDone();
      }
      if (show <= 0) shown = false;
      for (const band of arc.children) band.material.opacity = show;
      arc.visible = show > 0;
      arc.scale.setScalar(0.85 + 0.15 * show);
      shower.mesh.visible = raining;
      if (raining) shower.pose(time, calm ? 0.4 : 1.2);
      gloom = approach(gloom, raining ? 1 : 0, dt, 3);
      sky.puff.color.lerpColors(light, grey, gloom);
      wrong = (raining && !behind) || (!raining && behind) ? wrong + dt : 0;
      if (wrong >= HINT_SECONDS && !hinted) {
        hinted = true;
        onHint();
      }
      if (cut.group.visible) cut.light.update(time, calm);
    },
  };
}
