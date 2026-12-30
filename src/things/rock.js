// The Rock (spec §9): one button takes the rock round the rock cycle: Break, Press, Heat, and round again.
// The button names the next step. Look inside: layers with a fossil, and deep down, heat and squeezing change rock.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften, softenColor } from '../core/soften.js';
import { mat, put, cutBlock, flat, strip, createBurst, pop, castShadows, GROUND, OLA_ON_BLOCK, REST_SECONDS } from './parts.js';

export const STAGES = ['break', 'press', 'heat'];           // in the order of the page's toy stages
export const STEP_SECONDS = { break: 1.2, press: 1.4, heat: 2.2 };
export const CALM_SECONDS = 0.4;                             // with reduced motion a step is a quick swap
const ROCK_Y = 0.42;
const GREY = '#9a9590';
const FIRE_ROCK = '#6b6460';                                 // the dark rock that melted rock cools into
const SAND_TOP = 0.42;
const LAYER_COLORS = ['#a87a58', '#e3c79c', '#b98a64', '#d9b98a'];   // bottom to top
const LAYER_H = 0.08;
const LAYERS_TOP = LAYER_COLORS.length * LAYER_H;
const STONE_HALF = 0.15;
const STONE_UP = 1.5;                                        // where the press stone waits, above the rock
const HOT = new THREE.Color('#ff6a1f');

/** The island rock, a little bigger: one big stone and one small one, sharing a material so it can change colour. */
function boulder() {
  const group = new THREE.Group();
  group.name = 'Boulder';
  const material = mat(GREY);
  const big = put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), material), 0, ROCK_Y, 0);
  big.scale.set(1.2, 0.8, 1);
  group.add(big, put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), material), -0.6, 0.2, 0.35));   // the small stone on the left, away from Ola and clear of the trees
  return { group, material };
}

