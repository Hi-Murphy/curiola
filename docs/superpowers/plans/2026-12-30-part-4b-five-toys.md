# Part 4b: Five More Toys Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Mountain, Tree, Mushroom, Crystal and Rainbow their own toy and cut-away (spec §9), on the thing page that Part 4a built, so each one can be played, finished for a sticker, and opened up with three numbered steps.

**Architecture:** Each thing gets a lazy module in `src/things/<slug>.js` with the same `createThing()` contract as the Volcano. A small shared kit (`src/things/parts.js`) holds the pieces every toy needs: materials, the cut block, flat shapes for the cut face, bursts for the done moment, and dots that flow along a path. Three toys need more than one tap button, so the contract grows a `kind`: `hold` (Mountain: hold Push!), `two` (Tree: Sun and Water buttons) and `slide` (Rainbow: a sun slider). The stage buttons, scene and page controller pass these through; the words stay in the page HTML. A toy can also ask Ola for a hint when it is being played the wrong way.

**Tech Stack:** Three.js 0.188 (vanilla), Vite 8, Vitest (+ jsdom where noted), Playwright.

---

## Scope

| Plan | What |
|---|---|
| 4a (merged, PR #9) | Thing page template, zoom, Look inside, quiz, stickers, the Volcano |
| **4b (this plan)** | Toy kinds (hold, two buttons, slider) and hints; toys and cut-aways for **Mountain, Tree, Mushroom, Crystal, Rainbow** |
| 4c | Toys and cut-aways for Rock, River, Cloud, Ocean; fallback pictures |

## The five toys

Each toy works with one finger or the keyboard, takes under 20 s, has a clear done moment (a burst plus the sticker) and is calmer with reduced motion. Each finished toy can be played again: the next press starts it over.

| Thing | Play | Done moment | Reduced motion | Look inside (steps 1 · 2 · 3) |
|---|---|---|---|---|
| Mountain | **Hold Push!** (pointer or Space/Enter held): two plates of land slide in and the mountain rises from a quarter of its height (full in about 3 s). A click with no hold, such as a screen reader's press, gives a small push. Three short holds in a row: Ola says "Hold Push! down to squeeze the land! 💪" | Snow cap appears at the top; snowflakes fall | Mountain follows the push at once; fewer flakes | Folded rock layers under a cut mountain, arrows pushing in from both sides: Plates · Squeeze · Fold up |
| Tree | **☀️ Sun** and **💧 Water** buttons. Each pair grows it one season: seedling → spring (blossoms) → summer → autumn (orange, leaves fall) → a big apple tree. If one gift gets 2 ahead of the other, Ola says "Trees need sun and water! ☀️💧" | Apples and a green sparkle | Size and colour jump; fewer pieces | Cut tree on the block: roots on the cut face with water dots running up into the leaves, and a trunk slice with rings: Roots · Trunk · Leaves |
| Mushroom | **💨 Puff!**: the cap squashes, spores puff out, and a baby mushroom pops up a moment later. Five babies pop up around it, never where Ola stands | A big spore cloud | Babies pop sooner, at full size; no squash | Half mushroom on the block, a white web of threads under the ground with glowing dots, two babies where threads reach the grass: Spores · Threads · Pop up |
| Crystal | **💧 Add water**: a drop falls into the dish and the crystal grows one step. From the second drop on, a new point joins. 6 drops | The crystal flares and sparkles | It grows at once; no falling drop | A small crystal under a magnifying glass, and a lattice of balls with one more ball flying in to join: Tiny pieces · Line up · Faces grow |
| Rainbow | **🌧️ Make rain** (rain for 12 s) and a **☀️ Sun slider** (In front ⇄ Behind you). With rain falling and the sun behind you, the rainbow fades in. After 4 s of rain with the sun in front, or the sun behind with no rain, Ola says "Make rain, then move the sun behind you! ☀️" | The rainbow (it fades again when the rain stops) | The sun jumps; the rainbow shows in 0.3 s; slower rain | A giant raindrop: a white beam goes in, bounces and comes out as six colours: White light · Into a drop · Out again |

## Design choices

- **Words stay in the HTML.** The new toy texts are `data-*` attributes on `.facts`: `data-toy-second-label`, `data-toy-second-icon`, `data-toy-slider-label`, `data-toy-slider-from`, `data-toy-slider-to` and `data-toy-hint`. Content JSON gains optional `toy.second`, `toy.slider` and `toy.hint`.
- **The module says how it is played.** `createThing()` may return `kind: 'tap' | 'hold' | 'two' | 'slide'` (default `tap`), plus `hold(on)` for `hold` and `slide(value)` for `slide`. `press(which)` gets `'main'` or `'second'`. A unit test checks each module against its content: `two` needs `toy.second`, `slide` needs `toy.slider`, and every kind except `tap` needs a hint.
- **A slider, not a drag, for the sun.** Dragging the stage spins it, so dragging the sun in 3D would fight the turntable. A range input works with one finger and with the arrow keys, and screen readers name it.
- **A toy that starts small says its full size.** The scene fits a thing to the stage by measuring its model. A growing toy (the Tree, the Crystal), or one that adds pieces later (the Mushroom's babies, the Rainbow's sun and cloud), returns `size` (measured with `restingSize()` before it shrinks or adds pieces), so the stage scale does not jump.
- **Hints are rare.** The module decides when a hint is due; the page shows `data-toy-hint` at most once every 8 s, only in play mode, and only for the thing on the page.
- **Plinth decor.** The plinth has trees at about 60°, 115°, 160° and 210°, and bushes at 255° and 285°, all at radius 2.15 (stage units, angle measured from +x toward +z). Ola stands near 11°. Toy pieces stay clear of all of these (the Mountain's plates, the Mushroom's babies); Task 10 checks this by eye.

## File map

| File | Change |
|---|---|
| `src/core/soften.js` | `softenColor()` (the same palette pass for one colour) |
| `src/island/models.js` | `restingSize()` (moved from the thing scene, now also returns `bottom`) |
| `src/things/parts.js` | **new.** `mat`, `put`, `GROUND`, `OLA_ON_BLOCK`, `cutBlock`, `flat`, `strip`, `createBurst`, `flowDots`, `pop`, `approach`, `castShadows` |
| `src/things/volcano.js` | uses the kit (no change in behaviour) |
| `src/scenes/thing.js` | `fitModel(model, size)`; `toyKind`, `press(which)`, `hold`, `slide`, `onToyHint` |
| `src/content/schemas/thing.schema.json` | `toy.second`, `toy.slider`, `toy.hint` |
| `content/things/mountain.json`, `tree.json`, `rainbow.json` | the new toy texts |
| `src/pages/views/thing.js` | the new `data-*` attributes |
| `src/ui/thing-controls.js` | second button, hold button, sun slider |
| `src/styles/base.css` | second button, hold, slider |
| `src/app/thing-page.js` | passes kinds through; `hold`, `slide`, `toyHint` |
| `src/main.js` | wiring |
| `src/things/index.js` | five more modules; `THING_SLUGS` |
| `src/things/mountain.js`, `tree.js`, `mushroom.js`, `crystal.js`, `rainbow.js` | **new.** the toys |
| Tests | `parts` (new), `thing-scene`, `content`, `render`, `thing-controls`, `thing-page`, `things` (new), one per toy (new), `volcano`; e2e `thing.spec.js` |
| Docs | README, spec §9 |

## Global constraints (every task)

- Branch `task/thing-toys-b`. Commit at the end of each task with the message given, plus your own `Co-Authored-By:` line.
- Match the surrounding style: small named functions, short comments that say *why*, semicolons, 2-space indent, single quotes.
- Never write "she" or "he" for Ola in code, comments or text. Use "Ola".
- Run `npm test` before each commit (all must pass). Tasks that change pages or the browser flow also run `npm run test:e2e`.
- Thing modules stay lazy (only `src/things/index.js` imports them, with `import()`). The first-load JS budget is 300 KB gzipped (`npm run build && node scripts/check-budget.js`).
- Model space: a thing stands at the origin with the ground at y = 0. The scene scales it to fit, so plan sizes in model units. A cut-away faces +z, with the cut face on the z = 0 plane, and stands on `cutBlock()` (grass top at `GROUND` = 0.08).

---

### Task 1: The toy kit

**Files:**
- Modify: `src/core/soften.js`
- Modify: `src/island/models.js`
- Modify: `src/scenes/thing.js`
- Create: `src/things/parts.js`
- Modify: `src/things/volcano.js`
- Test: `tests/unit/parts.test.js` (new), `tests/unit/thing-scene.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/parts.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { cutBlock, flat, strip, createBurst, flowDots, pop, approach, castShadows, GROUND, OLA_ON_BLOCK } from '../../src/things/parts.js';
import { softenColor } from '../../src/core/soften.js';

const box = (object) => new THREE.Box3().setFromObject(object);
const instanceY = (mesh, i) => {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixPosition(m).y;
};

describe('toy parts', () => {
  it('cutBlock is grass over soil, cut at z = 0, with Ola’s spot on top behind the cut', () => {
    const b = box(cutBlock());
    expect(b.max.y).toBeCloseTo(GROUND);
    expect(b.min.y).toBeCloseTo(-1.35);
    expect(b.max.z).toBeCloseTo(0);
    expect(b.min.z).toBeCloseTo(-2.4);
    expect(b.max.x - b.min.x).toBeCloseTo(4.2);
    expect(OLA_ON_BLOCK.y).toBe(GROUND);
    expect(OLA_ON_BLOCK.z).toBeLessThan(0);
  });

  it('flat shapes and strips lie just in front of the cut face, facing out', () => {
    const shape = flat([[0, 0], [1, 0], [0, 1]], '#ffffff');
    expect(shape.geometry.attributes.normal.getZ(0)).toBeCloseTo(1);
    expect(shape.position.z).toBeGreaterThan(0);
    const s = box(strip([0, 0], [0, -1], 0.1, '#ffffff'));
    expect(s.max.x - s.min.x).toBeCloseTo(0.1);
    expect(s.min.y).toBeCloseTo(-1);
    expect(s.max.y).toBeCloseTo(0);
  });

  it('a burst is hidden until it starts, flies up, stays above the ground and ends', () => {
    const burst = createBurst({ name: 'Test', count: 9, colors: ['#ffffff'], rise: 2, gravity: 3, seconds: 1, rand: () => 0.5 });
    expect(burst.mesh.name).toBe('Test');
    expect(burst.mesh.visible).toBe(false);
    burst.start(new THREE.Vector3(0, 1, 0));
    expect(burst.mesh.visible).toBe(true);
    expect(burst.mesh.count).toBe(9);
    burst.update(0.2);
    expect(instanceY(burst.mesh, 0)).toBeGreaterThan(1);
    for (let i = 0; i < 6; i++) burst.update(0.1);
    expect(instanceY(burst.mesh, 0)).toBeGreaterThanOrEqual(0.03);
    burst.update(0.5);
    expect(burst.mesh.visible).toBe(false);
    expect(burst.running).toBe(false);
  });

  it('a calm burst has a third of the pieces and ends sooner', () => {
    const burst = createBurst({ name: 'Test', count: 9, colors: ['#ffffff'], seconds: 1 });
    burst.start(new THREE.Vector3(), { calm: true });
    expect(burst.mesh.count).toBe(3);
    burst.update(0.65);
    expect(burst.running).toBe(false);
  });

  it('flow dots run along their path, and stand evenly spaced when still', () => {
    const flow = flowDots([[0, 0, 0], [0, 2, 0]], { count: 2, speed: 0.5 });
    const [a, b] = flow.group.children;
    expect(a.position.y).toBeCloseTo(0.5);           // placed still at once
    expect(b.position.y).toBeCloseTo(1.5);
    flow.update(1);
    expect(a.position.y).toBeCloseTo(1);             // (1 × 0.5 + 0) % 1 = halfway
    expect(b.position.y).toBeCloseTo(0);             // (0.5 + 0.5) % 1 = the start
  });

  it('pop overshoots a little and lands on 1; approach eases toward a target', () => {
    expect(pop(0)).toBeCloseTo(0);
    expect(pop(1)).toBeCloseTo(1);
    expect(pop(2)).toBeCloseTo(1);
    expect(Math.max(...[0.6, 0.7, 0.8].map(pop))).toBeGreaterThan(1);
    expect(approach(0, 1, 0.1, 8)).toBeCloseTo(1 - Math.exp(-0.8));
  });

  it('castShadows turns on shadows for every mesh', () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
    castShadows(g);
    expect(g.children[0].castShadow).toBe(true);
  });

  it('softenColor is the palette pass for one colour', () => {
    const material = new THREE.MeshStandardMaterial({ color: '#e9a23b' });
    const hsl = {};
    softenColor(material.color).getHSL(hsl);
    const raw = new THREE.Color('#e9a23b').getHSL({});
    expect(hsl.s).toBeCloseTo(raw.s * 0.8);
    expect(hsl.l).toBeCloseTo(raw.l + (1 - raw.l) * 0.08);
  });
});
```

In `tests/unit/thing-scene.test.js`, change the models import to `import { restingBox, restingSize } from '../../src/island/models.js';` and add, after `keeps the module’s own model scale`:

```js
  it('measures a model’s resting size: height, reach from the middle and its lowest point', () => {
    const model = new THREE.Group();
    const block = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial());
    block.position.y = 1;
    model.add(block);
    const size = restingSize(model);
    expect(size.height).toBeCloseTo(2);
    expect(size.radius).toBeCloseTo(Math.SQRT1_2);
    expect(size.bottom).toBeCloseTo(0);
  });

  it('fits a module’s model by the size the module gives (a toy that starts small)', () => {
    const tinyModel = () => {
      const model = new THREE.Group();
      model.name = 'Thing:tiny';
      model.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), new THREE.MeshStandardMaterial()));
      return model;
    };
    const sized = { createThing: () => ({ model: tinyModel(), size: { height: 3, radius: 1, bottom: 0 } }) };
    expect(make({ slug: 'tree', thing: sized }).thingScale).toBeCloseTo(1);
    const plain = { createThing: () => ({ model: tinyModel() }) };
    expect(make({ slug: 'tree', thing: plain }).thingScale).toBeCloseTo(1.9);
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/parts.test.js tests/unit/thing-scene.test.js`
Expected: FAIL (`parts.js` does not exist; `restingSize` is not exported).

- [ ] **Step 3: `softenColor`**

In `src/core/soften.js`, add this function above `soften` and use it inside `soften`:

```js
/** The same palette pass for one colour, for colours a toy sets while it plays. Changes and returns `color`. */
export function softenColor(color, { saturation = 0.8, lift = 0.08 } = {}) {
  const hsl = color.getHSL({});
  return color.setHSL(hsl.h, hsl.s * saturation, hsl.l + (1 - hsl.l) * lift);
}
```

In `soften`, replace the two lines

```js
      material.color.getHSL(hsl);
      material.color.setHSL(hsl.h, hsl.s * saturation, hsl.l + (1 - hsl.l) * lift);
```

with `softenColor(material.color, { saturation, lift });` and delete the now unused `const hsl = {};`.

- [ ] **Step 4: `restingSize` in the models**

In `src/island/models.js`, replace `restingBox` with:

```js
const isRoaming = (child) => child.userData.motion === 'circle' || child.userData.motion === 'flutter';

/** The box of a model's resting pieces: moving visitors (the bird, the butterfly) roam outside it. */
export function restingBox(model) {
  model.updateWorldMatrix(true, false);
  const box = new THREE.Box3();
  for (const child of model.children) {
    if (!isRoaming(child)) box.expandByObject(child);
  }
  return box;
}

/**
 * How big a model's resting pieces are: its height (from the ground, or from its lowest point when that is lower),
 * how far it reaches from its middle (the spin axis, from its vertices) and its lowest point.
 */
export function restingSize(model) {
  const box = restingBox(model);
  model.updateMatrixWorld(true);
  const p = new THREE.Vector3();
  let radius = 0;
  for (const child of model.children) {
    if (isRoaming(child)) continue;
    child.traverse((o) => {
      const pos = o.isMesh && !o.isInstancedMesh ? o.geometry.attributes.position : null;
      for (let i = 0; i < (pos?.count ?? 0); i++) {
        p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
        radius = Math.max(radius, Math.hypot(p.x, p.z));
      }
    });
  }
  return { height: box.max.y - Math.min(0, box.min.y), radius, bottom: box.min.y };
}
```

- [ ] **Step 5: The scene fits by size**

In `src/scenes/thing.js`:
- import `{ thingModel, restingSize }` from `../island/models.js` (not `restingBox`);
- delete `isRoaming` and `restingRadius`;
- replace `fitModel` with:

```js
/**
 * The scale that fits a model (standing at the origin, not scaled) to the stage, and whether it lives in the sea.
 * `size` is the module's full-grown size, for a toy that starts small or adds pieces later.
 */
export function fitModel(model, size = restingSize(model)) {
  const sea = size.bottom < SEA_BELOW;
  const reach = sea ? SEA_MAX_RADIUS : MAX_RADIUS;
  const scale = Math.min(MAX_SCALE, TARGET_HEIGHT / Math.max(size.height, 1e-3), reach / Math.max(size.radius, 1e-3));
  return { scale, radius: size.radius * scale, sea };
}
```

- in `createScene`, change `const fit = fitModel(model);` to `const fit = fitModel(model, made?.size);`.

- [ ] **Step 6: The kit**

Create `src/things/parts.js`:

```js
// Shared pieces for the thing toys: materials, the block a cut-away stands on, flat shapes for the cut face,
// bursts for a toy's done moment, and dots that flow along a path.
import * as THREE from 'three';

export const GROUND = 0.08;                                            // top of the cut block's grass
export const OLA_ON_BLOCK = new THREE.Vector3(-1.65, GROUND, -0.6);    // Ola in a cut-away: on the block, behind the cut, on the left
const FACE_Z = 0.004;                                                  // flat shapes sit just in front of the cut face

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
export const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

/** Ease `value` toward `target`, a little more each frame (frame-rate independent). */
export const approach = (value, target, dt, rate = 8) => value + (target - value) * (1 - Math.exp(-rate * dt));

/** 0 → 1 with a small overshoot, for things that pop into view. */
export function pop(k) {
  const x = Math.min(1, Math.max(0, k)) - 1;
  return 1 + 2.70158 * x ** 3 + 1.70158 * x ** 2;
}

/** Let a toy's pieces cast shadows on the plinth, like the island models do. */
export function castShadows(root) {
  root.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  return root;
}

/** The block of island under a cut-away: grass on top, three soil layers, cut at z = 0 (the cut face looks down +z). */
export function cutBlock({ width = 4.2, depth = 2.4 } = {}) {
  const g = new THREE.Group();
  g.name = 'CutBlock';
  ['#c9a58e', '#9c6f58', '#b8865f'].forEach((color, i) => {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(width, 0.45, depth), mat(color)), 0, -0.225 - i * 0.45, -depth / 2));
  });
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(width, GROUND, depth), mat('#9fd486')), 0, GROUND / 2, -depth / 2));
  return g;
}

/** A flat shape on the cut face, from [x, y] points, `z` in front of the face. */
export function flat(points, color, z = FACE_Z) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  return put(new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(color)), 0, 0, z);
}

/** A flat strip `width` wide from [x, y] point a to b on the cut face: a root, a thread, a beam of light. */
export function strip(a, b, width, color, z = FACE_Z * 2) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = (-(b[1] - a[1]) / length) * (width / 2);
  const ny = ((b[0] - a[0]) / length) * (width / 2);
  return flat([[a[0] + nx, a[1] + ny], [a[0] - nx, a[1] - ny], [b[0] - nx, b[1] - ny], [b[0] + nx, b[1] + ny]], color, z);
}

/**
 * A burst of little pieces for a toy's moment (snow, spores, sparkles, water): one instanced mesh, hidden until start().
 * Pieces fly out from a point, `rise` up and `spread` sideways, fall with `gravity`, never go below the ground,
 * and shrink away at the end. With `calm`, a third of them, slower, for a shorter time.
 */
export function createBurst({ name, count, colors, size = 0.05, rise = 1.5, spread = 0.8, gravity = 3, seconds = 1.5, glow = false, rand = Math.random }) {
  const mesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(size, 0),
    mat('#ffffff', glow ? { emissive: '#ffffff', emissiveIntensity: 0.35 } : {}),
    count,
  );
  mesh.name = name;
  mesh.visible = false;
  mesh.frustumCulled = false;                 // the pieces fly outside the mesh's bounds
  const palette = colors.map((c) => new THREE.Color(c));
  for (let i = 0; i < count; i++) mesh.setColorAt(i, palette[i % palette.length]);
  const flights = Array.from({ length: count }, () => ({ velocity: new THREE.Vector3(), spin: 0 }));
  const from = new THREE.Vector3();
  const dummy = new THREE.Object3D();
  let live = null;                            // { t, seconds, count } while running

  function pose() {
    const { t, seconds: length, count: shown } = live;
    const shrink = Math.max(1e-3, 1 - Math.max(0, (t - length * 0.7) / (length * 0.3)));
    for (let i = 0; i < shown; i++) {
      const { velocity, spin } = flights[i];
      dummy.position.set(
        from.x + velocity.x * t,
        Math.max(0.03, from.y + velocity.y * t - 0.5 * gravity * t * t),
        from.z + velocity.z * t,
      );
      dummy.rotation.set(spin * t, spin * t * 0.7, 0);
      dummy.scale.setScalar(shrink);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    mesh,
    get running() { return live !== null; },
    start(at, { calm = false } = {}) {
      from.copy(at);
      const pace = calm ? 0.5 : 1;
      for (const flight of flights) {
        const angle = rand() * Math.PI * 2;
        const out = (0.3 + rand() * 0.7) * spread * pace;
        flight.velocity.set(Math.cos(angle) * out, (0.5 + rand() * 0.5) * rise * pace, Math.sin(angle) * out);
        flight.spin = rand() * 6;
      }
      live = { t: 0, seconds: seconds * (calm ? 0.6 : 1), count: calm ? Math.max(1, Math.round(count / 3)) : count };
      mesh.count = live.count;
      mesh.visible = true;
      pose();
    },
    update(dt) {
      if (!live) return;
      live.t += dt;
      if (live.t >= live.seconds) {
        live = null;
        mesh.visible = false;
        return;
      }
      pose();
    },
  };
}

/** Dots that run along a path of [x, y, z] points again and again, to show something flowing. Evenly spaced and still with `still`. */
export function flowDots(path, { count = 4, color = '#ffffff', size = 0.05, speed = 0.5 } = {}) {
  const line = new THREE.CurvePath();
  for (let i = 1; i < path.length; i++) {
    line.add(new THREE.LineCurve3(new THREE.Vector3(...path[i - 1]), new THREE.Vector3(...path[i])));
  }
  const group = new THREE.Group();
  const geometry = new THREE.SphereGeometry(size, 8, 6);
  const material = mat(color, { emissive: color, emissiveIntensity: 0.4 });
  const dots = [];
  for (let i = 0; i < count; i++) {
    const dot = new THREE.Mesh(geometry, material);
    group.add(dot);
    dots.push(dot);
  }
  const flow = {
    group,
    update(time, still = false) {
      dots.forEach((dot, i) => {
        const k = still ? (i + 0.5) / count : (time * speed + i / count) % 1;
        line.getPointAt(k, dot.position);
      });
    },
  };
  flow.update(0, true);
  return flow;
}
```

- [ ] **Step 7: The Volcano uses the kit**

In `src/things/volcano.js`:
- replace the local `mat` and `put` with `import { mat, put, cutBlock, OLA_ON_BLOCK } from './parts.js';` (keep `lavaMat`, which now uses the imported `mat`);
- in `cutAway()`, replace the soil-block loop and the grass box (the `['#c9a58e', '#9c6f58', '#b8865f'].forEach(...)` block and the `BoxGeometry(4.2, 0.08, 2.4)` line) with `g.add(cutBlock());`;
- change `olaSpot: new THREE.Vector3(-1.65, 0.08, -0.6)` to `olaSpot: OLA_ON_BLOCK.clone()`.

- [ ] **Step 8: Run the tests**

Run: `npm test`
Expected: all pass, including `volcano.test.js` and `thing-scene.test.js` unchanged.

- [ ] **Step 9: Commit**

```bash
git add src/core/soften.js src/island/models.js src/scenes/thing.js src/things/parts.js src/things/volcano.js tests/unit/parts.test.js tests/unit/thing-scene.test.js
git commit -m "Add a shared kit for thing toys and let a toy give its full size"
```

---

### Task 2: Toy texts for a second button, a slider and hints

**Files:**
- Modify: `src/content/schemas/thing.schema.json`
- Modify: `content/things/mountain.json`, `content/things/tree.json`, `content/things/rainbow.json`
- Modify: `src/pages/views/thing.js`
- Test: `tests/unit/content.test.js`, `tests/unit/render.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/content.test.js`, next to `requires the toy’s cheer and sticker text`, add:

```js
  it('checks the fields of a toy’s slider', () => {
    const t = volcano();
    t.toy.slider = { label: 'Sun', from: 'In front' };
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/toy\/slider must have required property 'to'/);
  });

  it('gives the Tree two buttons, the Rainbow a sun slider, and hints where a toy can be played wrong', () => {
    const { things } = loadContent(REAL);
    expect(things.tree.toy.second).toEqual({ label: 'Water', icon: '💧' });
    expect(things.rainbow.toy.slider).toEqual({ label: 'Sun', from: 'In front', to: 'Behind you' });
    for (const slug of ['mountain', 'tree', 'rainbow']) expect(things[slug].toy.hint, slug).toBeTruthy();
  });
```

In `tests/unit/render.test.js`, after `gives a thing page its toy, sticker line, numbered steps and quiz buttons`, add:

```js
  it('gives a thing page its second toy button, slider and hint when the toy has them', () => {
    const page = (slug) => render(routes.find((r) => r.kind === 'thing' && r.slug === slug));
    const tree = page('tree');
    expect(tree).toContain('data-toy-label="Sun"');
    expect(tree).toContain('data-toy-second-label="Water"');
    expect(tree).toContain('data-toy-second-icon="💧"');
    expect(tree).toContain('data-toy-hint="Trees need sun and water! ☀️💧"');
    const rainbow = page('rainbow');
    expect(rainbow).toContain('data-toy-slider-label="Sun"');
    expect(rainbow).toContain('data-toy-slider-from="In front"');
    expect(rainbow).toContain('data-toy-slider-to="Behind you"');
    const volcano = render(route('thing'));
    expect(volcano).not.toContain('data-toy-second');
    expect(volcano).not.toContain('data-toy-hint');
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/render.test.js`
Expected: FAIL (the schema rejects `slider`; there is no tree `second`).

- [ ] **Step 3: Schema**

In `src/content/schemas/thing.schema.json`, add to `properties.toy.properties` (next to `meter`):

```json
"second": {
  "type": "object",
  "additionalProperties": false,
  "required": ["label", "icon"],
  "properties": { "label": { "$ref": "#/definitions/text" }, "icon": { "$ref": "#/definitions/text" } }
},
"slider": {
  "type": "object",
  "additionalProperties": false,
  "required": ["label", "from", "to"],
  "properties": {
    "label": { "$ref": "#/definitions/text" },
    "from": { "$ref": "#/definitions/text" },
    "to": { "$ref": "#/definitions/text" }
  }
},
"hint": { "$ref": "#/definitions/text" }
```

- [ ] **Step 4: Content**

Replace the `toy` line in each file:

`content/things/mountain.json`:
```json
  "toy": { "label": "Push!", "icon": "🏔️", "meter": "Push", "hint": "Hold Push! down to squeeze the land! 💪", "cheer": "Up it goes! A brand-new mountain! ⛰️", "done": "You pushed up a mountain." },
```

`content/things/tree.json`:
```json
  "toy": { "label": "Sun", "icon": "☀️", "second": { "label": "Water", "icon": "💧" }, "meter": "Growing", "hint": "Trees need sun and water! ☀️💧", "cheer": "Look how tall it grew! 🌳", "done": "You grew a tree." },
```

`content/things/rainbow.json`:
```json
  "toy": { "label": "Make rain", "icon": "🌧️", "slider": { "label": "Sun", "from": "In front", "to": "Behind you" }, "hint": "Make rain, then move the sun behind you! ☀️", "cheer": "Look! A rainbow! 🌈", "done": "You made a rainbow." },
```

- [ ] **Step 5: Page attributes**

In `src/pages/views/thing.js`, extend `toyData`:

```js
  const toyData = [
    ['toy-label', t.toy.label],
    ['toy-icon', t.toy.icon],
    ['toy-second-label', t.toy.second?.label],
    ['toy-second-icon', t.toy.second?.icon],
    ['toy-slider-label', t.toy.slider?.label],
    ['toy-slider-from', t.toy.slider?.from],
    ['toy-slider-to', t.toy.slider?.to],
    ['toy-meter', t.toy.meter],
    ['hint', t.toy.hint],
    ['cheer', t.toy.cheer],
    ['done', t.toy.done],
  ].filter(([, value]) => value).map(([key, value]) => ` data-${key}="${esc(value)}"`).join('');
```

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add src/content/schemas/thing.schema.json content/things/mountain.json content/things/tree.json content/things/rainbow.json src/pages/views/thing.js tests/unit/content.test.js tests/unit/render.test.js
git commit -m "Add toy texts for a second button, a slider and Ola's hints"
```

---
### Task 3: Stage buttons: a second button, a hold button and a slider

**Files:**
- Modify: `src/ui/thing-controls.js`
- Modify: `src/styles/base.css`
- Test: `tests/unit/thing-controls.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/thing-controls.test.js`, change the handlers in `beforeEach` to

```js
  handlers = { onSpin: vi.fn(), onToy: vi.fn(), onHold: vi.fn(), onSlide: vi.fn(), onInside: vi.fn() };
```

In `shows Spin, the toy and Look inside, and calls back`, change `expect(handlers.onToy).toHaveBeenCalled();` to `expect(handlers.onToy).toHaveBeenCalledWith('main');`. Then add at the end of the `describe`:

```js
  it('shows a second toy button and tells which one was pressed', () => {
    controls.show({ toy: { label: 'Sun', icon: '☀️' }, second: { label: 'Water', icon: '💧' } });
    button('Sun').click();
    button('Water').click();
    expect(handlers.onToy.mock.calls).toEqual([['main'], ['second']]);
    controls.setMode('inside');
    expect(button('Water').hidden).toBe(true);
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
    expect(container.querySelector('[data-act="second"]').hidden).toBe(true);
  });

  it('a held toy reports the hold, and the click that ends it does not count again', () => {
    controls.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    const push = button('Push!');
    push.dispatchEvent(new MouseEvent('pointerdown', { button: 0, bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(true);
    expect(push.classList.contains('holding')).toBe(true);
    push.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
    push.click();
    expect(handlers.onToy).not.toHaveBeenCalled();
  });

  it('a held toy still answers a lone click (a screen reader’s press)', () => {
    const box = document.createElement('div');
    const onToy = vi.fn();
    const held = createThingControls(box, { onToy, now: () => 0 });
    held.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    box.querySelector('[data-act="toy"]').click();
    expect(onToy).toHaveBeenCalledWith('main');
  });

  it('holds with Space or Enter from the keyboard, ignoring key repeat', () => {
    controls.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    const push = button('Push!');
    push.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    push.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true, bubbles: true }));
    expect(handlers.onHold).toHaveBeenCalledTimes(1);
    push.dispatchEvent(new KeyboardEvent('keyup', { key: ' ', bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
    push.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(handlers.onHold).toHaveBeenLastCalledWith(true);
  });

  it('lets go of a hold in Look inside and when hidden', () => {
    controls.show({ toy: { label: 'Push!', icon: '🏔️' }, hold: true });
    button('Push!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    controls.setMode('inside');
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
    controls.setMode('play');
    button('Push!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    controls.hide();
    expect(handlers.onHold).toHaveBeenLastCalledWith(false);
  });

  it('a plain toy does not hold', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
    button('Erupt!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    expect(handlers.onHold).not.toHaveBeenCalled();
    expect(button('Erupt!').classList.contains('hold')).toBe(false);
  });

  it('shows a slider with its end words, and passes its value on', () => {
    controls.show({ toy: { label: 'Make rain', icon: '🌧️' }, slider: { label: 'Sun', from: 'In front', to: 'Behind you' } });
    const slider = container.querySelector('.toy-slider');
    const range = slider.querySelector('input[type="range"]');
    expect(slider.hidden).toBe(false);
    expect(slider.querySelector('label[for="thing-slider"]').textContent).toBe('Sun');
    expect(slider.querySelector('.slider-from').textContent).toBe('In front');
    expect(slider.querySelector('.slider-to').textContent).toBe('Behind you');
    expect(range.getAttribute('aria-valuetext')).toBe('In front');
    range.value = '80';
    range.dispatchEvent(new Event('input', { bubbles: true }));
    expect(handlers.onSlide).toHaveBeenCalledWith(0.8);
    expect(range.getAttribute('aria-valuetext')).toBe('Behind you');
    range.value = '50';
    range.dispatchEvent(new Event('input'));
    expect(range.getAttribute('aria-valuetext')).toBe('Halfway');
    controls.setMode('inside');
    expect(slider.hidden).toBe(true);
    controls.setMode('play');
    expect(slider.hidden).toBe(false);
    controls.hide();
    expect(slider.hidden).toBe(true);
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/thing-controls.test.js`
Expected: FAIL (no second button, no hold, no slider; `onToy` gets no argument).

- [ ] **Step 3: Implement**

Replace `src/ui/thing-controls.js` with:

```js
/**
 * Under the thing (spec §8): ↻ Spin · the toy · 🔍 Look inside, plus the toy's meter and a drag hint.
 * A toy may also have a second button (the Tree's Water), be held down (the Mountain's Push!),
 * or come with a slider (the Rainbow's sun). Hidden until a thing scene is on stage.
 */
const HOLD_CLICK_MS = 500;      // a click this soon after a hold ends belongs to that hold
const SLIDER_END = 0.25;        // the slider reads as its end words this close to each end

const toyButton = (act) => `<button type="button" class="ctl toy" data-act="${act}" hidden><span class="toy-icon" aria-hidden="true"></span> <span class="toy-label"></span></button>`;

export function createThingControls(container, {
  onSpin = () => {},
  onToy = () => {},
  onHold = () => {},
  onSlide = () => {},
  onInside = () => {},
  now = () => performance.now(),
} = {}) {
  const box = document.createElement('div');
  box.className = 'thing-controls';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="ctl" data-act="spin"><span aria-hidden="true">↻</span> Spin</button>
${toyButton('toy')}
${toyButton('second')}
<button type="button" class="ctl" data-act="inside" aria-pressed="false"><span aria-hidden="true">🔍</span> Look inside</button>`;
  const meter = document.createElement('div');
  meter.className = 'meter';
  meter.hidden = true;
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-labelledby', 'thing-meter-label');
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  meter.innerHTML = '<span class="meter-label" id="thing-meter-label"></span><span class="meter-track"><i></i></span>';
  const slider = document.createElement('div');
  slider.className = 'toy-slider';
  slider.hidden = true;
  slider.innerHTML = `<label class="slider-name" for="thing-slider"></label>
<span class="slider-end slider-from" aria-hidden="true"></span>
<input id="thing-slider" type="range" min="0" max="100" step="1" value="0">
<span class="slider-end slider-to" aria-hidden="true"></span>`;
  const hint = document.createElement('p');
  hint.className = 'spin-hint';
  hint.hidden = true;
  hint.textContent = '👆 Drag to spin';
  container.append(box, slider, meter, hint);

  const spin = box.querySelector('[data-act="spin"]');
  const toy = box.querySelector('[data-act="toy"]');
  const second = box.querySelector('[data-act="second"]');
  const inside = box.querySelector('[data-act="inside"]');
  const range = slider.querySelector('input');
  const fill = meter.querySelector('i');
  const actions = { spin: onSpin, toy: () => onToy('main'), second: () => onToy('second'), inside: onInside };
  let hasToy = false;
  let hasSecond = false;
  let hasSlider = false;
  let hasMeter = false;
  let holdMode = false;
  let holding = false;
  let heldAt = -Infinity;       // when the last hold ended
  let ends = { from: '', to: '' };
  let lastPercent = null;

  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-act]');
    if (!button) return;
    // A held toy is played by holding; a click counts only when no hold came just before it (a screen reader's press).
    if (button === toy && holdMode && (holding || now() - heldAt < HOLD_CLICK_MS)) return;
    actions[button.dataset.act]();
  });

  function startHold() {
    if (holding) return;
    holding = true;
    toy.classList.add('holding');
    onHold(true);
  }
  function endHold() {
    if (!holding) return;
    holding = false;
    heldAt = now();
    toy.classList.remove('holding');
    onHold(false);
  }
  const holdKey = (event) => event.key === ' ' || event.key === 'Enter';
  toy.addEventListener('pointerdown', (event) => {
    if (!holdMode || event.button !== 0) return;
    if (event.pointerId !== undefined) toy.setPointerCapture?.(event.pointerId);   // keep the hold if the finger slides off
    startHold();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) toy.addEventListener(type, () => endHold());
  toy.addEventListener('keydown', (event) => {
    if (!holdMode || !holdKey(event)) return;
    event.preventDefault();                 // the key itself is the hold, not a click
    if (!event.repeat) startHold();
  });
  toy.addEventListener('keyup', (event) => {
    if (!holdMode || !holdKey(event)) return;
    event.preventDefault();
    endHold();
  });

  function readSlider() {
    const value = Number(range.value) / 100;
    const words = value <= SLIDER_END ? ends.from : value >= 1 - SLIDER_END ? ends.to : 'Halfway';
    range.setAttribute('aria-valuetext', words);
    return value;
  }
  range.addEventListener('input', () => onSlide(readSlider()));

  function label(button, text) {
    if (!text) return;
    button.querySelector('.toy-icon').textContent = text.icon;
    button.querySelector('.toy-label').textContent = text.label;
  }

  return {
    element: box,
    /**
     * toy: { label, icon } or null; second: a second button { label, icon } or null; hold: the toy is held down;
     * slider: { label, from, to } or null; meter: its name or null; spin: false hides Spin (nothing to spin with reduced motion).
     */
    show({ toy: toyText = null, second: secondText = null, hold = false, slider: sliderText = null, meter: meterName = null, spin: canSpin = true } = {}) {
      endHold();
      spin.hidden = !canSpin;
      hasToy = Boolean(toyText);
      hasSecond = hasToy && Boolean(secondText);
      hasSlider = hasToy && Boolean(sliderText);
      holdMode = hasToy && hold;
      hasMeter = Boolean(meterName);
      label(toy, toyText);
      label(second, secondText);
      toy.classList.toggle('hold', holdMode);
      if (sliderText) {
        ends = { from: sliderText.from, to: sliderText.to };
        slider.querySelector('.slider-name').textContent = sliderText.label;
        slider.querySelector('.slider-from').textContent = sliderText.from;
        slider.querySelector('.slider-to').textContent = sliderText.to;
      }
      range.value = '0';
      readSlider();
      meter.querySelector('.meter-label').textContent = meterName ?? '';
      box.hidden = false;
      hint.hidden = false;
      this.setMode('play');
      this.setMeter(0);
    },
    hide() {
      endHold();
      box.hidden = true;
      slider.hidden = true;
      meter.hidden = true;
      hint.hidden = true;
    },
    /** In Look inside the toy (its buttons, slider and meter) waits. */
    setMode(mode) {
      const looking = mode === 'inside';
      if (looking) endHold();
      inside.setAttribute('aria-pressed', String(looking));
      toy.hidden = !hasToy || looking;
      second.hidden = !hasSecond || looking;
      slider.hidden = !hasSlider || looking;
      meter.hidden = !hasMeter || looking;
    },
    setMeter(value) {
      const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
      if (percent === lastPercent) return;
      lastPercent = percent;
      meter.setAttribute('aria-valuenow', String(percent));
      fill.style.height = `${percent}%`;
    },
  };
}
```

- [ ] **Step 4: Styles**

In `src/styles/base.css`, after the `.ctl[aria-pressed="true"]` rule, add:

```css
.ctl.toy[data-act="second"] { background: #3672a8; box-shadow: 0 5px 0 #1f4a72; }
.ctl.toy.hold { touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
.ctl.toy.holding { transform: translateY(3px); box-shadow: 0 2px 0 #7d3a21; }
.toy-slider { position: absolute; left: 50%; bottom: 84px; transform: translateX(-50%); z-index: 2; display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 999px; background: var(--cream); box-shadow: inset 0 0 0 3px var(--line); pointer-events: auto; color: var(--ink); font-weight: 800; }
.toy-slider input { width: 180px; accent-color: var(--coral-strong); }
.toy-slider input:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; }
.slider-end { font-size: 13px; font-weight: 700; }
```

In the `@media (max-width: 899px)` block that holds `.thing-controls { bottom: 10px; ... }`, add:

```css
  .toy-slider { bottom: 118px; gap: 6px; padding: 6px 12px; }
  .toy-slider input { width: 110px; }
```

White on `#3672a8` is 5.1:1, enough for the button text.

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/ui/thing-controls.js src/styles/base.css tests/unit/thing-controls.test.js
git commit -m "Let stage buttons hold, add a second toy button and a slider"
```

---

### Task 4: Toy kinds through the scene and the page

**Files:**
- Modify: `src/scenes/thing.js`
- Modify: `src/app/thing-page.js`
- Modify: `src/main.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/thing-scene.test.js`, `tests/unit/thing-page.test.js`, `tests/unit/things.test.js` (new)

- [ ] **Step 1: Write the failing tests**

In `tests/unit/thing-scene.test.js`, add a helper under `fakeThing()`:

```js
/** A one-box model for stand-in modules. */
function boxModel(name) {
  const model = new THREE.Group();
  model.name = name;
  model.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
  return model;
}
```

and these tests after `plays the module’s toy and passes on that it is done`:

```js
  it('tells the kind of toy and passes presses, holds and slides to the module', () => {
    const calls = [];
    let hint;
    const thing = {
      createThing: ({ onHint }) => {
        hint = onHint;
        return {
          model: boxModel('Thing:held'),
          kind: 'hold',
          press: (which) => { calls.push(['press', which]); return true; },
          hold: (on) => calls.push(['hold', on]),
          slide: (value) => calls.push(['slide', value]),
        };
      },
    };
    const onToyHint = vi.fn();
    const view = make({ slug: 'mountain', thing, onToyHint });
    expect(view.toyKind).toBe('hold');
    view.press('second');
    view.hold(true);
    view.slide(0.4);
    view.setMode('inside');                  // Look inside lets go of a hold
    expect(calls).toEqual([['press', 'second'], ['hold', true], ['slide', 0.4], ['hold', false]]);
    hint();
    expect(onToyHint).toHaveBeenCalledWith('mountain');
  });

  it('a module without a kind is a tap toy; a press is the main button; no module, no kind', () => {
    const { thing } = fakeThing();
    const view = make({ slug: 'volcano', thing });
    expect(view.toyKind).toBe('tap');
    expect(view.press()).toBe(true);
    expect(make().toyKind).toBeNull();
    expect(() => make().hold(true)).not.toThrow();
    expect(() => make().slide(1)).not.toThrow();
  });
```

In `tests/unit/thing-page.test.js`, replace `fakeView` with:

```js
function fakeView({ toy = true, kind = 'tap' } = {}) {
  return {
    mode: 'play',
    hasToy: toy,
    toyKind: toy ? kind : null,
    meter: toy ? 0.3 : null,
    setMode: vi.fn(function setMode(next) { this.mode = next; }),
    spin: vi.fn(() => true),
    press: vi.fn(() => true),
    hold: vi.fn(),
    slide: vi.fn(),
  };
}
```

In the `(stage)` `beforeEach`, create the controls with

```js
    controls = createThingControls(overlay, {
      onSpin: () => stagePage.spin(),
      onToy: (which) => stagePage.press(which),
      onHold: (on) => stagePage.hold(on),
      onSlide: (value) => stagePage.slide(value),
      onInside: () => stagePage.toggleInside(),
    });
```

and add these tests to the `(stage)` describe:

```js
  it('shows a second button and a slider from the page, and passes presses and slides to the scene', () => {
    Object.assign(panel().querySelector('.facts').dataset, {
      toySecondLabel: 'Water', toySecondIcon: '💧', toySliderLabel: 'Sun', toySliderFrom: 'In front', toySliderTo: 'Behind you',
    });
    const view = fakeView();
    stagePage.enter(VOLCANO, view);
    button('Water').click();
    expect(view.press).toHaveBeenLastCalledWith('second');
    button('Erupt!').click();
    expect(view.press).toHaveBeenLastCalledWith('main');
    const range = overlay.querySelector('input[type="range"]');
    range.value = '100';
    range.dispatchEvent(new Event('input'));
    expect(view.slide).toHaveBeenCalledWith(1);
  });

  it('makes the toy button a hold button when the scene’s toy is held', () => {
    const view = fakeView({ kind: 'hold' });
    stagePage.enter(VOLCANO, view);
    button('Erupt!').dispatchEvent(new MouseEvent('pointerdown', { button: 0 }));
    expect(view.hold).toHaveBeenLastCalledWith(true);
    button('Erupt!').dispatchEvent(new MouseEvent('pointerup'));
    expect(view.hold).toHaveBeenLastCalledWith(false);
  });

  it('Ola gives the page’s hint, but not too often, and only for this thing in play', () => {
    let time = 0;
    stagePage = createThingPage({ progress, controls, labels, bubble, now: () => time });
    panel().querySelector('.facts').dataset.toyHint = 'Hold it down!';
    stagePage.enter(VOLCANO, fakeView());
    stagePage.toyHint('volcano');
    expect(bubble.say).toHaveBeenLastCalledWith('Hold it down!', { seconds: 3 });
    bubble.say.mockClear();
    time = 5000;
    stagePage.toyHint('volcano');                 // too soon
    time = 9000;
    stagePage.toyHint('mountain');                // another thing
    expect(bubble.say).not.toHaveBeenCalled();
    stagePage.toggleInside();
    bubble.say.mockClear();
    stagePage.toyHint('volcano');                 // not in Look inside
    expect(bubble.say).not.toHaveBeenCalled();
    stagePage.toggleInside();
    stagePage.toyHint('volcano');
    expect(bubble.say).toHaveBeenLastCalledWith('Hold it down!', { seconds: 3 });
  });

  it('says nothing for a hint when the page has none', () => {
    stagePage.enter(VOLCANO, fakeView());
    stagePage.toyHint('volcano');
    expect(bubble.say).not.toHaveBeenCalled();
  });
```

Create `tests/unit/things.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';
import { THING_SLUGS, loadThing } from '../../src/things/index.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

describe('thing modules', () => {
  const { things } = loadContent(resolve('content'));

  it('are registered for real things only', () => {
    for (const slug of THING_SLUGS) expect(things[slug], slug).toBeTruthy();
  });

  it.each(THING_SLUGS)('%s matches its page: toy kind, buttons, slider, hint and meter', async (slug) => {
    const { createThing } = await loadThing(slug);
    const toy = createThing({ rand: () => 0.5 });
    const kind = toy.kind ?? 'tap';
    const text = things[slug].toy;
    expect(['tap', 'hold', 'two', 'slide']).toContain(kind);
    expect(typeof toy.press).toBe('function');
    expect(Boolean(text.second), 'second button').toBe(kind === 'two');
    expect(Boolean(text.slider), 'slider').toBe(kind === 'slide');
    if (kind === 'hold') expect(typeof toy.hold).toBe('function');
    if (kind === 'slide') expect(typeof toy.slide).toBe('function');
    if (kind !== 'tap') expect(text.hint, 'hint').toBeTruthy();
    expect('meter' in toy, 'meter').toBe(Boolean(text.meter));
    expect(toy.model.name).toBe(`Thing:${slug}`);
    expect(toy.inside.steps).toHaveLength(3);
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/thing-scene.test.js tests/unit/thing-page.test.js tests/unit/things.test.js`
Expected: FAIL (`toyKind`, `hold`, `slide`, `toyHint` and `THING_SLUGS` are missing).

- [ ] **Step 3: The scene**

In `src/scenes/thing.js`:

1. Add `onToyHint = () => {},` to the `createScene` options (after `onToyDone`), and document it in the JSDoc: `@param onToyHint called with the slug when the toy asks Ola for a hint`.
2. Pass the hint to the module:

```js
  const made = thing?.createThing?.({
    rand: seeded(17),
    reduceMotion,
    onDone: () => onToyDone(slug),
    onHint: () => onToyHint(slug),
  }) ?? null;
```

3. At the top of `setMode(next)`, add `made?.hold?.(false);   // Look inside (or back) lets go of a held toy`.
4. In the returned object, after `get hasToy()`, add:

```js
    /** How the toy is played: 'tap', 'hold', 'two' (two buttons) or 'slide' (with a slider); null without a toy. */
    get toyKind() { return typeof made?.press === 'function' ? made.kind ?? 'tap' : null; },
```

5. Replace `press()` and add `hold` and `slide`:

```js
    /** Press a toy button: 'main', or 'second' for a toy with two. False when the thing has no toy. */
    press(which = 'main') {
      return made?.press ? made.press(which) !== false : false;
    },

    /** Hold the toy's button down (true) or let go (false), for a 'hold' toy. */
    hold(on) {
      made?.hold?.(on);
    },

    /** Move the toy's slider (0..1), for a 'slide' toy. */
    slide(value) {
      made?.slide?.(value);
    },
```

- [ ] **Step 4: The page controller**

In `src/app/thing-page.js`:

1. Add a constant under the imports: `const HINT_GAP_MS = 8000;      // Ola gives a hint at most this often`.
2. Add `now = () => performance.now()` to the `createThingPage` options, and `let lastHint = -Infinity;` with the other state.
3. In `enter`, replace the `controls?.show({...})` call with:

```js
      const toy = view.hasToy;
      controls?.show({
        toy: toy ? { label: data.toyLabel, icon: data.toyIcon } : null,
        second: toy && data.toySecondLabel ? { label: data.toySecondLabel, icon: data.toySecondIcon } : null,
        hold: toy && view.toyKind === 'hold',
        slider: toy && data.toySliderLabel ? { label: data.toySliderLabel, from: data.toySliderFrom, to: data.toySliderTo } : null,
        meter: view.meter !== null ? data.toyMeter ?? null : null,
        spin: !reduceMotion(),
      });
```

4. Replace `press()` and add `hold`, `slide` and `toyHint`:

```js
    /** A toy button: 'main', or 'second' for a toy with two. */
    press(which = 'main') {
      view?.press(which);
    },
    hold(on) {
      view?.hold?.(on);
    },
    slide(value) {
      view?.slide?.(value);
    },
    /** The toy asks for a hint: Ola says the page's hint, in play mode, at most once every 8 s. */
    toyHint(hintSlug) {
      if (!slug || hintSlug !== slug || doc.body.dataset.slug !== slug || mode !== 'play') return;
      const hint = facts()?.dataset.toyHint;
      if (!hint || now() - lastHint < HINT_GAP_MS) return;
      lastHint = now();
      bubble?.say(hint, { seconds: 3 });
    },
```

- [ ] **Step 5: Wiring and the registry**

In `src/main.js`, create the controls with

```js
  const thingControls = createThingControls(overlay, {
    onSpin: () => thingPage.spin(),
    onToy: (which) => thingPage.press(which),
    onHold: (on) => thingPage.hold(on),
    onSlide: (value) => thingPage.slide(value),
    onInside: () => thingPage.toggleInside(),
  });
```

and add `onToyHint: (slug) => thingPage.toyHint(slug),` after `onToyDone` in `sceneOptions`.

Replace `src/things/index.js` with:

```js
// Things with their own toy and cut-away (Parts 4a–4c), one lazy chunk each.
// Things not listed here get their island model and no toy.
//
// A module's createThing({ rand, reduceMotion, onDone, onHint }) returns
//   { model, inside: { group, steps, olaSpot }, press(which), update(dt, time), meter?, kind?, hold?(on), slide?(value), size? }
// kind: 'tap' (default), 'hold' (the toy button is held: hold(on)), 'two' (a second button: press('second'))
// or 'slide' (a slider: slide(0..1)). size: { height, radius, bottom } of the full-grown thing, for a toy
// that starts small or adds pieces later. A module may animate its model; the scene scales a wrapper.
const THING_MODULES = {
  volcano: () => import('./volcano.js'),
};

export const THING_SLUGS = Object.keys(THING_MODULES);

/** The thing's module ({ createThing }), or null. */
export async function loadThing(slug) {
  const load = THING_MODULES[slug];
  return load ? load() : null;
}
```

- [ ] **Step 6: Run the tests**

Run: `npm test && npm run test:e2e`
Expected: all pass (the Volcano still erupts in the browser).

- [ ] **Step 7: Commit**

```bash
git add src/scenes/thing.js src/app/thing-page.js src/main.js src/things/index.js tests/unit/thing-scene.test.js tests/unit/thing-page.test.js tests/unit/things.test.js
git commit -m "Pass toy kinds, holds, slides and hints between the stage and the page"
```

---
### Task 5: The Mountain

**Files:**
- Create: `src/things/mountain.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/mountain.test.js` (new), `tests/e2e/thing.spec.js`

The mountain's stage scale is about 1.17 (its two peaks reach 1.45 from the middle). The plates stay inside x ±0.6 and |z| ≤ 1.55 (model units), which keeps them off the plinth's trees and bushes. They lie along z, so neither one is near Ola (who stands toward +x).

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/mountain.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, HOLD_RATE, NUDGE, TAP, LOW, HINT_TAPS } from '../../src/things/mountain.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const onHint = vi.fn();
  const mountain = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, onHint, ...opts });
  const { model } = mountain;
  return {
    mountain, onDone, onHint,
    peaks: model.getObjectByName('Peaks'),
    plates: model.children.filter((c) => c.name === 'Plate'),
    snow: model.getObjectByName('Snow'),
    flakes: model.getObjectByName('Snowfall'),
  };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };

describe('mountain toy', () => {
  it('starts as a low hill between two plates of land, with no snow', () => {
    const { mountain, peaks, plates, snow } = make();
    run(mountain, 0.1);
    expect(mountain.model.name).toBe('Thing:mountain');
    expect(mountain.kind).toBe('hold');
    expect(mountain.meter).toBe(0);
    expect(peaks.scale.y).toBeCloseTo(LOW);
    expect(plates).toHaveLength(2);
    expect(Math.abs(plates[0].position.z)).toBeGreaterThan(1.2);
    expect(snow.visible).toBe(false);
    expect(mountain.size.height).toBeCloseTo(1.8, 1);      // its full height, for the stage
  });

  it('rises while Push! is held, and stops when it is let go', () => {
    const { mountain, peaks, plates } = make();
    mountain.hold(true);
    run(mountain, 1.5);
    expect(mountain.meter).toBeCloseTo(NUDGE + HOLD_RATE * 1.5, 1);
    expect(peaks.scale.y).toBeGreaterThan(0.6);
    expect(Math.abs(plates[0].position.z)).toBeLessThan(1.2);
    mountain.hold(false);
    const meter = mountain.meter;
    run(mountain, 1);
    expect(mountain.meter).toBe(meter);
  });

  it('a long enough hold pushes it all the way up: snow, snowflakes and done, once', () => {
    const { mountain, onDone, snow, flakes, peaks } = make();
    mountain.hold(true);
    run(mountain, 3.2);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(mountain.meter).toBe(1);
    expect(flakes.visible).toBe(true);
    run(mountain, 0.5);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(snow.visible).toBe(true);
    expect(peaks.scale.y).toBeGreaterThan(0.95);
  });

  it('a click without a hold gives a small push, so pressing can finish it too', () => {
    const { mountain, onDone } = make();
    mountain.press();
    expect(mountain.meter).toBeCloseTo(TAP);
    for (let i = 0; i < Math.ceil(1 / TAP); i++) mountain.press();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('after the snow, the next push starts again from flat land', () => {
    const { mountain, peaks } = make();
    mountain.hold(true);
    run(mountain, 3.2);
    mountain.hold(false);
    mountain.hold(true);
    expect(mountain.meter).toBeCloseTo(NUDGE);
    mountain.hold(false);
    run(mountain, 1);
    expect(peaks.scale.y).toBeLessThan(0.4);
  });

  it('asks Ola for a hint after a few short taps in a row, not after a real hold', () => {
    const { mountain, onHint } = make();
    const tap = () => {
      mountain.hold(true);
      run(mountain, 0.1);
      mountain.hold(false);
    };
    for (let i = 0; i < HINT_TAPS - 1; i++) tap();
    mountain.hold(true);
    run(mountain, 1);
    mountain.hold(false);
    tap();
    expect(onHint).not.toHaveBeenCalled();     // the long hold started the count again
    for (let i = 0; i < HINT_TAPS - 1; i++) tap();
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('with reduced motion the mountain follows the push at once, and fewer flakes fall', () => {
    const { mountain, peaks, flakes } = make({ reduceMotion: () => true });
    for (let i = 0; i < 4; i++) mountain.press();
    mountain.update(0.016, 0);
    expect(peaks.scale.y).toBeCloseTo(LOW + (1 - LOW) * 4 * TAP);
    for (let i = 0; i < 6; i++) mountain.press();
    expect(flakes.count).toBe(10);
  });

  it('has a cut-away of folded rock layers, with three steps from deep down to the top', () => {
    const { mountain } = make();
    expect(mountain.inside.group.name).toBe('MountainInside');
    expect(mountain.inside.group.getObjectByName('CutBlock')).toBeTruthy();
    const [plates, squeeze, fold] = mountain.inside.steps;
    expect(plates.y).toBeLessThan(0);
    expect(squeeze.y).toBeLessThan(0);
    expect(fold.y).toBeGreaterThan(0.5);
    expect(mountain.inside.olaSpot.z).toBeLessThan(0);
  });

  it('moves the arrows on the cut face, and keeps them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { mountain } = make({ reduceMotion: () => reduce });
      mountain.inside.group.visible = true;
      const arrow = mountain.inside.group.getObjectByName('PushArrow');
      mountain.update(0.016, 0);
      const x = arrow.position.x;
      mountain.update(0.016, 0.5);
      expect(arrow.position.x !== x).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('mountain')).createThing).toBe('function');
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/mountain.test.js`
Expected: FAIL (`src/things/mountain.js` does not exist).

- [ ] **Step 3: Implement**

Create `src/things/mountain.js`:

```js
// The Mountain (spec §9): hold Push! and two plates of land squeeze together; the mountain rises and snow appears.
// Look inside: the rock layers under it fold up, like a rug pushed against a wall.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften } from '../core/soften.js';
import { mat, put, cutBlock, flat, createBurst, approach, castShadows, GROUND, OLA_ON_BLOCK } from './parts.js';

export const HOLD_RATE = 0.36;      // push per second while held: about 3 s from a hill to a snowy peak
export const NUDGE = 0.04;          // push from each new hold
export const TAP = 0.12;            // push from a click with no hold (a screen reader's press)
export const SHORT_HOLD = 0.4;      // seconds: a hold shorter than this counts as a tap
export const HINT_TAPS = 3;         // short holds in a row before Ola says to keep holding
export const LOW = 0.25;            // the mountain's height before any push, as a share of its full height
export const SNOW_AT = 0.85;        // the snow cap grows in from here to the top
const PLATE_FROM = 1.25;            // plate middles (|z|) before and after the squeeze
const PLATE_TO = 0.95;
const PEAK_Y = 1.8;
const FULL = 1 - 1e-9;

/** The island's two peaks, and the snow cap (its own mesh, so it can appear at the end). */
function peaks() {
  const g = new THREE.Group();
  g.name = 'Peaks';
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.99, PEAK_Y, 6), mat('#8593a3')), 0, PEAK_Y / 2, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.17, 6), mat('#7a8899')), 0.72, 0.585, 0.27));
  const snow = put(new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.68, 6), mat('#f6f3ee')), 0, 1.48, 0);
  snow.name = 'Snow';
  g.add(snow);
  return { group: g, snow };
}

/** A plate of land, soil with grass on top and an arrow pointing at the mountain. `side` is +1 (front) or −1 (back). */
function plate(side) {
  const g = new THREE.Group();
  g.name = 'Plate';
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.6), mat('#b8865f')), 0, 0.05, 0));
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.6), mat('#9fd486')), 0, 0.12, 0));
  const arrow = put(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 3), mat('#fff3cf')), 0, 0.17, 0);
  arrow.rotation.x = (-side * Math.PI) / 2;     // lying flat, its tip toward the middle
  g.add(arrow);
  g.position.z = side * PLATE_FROM;
  return g;
}

