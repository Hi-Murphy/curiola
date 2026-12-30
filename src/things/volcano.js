// The Volcano (spec §9): tap Erupt! fast to fill the pressure meter, then it erupts.
// Look inside: the back half of the volcano on a cut block; magma → pipe → lava.
import * as THREE from 'three';
import { thingModel } from '../island/models.js';
import { soften } from '../core/soften.js';

export const PRESS = 0.2;                 // pressure per tap
export const LEAK = 0.12;                 // pressure lost per second: about 7 taps at 2 a second, never at one tap per 2 s
export const ERUPT_SECONDS = 2.2;
export const CALM_ERUPT_SECONDS = 1;
export const ROCKS = 36;
export const CALM_ROCKS = 12;
const CRATER_Y = 1.66;                    // top of the crater in the island model
const GRAVITY = 6;
const FULL = 1 - 1e-9;

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const lavaMat = () => mat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.55 });
const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

/** Lava rocks for the eruption: one instanced mesh, hidden until it blows. */
function lavaRocks() {
  const rocks = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.075, 0),
    mat('#ffffff', { emissive: '#e8692e', emissiveIntensity: 0.3 }),
    ROCKS,
  );
  rocks.name = 'LavaRocks';
  rocks.visible = false;
  rocks.frustumCulled = false;              // they fly well outside the volcano's bounds
  const colors = ['#f08a4b', '#f6c35a', '#f6c35a', '#5b4a44'].map((c) => new THREE.Color(c));
  for (let i = 0; i < ROCKS; i++) rocks.setColorAt(i, colors[i % colors.length]);
  return rocks;
}

/** A band of the cut face between heights a and b, following the volcano's slope. */
function band(a, b, color) {
  const half = (y) => 1.44 - (1.44 - 0.5) * (y / 1.62);
  const shape = new THREE.Shape([
    new THREE.Vector2(-half(a), a), new THREE.Vector2(half(a), a),
    new THREE.Vector2(half(b), b), new THREE.Vector2(-half(b), b),
  ]);
  return put(new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(color)), 0, 0, 0.004);
}

/** The cut-away: the cut face is the z = 0 plane, looking down +z. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'VolcanoInside';
  // soil block under the grass, cut at z = 0
  ['#c9a58e', '#9c6f58', '#b8865f'].forEach((color, i) => {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 2.4), mat(color)), 0, -0.225 - i * 0.45, -1.2));
  });
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 2.4), mat('#9fd486')), 0, 0.04, -1.2));
  // the back half of the volcano
  const half = new THREE.CylinderGeometry(0.5, 1.44, 1.62, 18, 1, false, Math.PI / 2, Math.PI);
  g.add(put(new THREE.Mesh(half, mat('#9c6f58')), 0, 0.81 + 0.08, 0));
  // rock layers on the cut face
  [[0, 0.4, '#a8755d'], [0.4, 0.8, '#c9a58e'], [0.8, 1.2, '#a8755d'], [1.2, 1.62, '#c9a58e']]
    .forEach(([a, b, color]) => { const m = band(a, b, color); m.position.y = 0.08; g.add(m); });
  // magma chamber, pipe, and the lava at the top
  const chamber = put(new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), lavaMat()), 0, -0.85, 0.008);
  chamber.scale.y = 0.45;
  g.add(chamber);
  g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 2.55), lavaMat()), 0, 0.42, 0.01));
  g.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), lavaMat()), 0, 1.72, 0.012));
  // arrows that move up the pipe
  const arrows = [0, 1, 2].map(() => {
    const arrow = put(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), mat('#fff3cf')), 0, 0, 0.03);
    g.add(arrow);
    return arrow;
  });
  soften(g);
  return {
    group: g,
    arrows,
    steps: [new THREE.Vector3(0, -0.85, 0.05), new THREE.Vector3(0, 0.5, 0.05), new THREE.Vector3(0, 1.85, 0.05)],
    olaSpot: new THREE.Vector3(-1.65, 0.08, -0.6),
  };
}

/**
 * @param onDone called at every eruption (the page awards the sticker the first time)
 * @param reduceMotion calmer eruption and still arrows when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = thingModel('volcano');
  const rocks = lavaRocks();
  model.add(rocks);
  const flights = Array.from({ length: ROCKS }, () => ({ velocity: new THREE.Vector3(), spin: 0 }));
  const dummy = new THREE.Object3D();
  const cut = cutAway();
  let pressure = 0;
  let eruption = null;      // { t, seconds, count } while erupting

  function erupt() {
    const calm = reduceMotion();
    eruption = { t: 0, seconds: calm ? CALM_ERUPT_SECONDS : ERUPT_SECONDS, count: calm ? CALM_ROCKS : ROCKS };
    const speed = calm ? 0.6 : 1;
    for (const flight of flights) {
      const angle = rand() * Math.PI * 2;
      const out = (0.4 + rand() * 0.7) * speed;
      flight.velocity.set(Math.cos(angle) * out, (2.6 + rand() * 1.2) * speed, Math.sin(angle) * out);
      flight.spin = rand() * 6;
    }
    rocks.count = eruption.count;
    rocks.visible = true;
    pressure = 0;
    onDone();
  }

  function poseRocks() {
    const { t, seconds, count } = eruption;
    const shrink = 1 - Math.max(0, (t - seconds * 0.7) / (seconds * 0.3));   // rocks shrink away at the end
    for (let i = 0; i < count; i++) {
      const { velocity, spin } = flights[i];
      dummy.position.set(velocity.x * t, Math.max(0.05, CRATER_Y + velocity.y * t - 0.5 * GRAVITY * t * t), velocity.z * t);
      dummy.rotation.set(spin * t, spin * t * 0.7, 0);
      dummy.scale.setScalar(Math.max(shrink, 1e-3));
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
  }

  return {
    model,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    /** Pressure while filling; drains while erupting. */
    get meter() {
      return eruption ? Math.max(0, 1 - eruption.t / eruption.seconds) : pressure;
    },
    press() {
      if (eruption) return false;
      pressure = Math.min(1, pressure + PRESS);
      if (pressure >= FULL) erupt();
      return true;
    },
    update(dt, time) {
      if (cut.group.visible) {
        cut.arrows.forEach((arrow, i) => {
          const k = reduceMotion() ? (i + 0.5) / 3 : (time * 0.6 + i / 3) % 1;
          arrow.position.y = -0.6 + k * 2.1;
        });
      }
      if (!eruption) {
        pressure = Math.max(0, pressure - LEAK * dt);
        return;
      }
      eruption.t += dt;
      if (eruption.t >= eruption.seconds) {
        eruption = null;
        rocks.visible = false;
        return;
      }
      poseRocks();
    },
  };
}