/** A low pile of sand, where the rock was. */
function sandPile() {
  const geometry = new THREE.SphereGeometry(0.6, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(1, SAND_TOP / 0.6, 1);
  const sand = new THREE.Mesh(geometry, mat('#e8cf9a'));
  sand.name = 'Sand';
  sand.visible = false;
  sand.scale.setScalar(1e-3);
  return sand;
}

/** Rock made of layers: a stack of slabs in sandy colours, which can glow hot. */
function layerRock() {
  const group = new THREE.Group();
  group.name = 'LayerRock';
  const materials = LAYER_COLORS.map((color) => mat(color));
  materials.forEach((material, i) => {
    const slab = put(new THREE.Mesh(new THREE.CylinderGeometry(0.62 - i * 0.04, 0.64 - i * 0.04, LAYER_H, 9), material), 0, LAYER_H * (i + 0.5), 0);
    slab.rotation.y = i * 0.35;
    group.add(slab);
  });
  group.visible = false;
  return {
    group,
    glow(k) {                                                 // 0 cold … 1 glowing hot
      for (const material of materials) {
        material.emissive.copy(HOT);
        material.emissiveIntensity = 0.9 * k;
      }
    },
  };
}

/** Melted rock: a glowing blob that cools dark. */
function meltBlob() {
  const geometry = new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  geometry.scale(1.15, 0.6, 1);
  const material = mat('#ff8a3d', { emissive: '#ff5a1a', emissiveIntensity: 0.9 });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'Melt';
  mesh.visible = false;
  const molten = new THREE.Color('#ff8a3d');
  const cold = softenColor(new THREE.Color(FIRE_ROCK));
  return {
    mesh,
    cool(k) {                                                 // 0 molten … 1 cooled into rock
      material.color.copy(molten).lerp(cold, k);
      material.emissiveIntensity = 0.9 * (1 - k);
    },
  };
}

/** The heavy stone that presses the sand into rock. */
function pressStone() {
  const stone = new THREE.Mesh(new THREE.BoxGeometry(1.4, STONE_HALF * 2, 1.1), mat('#7d7a86'));
  stone.name = 'PressStone';
  stone.visible = false;
  stone.position.y = STONE_UP;
  return stone;
}

// The cut boulder on the block: its middle on the cut face, and its half width and height.
const BOULDER = { x: 0.35, rx: 0.95, ry: 0.62 };
const BANDS = ['#cdb08a', '#a87a58', '#e3c79c', '#b98a64', '#d9b98a'];    // bottom to top

/** A band of the cut boulder's face between heights a and b above the grass, following its round outline. */
function boulderBand(a, b, color) {
  const half = (y) => BOULDER.rx * Math.sqrt(Math.max(0, 1 - (y / BOULDER.ry) ** 2));
  const ys = Array.from({ length: 5 }, (_, i) => a + ((b - a) * i) / 4);
  const right = ys.map((y) => [BOULDER.x + half(y), GROUND + y]);
  const left = ys.map((y) => [BOULDER.x - half(y), GROUND + y]).reverse();
  return flat([...right, ...left], color);
}

/** A shell fossil on the cut face: a cream disc with a spiral on it. */
function fossil(cx, cy) {
  const g = new THREE.Group();
  g.name = 'Fossil';
  const disc = Array.from({ length: 16 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 16;
    return [cx + Math.cos(a) * 0.12, cy + Math.sin(a) * 0.12];
  });
  g.add(flat(disc, '#e9d6ae', 0.006));
  const turns = Array.from({ length: 29 }, (_, i) => {
    const a = 0.6 + (i / 28) * (4 * Math.PI - 0.6);
    const r = 0.008 * a;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  });
  for (let i = 1; i < turns.length; i++) g.add(strip(turns[i - 1], turns[i], 0.02, '#8f6a55', 0.01));
  return g;
}

/** The cut-away: a cut boulder with layers and a fossil, and deep under the grass a zone that heat and squeezing change. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'RockInside';
  g.add(cutBlock());
  const back = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 6, Math.PI, Math.PI, 0, Math.PI / 2), mat('#c4a27c'));
  back.scale.set(BOULDER.rx, BOULDER.ry, 0.8);
  g.add(put(back, BOULDER.x, GROUND, 0));
  const band = BOULDER.ry / BANDS.length;
  BANDS.forEach((color, i) => g.add(boulderBand(i * band, (i + 1) * band, color)));
  g.add(fossil(BOULDER.x + 0.2, GROUND + 0.3));
  // deep down: a glowing zone, squeezed from both sides
  const lens = Array.from({ length: 20 }, (_, i) => {
    const a = (Math.PI * 2 * i) / 20;
    return [0.35 + Math.cos(a) * 0.7, -1.05 + Math.sin(a) * 0.22];
  });
  const change = flat(lens, '#ff9a4d');
  change.name = 'Change';
  change.material.emissive.set('#ff6a1f');
  change.material.emissiveIntensity = 0.5;
  g.add(change);
  for (const side of [-1, 1]) {
    const arrow = put(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 3), mat('#fff3cf')), 0.35 + side * 1.05, -1.05, 0.03);
    arrow.rotation.z = (side * Math.PI) / 2;                  // its tip toward the middle
    g.add(arrow);
  }
  soften(g);
  return {
    group: g,
    glow: change.material,
    steps: [new THREE.Vector3(BOULDER.x - 0.45, GROUND + 0.45, 0.05), new THREE.Vector3(BOULDER.x + 0.2, GROUND + 0.3, 0.05), new THREE.Vector3(0.35, -1.05, 0.05)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time the rock has gone round the cycle (the page awards the sticker the first time)
 * @param reduceMotion each step is a quick swap, with no shaking and no press stone, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:rock';
  const rock = boulder();
  model.add(rock.group);
  const size = restingSize(model);                 // the boulder: the press stone only comes down for a moment
  const sand = sandPile();
  const layers = layerRock();
  const melt = meltBlob();
  const stone = pressStone();
  model.add(sand, layers.group, melt.mesh, stone);
  const pebbles = createBurst({ name: 'Pebbles', count: 18, colors: [GREY, FIRE_ROCK, '#d8c49a'], size: 0.07, rise: 1.2, spread: 0.9, gravity: 4, seconds: 1.1, rand });
  const sparks = createBurst({ name: 'Sparks', count: 22, colors: ['#ffb35c', '#ffd27a', '#ff7a3d'], size: 0.04, rise: 1.6, spread: 0.8, gravity: 2, seconds: 1.4, glow: true, rand });
  model.add(pebbles.mesh, sparks.mesh);
  soften(model);
  castShadows(model);
  const fireRock = softenColor(new THREE.Color(FIRE_ROCK));
  const cut = cutAway();
  let stage = 0;          // the next step: 0 Break, 1 Press, 2 Heat
  let step = null;        // { name, t, calm, seconds } while a step plays
  let rest = 0;           // seconds left of the rest after the cycle came round

  function showRock() {
    rock.material.color.copy(fireRock);               // melted rock cools into a dark rock
    rock.group.visible = true;
  }

  // Each step at k = 0..1 of its time. With reduced motion the pieces swap halfway, with no movement.
  function playBreak(k, calm) {
    const crack = calm ? 0.5 : 0.2;
    if (k < crack) {
      rock.group.position.x = calm ? 0 : Math.sin(k * 90) * 0.03;     // it shakes, then cracks
      return;
    }
    if (rock.group.visible) {
      rock.group.visible = false;
      rock.group.position.x = 0;
      pebbles.start(new THREE.Vector3(0, 0.45, 0), { calm });
      sand.visible = true;
    }
    sand.scale.setScalar(calm ? 1 : Math.max(1e-3, pop((k - crack) / (1 - crack))));
  }

  function swapToLayers() {
    sand.visible = false;
    sand.scale.setScalar(1e-3);
    layers.group.visible = true;
  }

  function playPress(k, calm) {
    if (calm) {
      if (k >= 0.5 && sand.visible) swapToLayers();
      return;
    }
    stone.visible = true;
    if (k < 0.35) {
      stone.position.y = THREE.MathUtils.lerp(STONE_UP, SAND_TOP + STONE_HALF, k / 0.35);
    } else if (k < 0.65) {
      const s = (k - 0.35) / 0.3;                       // the stone squashes the sand down to the height of the layers
      stone.position.y = THREE.MathUtils.lerp(SAND_TOP, LAYERS_TOP, s) + STONE_HALF;
      sand.scale.set(1 + 0.15 * s, THREE.MathUtils.lerp(1, LAYERS_TOP / SAND_TOP, s), 1 + 0.15 * s);
    } else {
      if (sand.visible) swapToLayers();
      stone.position.y = THREE.MathUtils.lerp(LAYERS_TOP + STONE_HALF, STONE_UP, (k - 0.65) / 0.35);
    }
  }

  function playHeat(k, calm) {
    if (calm) {
      if (k >= 0.5 && layers.group.visible) {
        layers.group.visible = false;
        showRock();
      }
      return;
    }
    const glowEnd = 0.3;
    const coolEnd = 0.85;
    if (k < glowEnd) {
      layers.glow(k / glowEnd);
      return;
    }
    if (k < coolEnd) {
      if (layers.group.visible) {
        layers.group.visible = false;
        layers.glow(0);
        melt.mesh.visible = true;
      }
      melt.cool((k - glowEnd) / (coolEnd - glowEnd));
      return;
    }
    layers.group.visible = false;
    layers.glow(0);
    melt.mesh.visible = false;
    if (!rock.group.visible) showRock();
    rock.group.scale.setScalar(Math.max(1e-3, pop((k - coolEnd) / (1 - coolEnd))));
  }

  const PLAY = { break: playBreak, press: playPress, heat: playHeat };

  function endStep() {
    const { name, calm } = step;
    step = null;
    stone.visible = false;
    stone.position.y = STONE_UP;
    if (name !== 'heat') {
      stage += 1;
      return;
    }
    rock.group.scale.setScalar(1);
    stage = 0;
    rest = REST_SECONDS;
    sparks.start(new THREE.Vector3(0, 0.6, 0), { calm });
    onDone();
  }

  return {
    model,
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    /** Which step the button names: 0 Break, 1 Press, 2 Heat. It moves on when a step has finished. */
    get stage() { return stage; },
    /** Play the next step. False while a step is playing, and in the short rest after the cycle came round. */
    press() {
      if (step || rest > 0) return false;
      const name = STAGES[stage];
      const calm = reduceMotion();                    // read once: a step that starts one way must finish that way
      step = { name, t: 0, calm, seconds: calm ? CALM_SECONDS : STEP_SECONDS[name] };
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      if (step) {
        step.t = Math.min(step.seconds, step.t + dt);
        PLAY[step.name](step.t / step.seconds, step.calm);
        if (step.t >= step.seconds) endStep();
      }
      pebbles.update(dt);
      sparks.update(dt);
      if (cut.group.visible) cut.glow.emissiveIntensity = reduceMotion() ? 0.5 : 0.45 + 0.2 * Math.sin(time * 3);
    },
  };
}