/** A band of the cut mountain between heights a and b above the ground, following its slope. */
function slopeBand(a, b, color) {
  const half = (y) => 0.99 * (1 - y / PEAK_Y);
  return flat([[-half(a), GROUND + a], [half(a), GROUND + a], [half(b), GROUND + b], [-half(b), GROUND + b]], color);
}

// Under the ground the layers arch up in the middle, where the plates pushed them: 1 in the middle, 0 at the block's ends.
const arch = (x) => 0.5 * (1 + Math.cos((Math.PI * x) / 2.1));
const layerTop = (j, x) => -0.25 - 0.27 * j + 0.24 * arch(x);

/** Rock layer j under the ground, between curves j and j + 1, across the whole block. */
function foldedLayer(j, color) {
  const xs = Array.from({ length: 25 }, (_, i) => -2.1 + (4.2 * i) / 24);
  const top = xs.map((x) => [x, layerTop(j, x)]);
  const bottom = xs.map((x) => [x, layerTop(j + 1, x)]).reverse();
  return flat([...top, ...bottom], color);
}

/** The cut-away: the back half of the mountain on a cut block; the cut face shows folded layers and arrows pushing in. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'MountainInside';
  g.add(cutBlock());
  const back = (r, h, color, y) => put(new THREE.Mesh(new THREE.ConeGeometry(r, h, 6, 1, false, Math.PI / 2, Math.PI), mat(color)), 0, GROUND + y, 0);
  g.add(back(0.99, PEAK_Y, '#8593a3', PEAK_Y / 2), back(0.38, 0.68, '#f6f3ee', 1.48));
  [[0, 0.45, '#a8755d'], [0.45, 0.9, '#c9a58e'], [0.9, 1.25, '#8f6a55'], [1.25, PEAK_Y - 0.01, '#f6f3ee']]
    .forEach(([a, b, color]) => g.add(slopeBand(a, b, color)));
  ['#a8755d', '#c9a58e', '#8f6a55', '#d4b48c'].forEach((color, j) => g.add(foldedLayer(j, color)));
  const arrows = [-1, 1].map((side) => {
    const arrow = put(new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 3), mat('#fff3cf')), side * 1.85, -0.55, 0.03);
    arrow.name = 'PushArrow';
    arrow.rotation.z = (side * Math.PI) / 2;     // its tip toward the middle
    g.add(arrow);
    return arrow;
  });
  soften(g);
  return {
    group: g,
    arrows,
    steps: [new THREE.Vector3(-1.5, -1.0, 0.05), new THREE.Vector3(0, -0.5, 0.05), new THREE.Vector3(0, GROUND + 1.0, 0.05)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time the mountain reaches the top (the page awards the sticker the first time)
 * @param onHint called when the child taps Push! instead of holding it
 * @param reduceMotion the mountain follows the push at once, and fewer flakes fall, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:mountain';
  const mountain = peaks();
  model.add(mountain.group);
  const size = restingSize(model);              // its full height, before the plates and the squeeze
  const plates = [plate(1), plate(-1)];
  model.add(...plates);
  const snowfall = createBurst({ name: 'Snowfall', count: 30, colors: ['#ffffff', '#eef4ff'], size: 0.04, rise: 0.9, spread: 0.7, gravity: 0.9, seconds: 2, rand });
  model.add(snowfall.mesh);
  soften(model);
  castShadows(model);
  const cut = cutAway();
  let push = 0;           // 0..1: how far the child has pushed
  let shown = 0;          // what the mountain shows; it follows push
  let holding = false;
  let held = 0;           // seconds of the current hold
  let shortHolds = 0;
  let done = false;

  function finish() {
    done = true;
    snowfall.start(new THREE.Vector3(0, PEAK_Y + 0.1, 0), { calm: reduceMotion() });
    onDone();
  }
  function add(amount) {
    if (done) return;
    push = Math.min(1, push + amount);
    if (push >= FULL) finish();
  }
  function startOver() {            // after the snow, the next push starts from flat land
    done = false;
    push = 0;
  }
  function pose() {
    const k = shown;
    mountain.group.scale.set(0.8 + 0.2 * k, LOW + (1 - LOW) * k, 0.8 + 0.2 * k);
    const z = PLATE_FROM - (PLATE_FROM - PLATE_TO) * k;
    plates[0].position.z = z;
    plates[1].position.z = -z;
    const snow = Math.min(1, Math.max(0, (k - SNOW_AT) / (1 - SNOW_AT)));
    mountain.snow.visible = snow > 0;
    mountain.snow.scale.setScalar(Math.max(snow, 1e-3));
  }
  pose();

  return {
    model,
    kind: 'hold',
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return push; },
    hold(on) {
      if (on && !holding) {
        holding = true;
        held = 0;
        if (done) startOver();
        add(NUDGE);
      } else if (!on && holding) {
        holding = false;
        shortHolds = held < SHORT_HOLD && !done ? shortHolds + 1 : 0;
        if (shortHolds >= HINT_TAPS) {
          shortHolds = 0;
          onHint();
        }
      }
    },
    press() {
      if (done) startOver();
      add(TAP);
      return true;
    },
    update(dt, time) {
      if (holding) {
        held += dt;
        add(HOLD_RATE * dt);
      }
      shown = reduceMotion() ? push : approach(shown, push, dt, 10);
      pose();
      snowfall.update(dt);
      if (cut.group.visible) {
        const k = reduceMotion() ? 0.5 : (time * 0.8) % 1;
        cut.arrows.forEach((arrow, i) => {
          arrow.position.x = (i === 0 ? -1 : 1) * (1.85 - 0.35 * k);
        });
      }
    },
  };
}
```

In `src/things/index.js`, add `mountain: () => import('./mountain.js'),` to `THING_MODULES`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: all pass, including `things.test.js` for `mountain` (kind `hold`, a hint, a meter).

- [ ] **Step 5: Browser tests**

Append to `tests/e2e/thing.spec.js` (above the `reduced motion` describe):

```js
test('holding Push! raises the Mountain and earns its sticker', async ({ page }) => {
  test.setTimeout(90_000);                       // the hold runs on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/mountain/');
  const push = page.getByRole('button', { name: 'Push!' });
  await expect(push).toBeVisible();
  await push.hover();
  await page.mouse.down();
  await expect(page.locator('.sticker')).toContainText('New sticker! You pushed up a mountain.', { timeout: 60_000 });
  await page.mouse.up();
  await expect.poll(() => saved(page, 'stickers')).toContain('mountain');
});
```

and inside the `reduced motion` describe:

```js
  test('Push! can be held with the keyboard', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('things/mountain/');
    const push = page.getByRole('button', { name: 'Push!' });
    await expect(push).toBeVisible();
    await push.focus();
    await page.keyboard.down('Space');
    await expect.poll(async () => Number(await page.locator('.meter').getAttribute('aria-valuenow'))).toBeGreaterThan(10);
    await page.keyboard.up('Space');
  });
```

Run: `npm run build && npm run test:e2e`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/things/mountain.js src/things/index.js tests/unit/mountain.test.js tests/e2e/thing.spec.js
git commit -m "Add the Mountain toy: hold Push! to raise it, and its folded layers"
```

---
### Task 6: The Tree

**Files:**
- Create: `src/things/tree.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/tree.test.js` (new), `tests/unit/volcano.test.js`, `tests/e2e/thing.spec.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/tree.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createThing, STEPS, SEASONS } from '../../src/things/tree.js';
import { softenColor } from '../../src/core/soften.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const onHint = vi.fn();
  const tree = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, onHint, ...opts });
  const get = (name) => tree.model.getObjectByName(name);
  return { tree, onDone, onHint, get };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const pair = (tree, times = 1) => {
  for (let i = 0; i < times; i++) {
    tree.press('main');
    tree.press('second');
  }
};
const leafColor = (get) => get('Crown').children[0].material.color;
const seasonColor = (i) => softenColor(new THREE.Color(SEASONS[i].leaves));

describe('tree toy', () => {
  it('starts as a seedling, played with two buttons', () => {
    const { tree, get } = make();
    expect(tree.model.name).toBe('Thing:tree');
    expect(tree.kind).toBe('two');
    expect(tree.meter).toBe(0);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[0].scale);
    expect(get('Blossoms').visible).toBe(false);
    expect(get('Apples').visible).toBe(false);
    expect(tree.size.height).toBeGreaterThan(1.6);      // the grown tree, for the stage
  });

  it('does not grow on sun alone, and asks Ola for a hint when one gift gets ahead', () => {
    const { tree, onHint, get } = make();
    tree.press('main');
    expect(onHint).not.toHaveBeenCalled();
    tree.press('main');
    expect(onHint).toHaveBeenCalledTimes(1);
    run(tree, 1);
    expect(tree.meter).toBe(0);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[0].scale);
  });

  it('grows one season for each sun and water: spring brings blossoms', () => {
    const { tree, get } = make();
    pair(tree);
    expect(tree.meter).toBe(1 / STEPS);
    run(tree, 2);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[1].scale, 2);
    expect(get('Blossoms').visible).toBe(true);
  });

  it('turns orange in autumn and drops some leaves', () => {
    const { tree, get } = make();
    pair(tree, 3);
    expect(get('FallingLeaves').visible).toBe(true);
    run(tree, 3);
    const want = seasonColor(3);
    const got = leafColor(get);
    for (const channel of ['r', 'g', 'b']) expect(got[channel]).toBeCloseTo(want[channel], 2);
    expect(get('Blossoms').visible).toBe(false);
  });

  it('becomes a big apple tree after four of each: done once, with a sparkle', () => {
    const { tree, onDone, get } = make();
    pair(tree, STEPS);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(tree.meter).toBe(1);
    expect(get('Sparkle').visible).toBe(true);
    run(tree, 2);
    expect(get('Apples').visible).toBe(true);
    expect(get('Tree').scale.x).toBeCloseTo(1, 2);
  });

  it('plants a new seed with the next gift once it is grown', () => {
    const { tree, get } = make();
    pair(tree, STEPS);
    run(tree, 2);
    tree.press('main');
    expect(tree.meter).toBe(0);
    run(tree, 2);
    expect(get('Tree').scale.x).toBeCloseTo(SEASONS[0].scale, 2);
    expect(get('Apples').visible).toBe(false);
  });

  it('rains a few drops for water, and shines the sun for a moment', () => {
    const { tree, get } = make();
    tree.press('second');
    expect(get('Water').visible).toBe(true);
    tree.press('main');
    tree.update(0.05, 0);
    expect(get('Sun').visible).toBe(true);
    run(tree, 1.2);
    expect(get('Sun').visible).toBe(false);
  });

  it('jumps to each season with reduced motion, with fewer falling leaves', () => {
    const { tree, get } = make({ reduceMotion: () => true });
    pair(tree, 3);
    tree.update(0.016, 0);
    expect(get('Tree').scale.x).toBe(SEASONS[3].scale);
    expect(leafColor(get).equals(seasonColor(3))).toBe(true);
    expect(get('FallingLeaves').count).toBe(5);
  });

  it('has a cut-away with roots, a trunk slice with rings and the leaves, from low to high', () => {
    const { tree } = make();
    const { group, steps, olaSpot } = tree.inside;
    expect(group.name).toBe('TreeInside');
    expect(group.getObjectByName('TreeRings')).toBeTruthy();
    const [roots, trunk, leaves] = steps;
    expect(roots.y).toBeLessThan(0);
    expect(trunk.x).toBeGreaterThan(0.5);               // at the trunk slice, beside the tree
    expect(leaves.y).toBeGreaterThan(trunk.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('runs water dots up from the roots, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { tree } = make({ reduceMotion: () => reduce });
      tree.inside.group.visible = true;
      const dot = tree.inside.group.getObjectByName('WaterDots').children[0];
      tree.update(0.016, 0);
      const y = dot.position.y;
      tree.update(0.016, 1);
      expect(dot.position.y !== y).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('tree')).createThing).toBe('function');
  });
});
```

In `tests/unit/volcano.test.js`, change `expect(await loadThing('tree')).toBeNull();` to `expect(await loadThing('rock')).toBeNull();`.

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/tree.test.js`
Expected: FAIL (`src/things/tree.js` does not exist).

- [ ] **Step 3: Implement**

Create `src/things/tree.js`:

```js
// The Tree (spec §9): give it sun and water, and it grows through the seasons into a big apple tree.
// Look inside: roots drink, the trunk carries the water up and grows a ring each year, the leaves make food.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften, softenColor } from '../core/soften.js';
import { mat, put, cutBlock, flat, strip, flowDots, createBurst, approach, castShadows, GROUND, OLA_ON_BLOCK } from './parts.js';

export const STEPS = 4;             // sun and water this many times each
export const HINT_AHEAD = 2;        // when one gift is this far ahead of the other, Ola says it needs both
// The tree after each grown step: its size, its leaf colour, and blossoms or apples.
export const SEASONS = [
  { name: 'seed', scale: 0.3, leaves: '#8fd18a' },
  { name: 'spring', scale: 0.5, leaves: '#8fd18a', blossoms: true },
  { name: 'summer', scale: 0.7, leaves: '#5fb874' },
  { name: 'autumn', scale: 0.85, leaves: '#e9a23b' },
  { name: 'grown', scale: 1, leaves: '#5fb874', apples: true },
];
const TRUNK_H = 0.65;
const SUN_SECONDS = 1;
const BLOSSOM_AT = [[0.3, 0.1], [2.1, 0.25], [3.9, 0.05], [5.3, 0.3], [1.2, 0.6], [3.0, 0.7], [4.6, 0.85]];   // [angle, height on the crown]
const APPLE_AT = [[0.8, 0.15], [2.6, 0.3], [4.3, 0.1], [5.8, 0.4], [1.7, 0.65], [3.6, 0.75]];

/** A point just outside the crown (crown space: its base at y = 0), at an angle and a height. */
function onCrown(angle, y) {
  const lower = y >= -0.13 && y <= 0.78 ? (0.546 * (0.78 - y)) / 0.91 : 0;          // the wide lower cone
  const upper = y >= 0.4225 && y <= 1.1375 ? (0.416 * (1.1375 - y)) / 0.715 : 0;    // the top cone
  const r = Math.max(lower, upper) + 0.03;
  return [Math.cos(angle) * r, y, Math.sin(angle) * r];
}

