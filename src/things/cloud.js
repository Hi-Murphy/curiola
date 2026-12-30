// The Cloud (spec §9): Puff! sends warm vapour up from the pond; the cloud grows bigger and greyer, and when
// it is heavy, it rains. Look inside: vapour rises, turns into tiny droplets, and droplets join into raindrops.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften, softenColor } from '../core/soften.js';
import { mat, put, cutBlock, flat, flowDots, createBurst, createRain, approach, castShadows, GROUND, OLA_ON_BLOCK } from './parts.js';

export const STEPS = 6;                   // puffs of vapour until the cloud is heavy with rain
export const RAIN_SECONDS = 3;
export const RAIN_DELAY = 0.9;            // the last puff's vapour reaches the cloud, then it rains
export const CALM_RAIN_DELAY = 0.2;
const CLOUD_Y = 1.75;
const SMALL = 0.65;                       // the cloud's size before any puff, as a share of its full size
const SINK = 0.25;                        // a heavy cloud hangs a little lower
const RAINED_OUT = 0.3;                   // after the rain the cloud is light and small again: this much grown
const POND_R = 0.52;
const PUFF_SIZE = 1.4;
const PUFFS = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3], [-0.12, 0.05, 0.25, 0.28]]
  .map((puff) => puff.map((v) => v * PUFF_SIZE));   // [x, y, z, r] around the cloud's middle
const CLOUD_BOTTOM = 0.38 * PUFF_SIZE;    // how far the full-size cloud reaches below its middle
const DROPLETS = 40;
// The cut cloud on the block: its middle (x, y), and its puffs [x, y, r] from there.
const CUT_CLOUD = [0.7, 1.85];
const CUT_PUFFS = [[0, 0, 0.65], [0.72, -0.1, 0.5], [-0.7, -0.13, 0.47], [0.26, 0.36, 0.47]];
const CUT_POND = [1.65, -0.45];             // [x, z] on the block, right of the cloud

