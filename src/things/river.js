// The River (spec §9): Tilt! tips the land, a notch for each press. Water runs downhill from the spring to the sea,
// faster when the land is steeper, and once it reaches the sea it carves a valley.
// Look inside: the land along the river, from the spring on the hill down to the sea.
import * as THREE from 'three';
import { soften } from '../core/soften.js';
import { mat, put, cutBlock, strip, flowDots, createBurst, approach, castShadows, GROUND, REST_SECONDS } from './parts.js';

export const TILTS = 3;                              // Tilt! presses from flat land to the steepest
export const MAX_TILT = THREE.MathUtils.degToRad(12);
export const FLOW_RATE = 1.2;                        // share of the river the water runs per second, at the steepest
export const CARVE_RATE = 0.3;                       // share of the valley carved per second at the steepest (about 3.3 s)
export const RIBBON = 30;                            // pieces of the water ribbon, from the spring to the sea
const LAND_W = 2.2;                                  // along x: the spring at +x, the sea past −x
const LAND_D = 1.3;
const TOP = 0.2;                                     // the land's top above the ground
const DEPTH = 0.16;                                  // the valley's depth once it is carved
const HALF_W = 0.26;                                 // half the valley's width
const SPRING_X = 0.85;
const POOL_R = 0.16;                                 // the spring pool's radius
const SEA_W = 0.45;
const SEA_H = 0.05;                                  // the sea's top: below the carved river's mouth, so the river runs down into it
const WATER_UP = 0.04;                               // the water sits above the valley floor, by more than the grid's triangles stray from it
const FULL = 1 - 1e-9;

/** Where the river runs across the land (its z for an x), winding a little. Land coordinates. */
export const riverZ = (x) => 0.2 * Math.sin(2.4 * x + 0.6);

/** How deep the valley is at a point, as a share of its full depth: 1 on the river, 0 at its edges and above the spring. */
function valley(x, z) {
  const d = Math.abs(z - riverZ(x));
  const across = d < HALF_W ? 0.5 * (1 + Math.cos((Math.PI * d) / HALF_W)) : 0;
  const along = Math.min(1, Math.max(0, (SPRING_X - POOL_R - x) / 0.3));   // the valley starts below the spring pool, not under it
  return across * along;
}

/** The land: a block of soil with grass on top. Its top is a grid, and the points along the river sink to carve the valley. */
function land() {
  const geometry = new THREE.BoxGeometry(LAND_W, TOP, LAND_D, 24, 1, 14);
  geometry.translate(0, TOP / 2, 0);
  const soil = mat('#b8865f');
  const mesh = new THREE.Mesh(geometry, [soil, soil, mat('#9fd486'), soil, soil, soil]);   // box faces: +x, −x, top, bottom, +z, −z
  mesh.name = 'Land';
  const position = geometry.attributes.position;
  const tops = [];                                   // the points on top, and the top edges of the sides
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) > TOP - 1e-6) tops.push(i);
  }
  return {
    mesh,
    carve(k) {
      for (const i of tops) position.setY(i, TOP - DEPTH * k * valley(position.getX(i), position.getZ(i)));
      position.needsUpdate = true;
      geometry.computeBoundingSphere();
    },
  };
}

/**
 * The soil under the tipped land: a wedge from the low edge, by the sea, to under the raised end, so the land never
 * floats. A unit right triangle stretched each frame to the tilt (hidden while the land is flat).
 */
function wedge() {
  const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1, 0), new THREE.Vector2(1, 1)]);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: LAND_D, bevelEnabled: false });
  geometry.translate(0, 0, -LAND_D / 2);
  const mesh = new THREE.Mesh(geometry, mat('#b8865f'));   // the land's soil sides
  mesh.name = 'Wedge';
  const soil = {
    mesh,
    set(angle) {
      mesh.visible = angle > 1e-4;
      // its slope is the land's bottom, from the pivot to the raised end, a hair lower so it never shows through;
      // flat land: flattened too, so it adds nothing to the toy's size
      mesh.scale.set(LAND_W * Math.cos(angle), Math.max(1e-6, 0.995 * LAND_W * Math.sin(angle)), 1);
    },
  };
  soil.set(0);
  return soil;
}