/** The island tree (same trunk and crown), with blossoms and apples on the crown. */
function buildTree() {
  const tree = new THREE.Group();
  tree.name = 'Tree';
  tree.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.13, TRUNK_H, 6), mat('#8a5a3b')), 0, TRUNK_H / 2, 0));
  const leaves = mat('#5fb874');
  const crown = new THREE.Group();
  crown.name = 'Crown';
  crown.position.y = TRUNK_H;
  crown.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.546, 0.91, 7), leaves), 0, 0.325, 0));
  crown.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.416, 0.715, 7), leaves), 0, 0.78, 0));
  const dots = (name, at, color, r) => {
    const g = new THREE.Group();
    g.name = name;
    const material = mat(color);
    for (const [angle, y] of at) g.add(put(new THREE.Mesh(new THREE.SphereGeometry(r, 6, 4), material), ...onCrown(angle, y)));
    crown.add(g);
    return g;
  };
  const blossoms = dots('Blossoms', BLOSSOM_AT, '#f7b6c8', 0.05);
  const apples = dots('Apples', APPLE_AT, '#e0533d', 0.065);
  tree.add(crown);
  return { tree, leaves, blossoms, apples };
}

const ROOTS = [
  [[0, 0], [-0.45, -0.4], [-0.95, -0.6]],
  [[0, 0], [0.08, -0.55], [-0.08, -1.05]],
  [[0, 0], [0.5, -0.35], [1.05, -0.5]],
  [[-0.45, -0.4], [-0.55, -0.85]],
  [[0.5, -0.35], [0.7, -0.8]],
];
const RINGS = [0.08, 0.15, 0.22, 0.29, 0.36, 0.42];