/** The cut-away: half a cloud above the block, its cut face full of droplets; vapour rising from a pond; raindrops falling. */
function cutAway(rand) {
  const g = new THREE.Group();
  g.name = 'CloudInside';
  g.add(cutBlock());
  const [cx, cy] = CUT_CLOUD;
  const puff = mat('#ffffff', { roughness: 1 });
  for (const [x, y, r] of CUT_PUFFS) {
    g.add(put(new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8, Math.PI, Math.PI), puff), cx + x, cy + y, 0));   // the back half of each puff
    const rim = Array.from({ length: 20 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 20;
      return [cx + x + Math.cos(a) * r, cy + y + Math.sin(a) * r];
    });
    g.add(flat(rim, '#eef3f9'));
  }
  const droplets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 6, 4), mat('#9fd3f5'), DROPLETS);
  droplets.name = 'Droplets';
  const dummy = new THREE.Object3D();
  for (let i = 0; i < DROPLETS; i++) {
    const [x, y, r] = CUT_PUFFS[i % CUT_PUFFS.length];
    const a = (Math.PI * 2 * i) / DROPLETS + rand();
    const d = Math.sqrt((i % 7 + rand()) / 8) * r * 0.85;   // spread over each round face
    dummy.position.set(cx + x + Math.cos(a) * d, cy + y + Math.sin(a) * d, 0.02);
    dummy.updateMatrix();
    droplets.setMatrixAt(i, dummy.matrix);
  }
  g.add(droplets);
  const [px, pz] = CUT_POND;
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.02, 20), mat('#7ccbe2', { roughness: 0.3 })), px, GROUND + 0.01, pz));   // the pond
  const vapour = flowDots([[px, GROUND + 0.05, pz + 0.2], [px + 0.1, 0.75, -0.1], [cx + 0.85, cy - 0.45, 0.02]], { count: 4, color: '#ffffff', size: 0.045, speed: 0.35 });   // up into the cloud's right puff
  vapour.group.name = 'VapourDots';
  const drops = [-0.3, 0.25].map((x) => {           // from the cloud's bottom down to the ground
    const flow = flowDots([[cx + x, cy - 0.5, 0.03], [cx + x - 0.05, GROUND + 0.05, 0.03]], { count: 3, color: '#6fb8e8', size: 0.055, speed: 0.6 });
    flow.group.name = 'RainDots';
    return flow;
  });
  const flows = [vapour, ...drops];
  for (const flow of flows) g.add(flow.group);
  soften(g);
  return {
    group: g,
    flows,
    // each label stands on its part: the vapour low on its way up, the cloud's top puffs, the rain under the cloud
    steps: [new THREE.Vector3(px + 0.15, 0.5, 0.05), new THREE.Vector3(cx + 0.1, cy + 0.5, 0.05), new THREE.Vector3(cx - 0.05, 0.4, 0.05)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time it rains (the page awards the sticker the first time)
 * @param reduceMotion the cloud jumps to its size, keeps still, and the rain comes sooner and falls slower, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:cloud';
  const puff = mat('#ffffff', { roughness: 1 });
  const cloud = new THREE.Group();
  cloud.name = 'Cloud';
  for (const [x, y, z, r] of PUFFS) cloud.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), puff), x, y, z));
  cloud.position.y = CLOUD_Y;
  const pond = put(new THREE.Mesh(new THREE.CylinderGeometry(POND_R, POND_R, 0.02, 24), mat('#7ccbe2', { roughness: 0.3 })), 0, 0.01, 0);
  pond.name = 'Pond';
  const sun = put(new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), mat('#ffd34d', { emissive: '#ffb81c', emissiveIntensity: 0.7 })), -1.0, 2.05, 0.5);   // low, on the left: the stage can show the cloud big
  sun.name = 'Sun';
  model.add(cloud, pond, sun);
  const size = restingSize(model);                    // the cloud at its biggest: it starts small
  const vapour = createBurst({ name: 'Vapour', count: 8, colors: ['#ffffff', '#eef6ff'], size: 0.06, rise: 2.2, spread: 0.25, gravity: 0, seconds: 1.4, rand });
  const splash = createBurst({ name: 'Splash', count: 14, colors: ['#ffffff', '#bfe6ff'], size: 0.035, rise: 0.8, spread: 0.6, gravity: 3, seconds: 0.9, rand });
  const rain = createRain({ count: 36, area: [-0.65, 0.65, -0.42, 0.42], top: CLOUD_Y - SINK - CLOUD_BOTTOM + 0.15, rand });   // from just inside the heavy cloud's bottom
  model.add(vapour.mesh, splash.mesh, rain.mesh);
  soften(model);
  castShadows(model);
  const white = puff.color.clone();
  const grey = softenColor(new THREE.Color('#8d97a6'));
  const POND_TOP = new THREE.Vector3(0, 0.05, 0);
  const cut = cutAway(rand);
  let puffs = 0;          // puffs given, up to STEPS
  let level = 0;          // how grown the cloud should be: 0 small and white … 1 big, grey and low
  let shown = 0;          // how grown it looks; it follows level
  let rainIn = null;      // seconds until the rain starts, after the last puff
  let raining = 0;        // seconds of rain left
  let rainTime = 0;
  let done = false;

  function startRain(calm) {
    rainIn = null;
    raining = RAIN_SECONDS;
    rainTime = 0;
    rain.mesh.visible = true;
    done = true;
    splash.start(POND_TOP, { calm });
    onDone();
  }
  function startOver() {                              // after the rain, the next puff starts a new cloud
    done = false;
    puffs = 0;
    level = 0;
  }
  function pose(time, calm) {
    cloud.scale.setScalar(SMALL + (1 - SMALL) * shown);
    cloud.position.set(calm ? 0 : 0.05 * Math.sin(time * 0.6), CLOUD_Y - SINK * shown, 0);
    puff.color.copy(white).lerp(grey, shown ** 1.5);
  }
  pose(0, true);                                      // start small and white

  return {
    model,
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return done && raining === 0 ? 0 : puffs / STEPS; },   // full while it rains, empty after it
    /** Puff! False while the cloud is about to rain or raining (its done moment). */
    press() {
      if (rainIn !== null || raining > 0) return false;
      if (done) startOver();
      if (puffs >= STEPS) return false;
      const calm = reduceMotion();
      puffs += 1;
      level = puffs / STEPS;
      vapour.start(POND_TOP, { calm });
      if (puffs === STEPS) rainIn = calm ? CALM_RAIN_DELAY : RAIN_DELAY;
      return true;
    },
    update(dt, time) {
      const calm = reduceMotion();
      if (rainIn !== null) {
        rainIn -= dt;
        if (rainIn <= 0) startRain(calm);
      }
      if (raining > 0) {
        raining = Math.max(0, raining - dt);
        rainTime += dt;
        rain.pose(rainTime, calm ? 0.5 : 1);
        const left = raining / RAIN_SECONDS;          // 1 → 0 as it rains
        level = RAINED_OUT + (1 - RAINED_OUT) * left;
        const fill = 1 + 0.35 * (1 - left);           // the rain fills the pond
        pond.scale.set(fill, 1, fill);
        if (raining === 0) {
          rain.mesh.visible = false;
          level = 0;                                  // after the rain the cloud drifts back to small and white
        }
      } else {
        const fill = approach(pond.scale.x, 1, dt, 1.5);   // the pond drains back slowly
        pond.scale.set(fill, 1, fill);
      }
      shown = calm ? level : approach(shown, level, dt, 3);
      pose(time, calm);
      vapour.update(dt);
      splash.update(dt);
      if (cut.group.visible) cut.flows.forEach((flow) => flow.update(time, calm));
    },
  };
}