/** The water: a ribbon on the valley floor from the spring down to the sea, shown as far as the water has run. */
function water() {
  const xs = Array.from({ length: RIBBON + 1 }, (_, i) => SPRING_X - ((SPRING_X + LAND_W / 2) * i) / RIBBON);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(xs.length * 2 * 3), 3));
  const index = [];
  for (let i = 0; i < RIBBON; i++) {
    const a = i * 2;
    index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);  // facing up
  }
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, mat('#7ec8f0', { roughness: 0.3 }));
  mesh.name = 'Water';
  const position = geometry.attributes.position;
  const ribbon = {
    mesh,
    /** The water has run `front` of the way (0 at the spring, 1 at the sea), in a valley carved `k`. */
    set(front, k) {
      xs.forEach((x, i) => {
        const z = riverZ(x);
        const y = TOP - DEPTH * k * valley(x, z) + WATER_UP;
        position.setXYZ(i * 2, x, y, z - 0.12);
        position.setXYZ(i * 2 + 1, x, y, z + 0.12);
      });
      position.needsUpdate = true;
      geometry.computeBoundingSphere();
      geometry.setDrawRange(0, Math.round(front * RIBBON) * 6);
    },
  };
  ribbon.set(0, 0);
  return ribbon;
}

/** The spring: a little pool among stones at the top of the land. */
function spring() {
  const g = new THREE.Group();
  g.name = 'Spring';
  const z = riverZ(SPRING_X);
  const rim = WATER_UP + 0.01;                       // the pool's top is level with the water that runs from it
  const pool = put(new THREE.Mesh(new THREE.CylinderGeometry(POOL_R, POOL_R, rim, 16), mat('#7ec8f0', { roughness: 0.3 })), SPRING_X, TOP + WATER_UP - rim / 2, z);
  g.add(pool);
  const stone = mat('#a7a29c');
  for (const [dx, dz] of [[0.18, -0.08], [0.1, 0.16], [0.2, 0.08]]) {
    g.add(put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), stone), SPRING_X + dx, TOP + 0.04, z + dz));
  }
  return g;
}

/** The island's little wooden bridge, turned to cross the river (it spans along z). */
function bridge() {
  const g = new THREE.Group();
  g.name = 'Bridge';
  const wood = mat('#b08158');
  const rail = mat('#8a5a3b');
  for (let i = 0; i < 8; i++) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.12), wood), 0, 0.1 + 0.08 * Math.sin((Math.PI * i) / 7), -0.49 + i * 0.14));
  }
  for (const x of [-0.2, 0.2]) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.1), rail), x, 0.34, 0));
    for (const z of [-0.5, 0.5]) g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6), rail), x, 0.17, z));
  }
  g.scale.setScalar(0.8);
  return g;
}

// The land along the river on the cut face, [x, height above the grass]: low by the sea, up to the hill with the spring.
const SHORE_X = -0.65;
const HILL = [[SHORE_X, 0], [-0.2, 0.06], [0.3, 0.2], [0.8, 0.45], [1.25, 0.78], [1.6, 0.95], [1.85, 0.9], [2.1, 0.8]];
// The river on the cut face, just under the hill's top, from the spring down to the sea.
const RIVER_LINE = [[1.55, 0.9], [1.25, 0.74], [0.8, 0.41], [0.3, 0.16], [-0.2, 0.02], [SHORE_X, -0.03]];