/** A slice of trunk standing on the block, its rings facing out. */
function ringSlice() {
  const slice = new THREE.Group();
  slice.name = 'TreeRings';
  slice.position.set(1.3, GROUND + 0.46, -0.35);
  const bark = put(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24), mat('#8a5a3b')), 0, 0, -0.06);
  bark.rotation.x = Math.PI / 2;
  slice.add(bark);
  RINGS.forEach((outer, i) => {
    const geometry = i === 0 ? new THREE.CircleGeometry(outer, 24) : new THREE.RingGeometry(RINGS[i - 1], outer, 24);
    slice.add(put(new THREE.Mesh(geometry, mat(i % 2 ? '#c99a6b' : '#e8c79a')), 0, 0, 0.002));
  });
  return slice;
}

/** The cut-away: the back half of the tree on a cut block; roots on the cut face with water running up; a trunk slice. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'TreeInside';
  g.add(cutBlock());
  const crownBase = GROUND + TRUNK_H;
  const half = (geometry, color, y) => put(new THREE.Mesh(geometry, mat(color)), 0, y, 0);
  g.add(half(new THREE.CylinderGeometry(0.091, 0.13, TRUNK_H, 8, 1, false, Math.PI / 2, Math.PI), '#8a5a3b', GROUND + TRUNK_H / 2));
  g.add(half(new THREE.ConeGeometry(0.546, 0.91, 8, 1, false, Math.PI / 2, Math.PI), '#5fb874', crownBase + 0.325));
  g.add(half(new THREE.ConeGeometry(0.416, 0.715, 8, 1, false, Math.PI / 2, Math.PI), '#5fb874', crownBase + 0.78));
  // the cut face: wood in the trunk, green in the crown (each a little further out, so they do not flicker)
  g.add(flat([[-0.13, GROUND], [0.13, GROUND], [0.091, crownBase], [-0.091, crownBase]], '#d9b48a'));
  g.add(flat([[-0.546, crownBase - 0.13], [0.546, crownBase - 0.13], [0, crownBase + 0.78]], '#4f9e62', 0.006));
  g.add(flat([[-0.416, crownBase + 0.4225], [0.416, crownBase + 0.4225], [0, crownBase + 1.1375]], '#4f9e62', 0.008));
  for (const root of ROOTS) {
    for (let i = 1; i < root.length; i++) g.add(strip(root[i - 1], root[i], i === 1 ? 0.07 : 0.045, '#8a5a3b'));
  }
  const water = flowDots(
    [[-0.95, -0.6, 0.02], [-0.45, -0.4, 0.02], [0, 0, 0.02], [0, crownBase, 0.02], [0, crownBase + 0.6, 0.02]],
    { count: 5, color: '#7ec8ff', size: 0.045, speed: 0.35 },
  );
  water.group.name = 'WaterDots';
  g.add(water.group, ringSlice());
  soften(g);
  return {
    group: g,
    water,
    steps: [new THREE.Vector3(-0.5, -0.55, 0.05), new THREE.Vector3(1.3, GROUND + 0.46, -0.2), new THREE.Vector3(0, crownBase + 0.75, 0.05)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time the tree is fully grown (the page awards the sticker the first time)
 * @param onHint called when one gift gets two ahead of the other
 * @param reduceMotion the tree jumps from season to season, with fewer pieces, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:tree';
  const { tree, leaves, blossoms, apples } = buildTree();
  model.add(tree);
  soften(model);
  castShadows(tree);
  const size = restingSize(model);                // the grown tree, apples and all
  const seasons = SEASONS.map((season) => ({ ...season, color: softenColor(new THREE.Color(season.leaves)) }));
  const sun = put(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), mat('#ffd34d', { emissive: '#ffb81c', emissiveIntensity: 0.6 })), -0.75, 1.75, -0.45);
  sun.name = 'Sun';
  sun.visible = false;
  const water = createBurst({ name: 'Water', count: 14, colors: ['#7ec8ff', '#a9dcff'], size: 0.04, rise: 0.2, spread: 0.5, gravity: 5, seconds: 0.9, rand });
  const falling = createBurst({ name: 'FallingLeaves', count: 16, colors: ['#e9a23b', '#d9772f', '#f2c45a'], size: 0.05, rise: 0.5, spread: 0.9, gravity: 0.8, seconds: 1.8, rand });
  const sparkle = createBurst({ name: 'Sparkle', count: 24, colors: ['#fff3a6', '#ffffff', '#b9f0a6'], size: 0.04, rise: 1.6, spread: 1, gravity: 1.2, seconds: 1.6, glow: true, rand });
  model.add(sun, water.mesh, falling.mesh, sparkle.mesh);
  const cut = cutAway();
  let sunGiven = 0;
  let waterGiven = 0;
  let step = 0;                   // seasons grown: the smaller of the two gifts
  let shine = null;               // seconds the sun has shone, while it shows
  let grow = SEASONS[0].scale;
  let blossomShow = 0;
  let appleShow = 0;
  leaves.color.copy(seasons[0].color);
  tree.scale.setScalar(grow);
  blossoms.visible = false;
  apples.visible = false;

  function give(which) {
    if (step >= STEPS) {          // a grown tree: the next gift plants a new seed
      sunGiven = 0;
      waterGiven = 0;
      step = 0;
    }
    const calm = reduceMotion();
    if (which === 'second') {
      waterGiven = Math.min(STEPS, waterGiven + 1);
      water.start(new THREE.Vector3(0, 1.8 * grow + 0.3, 0), { calm });
    } else {
      sunGiven = Math.min(STEPS, sunGiven + 1);
      shine = 0;
    }
    const next = Math.min(sunGiven, waterGiven);
    if (next > step) {
      step = next;
      if (SEASONS[step].name === 'autumn') falling.start(new THREE.Vector3(0, 1.2 * SEASONS[step].scale, 0), { calm });
      if (step === STEPS) {
        sparkle.start(new THREE.Vector3(0, 1.3, 0), { calm });
        onDone();
      }
    }
    if (Math.abs(sunGiven - waterGiven) >= HINT_AHEAD) onHint();
  }

  return {
    model,
    kind: 'two',
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return step / STEPS; },
    /** 'main' gives sun, 'second' gives water. */
    press(which = 'main') {
      give(which);
      return true;
    },
    update(dt, time) {
      const calm = reduceMotion();
      const season = seasons[step];
      grow = calm ? season.scale : approach(grow, season.scale, dt, 4);
      tree.scale.setScalar(grow);
      if (calm) leaves.color.copy(season.color);
      else leaves.color.lerp(season.color, 1 - Math.exp(-5 * dt));
      blossomShow = calm ? Number(Boolean(season.blossoms)) : approach(blossomShow, season.blossoms ? 1 : 0, dt, 6);
      appleShow = calm ? Number(Boolean(season.apples)) : approach(appleShow, season.apples ? 1 : 0, dt, 6);
      for (const [dots, show] of [[blossoms, blossomShow], [apples, appleShow]]) {
        dots.visible = show > 0.01;
        dots.scale.setScalar(Math.max(show, 1e-3));
      }
      if (shine !== null) {
        shine += dt;
        const k = Math.min(1, shine / SUN_SECONDS);
        sun.visible = k < 1;
        sun.scale.setScalar(calm ? 1 : Math.max(1e-3, Math.sin(Math.PI * k)));
        if (k >= 1) shine = null;
      }
      water.update(dt);
      falling.update(dt);
      sparkle.update(dt);
      if (cut.group.visible) cut.water.update(time, calm);
    },
  };
}
```

In `src/things/index.js`, add `tree: () => import('./tree.js'),` to `THING_MODULES`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: all pass (`scenes.test.js` still finds `Thing:tree`, now the module's model).

- [ ] **Step 5: Browser tests**

In `tests/e2e/thing.spec.js`, change the test `a thing without its own toy still has Spin and Look inside` to use `things/rock/` (the Tree has its toy now). Then append:

```js
test('giving the Tree sun and water grows it and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/tree/');
  const sun = page.getByRole('button', { name: 'Sun', exact: true });
  const water = page.getByRole('button', { name: 'Water', exact: true });
  await expect(sun).toBeVisible();
  await sun.click();
  await sun.click();
  await expect(page.locator('.bubble')).toHaveText('Trees need sun and water! ☀️💧');
  for (let i = 0; i < 4; i++) await water.click();
  await sun.click();
  await sun.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You grew a tree.');
  await expect(page.locator('.bubble')).toHaveText('Look how tall it grew! 🌳');
});
```

Run: `npm run build && npm run test:e2e`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/things/tree.js src/things/index.js tests/unit/tree.test.js tests/unit/volcano.test.js tests/e2e/thing.spec.js
git commit -m "Add the Tree toy: sun and water grow it through the seasons, and its roots and rings"
```

---
### Task 7: The Mushroom

**Files:**
- Create: `src/things/mushroom.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/mushroom.test.js` (new), `tests/e2e/thing.spec.js`

The mushroom's stage scale is 1.9 (the largest allowed), so a baby at distance 0.85 stands about 1.6 from the middle. The spots below keep every baby off Ola's spot and inside the plinth's ring of trees and bushes (radius 2.15).

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/mushroom.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, BABIES, POP_DELAY, CALM_POP_DELAY, BABY_SPOTS } from '../../src/things/mushroom.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const mushroom = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  const babies = mushroom.model.children.filter((c) => c.name === 'Baby');
  return { mushroom, onDone, babies, spores: mushroom.model.getObjectByName('Spores'), cap: mushroom.model.getObjectByName('Cap') };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const shown = (babies) => babies.filter((b) => b.visible).length;

describe('mushroom toy', () => {
  it('is a big mushroom with five hidden babies, and no meter', () => {
    const { mushroom, babies } = make();
    expect(mushroom.model.name).toBe('Thing:mushroom');
    expect(mushroom.kind ?? 'tap').toBe('tap');
    expect('meter' in mushroom).toBe(false);
    expect(babies).toHaveLength(BABIES);
    expect(shown(babies)).toBe(0);
    expect(mushroom.size.height).toBeCloseTo(0.91, 1);   // the big mushroom only, for the stage
  });

  it('puffs spores and squashes its cap, and a baby pops up a moment later', () => {
    const { mushroom, babies, spores, cap } = make();
    expect(mushroom.press()).toBe(true);
    expect(spores.visible).toBe(true);
    mushroom.update(0.1, 0);
    expect(cap.scale.y).toBeLessThan(1);
    run(mushroom, POP_DELAY - 0.3);
    expect(shown(babies)).toBe(0);
    expect(cap.scale.y).toBe(1);
    run(mushroom, 0.4);
    expect(shown(babies)).toBe(1);
    run(mushroom, 1);
    expect(babies[0].scale.x).toBeCloseTo(BABY_SPOTS[0][2], 2);
  });

  it('pops babies one after another, even for quick puffs', () => {
    const { mushroom, babies } = make();
    mushroom.press();
    mushroom.press();
    run(mushroom, POP_DELAY + 0.05);
    expect(shown(babies)).toBe(1);
    run(mushroom, 0.3);
    expect(shown(babies)).toBe(2);
  });

  it('never puts a baby where Ola stands, and keeps them inside the plinth’s trees', () => {
    const ola = Math.atan2(0.4, 2.0);                  // Ola's spot on the stage, toward the front right
    for (const baby of make().babies) {
      const angle = Math.atan2(baby.position.z, baby.position.x);
      expect(Math.abs(Math.atan2(Math.sin(angle - ola), Math.cos(angle - ola)))).toBeGreaterThan(0.8);
      expect(Math.hypot(baby.position.x, baby.position.z)).toBeLessThan(1.0);
    }
  });

  it('is done when all five have popped, once; then the next puff starts over', () => {
    const { mushroom, onDone, babies } = make();
    for (let i = 0; i < BABIES; i++) mushroom.press();
    expect(mushroom.press()).toBe(false);             // five are on their way already
    run(mushroom, 2);
    expect(shown(babies)).toBe(BABIES);
    expect(onDone).toHaveBeenCalledTimes(1);
    mushroom.press();
    expect(shown(babies)).toBe(0);
    run(mushroom, 1);
    expect(shown(babies)).toBe(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('with reduced motion pops babies sooner at full size, and keeps the cap still', () => {
    const { mushroom, babies, cap } = make({ reduceMotion: () => true });
    mushroom.press();
    run(mushroom, CALM_POP_DELAY + 0.05);
    expect(babies[0].visible).toBe(true);
    expect(babies[0].scale.x).toBeCloseTo(BABY_SPOTS[0][2]);
    expect(cap.scale.y).toBe(1);
  });

  it('has a cut-away: spores up high, threads under the ground, a baby at the grass', () => {
    const { mushroom } = make();
    const { group, steps, olaSpot } = mushroom.inside;
    expect(group.name).toBe('MushroomInside');
    const [spores, threads, popUp] = steps;
    expect(spores.y).toBeGreaterThan(1);
    expect(threads.y).toBeLessThan(0);
    expect(popUp.y).toBeGreaterThan(0);
    expect(popUp.y).toBeLessThan(0.6);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('runs glowing dots along the threads, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { mushroom } = make({ reduceMotion: () => reduce });
      mushroom.inside.group.visible = true;
      const dot = mushroom.inside.group.getObjectByName('ThreadDots').children[0];
      mushroom.update(0.016, 0);
      const x = dot.position.x;
      mushroom.update(0.016, 1);
      expect(dot.position.x !== x).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('mushroom')).createThing).toBe('function');
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/mushroom.test.js`
Expected: FAIL (`src/things/mushroom.js` does not exist).

- [ ] **Step 3: Implement**

Create `src/things/mushroom.js`:

```js
// The Mushroom (spec §9): tap Puff! and it puffs spores; where they land, baby mushrooms pop up.
// Look inside: the web of threads under the ground that mushrooms grow from.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften } from '../core/soften.js';
import { mat, put, cutBlock, flat, strip, flowDots, createBurst, pop, castShadows, GROUND, OLA_ON_BLOCK } from './parts.js';

export const BABIES = 5;
export const POP_DELAY = 0.8;        // seconds from a puff until its baby pops up
export const CALM_POP_DELAY = 0.3;
export const POP_GAP = 0.15;         // quick puffs still pop their babies one after another
const POP_SECONDS = 0.45;
const SQUASH_SECONDS = 0.35;
const CAP_Y = 0.494;
// Where the babies pop up: [degrees from +x toward +z, distance, size]. Around the mushroom, away from Ola (near 11°)
// and inside the plinth's trees and bushes.
export const BABY_SPOTS = [[70, 0.8, 0.5], [135, 0.8, 0.4], [195, 0.85, 0.45], [250, 0.85, 0.36], [310, 0.95, 0.42]];
const CAPS = ['#e0705a', '#e8935a', '#d9654f'];

/** The island mushroom: stem, cap and white dots. The cap is its own group, so a puff can squash it. */
function buildMushroom(capColor = '#e0705a') {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8), mat('#f4ead8')), 0, 0.26, 0));
  const cap = new THREE.Group();
  cap.name = 'Cap';
  cap.position.y = CAP_Y;
  cap.add(new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(capColor)));
  const dot = mat('#fff6e8');
  for (const [x, y, z] of [[0.156, 0.286, 0.195], [-0.195, 0.26, 0.065], [0.026, 0.364, -0.195], [0.26, 0.182, -0.13]]) {
    cap.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.0585, 6, 4), dot), x, y, z));
  }
  g.add(cap);
  return { group: g, cap };
}