/** The cut-away: the land cut along the river; the hill with the spring on the right, the sea and a beach on the left. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'RiverInside';
  g.add(cutBlock());
  const outline = [...HILL, [2.1, 0]].map(([x, h]) => new THREE.Vector2(x, GROUND + h));
  const hill = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(outline), { depth: 2.4, bevelEnabled: false }), [mat('#c9a58e'), mat('#9fd486')]);   // soil on the cut, grass on top
  hill.name = 'Hill';
  hill.position.z = -2.4;                            // its front is the cut face, at z = 0
  g.add(hill);
  const end = put(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.8, 2.4), mat('#c9a58e')), 2.11, GROUND + 0.4, -1.2);   // the hill's far end is soil too: extruded sides are all grass
  end.name = 'HillEnd';
  g.add(end);
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 2.4), mat('#7ccbe2', { roughness: 0.3 })), -1.025, GROUND + 0.025, -1.2));   // the sea
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 2.4), mat('#f1dcae')), -1.75, GROUND + 0.015, -1.2));                          // a beach for Ola
  for (let i = 1; i < RIVER_LINE.length; i++) {
    const [a, b] = [RIVER_LINE[i - 1], RIVER_LINE[i]];
    g.add(strip([a[0], GROUND + a[1]], [b[0], GROUND + b[1]], 0.07, '#6fb8e8'));
  }
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12), mat('#7ec8f0')), 1.6, GROUND + 0.91, -0.12));    // the spring on the hilltop, sunk into the slope
  const flow = flowDots(RIVER_LINE.map(([x, h]) => [x, GROUND + h, 0.02]), { count: 6, color: '#e6f6ff', size: 0.035, speed: 0.35 });
  flow.group.name = 'WaterDots';
  g.add(flow.group);
  soften(g);
  return {
    group: g,
    flow,
    steps: [new THREE.Vector3(1.6, GROUND + 1.15, 0.05), new THREE.Vector3(0.55, GROUND + 0.5, 0.05), new THREE.Vector3(-1.0, GROUND + 0.15, 0.05)],
    olaSpot: new THREE.Vector3(-1.75, GROUND + 0.03, -0.6),     // on the beach, past the sea
  };
}

/**
 * @param onDone called each time the valley is carved all the way (the page awards the sticker the first time)
 * @param reduceMotion the land tips at once, the water is there at once and its dots stay still, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:river';
  const body = new THREE.Group();                    // moved right a little, so the land and the sea sit in the middle
  body.position.x = SEA_W / 2;
  model.add(body);
  const tilt = new THREE.Group();                    // turns about the land's low edge, by the sea, so the spring end rises
  tilt.name = 'Tilt';
  tilt.position.x = -LAND_W / 2;
  body.add(tilt);
  const onLand = new THREE.Group();                  // land coordinates: the land's middle at x = 0
  onLand.position.x = LAND_W / 2;
  tilt.add(onLand);
  const ground = land();
  const soil = wedge();
  soil.mesh.position.x = -LAND_W / 2;                // under the tilt's pivot, not tipped itself
  body.add(soil.mesh);
  const river = water();
  const dots = flowDots([0.38, 0.1, -0.2, -0.5, -0.8, -1.0].map((x) => [x, TOP + WATER_UP + 0.01, riverZ(x)]), { count: 6, color: '#e6f6ff', size: 0.028, speed: 0.5 });
  dots.group.name = 'FlowDots';
  dots.group.visible = false;
  onLand.add(ground.mesh, river.mesh, dots.group, spring(), put(bridge(), 0, TOP - 0.06, riverZ(0)));
  const sea = put(new THREE.Mesh(new THREE.BoxGeometry(SEA_W, SEA_H, LAND_D), mat('#7ccbe2', { roughness: 0.3 })), -LAND_W / 2 - SEA_W / 2, SEA_H / 2, 0);
  sea.name = 'Sea';
  const splash = createBurst({ name: 'Splash', count: 20, colors: ['#ffffff', '#bfe6ff', '#7ec8f0'], size: 0.035, rise: 1.2, spread: 0.5, gravity: 4, seconds: 1, rand });
  body.add(sea, splash.mesh);
  soften(model);
  castShadows(model);
  const cut = cutAway();
  const SPLASH_AT = new THREE.Vector3(-LAND_W / 2 - SEA_W / 2, SEA_H + 0.02, riverZ(-LAND_W / 2));
  let notch = 0;          // Tilt! presses so far, up to TILTS
  let angle = 0;          // how far the land is tipped now; it eases toward the notch
  let front = 0;          // 0..1: how far the water has run from the spring toward the sea
  let carve = 0;          // 0..1: how deep the valley is
  let carved = -1;        // the depth the land's grid shows
  let shownFront = -1;    // how far the water ribbon shows
  let flowTime = 0;       // the water dots' clock: faster when steeper
  let done = false;
  let rest = 0;           // seconds left of the rest after the valley was carved

  function finish() {
    done = true;
    rest = REST_SECONDS;
    splash.start(SPLASH_AT, { calm: reduceMotion() });
    onDone();
  }
  function startOver() {                             // after a carved valley, the next Tilt! starts on flat land
    done = false;
    notch = 0;
    front = 0;
    carve = 0;
    angle = 0;                                       // flat land, so the valley does not snap flat while the land is still tipped
  }

  return {
    model,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return carve; },
    /** Tilt! False when the land is as steep as it goes, and in the short rest after the valley is carved. */
    press() {
      if (rest > 0) return false;
      if (done) startOver();
      if (notch >= TILTS) return false;
      notch += 1;
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      const calm = reduceMotion();
      const target = (notch / TILTS) * MAX_TILT;
      angle = calm ? target : approach(angle, target, dt, 4);
      tilt.rotation.z = angle;
      soil.set(angle);
      const steep = angle / MAX_TILT;                // 0 flat … 1 the steepest
      if (steep > 0.01) front = calm ? 1 : Math.min(1, front + FLOW_RATE * steep * dt);
      if (front >= 1 && !done && steep > 0.01) {
        carve = Math.min(1, carve + CARVE_RATE * steep * dt);
        if (carve >= FULL) {
          carve = 1;
          finish();
        }
      }
      if (carve !== carved) ground.carve(carve);
      if (carve !== carved || front !== shownFront) river.set(front, carve);   // the ribbon is only rebuilt when it changed
      carved = carve;
      shownFront = front;
      flowTime += dt * steep;
      dots.group.visible = front >= 1;
      dots.group.position.y = -DEPTH * carve;        // the dots ride on the water as the valley deepens
      dots.update(flowTime, calm);
      splash.update(dt);
      if (cut.group.visible) cut.flow.update(time, calm);
    },
  };
}