const THREADS = [
  [[0, 0], [-0.4, -0.35]], [[-0.4, -0.35], [-0.95, -0.45]], [[-0.4, -0.35], [-0.6, -0.9]], [[-0.95, -0.45], [-1.0, 0]],
  [[-0.6, -0.9], [-1.25, -1.0]], [[0, 0], [0.35, -0.5]], [[0.35, -0.5], [0.95, -0.4]], [[0.35, -0.5], [0.5, -1.05]],
  [[0.95, -0.4], [1.3, 0]], [[0.5, -1.05], [1.15, -1.1]], [[0, 0], [0.02, -0.7]],
];

/** The cut-away: the back half of the mushroom on a cut block, the web of threads under it, and two babies. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'MushroomInside';
  g.add(cutBlock());
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8, 1, false, Math.PI / 2, Math.PI), mat('#f4ead8')), 0, GROUND + 0.26, 0));
  g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, Math.PI, Math.PI, 0, Math.PI / 2), mat('#e0705a')), 0, GROUND + CAP_Y, 0));
  // the cut face: the stem, and the cap's soft inside
  g.add(flat([[-0.169, GROUND], [0.169, GROUND], [0.13, GROUND + CAP_Y], [-0.13, GROUND + CAP_Y]], '#fbf3e4'));
  const arc = Array.from({ length: 13 }, (_, i) => {
    const a = (Math.PI * i) / 12;
    return [Math.cos(a) * 0.416, GROUND + CAP_Y + Math.sin(a) * 0.416];
  });
  g.add(flat(arc, '#f7dccb', 0.006));
  for (const [a, b] of THREADS) g.add(strip(a, b, 0.035, '#fbf5ea'));
  // two babies where the threads reach the grass
  for (const [x, s] of [[-1.0, 0.35], [1.3, 0.45]]) {
    const baby = buildMushroom().group;
    baby.position.set(x, GROUND, -0.15);
    baby.scale.setScalar(s);
    g.add(baby);
  }
  const dots = { count: 3, color: '#bfffe0', size: 0.04, speed: 0.4 };
  const threads = [
    flowDots([[0, 0, 0.02], [-0.4, -0.35, 0.02], [-0.95, -0.45, 0.02], [-1.0, 0, 0.02]], dots),
    flowDots([[0, 0, 0.02], [0.35, -0.5, 0.02], [0.95, -0.4, 0.02], [1.3, 0, 0.02]], dots),
  ];
  for (const flow of threads) flow.group.name = 'ThreadDots';
  const spores = flowDots([[0.2, GROUND + 0.95, 0.1], [0.6, GROUND + 1.3, 0.1], [1.05, GROUND + 1.5, 0.1]], { count: 4, color: '#f4e3c1', size: 0.035, speed: 0.3 });
  for (const flow of [...threads, spores]) g.add(flow.group);
  soften(g);
  return {
    group: g,
    flows: [...threads, spores],
    steps: [new THREE.Vector3(0.6, GROUND + 1.35, 0.1), new THREE.Vector3(-0.5, -0.45, 0.05), new THREE.Vector3(1.3, GROUND + 0.35, -0.1)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time all five babies have popped up (the page awards the sticker the first time)
 * @param reduceMotion babies pop sooner, at full size, and the cap keeps still, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:mushroom';
  const main = buildMushroom();
  model.add(main.group);
  const size = restingSize(model);                  // the big mushroom only: the babies come later
  const babies = BABY_SPOTS.map(([degrees, distance, scale], i) => {
    const baby = buildMushroom(CAPS[i % CAPS.length]).group;
    baby.name = 'Baby';
    const a = THREE.MathUtils.degToRad(degrees);
    baby.position.set(Math.cos(a) * distance, 0, Math.sin(a) * distance);
    baby.rotation.y = rand() * Math.PI * 2;
    baby.scale.setScalar(1e-3);
    baby.visible = false;
    baby.userData = { full: scale, t: null };       // t: seconds since it popped up
    model.add(baby);
    return baby;
  });
  const spores = createBurst({ name: 'Spores', count: 24, colors: ['#f4e3c1', '#e9d2a6', '#fff6e8'], size: 0.035, rise: 1.3, spread: 1.1, gravity: 0.5, seconds: 1.6, rand });
  model.add(spores.mesh);
  soften(model);
  castShadows(model);
  const cut = cutAway();
  const SPORES_FROM = new THREE.Vector3(0, CAP_Y + 0.45, 0);
  const queue = [];        // seconds until each puffed baby pops up, in order
  let popped = 0;
  let squash = null;       // seconds into the cap's squash
  let done = false;

  function popNext() {
    const baby = babies[popped];
    popped += 1;
    baby.visible = true;
    baby.userData.t = 0;
    if (popped === BABIES) {
      done = true;
      spores.start(SPORES_FROM, { calm: reduceMotion() });
      onDone();
    }
  }
  function startOver() {   // after all five, the next puff starts a new patch
    done = false;
    popped = 0;
    for (const baby of babies) {
      baby.visible = false;
      baby.userData.t = null;
      baby.scale.setScalar(1e-3);
    }
  }

  return {
    model,
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    /** Puff! False while five babies are already on their way. */
    press() {
      if (done) startOver();
      if (popped + queue.length >= BABIES) return false;
      const calm = reduceMotion();
      queue.push(Math.max(calm ? CALM_POP_DELAY : POP_DELAY, (queue.at(-1) ?? 0) + POP_GAP));
      spores.start(SPORES_FROM, { calm });
      squash = calm ? null : 0;
      return true;
    },
    update(dt, time) {
      for (let i = 0; i < queue.length; i++) queue[i] -= dt;
      while (queue.length && queue[0] <= 0) {
        queue.shift();
        popNext();
      }
      const calm = reduceMotion();
      for (const baby of babies) {
        if (baby.userData.t === null) continue;
        baby.userData.t += dt;
        const k = calm ? 1 : Math.min(1, baby.userData.t / POP_SECONDS);
        baby.scale.setScalar(Math.max(1e-3, baby.userData.full * pop(k)));
      }
      if (squash !== null) {
        squash += dt;
        const k = Math.min(1, squash / SQUASH_SECONDS);
        const s = k < 1 ? Math.sin(Math.PI * k) * 0.18 : 0;
        main.cap.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
        if (k >= 1) squash = null;
      }
      spores.update(dt);
      if (cut.group.visible) cut.flows.forEach((flow) => flow.update(time, calm));
    },
  };
}
```

In `src/things/index.js`, add `mushroom: () => import('./mushroom.js'),` to `THING_MODULES`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 5: Browser test**

Append to `tests/e2e/thing.spec.js` (above the `reduced motion` describe):

```js
test('puffing the Mushroom pops up babies and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/mushroom/');
  const puff = page.getByRole('button', { name: 'Puff!' });
  await expect(puff).toBeVisible();
  for (let i = 0; i < 5; i++) await puff.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You spread the spores.', { timeout: 45_000 });
});
```

Run: `npm run build && npm run test:e2e`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/things/mushroom.js src/things/index.js tests/unit/mushroom.test.js tests/e2e/thing.spec.js
git commit -m "Add the Mushroom toy: puff spores to pop up babies, and its web of threads"
```

---
### Task 8: The Crystal

**Files:**
- Create: `src/things/crystal.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/crystal.test.js` (new), `tests/e2e/thing.spec.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/crystal.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, STEPS, DROP_SECONDS, SIDES, SEED } from '../../src/things/crystal.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const crystal = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  const get = (name) => crystal.model.getObjectByName(name);
  const falling = () => crystal.model.children.filter((c) => c.name === 'Drop' && c.visible).length;
  return { crystal, onDone, get, falling };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const land = (crystal) => run(crystal, DROP_SECONDS + 0.1);

describe('crystal toy', () => {
  it('starts as a small seed crystal in a dish of salty water', () => {
    const { crystal, get } = make();
    expect(crystal.model.name).toBe('Thing:crystal');
    expect(get('Dish')).toBeTruthy();
    expect(get('Point:0').scale.y).toBeCloseTo(SEED);
    for (let i = 1; i <= SIDES.length; i++) expect(get(`Point:${i}`).visible).toBe(false);
    expect(crystal.meter).toBe(0);
    expect(crystal.size.height).toBeGreaterThan(1.1);   // fully grown, for the stage
  });

  it('drops water that falls into the dish, and grows one step when it lands', () => {
    const { crystal, falling } = make();
    expect(crystal.press()).toBe(true);
    expect(falling()).toBe(1);
    expect(crystal.meter).toBe(0);
    land(crystal);
    expect(falling()).toBe(0);
    expect(crystal.meter).toBeCloseTo(1 / STEPS);
  });

  it('grows a new face with each drop from the second on', () => {
    const { crystal, get } = make();
    crystal.press();
    land(crystal);
    expect(get('Point:1').visible).toBe(false);
    crystal.press();
    land(crystal);
    expect(get('Point:1').visible).toBe(true);
    run(crystal, 1);
    expect(get('Point:1').scale.y).toBeCloseTo(1);
    expect(get('Point:0').scale.y).toBeGreaterThan(0.5);
  });

  it('is done after six drops, even quick ones: it flares and sparkles, once', () => {
    const { crystal, onDone, get } = make();
    for (let i = 0; i < STEPS; i++) expect(crystal.press()).toBe(true);
    expect(crystal.press()).toBe(false);           // six drops are falling already
    land(crystal);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(crystal.meter).toBe(1);
    expect(get('Sparkle').visible).toBe(true);
    expect(get('Point:0').children[0].material.emissiveIntensity).toBeGreaterThan(0.6);
    for (let i = 1; i <= SIDES.length; i++) expect(get(`Point:${i}`).visible).toBe(true);
  });

  it('starts over with the next drop once it is grown', () => {
    const { crystal, get } = make();
    for (let i = 0; i < STEPS; i++) crystal.press();
    land(crystal);
    crystal.press();
    expect(crystal.meter).toBe(0);
    expect(get('Point:1').visible).toBe(false);
    land(crystal);
    expect(crystal.meter).toBeCloseTo(1 / STEPS);
  });

  it('with reduced motion grows at once, without a falling drop', () => {
    const { crystal, falling, get } = make({ reduceMotion: () => true });
    crystal.press();
    expect(falling()).toBe(0);
    expect(crystal.meter).toBeCloseTo(1 / STEPS);
    crystal.press();
    crystal.update(0.016, 0);
    expect(get('Point:1').scale.y).toBe(1);
    expect(get('Point:0').scale.y).toBeCloseTo(SEED + (1 - SEED) * (2 / STEPS));
  });

  it('has a cut-away: a lattice of tiny pieces, with one more joining at the top', () => {
    const { crystal } = make();
    const { group, steps, olaSpot } = crystal.inside;
    expect(group.name).toBe('CrystalInside');
    const atoms = [];
    group.traverse((o) => { if (o.name === 'Atom') atoms.push(o); });
    expect(atoms).toHaveLength(27);
    const [piece, lineUp, faces] = steps;
    expect(piece.y).toBeLessThan(lineUp.y);
    expect(lineUp.y).toBeLessThan(faces.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('flies the joining piece in, and holds it still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { crystal } = make({ reduceMotion: () => reduce });
      crystal.inside.group.visible = true;
      const piece = crystal.inside.group.getObjectByName('JoiningPiece').children[0];
      crystal.update(0.016, 0);
      const y = piece.position.y;
      crystal.update(0.016, 1);
      expect(piece.position.y !== y).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('crystal')).createThing).toBe('function');
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/crystal.test.js`
Expected: FAIL (`src/things/crystal.js` does not exist).

- [ ] **Step 3: Implement**

Create `src/things/crystal.js`:

```js
// The Crystal (spec §9): add salty water drop by drop, and the crystal grows face by face.
// Look inside: tiny pieces stacked in the same pattern again and again, and a new piece joining.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften } from '../core/soften.js';
import { mat, put, cutBlock, flowDots, createBurst, approach, pop, castShadows, GROUND, OLA_ON_BLOCK } from './parts.js';

export const STEPS = 6;
export const DROP_SECONDS = 0.45;
export const SEED = 0.3;            // the main point's height before any water, as a share of its full height
const DISH_TOP = 0.1;
const DROP_FROM = 2.0;
const DROP_AT = new THREE.Vector3(0.38, 0, 0.25);    // where drops fall into the dish, clear of the points
const POP_SECONDS = 0.4;
const GLOW = 0.35;                  // the glass's usual glow; it flares when the crystal is done
const FLARE_SECONDS = 1.5;
const UP = new THREE.Vector3(0, 1, 0);
// The main point, then side points that join one per drop from the second on:
// [degrees from +x toward +z, lean in degrees, radius, height, distance from the middle].
const MAIN = [0, 0, 0.17, 1.0, 0];
export const SIDES = [[120, 28, 0.11, 0.62, 0.17], [200, 32, 0.1, 0.52, 0.16], [260, 24, 0.12, 0.7, 0.18], [320, 30, 0.09, 0.45, 0.15], [60, 34, 0.1, 0.5, 0.16]];

const glassMat = () => mat('#9b7bff', { roughness: 0.25, metalness: 0.1, emissive: '#3a1f99', emissiveIntensity: GLOW });

/** One crystal point: a six-sided prism with a pointed tip, standing on its base in the dish (scale y grows it). */
function point([degrees, lean, r, h, distance], glass) {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), glass), 0, h / 2, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.6, 6), glass), 0, h + r * 0.8, 0));
  const a = THREE.MathUtils.degToRad(degrees);
  const tilt = THREE.MathUtils.degToRad(lean);
  g.position.set(Math.cos(a) * distance, DISH_TOP, Math.sin(a) * distance);
  g.quaternion.setFromUnitVectors(UP, new THREE.Vector3(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a)));
  return g;
}

/** A stone dish with salty water in it. */
function dish() {
  const g = new THREE.Group();
  g.name = 'Dish';
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.62, DISH_TOP, 24), mat('#b9c2cc')), 0, DISH_TOP / 2, 0));
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.01, 24), mat('#9fd3f0', { transparent: true, opacity: 0.8, roughness: 0.2 })), 0, DISH_TOP + 0.002, 0));
  return g;
}

const SPACING = 0.32;
const LATTICE = new THREE.Vector3(0.55, GROUND + 0.1, -0.55);     // the middle of the lattice's bottom layer
/** Lattice spot (i, j, k): i and k go 0..2 across, j counts layers up from the bottom. */
const spot = (i, j, k) => LATTICE.clone().add(new THREE.Vector3((i - 1) * SPACING, j * SPACING, (k - 1) * SPACING));

/** The cut-away: a small crystal under a magnifying glass, and what the glass shows, a lattice of tiny pieces. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'CrystalInside';
  g.add(cutBlock());
  const small = new THREE.Group();
  const glass = glassMat();
  small.add(point(MAIN, glass), point(SIDES[0], glass), point(SIDES[2], glass));
  small.position.set(-0.75, GROUND - DISH_TOP * 0.45, -0.35);
  small.scale.setScalar(0.45);
  g.add(small);
  const wood = mat('#5b4a44');
  g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 28), wood), -0.75, GROUND + 0.35, -0.05));
  const handle = put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), wood), -0.42, GROUND + 0.02, -0.05);
  handle.rotation.z = Math.PI / 4;
  g.add(handle);
  // the lattice: two kinds of piece, side by side in every direction, joined by sticks
  const ball = new THREE.SphereGeometry(0.09, 10, 8);
  const kinds = [mat('#9b7bff'), mat('#f4f0ff')];
  const stick = mat('#d8d2ee');
  const rod = (from, to) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, SPACING, 6), stick);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, to.clone().sub(from).normalize());
    return mesh;
  };
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      for (let k = 0; k < 3; k++) {
        const atom = new THREE.Mesh(ball, kinds[(i + j + k) % 2]);
        atom.name = 'Atom';
        atom.position.copy(spot(i, j, k));
        g.add(atom);
        if (i < 2) g.add(rod(spot(i, j, k), spot(i + 1, j, k)));
        if (j < 2) g.add(rod(spot(i, j, k), spot(i, j + 1, k)));
        if (k < 2) g.add(rod(spot(i, j, k), spot(i, j, k + 1)));
      }
    }
  }
  const joining = flowDots([[1.3, GROUND + 1.7, -0.55], spot(1, 3, 1).toArray()], { count: 1, color: '#9b7bff', size: 0.09, speed: 0.4 });
  joining.group.name = 'JoiningPiece';
  g.add(joining.group);
  soften(g);
  return {
    group: g,
    joining,
    steps: [spot(0, 0, 2).add(new THREE.Vector3(0, 0, 0.1)), spot(1, 1, 2).add(new THREE.Vector3(0, 0, 0.1)), spot(1, 3, 1)],
    olaSpot: OLA_ON_BLOCK.clone(),
  };
}

/**
 * @param onDone called each time the crystal is fully grown (the page awards the sticker the first time)
 * @param reduceMotion the crystal grows at once, without a falling drop, when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = new THREE.Group();
  model.name = 'Thing:crystal';
  const glass = glassMat();
  const points = [MAIN, ...SIDES].map((spec, i) => {
    const p = point(spec, glass);
    p.name = `Point:${i}`;
    return p;
  });
  const [main, ...sides] = points;
  model.add(dish(), ...points);
  soften(model);
  castShadows(model);
  const size = restingSize(model);                  // fully grown, every point out
  main.scale.set(0.7 + 0.3 * SEED, SEED, 0.7 + 0.3 * SEED);
  for (const side of sides) side.visible = false;
  const drops = Array.from({ length: STEPS }, () => {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mat('#9fd3f0', { roughness: 0.2 }));
    drop.name = 'Drop';
    drop.scale.set(1, 1.4, 1);
    drop.visible = false;
    drop.userData.t = null;                         // seconds it has been falling
    model.add(drop);
    return drop;
  });
  const sparkle = createBurst({ name: 'Sparkle', count: 28, colors: ['#e9ddff', '#ffffff', '#ffd6f5'], size: 0.04, rise: 1.8, spread: 1, gravity: 1.4, seconds: 1.6, glow: true, rand });
  model.add(sparkle.mesh);
  const cut = cutAway();
  let grown = 0;
  let shownMain = SEED;
  let flare = 0;                                    // 1 → 0 after the crystal is done
  const sideT = sides.map(() => null);              // seconds since each side point joined

  const falling = () => drops.filter((d) => d.userData.t !== null).length;
  function growOne() {
    grown += 1;
    if (grown >= 2) sideT[grown - 2] = 0;           // from the second drop on, a new face joins
    if (grown === STEPS) {
      flare = 1;
      sparkle.start(new THREE.Vector3(0, 1.1, 0), { calm: reduceMotion() });
      onDone();
    }
  }
  function startOver() {                            // a grown crystal: the next drop starts a new one
    grown = 0;
    sideT.fill(null);
    for (const side of sides) side.visible = false;
  }

  return {
    model,
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    get meter() { return grown / STEPS; },
    /** Add a drop. False while the last drops it needs are still falling. */
    press() {
      if (grown >= STEPS) startOver();
      if (grown + falling() >= STEPS) return false;
      if (reduceMotion()) {
        growOne();
        return true;
      }
      const drop = drops.find((d) => d.userData.t === null);
      drop.userData.t = 0;
      drop.position.set(DROP_AT.x, DROP_FROM, DROP_AT.z);
      drop.visible = true;
      return true;
    },
    update(dt, time) {
      for (const drop of drops) {
        if (drop.userData.t === null) continue;
        drop.userData.t += dt;
        const k = Math.min(1, drop.userData.t / DROP_SECONDS);
        drop.position.y = DROP_FROM + (DISH_TOP - DROP_FROM) * k * k;
        if (k >= 1) {
          drop.userData.t = null;
          drop.visible = false;
          growOne();
        }
      }
      const calm = reduceMotion();
      const target = SEED + (1 - SEED) * (grown / STEPS);
      shownMain = calm ? target : approach(shownMain, target, dt, 6);
      main.scale.set(0.7 + 0.3 * shownMain, shownMain, 0.7 + 0.3 * shownMain);
      sides.forEach((side, i) => {
        if (sideT[i] === null) return;
        sideT[i] += dt;
        side.visible = true;
        const k = calm ? 1 : Math.min(1, sideT[i] / POP_SECONDS);
        side.scale.setScalar(Math.max(1e-3, pop(k)));
      });
      flare = Math.max(0, flare - dt / FLARE_SECONDS);
      glass.emissiveIntensity = GLOW + (calm ? 0 : 0.8 * flare);
      sparkle.update(dt);
      if (cut.group.visible) cut.joining.update(time, calm);
    },
  };
}
```

In `src/things/index.js`, add `crystal: () => import('./crystal.js'),` to `THING_MODULES`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 5: Browser test**

Append to `tests/e2e/thing.spec.js` (above the `reduced motion` describe):

```js
test('adding water grows the Crystal and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/crystal/');
  const add = page.getByRole('button', { name: 'Add water' });
  await expect(add).toBeVisible();
  for (let i = 0; i < 6; i++) await add.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You grew a crystal.', { timeout: 45_000 });
});
```

Run: `npm run build && npm run test:e2e`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/things/crystal.js src/things/index.js tests/unit/crystal.test.js tests/e2e/thing.spec.js
git commit -m "Add the Crystal toy: drops of salty water grow it face by face, and its lattice"
```

---
### Task 9: The Rainbow

**Files:**
- Create: `src/things/rainbow.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/rainbow.test.js` (new), `tests/e2e/thing.spec.js`

The scene turns the rainbow 90° on the stage (`STAGE_TURN`), so model +z (the side the arc faces, "behind you") points toward the camera, and model −x points to stage +z. The sun's arc sits at model x = −0.95 and at least 1.2 up, which keeps it clear of Ola's head at both ends.

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/rainbow.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, sunPosition, RAIN_SECONDS, SHOW_SECONDS, CALM_SHOW_SECONDS, HINT_SECONDS } from '../../src/things/rainbow.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const onHint = vi.fn();
  const rainbow = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, onHint, ...opts });
  const get = (name) => rainbow.model.getObjectByName(name);
  const opacity = () => get('RainbowBands').children[0].material.opacity;
  return { rainbow, onDone, onHint, get, opacity };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };

describe('rainbow toy', () => {
  it('starts with a cloud, the sun in front of you, and no rain or rainbow', () => {
    const { rainbow, get, opacity } = make();
    rainbow.update(0.016, 0);
    expect(rainbow.model.name).toBe('Thing:rainbow');
    expect(rainbow.kind).toBe('slide');
    expect('meter' in rainbow).toBe(false);
    expect(get('RainCloud')).toBeTruthy();
    expect(get('Rain').visible).toBe(false);
    expect(get('RainbowBands').visible).toBe(false);
    expect(opacity()).toBe(0);
    expect(get('Sun').position.z).toBeLessThan(0);
    expect(rainbow.size.radius).toBeCloseTo(1.26, 1);    // the rainbow alone, for the stage
  });

  it('moves the sun on an arc from in front of you, over the top, to behind you', () => {
    expect(sunPosition(0).z).toBeCloseTo(-1.6);
    expect(sunPosition(1).z).toBeCloseTo(1.6);
    expect(sunPosition(0.5).y).toBeGreaterThan(sunPosition(0).y);
  });

  it('makes no rainbow from rain alone, and Ola hints once', () => {
    const { rainbow, get, onHint, opacity } = make();
    rainbow.press();
    run(rainbow, HINT_SECONDS + 0.5);
    expect(get('Rain').visible).toBe(true);
    expect(opacity()).toBe(0);
    expect(onHint).toHaveBeenCalledTimes(1);
    run(rainbow, HINT_SECONDS + 0.5);
    expect(onHint).toHaveBeenCalledTimes(1);           // not again until the child does something
  });

  it('makes no rainbow from the sun behind you with no rain, and Ola hints', () => {
    const { rainbow, onHint, opacity } = make();
    rainbow.slide(1);
    run(rainbow, HINT_SECONDS + 0.5);
    expect(opacity()).toBe(0);
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('fades the rainbow in with rain and the sun behind you, then it is done, once', () => {
    const { rainbow, onDone, opacity, get } = make();
    rainbow.press();
    rainbow.slide(1);
    run(rainbow, SHOW_SECONDS / 2);
    expect(opacity()).toBeGreaterThan(0);
    expect(opacity()).toBeLessThan(1);
    expect(onDone).not.toHaveBeenCalled();
    run(rainbow, SHOW_SECONDS);
    expect(opacity()).toBe(1);
    expect(get('RainbowBands').visible).toBe(true);
    run(rainbow, 2);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('fades when the sun goes back in front or the rain stops; it can come back', () => {
    const { rainbow, onDone, opacity } = make();
    rainbow.press();
    rainbow.slide(1);
    run(rainbow, 2);
    rainbow.slide(0);
    run(rainbow, 2);
    expect(opacity()).toBe(0);
    rainbow.slide(1);
    run(rainbow, 2);
    expect(onDone).toHaveBeenCalledTimes(2);
    run(rainbow, RAIN_SECONDS);
    expect(opacity()).toBe(0);
  });

  it('with reduced motion the sun jumps and the rainbow shows quickly', () => {
    const { rainbow, onDone, get } = make({ reduceMotion: () => true });
    rainbow.press();
    rainbow.slide(1);
    rainbow.update(0.016, 0);
    expect(get('Sun').position.z).toBeCloseTo(1.6);
    run(rainbow, CALM_SHOW_SECONDS + 0.1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('has a cut-away: white light into a raindrop, and colours out, from high to low', () => {
    const { rainbow } = make();
    const { group, steps, olaSpot } = rainbow.inside;
    expect(group.name).toBe('RainbowInside');
    expect(group.getObjectByName('Raindrop')).toBeTruthy();
    const [white, into, out] = steps;
    expect(white.x).toBeLessThan(into.x);
    expect(white.y).toBeGreaterThan(into.y);
    expect(out.y).toBeLessThan(into.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('runs light dots through the drop, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { rainbow } = make({ reduceMotion: () => reduce });
      rainbow.inside.group.visible = true;
      const dot = rainbow.inside.group.getObjectByName('LightDots').children[0];
      rainbow.update(0.016, 0);
      const x = dot.position.x;
      rainbow.update(0.016, 1);
      expect(dot.position.x !== x).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('rainbow')).createThing).toBe('function');
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/rainbow.test.js`
Expected: FAIL (`src/things/rainbow.js` does not exist).

- [ ] **Step 3: Implement**

Create `src/things/rainbow.js`:

```js
// The Rainbow (spec §9): make rain, then slide the sun behind you, and a rainbow appears in the rain.
// Look inside: white light goes into a raindrop, bends, bounces off the back and comes out split into colours.
import * as THREE from 'three';
import { restingSize } from '../island/models.js';
import { soften, softenColor } from '../core/soften.js';
import { mat, put, cutBlock, strip, flowDots, approach, castShadows, GROUND, OLA_ON_BLOCK } from './parts.js';

export const RAIN_SECONDS = 12;
export const BEHIND = 0.75;           // the sun counts as behind you from here on the slider
export const SHOW_SECONDS = 1.2;      // the rainbow fades in (and out) this long
export const CALM_SHOW_SECONDS = 0.3;
export const HINT_SECONDS = 4;        // this long played the wrong way, and Ola gives a hint
const DROPS = 40;
const CLOUD_Y = 1.75;
const RAIN_TOP = CLOUD_Y - 0.25;
const BANDS = ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'];

/** Where the sun is for a slider value: 0 is in front of you (behind the rainbow), 1 is behind you (on your side of it). */
export function sunPosition(value, target = new THREE.Vector3()) {
  const a = value * Math.PI;
  return target.set(-0.95, 1.2 + 1.2 * Math.sin(a), -1.6 * Math.cos(a));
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
  g.add(cutBlock());
  const R = 0.7;
  const middle = [0.2, GROUND + 1.0];
  const at = (dx, dy) => [middle[0] + R * dx, middle[1] + R * dy];
  const enter = at(-0.72, 0.55);
  const back = at(0.78, 0.1);
  const exit = at(-0.6, -0.8);
  const Z = -0.6;                     // the drop and its light stand back from the cut face, on the block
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
  const from = [-2.0, GROUND + 2.0];
  g.add(strip(from, enter, 0.07, white, Z), strip(enter, back, 0.05, white, Z), strip(back, exit, 0.05, white, Z));
  BANDS.forEach((color, i) => g.add(strip(exit, [-1.0, GROUND + 0.75 - i * 0.11], 0.05, color, Z + 0.001 * i)));
  const light = flowDots(
    [[...from, Z + 0.02], [...enter, Z + 0.02], [...back, Z + 0.02], [...exit, Z + 0.02], [-1.0, GROUND + 0.47, Z + 0.02]],
    { count: 4, color: white, size: 0.05, speed: 0.3 },
  );
  light.group.name = 'LightDots';
  g.add(light.group);
  soften(g);
  return {
    group: g,
    light,
    steps: [new THREE.Vector3(-1.4, GROUND + 1.85, Z + 0.05), new THREE.Vector3(enter[0], enter[1], Z + 0.05), new THREE.Vector3(-0.8, GROUND + 0.35, Z + 0.05)],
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
  sunPosition(0, sunBall.position);

  return {
    model,
    kind: 'slide',
    size,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    /** Make rain: it rains for RAIN_SECONDS. */
    press() {
      rainLeft = RAIN_SECONDS;
      hinted = false;
      return true;
    },
    /** Move the sun: 0 in front of you, 1 behind you. */
    slide(value) {
      sunTarget = Math.min(1, Math.max(0, value));
      hinted = false;
    },
    update(dt, time) {
      const calm = reduceMotion();
      rainLeft = Math.max(0, rainLeft - dt);
      const raining = rainLeft > 0;
      sunAt = calm ? sunTarget : approach(sunAt, sunTarget, dt, 8);
      sunPosition(sunAt, sunBall.position);
      const behind = sunAt >= BEHIND;
      const step = dt / (calm ? CALM_SHOW_SECONDS : SHOW_SECONDS);
      show = raining && behind ? Math.min(1, show + step) : Math.max(0, show - step);
      if (show >= 1 && !shown) {
        shown = true;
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
```

In `src/things/index.js`, add `rainbow: () => import('./rainbow.js'),` to `THING_MODULES`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: all pass (`thing-scene.test.js`'s fit test for `river` and `tree` uses the island models, not the modules).

- [ ] **Step 5: Browser test**

Append to `tests/e2e/thing.spec.js` (above the `reduced motion` describe):

```js
test('rain with the sun behind you makes the Rainbow and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/rainbow/');
  const rain = page.getByRole('button', { name: 'Make rain' });
  await expect(rain).toBeVisible();
  await rain.click();
  await page.getByRole('slider', { name: 'Sun' }).fill('100');
  await expect(page.locator('.sticker')).toContainText('New sticker! You made a rainbow.', { timeout: 45_000 });
  await expect(page.locator('.bubble')).toHaveText('Look! A rainbow! 🌈');
});
```

Run: `npm run build && npm run test:e2e`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/things/rainbow.js src/things/index.js tests/unit/rainbow.test.js tests/e2e/thing.spec.js
git commit -m "Add the Rainbow toy: rain and a sun slider make it appear, and light in a raindrop"
```

---

### Task 10: Browser checks, docs and the full run

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-12-28-curiola-v1-design.md`
- Modify (only if the screenshots show a problem): the toy modules, `src/styles/base.css`

- [ ] **Step 1: Run everything**

Run: `npm test && npm run build && node scripts/check-budget.js && npm run test:e2e`
Expected: all pass; the budget check prints the first-load size under 300 KB (it should barely move: the toys are lazy chunks). Report the numbers.

- [ ] **Step 2: Screenshots for review**

Build, then run `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` in the background. Write a throwaway Playwright script in `/tmp/curiola-p4b/`: seed localStorage like `returning` in `thing.spec.js`, and launch Chromium with `--use-angle=metal`. At 1280 × 800, for each of `mountain`, `tree`, `mushroom`, `crystal`, `rainbow`, save:
- `<slug>-start.png`: 1 s after the page loads;
- `<slug>-done.png`: just after the done moment. For the mountain, hold the mouse on Push! for 3.5 s. For the tree, click Sun 4× and Water 4×. For the mushroom, click Puff! 5×, then wait 1.6 s. For the crystal, click Add water 6×, then wait 0.7 s. For the rainbow, click Make rain, fill the slider to 100, then wait 1.6 s;
- `<slug>-inside.png`: 1 s after clicking 🔍 Look inside.

At 390 × 844, also save `tree-phone.png` and `rainbow-phone.png` (start state).

Look at each with Read and check:
- the grown thing stays in frame, and its pieces stay off Ola and the plinth's trees and bushes (the mountain's plates, the mushroom's babies, the rainbow's sun);
- the done moment is visible (snow and flakes, apples and sparkle, five babies, the flare, the rainbow);
- in Look inside, the cut face faces the camera, labels 1–3 sit on the parts they name, and Ola stands on the block;
- the slider and the two Tree buttons do not cover each other, the meter, the bubble or the thing (also on the phone).

Fix what is wrong by changing positions, sizes or CSS offsets only. Then stop the server.

- [ ] **Step 3: Docs**

In `README.md`, replace the "Thing pages:" paragraph with:

```markdown
Thing pages: `src/scenes/thing.js` stands a thing on a plinth (`src/things/plinth.js`) with Ola. A thing with its own toy has a lazy module in `src/things/` (registered in `src/things/index.js`, which also describes the module contract); pieces the toys share are in `src/things/parts.js`. A toy is tapped, held (`hold`), played with two buttons (`two`) or with a slider (`slide`), and can ask Ola for a hint. Toy words, hints, step titles and the quiz live in the page HTML (`src/pages/views/thing.js`); `src/app/thing-page.js` wires the stage buttons, Look inside, the quiz feather and the sticker.
```

In the spec, at the end of §9 (after "Each toy must: …"), add:

```markdown
Part 4b notes: the Rainbow's sun moves with a slider under the stage (dragging the stage spins it). Push! also gives a small push for each press, so it works without holding. When a toy is played the wrong way, Ola gives a short hint (at most every 8 s).
```

- [ ] **Step 4: Commit**

```bash
git add README.md docs/superpowers/specs/2026-12-28-curiola-v1-design.md
git commit -m "Check the five toys in the browser and document toy kinds"
```

(Add any files you fixed in Step 2 to the same commit.)

---

## Self-review

- **Spec coverage (§8, §9):** Mountain: hold Push!, plates squeeze, the mountain rises, snow appears; inside, the rock layers fold (Task 5) ✓. Tree: sun and water, grows through the seasons; inside, rings and roots drinking (Task 6) ✓. Mushroom: tap to puff spores, babies pop up; inside, the hidden web underground (Task 7) ✓. Crystal: add salty water, grows face by face; inside, tiny pieces line up in a pattern (Task 8) ✓. Rainbow: sun behind you while it rains; inside, light splits in a raindrop (Task 9) ✓. Toy rules: one finger or the keyboard (buttons; hold by pointer or Space/Enter, plus a press fallback; a native range slider), under 20 s (about 3 s of holding, 8 taps, 5 taps, 6 taps, 1 tap plus a slide), a clear done moment (a burst plus the sticker), calmer with reduced motion (each task) ✓. Three numbered labels match the three steps already in the content (each cut-away has 3 `steps`, in content order) ✓.
- **Names used across tasks:** `parts.js`: `mat`, `put`, `GROUND`, `OLA_ON_BLOCK`, `cutBlock`, `flat`, `strip`, `createBurst({ name, count, colors, size, rise, spread, gravity, seconds, glow, rand })` with `mesh / start(at, { calm }) / update(dt) / running`, `flowDots(path, { count, color, size, speed })` with `group / update(time, still)`, `pop`, `approach`, `castShadows`. `restingSize(model)` → `{ height, radius, bottom }`; `fitModel(model, size)`; `softenColor(color)`. Module: `createThing({ rand, reduceMotion, onDone, onHint })` → `{ model, kind?, size?, inside, press(which), hold?, slide?, update(dt, time), meter? }`. Scene: `toyKind`, `press(which)`, `hold(on)`, `slide(value)`, `onToyHint`. Controls: `createThingControls(container, { onSpin, onToy(which), onHold(on), onSlide(value), onInside, now })` with `show({ toy, second, hold, slider, meter, spin })`. Page: `press(which)`, `hold`, `slide`, `toyHint(slug)`, option `now`. Data attributes: `toySecondLabel`, `toySecondIcon`, `toySliderLabel`, `toySliderFrom`, `toySliderTo`, `toyHint`. Consistent.
- **Checked against the code while writing:** `soften` skips emissive materials (the crystal glass and the suns keep their colours) and each material once; `Box3.expandByObject` ignores `visible`, so `restingSize` runs before pieces are hidden or added; `ShapeGeometry` fixes winding, so flat shapes always face +z; half cylinders and cones with `thetaStart = π/2, thetaLength = π`, and half spheres with `phiStart = π, phiLength = π`, are the back halves (z ≤ 0); `CurvePath.getPointAt(u, target)` writes into the target; Playwright's `fill()` sets a range input's value and fires `input`. Still to watch: on a phone, two rows of stage buttons plus the slider (Task 10 screenshots).
