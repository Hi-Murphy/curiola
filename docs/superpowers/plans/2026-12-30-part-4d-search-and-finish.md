# Part 4d: Search, the Draw-Call Budget and the Last Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish Curiola v1: a search that chains trips to any thing or place (spec §10), the island inside its budget of 60 draw calls (spec §14), the island review in every sky (spec §16), and the small fixes left from Part 4.

**Architecture:** Search is a header button and panel (`src/ui/search.js`) over pure helpers (`src/app/search.js`) that match a query and plan the hops (Earth → island → thing); `main.js` walks the hops with the router, so each hop is a trip the app already plays (dive, travel, back, rise). The draw-call budget comes from merging: `mergeByMaterial` learns to **paint** plain colours into vertex colours, so pieces that differ only in colour become one mesh; Ola, the leaf boat, the rainbow, the rain ripples and a few island bits use it. A small `drawCalls()` counter and a unit test hold the island to 60 in all 12 skies.

**Tech Stack:** Three.js 0.188 (vanilla), Vite 8, Vitest (+ jsdom where noted), Playwright.

---

## Scope

| Plan | What |
|---|---|
| 4a, 4b, 4c (merged, PR #9, #10, #11) | Thing pages, all 10 toys, fallback pictures |
| **4d (this plan)** | Search; island ≤ 60 draw calls; island review in 12 skies; phone island turn; Ola's bubble fixes; water in the River and Cloud pictures |

After 4d, v1 is complete. Part 5 (balloon, rocket + Moon, more sections, sound) is a new spec.

## What changes for a child

| Where | Now | After 4d |
|---|---|---|
| Header | No search | 🔍 **Search**: type "volcano", "lava" or "whale", tap a result, and Ola flies, sails and zooms there, one trip after another |
| Island on a phone | The Ocean is off the right edge | The island starts turned a quarter, so all ten things are in view (the Ocean corner faces you) |
| Ola's bubble on a phone | A bubble in the corner, with no hint of who is talking | The corner bubble starts with a small 🦉 |
| Ola's bubble near labels | It can cover a label for a few seconds | Labels move up out of its way |
| No-WebGL picture of the River and the Cloud | A bridge over grass; a cloud over grass | A stream under the bridge; a pond under the cloud |
| The island | 109–133 draw calls a frame | ≤ 60 in every sky, and it looks the same |

## Design choices

- **Search chains the trips the app already has.** Picking the Volcano on Earth is two page changes: Earth → Nature (the dive), then Nature → Volcano (the boat trip and zoom). From the Rock page to the Ocean it is Rock → Nature (zoom out) → Ocean. Each hop pushes a history entry, so Back walks the same path in reverse (spec §10: "Back = same path reversed"). Any tap skips the trip in progress; the chain goes on. A click elsewhere ends the chain. With reduced motion, or without the 3D stage, search goes straight to the page (one fade).
- **Search words live in the content.** Each thing gets `keywords` (3 to 8 short words a child might type: "lava", "whale", "fossil"). Results rank: the name starts with the query, then a word in the name, then a keyword. An empty query lists every thing, so a child who cannot spell can still browse. Places are in the results too; a place still under the clouds makes Ola say it is coming soon (and Earth turns to it).
- **Without JavaScript the 🔍 pill is a link to `/list/`** (every thing as plain links). With JavaScript a button replaces it and opens the panel, like the passport.
- **Painting, not instancing.** Most of the island's extra draw calls are small pieces that differ only in colour (Ola's kit alone is 44). `mergeByMaterial(group, { paint: true })` puts plain colours into the vertices and merges pieces with the same roughness, metalness, flat shading and side into one mesh. A material is plain when nothing changes it later: no snow, rain-grey, night-glow, sway, pulse or shimmer tag, no glow, not see-through, no custom shader. Tagged materials keep their own mesh, so weather looks still work.
- **Ola keeps the parts that move.** The body, the two eyes (they blink) and the two wings (they flap and wave) stay apart; the rest of the kit becomes two meshes, matte and shiny (brass and glass): 7 draw calls instead of 51. The beak and lenses lose a little gloss.
- **The rainbow's six bands become one mesh** with a small shader that keeps each band's shimmer in turn. **The rain ripples become one instanced mesh**, drawn additively so each ring fades by going dark.
- **The budget counts the camera pass.** `drawCalls(scene)` counts visible meshes, points, lines and sprites (one per material group), the way the renderer draws them. The shadow pass is not counted.
- **Phone island turn is data.** `island.portraitTurn` (90 for Nature) turns the island on screens narrower than 1.2 : 1. After a dive the island lands unturned (so the cut from the unrolled land stays invisible) and then turns.

## Before you start (controller)

Take "before" screenshots for the visual check in Task 13, from a build of `main`:
the island at 1280 × 800 in day/sun, night/rain and day/snow; the Volcano thing page (Ola close up); the island on a 390 × 844 phone. Keep them in the chat scratch folder.

## File map

| File | Change |
|---|---|
| `src/core/merge.js` | `isPlain()`, `paint` option |
| `src/core/draw-calls.js` (new) | `drawCalls(root)` |
| `src/actors/ola.js` | Kit merged into two looks |
| `src/actors/leaf-boat.js` | One look, one mesh |
| `src/island/models.js` | Paint merge; rainbow as one mesh |
| `src/island/idle.js` | `shimmerBands()`; shimmer by uniforms |
| `src/island/diorama.js` | Ground slabs merged; sand one material; decor painted |
| `src/things/plinth.js` | Sand one material; `scenery()` water |
| `src/island/weather.js` | Ripples and puddles instanced; snowman painted |
| `src/island/feather.js` | Quill inside the vane mesh |
| `content/things/*.json` | `keywords` |
| `src/content/schemas/thing.schema.json` | `keywords` |
| `src/content/schemas/section.schema.json`, `content/sections/nature.json` | `island.portraitTurn` |
| `src/content/client.js` | `keywords` in `THINGS` |
| `src/app/search.js` (new) | `searchItems`, `matchScore`, `findMatches`, `tripHops`, `hrefFor` |
| `src/ui/search.js` (new) | Header search panel |
| `src/pages/layout.js` | 🔍 link, button and panel |
| `src/app/greeting.js` | `HERE_ALREADY` |
| `src/main.js` | Search wiring, quiet stops, labels avoid the bubble |
| `src/app/director.js` | Dive builds the island with `start: { dive: true }` |
| `src/scenes/island.js` | `startTurn()`, turn on narrow screens |
| `src/scenes/thing.js` | Scenery water when there is no toy |
| `src/ui/labels.js`, `src/ui/bubble.js` | `deoverlap` fixed boxes, `place(points, { avoid })`, `bubble.rect()` |
| `src/styles/base.css` | Search styles, docked bubble owl |
| `public/fallback/river.webp`, `cloud.webp` | Pictures again |
| Tests | `merge`, `draw-calls`, `search`, `search-ui` (new); `actors`, `island-models`, `idle`, `weather`, `night`, `diorama`, `content`, `render`, `director`, `island-scene`, `labels`, `overlay-ui`, `thing-scene`; e2e `search.spec.js` (new), `island.spec.js` |
| `README.md`, spec | Notes |

---

### Task 1: Paint merging and the draw-call counter

**Files:**
- Modify: `src/core/merge.js`
- Create: `src/core/draw-calls.js`
- Test: `tests/unit/merge.test.js` (new), `tests/unit/draw-calls.test.js` (new)

- [ ] **Step 1: Write the failing tests**

`tests/unit/merge.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mergeByMaterial, isPlain } from '../../src/core/merge.js';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, ...extra });
const box = (material, x = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  mesh.position.x = x;
  return mesh;
};

describe('isPlain', () => {
  it('is true only for a flat colour that nothing changes later', () => {
    expect(isPlain(std('#ff0000'))).toBe(true);
    expect(isPlain(std('#ff0000', { transparent: true }))).toBe(false);
    expect(isPlain(std('#ff0000', { emissive: '#ff0000' }))).toBe(false);
    const snowy = std('#ff0000');
    snowy.userData.snow = 0.5;
    expect(isPlain(snowy)).toBe(false);
    const shader = std('#ff0000');
    shader.onBeforeCompile = () => {};
    expect(isPlain(shader)).toBe(false);
    expect(isPlain(new THREE.MeshBasicMaterial())).toBe(false);
    expect(isPlain([std('#ff0000')])).toBe(false);
  });
});

describe('mergeByMaterial with paint', () => {
  it('merges plain colours with the same look into one mesh, colours in the vertices', () => {
    const group = new THREE.Group().add(box(std('#ff0000')), box(std('#0000ff'), 2), box(std('#00ff00', { roughness: 0.2 }), 4));
    const merged = mergeByMaterial(group, { paint: true });
    expect(merged.children).toHaveLength(2);                 // roughness 1, and roughness 0.2
    const [both] = merged.children;
    expect(both.material.vertexColors).toBe(true);
    expect(both.material.color.getHex()).toBe(0xffffff);
    const colors = both.geometry.getAttribute('color');
    const xs = both.geometry.getAttribute('position');
    const colorWhere = (test) => {
      for (let i = 0; i < xs.count; i++) if (test(xs.getX(i))) return [colors.getX(i), colors.getY(i), colors.getZ(i)];
      return null;
    };
    expect(colorWhere((x) => x < 1)).toEqual([1, 0, 0]);   // the red box
    expect(colorWhere((x) => x > 1)).toEqual([0, 0, 1]);   // the blue box
  });

  it('multiplies vertex colours a material already uses', () => {
    const geo = new THREE.BoxGeometry();
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count * 3).fill(0.5), 3));
    const merged = mergeByMaterial(new THREE.Group().add(new THREE.Mesh(geo, std('#ffffff', { vertexColors: true }))), { paint: true });
    expect(merged.children[0].geometry.getAttribute('color').getX(0)).toBeCloseTo(0.5);
  });

  it('leaves tagged and glowing materials in their own meshes', () => {
    const snowy = std('#ffffff');
    snowy.userData.snow = 0.5;
    const group = new THREE.Group().add(box(std('#ff0000')), box(snowy), box(std('#ff0000', { emissive: '#ff0000' })));
    const merged = mergeByMaterial(group, { paint: true });
    expect(merged.children).toHaveLength(3);
    expect(merged.children.some((m) => m.material === snowy)).toBe(true);
  });

  it('keeps colours apart without paint', () => {
    expect(mergeByMaterial(new THREE.Group().add(box(std('#ff0000')), box(std('#0000ff')))).children).toHaveLength(2);
  });
});
```

`tests/unit/draw-calls.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { drawCalls } from '../../src/core/draw-calls.js';

const std = () => new THREE.MeshStandardMaterial();

describe('drawCalls', () => {
  it('counts visible meshes, points and sprites, one per material group that has a material', () => {
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), std()));
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(), std());
    hidden.visible = false;
    scene.add(hidden);
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), [std(), std()]));   // a box has 6 groups; 2 have a material
    scene.add(new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial()));
    scene.add(new THREE.Sprite(new THREE.SpriteMaterial()));
    const group = new THREE.Group();
    group.visible = false;
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), std()));             // hidden with its parent
    scene.add(group);
    expect(drawCalls(scene)).toBe(5);
  });
});
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/merge.test.js tests/unit/draw-calls.test.js`
Expected: FAIL (`isPlain` is not exported; `draw-calls.js` does not exist).

- [ ] **Step 3: Write `src/core/draw-calls.js`**

```js
/**
 * How many draw calls the camera pass needs for `root`: one per visible mesh, points, line or sprite,
 * and one per material group for a mesh with a material list (spec §14). Shadow passes are not counted.
 */
export function drawCalls(root) {
  let calls = 0;
  root.traverseVisible((o) => {
    if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
    if (!Array.isArray(o.material)) {
      calls += 1;
      return;
    }
    calls += o.geometry.groups.filter((g) => o.material[g.materialIndex]).length;
  });
  return calls;
}
```

- [ ] **Step 4: Add painting to `src/core/merge.js`**

Replace the whole file with:

```js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Material tags something changes later (looks.js, wind.js, idle.js).
const LOOKS = ['snow', 'rainGrey', 'nightGlow', 'sway', 'pulse', 'shimmer'];

const materialKey = (m) =>
  [m.type, m.color?.getHexString(), m.emissive?.getHexString(), m.emissiveIntensity, m.flatShading, m.transparent, m.opacity, m.side, JSON.stringify({ s: m.userData.snow, r: m.userData.rainGrey, n: m.userData.nightGlow, w: m.userData.sway, p: m.userData.pulse, h: m.userData.shimmer })].join('|');

/** A material whose look is just its colour, and nothing changes it later: no look tags, glow, see-through or own shader. */
export function isPlain(m) {
  return Boolean(m?.isMeshStandardMaterial) && !m.transparent && !m.map && m.emissive.getHex() === 0
    && !Object.hasOwn(m, 'onBeforeCompile') && LOOKS.every((tag) => m.userData[tag] === undefined);
}

// Plain materials that differ only in colour share a mesh: the colour moves into the vertices.
const paintKey = (m) => ['paint', m.type, m.roughness, m.metalness, m.flatShading, m.side].join('|');

/** Write the material's colour into every vertex (times the vertex colours it already uses). */
function paintVertices(geo, material) {
  const old = material.vertexColors ? geo.getAttribute('color') : null;
  const { r, g, b } = material.color;
  const count = geo.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = r * (old ? old.getX(i) : 1);
    colors[i * 3 + 1] = g * (old ? old.getY(i) : 1);
    colors[i * 3 + 2] = b * (old ? old.getZ(i) : 1);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** The material of a painted mesh: the same look in white, coloured by its vertices. */
function paintedLook(material) {
  const look = material.clone();
  look.color.set('#ffffff');
  look.vertexColors = true;
  return look;
}

/**
 * Merge every mesh under `group` into one mesh per material look, so a cluster of small
 * models costs a few draw calls. Geometry is baked in the group's own space.
 * With `paint`, plain materials (see isPlain) that differ only in colour merge too. Soften the group
 * first if it needs it: soften() cannot reach colours once they are in the vertices.
 */
export function mergeByMaterial(group, { shadows = false, paint = false } = {}) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((object) => {
    if (!object.isMesh) return;
    const painted = paint && isPlain(object.material);
    const key = painted ? paintKey(object.material) : materialKey(object.material);
    let geo = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geo.deleteAttribute('uv');
    if (painted) paintVertices(geo, object.material);
    geo = geo.applyMatrix4(object.matrixWorld);
    if (!buckets.has(key)) buckets.set(key, { material: painted ? paintedLook(object.material) : object.material, geometries: [] });
    buckets.get(key).geometries.push(geo);
  });
  const merged = new THREE.Group();
  for (const { material, geometries } of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    merged.add(mesh);
    for (const geo of geometries) geo.dispose();
  }
  return merged;
}
```

- [ ] **Step 5: Run the tests**

Run: `npx vitest run tests/unit/merge.test.js tests/unit/draw-calls.test.js tests/unit/waterways.test.js`
Expected: PASS (the old `mergeByMaterial` tests in `waterways.test.js` still pass).

- [ ] **Step 6: Commit**

```bash
git add src/core/merge.js src/core/draw-calls.js tests/unit/merge.test.js tests/unit/draw-calls.test.js
git commit -m "Paint plain colours into vertices when merging, and count draw calls"
```

---

### Task 2: Ola in 7 draw calls

Ola is 51 draw calls today. The body, the eyes (blink) and the wings (flap) stay apart; the beak, boots, goggles, belt and backpack merge into a matte mesh and a shiny one.

**Files:**
- Modify: `src/actors/ola.js`
- Test: `tests/unit/actors.test.js`

- [ ] **Step 1: Write the failing test**

In `tests/unit/actors.test.js`, add `import { drawCalls } from '../../src/core/draw-calls.js';` and, inside `describe('createOla')`:

```js
  it.each(OLA_POSES)('draws the %s pose in 7 calls: body, two eyes, two wings, and the kit in two looks', (pose) => {
    expect(drawCalls(createOla({ pose }))).toBe(7);
  });

  it('keeps the eyes and wings apart, so they can blink and flap', () => {
    const ola = createOla({ pose: 'wave' });
    const eyes = [];
    ola.traverse((o) => { if (o.name === 'Eye') eyes.push(o); });
    expect(eyes).toHaveLength(2);
    expect(ola.getObjectByName('WingL')).toBeTruthy();
    expect(ola.getObjectByName('WingR')).toBeTruthy();
  });
```

While here, rename the first test so it uses no pronoun for Ola: `'builds Ola in the %s pose at her usual height'` → `'builds Ola in the %s pose at the usual height'`.

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run tests/unit/actors.test.js`
Expected: FAIL (51 draw calls, not 7).

- [ ] **Step 3: Merge the kit in `src/actors/ola.js`**

Add the imports:

```js
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';
```

Change the note at the top of the file to:

```js
// Note: body, eye and wing colours come from shaders/vertex colours; the kit is softened and painted here (mergeKit),
// so the scenes' soften() leaves Ola as built.
```

Add above `buildOla`:

```js
const MATTE = { roughness: 0.7, metalness: 0 };
const SHINY = { roughness: 0.3, metalness: 0.5 };   // brass and glass

/**
 * The kit (beak, boots, goggles, belt, backpack) in two looks, matte and shiny, merged into two meshes.
 * Colours move into the vertices, softened first like the rest of the palette (spec §3).
 */
function mergeKit(kit) {
  kit.traverse((o) => {
    if (!o.isMesh) return;
    const glows = o.material.emissive.getHex() !== 0;
    const shiny = glows || o.material.metalness > 0.2;
    o.material = new THREE.MeshStandardMaterial({ color: glows ? o.material.emissive : o.material.color, ...(shiny ? SHINY : MATTE) });
  });
  const merged = mergeByMaterial(soften(kit), { shadows: true, paint: true });
  merged.name = 'Kit';
  return merged;
}
```

Replace `buildOla` with:

```js
function buildOla({ pose = 'idle' } = {}) {
  const leftPose = pose === 'wave' ? 'idle' : pose, rightPose = pose;
  const g = new THREE.Group();
  const bc = [0, 0.57, 0], bs = [1.1, 1.0, 0.95], R = 0.46;   // wider head, like the reference
  const core = group(bc); core.scale.set(R * bs[0], R * bs[1], R * bs[2]);
  core.add(mesh(sculptBody(), featherMaterial()));
  const eyeMat = eyeMaterial(pose === 'rest');
  EYES.forEach((e) => {
    const eye = mesh(new THREE.SphereGeometry(0.265, 64, 48), eyeMat);
    eye.name = 'Eye';
    eye.position.copy(e).multiplyScalar(0.9);
    eye.scale.set(1, 1, pose === 'rest' ? 0.22 : 0.42);
    eye.lookAt(eye.position.clone().add(e.clone().multiplyScalar(0.75).add(new THREE.Vector3(0, 0, 0.25)).normalize()));
    core.add(eye);
  });
  g.add(core);
  g.add(placeWing(-1, leftPose), placeWing(1, rightPose));

  // Everything else holds still, so it merges (the eyes blink and the wings flap, so they stay apart).
  const kit = new THREE.Group();
  // beak: small orange triangle sitting proud of the face, in the head's space
  const shape = new THREE.Shape();
  shape.moveTo(-BEAK.w, BEAK.y0); shape.lineTo(BEAK.w, BEAK.y0); shape.lineTo(0, BEAK.y1); shape.closePath();
  const beakGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 6, curveSegments: 4 });
  const face = group(bc); face.scale.copy(core.scale);
  face.add(mesh(beakGeo, mat(0xf7a21b, { roughness: 0.45 }), [0, 0, 0.955], [1, 1, 1], [-0.1, 0, 0]));
  kit.add(face);
  for (const s of [-1, 1]) kit.add(boot(s * 0.15, 0.08, 0.08, -s * 0.15));
  kit.add(goggles({ center: bc, radius: R, scale: bs, hf: 0.92, phi: 0.12, lensX: 0.13, lensR: 0.085 }));
  kit.add(belt({ center: bc, radius: R * 1.04, scale: [bs[0] * 1.03, bs[1], bs[2] * 1.03], hf: -0.44, tilt: 0.0, color: mat(0xe2463c) }));
  kit.add(backpack(0x3e8ef0, [0, 0.58, -0.47], 0.88));
  g.add(mergeKit(kit));
  return g;
}
```

- [ ] **Step 4: Run the tests**

Run: `npx vitest run tests/unit/actors.test.js tests/unit/ola-motion.test.js tests/unit/earth-scene.test.js tests/unit/island-scene.test.js tests/unit/thing-scene.test.js`
Expected: PASS.

- [ ] **Step 5: Look at Ola (controller)**

Build, open the Volcano thing page at 1280 × 800 and compare Ola with the "before" shot. Ola must look the same apart from a little less gloss on the beak and lenses. Any other difference (a missing piece, a wrong colour, a piece in the wrong place) is a bug in this task.

- [ ] **Step 6: Commit**

```bash
git add src/actors/ola.js tests/unit/actors.test.js
git commit -m "Ola: merge the kit into a matte and a shiny mesh (51 draw calls to 7)"
```

---

### Task 3: The boat, the things and the island bits

**Files:**
- Modify: `src/actors/leaf-boat.js`, `src/island/models.js`, `src/island/diorama.js`, `src/things/plinth.js`, `src/island/weather.js`, `src/island/feather.js`
- Test: `tests/unit/actors.test.js`, `tests/unit/island-models.test.js`, `tests/unit/diorama.test.js`, `tests/unit/weather.test.js`, `tests/unit/night.test.js`

- [ ] **Step 1: Write the failing tests**

`tests/unit/actors.test.js`: replace the `createLeafBoat` test with:

```js
  it('builds a boat that is longer than it is wide and as tall as its mast, in one mesh', () => {
    const boat = createLeafBoat();
    expect(boat.name).toBe('LeafBoat');
    const size = sizeOf(boat);
    expect(size.z).toBeGreaterThan(size.x);
    expect(size.y).toBeGreaterThan(1.2);                  // the mast and pennant are there
    expect(drawCalls(boat)).toBe(1);
  });
```

`tests/unit/island-models.test.js` (add `import { drawCalls } from '../../src/core/draw-calls.js';`):

```js
  it('paints plain colours together: the bridge is one mesh, the rock and its butterfly three', () => {
    expect(drawCalls(thingModel('river'))).toBe(1);
    expect(drawCalls(thingModel('rock'))).toBe(3);
  });
```

`tests/unit/diorama.test.js` (add the `drawCalls` import; `diorama` is the tile the file already builds at the top):

```js
  it('draws the island tile in at most 13 calls', () => {
    expect(drawCalls(diorama)).toBeLessThanOrEqual(13);
  });
```

In its `'has every layer'` test, the rock and soil slabs become one mesh: replace `'Rock', 'Soil'` in the list of names with `'Ground'`.

`tests/unit/weather.test.js` (add the `drawCalls` import), in the snow tests:

```js
  it('draws the snowman in one call', () => {
    const snow = createSnow({ rand: seeded(9), props: layout.props });
    expect(drawCalls(snow.group.getObjectByName('Snowman'))).toBe(1);
  });
```

`tests/unit/night.test.js` (add the `drawCalls` import), next to the feather tests:

```js
  it('draws a feather in two calls: the gold vane with its quill, and the glow', () => {
    expect(drawCalls(createFeather())).toBe(2);
  });
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/actors.test.js tests/unit/island-models.test.js tests/unit/diorama.test.js tests/unit/weather.test.js tests/unit/night.test.js`
Expected: FAIL on the five new tests.

- [ ] **Step 3: The leaf boat as one mesh**

In `src/actors/leaf-boat.js`, add:

```js
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

// One look for every piece (two-sided, like the leaf), so the whole boat merges into one mesh.
const look = (extra) => new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, ...extra });
```

Use it for the four materials:
- hull: `look({ vertexColors: true })`
- stem: `look({ color: 0x7a9a3a })`
- mast: `look({ color: 0x8a5a34 })`
- pennant: `look({ color: 0xff7a45 })`

The `castShadow` / `receiveShadow` lines in `buildLeafBoat` can go (the merge sets both). Replace `createLeafBoat` with:

```js
/** Build the Nature section's leaf boat: one mesh (softened first, because its colours move into the vertices). */
export function createLeafBoat() {
  const boat = mergeByMaterial(soften(buildLeafBoat()), { shadows: true, paint: true });
  boat.name = 'LeafBoat';
  return boat;
}
```

- [ ] **Step 4: Paint the island things**

In `src/island/models.js`, add `paint: true` to both merges:

```js
  const merged = mergeByMaterial(piece, { shadows: true, paint: true });
```

```js
  const model = mergeByMaterial(built, { shadows: true, paint: true });
```

(`built` is already softened by `thingModel`, so the colours baked into the vertices are the soft ones.)

- [ ] **Step 5: The diorama**

In `src/island/diorama.js`:

1. In `layer()`, one material when top and side are the same (one draw call instead of two):

```js
  const mesh = new THREE.Mesh(geo, top === side ? top : [top, side]);
```

2. Replace the two slab lines in `buildDiorama`:

```js
  // the rock and soil slabs differ only in colour: one mesh (they take shadows but cast none)
  const ground = named(mergeByMaterial(soften(new THREE.Group().add(
    slab('Rock', TILE, 1.3, 0.35, '#9c8a78', -1.6),
    slab('Soil', TILE + 0.02, 0.55, 0.3, '#b89574', -0.95),
  )), { paint: true }), 'Ground');
  ground.children[0].receiveShadow = true;
  group.add(
    ground,
    slab('Sea', TILE + 0.04, 0.42, 0.2, '#7ccbe2', SEA_Y - 0.21, { roughness: 0.25, transparent: true, opacity: 0.94 }),
  );
```

3. Paint the decor (the four flower colours become one mesh):

```js
  return named(mergeByMaterial(soften(group), { shadows: true, paint: true }), 'Decor');
```

In `src/things/plinth.js`, make the same `layer()` change (`top === side ? top : [top, side]`), so the plinth's sand is one draw call too.

- [ ] **Step 6: The snowman**

In `src/island/weather.js`, give the nose and scarf the snow's roughness so all three share a look, and merge:

```js
function snowman() {
  const g = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  for (const [y, r] of [[0.18, 0.2], [0.46, 0.14], [0.66, 0.1]]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), snow);
    ball.position.y = y;
    g.add(ball);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 8), new THREE.MeshStandardMaterial({ color: '#ee8a5e', roughness: 0.9 }));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.66, 0.12);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: '#6fa8dc', roughness: 0.9 }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.56;
  g.add(nose, scarf);
  const man = mergeByMaterial(g, { shadows: true, paint: true });   // one colour look: one mesh
  man.name = 'Snowman';
  return man;
}
```

- [ ] **Step 7: The feather's quill inside the vane**

In `src/island/feather.js`, add `import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';` and replace the vane and quill lines with:

```js
  // the quill is part of the vane's mesh (in the vane's space), so the feather is one gold mesh and its glow
  const quill = new THREE.CylinderGeometry(0.008, 0.012, 0.56, 6).toNonIndexed().translate(0, 0.24, 0.0075);
  const vane = new THREE.Mesh(mergeGeometries([new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false }), quill]), gold);
  vane.name = 'Vane';
  vane.position.set(0, 0.04, -0.0075);
  const glow = glowSprite('#ffd77a', 0.7);
  glow.position.y = 0.3;
  group.add(vane, glow);
```

(The quill turns gold; it was cream.)

- [ ] **Step 8: Run all unit tests**

Run: `npm test`
Expected: PASS. If an older test looked for something merged away (a mesh by geometry type, a puddle child), change it to check the same idea on the merged result and say so in the commit message.

- [ ] **Step 9: Commit**

```bash
git add src/actors/leaf-boat.js src/island/models.js src/island/diorama.js src/things/plinth.js src/island/weather.js src/island/feather.js tests/unit
git commit -m "Merge the boat, plain island colours, the ground slabs, the snowman and the feather"
```

---

### Task 4: The rainbow in one mesh

The island rainbow is six bands, each its own material so it can shimmer in turn. One mesh with vertex colours and a `band` number per vertex does the same in a shader.

**Files:**
- Modify: `src/island/idle.js`, `src/island/models.js`
- Test: `tests/unit/idle.test.js`, `tests/unit/island-models.test.js`

- [ ] **Step 1: Write the failing tests**

`tests/unit/island-models.test.js`: replace the expectation in `'tags the lava to pulse and the rainbow bands to shimmer'` that reads the six band numbers with:

```js
    const bands = materials(thingModel('rainbow')).filter((m) => m.userData.shimmer);
    expect(bands).toHaveLength(1);
    expect(bands[0].vertexColors).toBe(true);
```

and add:

```js
  it('draws the rainbow in one call, each band keeping its colour', () => {
    const rainbow = thingModel('rainbow');
    expect(drawCalls(rainbow)).toBe(1);
    let geo;
    rainbow.traverse((o) => { if (o.isMesh) geo = o.geometry; });
    expect(new Set(geo.getAttribute('band').array)).toEqual(new Set([0, 1, 2, 3, 4, 5]));
  });
```

`tests/unit/idle.test.js` (add `shimmerBands` to the `idle.js` import):

In `'pulses the lava and shimmers the rainbow'`, replace the two `band` lines and their `expect`s with:

```js
    const band = materialWith(rainbow, 'shimmer');
    expect(band.userData.shimmer.uShimmerOn.value).toBe(0);
    idle.update(0.4);
    expect(band.userData.shimmer.uShimmerOn.value).toBe(1);
    expect(band.userData.shimmer.uShimmerTime.value).toBe(0.4);
```

In the reset test, replace `expect(band.emissiveIntensity).toBe(0);` with `expect(band.userData.shimmer.uShimmerOn.value).toBe(0);`.

In `'copes with a mesh that has one material per face group…'`, build the shimmer material with `const shimmer = shimmerBands(new THREE.MeshStandardMaterial({ color: '#ff0000' }));` (drop the `shimmer.userData.shimmer = 1` line) and replace its three `emissiveIntensity` checks with `shimmer.userData.shimmer.uShimmerOn.value` being `0` before, `1` after `update`, and `0` after `reset`.

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/idle.test.js tests/unit/island-models.test.js`
Expected: FAIL.

- [ ] **Step 3: `shimmerBands` in `src/island/idle.js`**

Add below the `MOTIONS` table:

```js
/**
 * Rainbow bands in one mesh (vertex colours, and a `band` number per vertex): each band glows softly in turn.
 * createIdle finds the material by its `shimmer` uniforms and moves the glow.
 */
export function shimmerBands(material) {
  const uniforms = { uShimmerTime: { value: 0 }, uShimmerOn: { value: 0 } };
  material.userData.shimmer = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float band;\nvarying float vBand;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBand = band;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uShimmerTime;\nuniform float uShimmerOn;\nvarying float vBand;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += vColor * uShimmerOn * 0.14 * (0.5 + 0.5 * sin(uShimmerTime * 2.2 - vBand * 0.7));`);
  };
  material.customProgramCacheKey = () => 'shimmer-bands';
  return material;
}
```

In `createIdle`, replace the shimmer handling:

```js
        if (material.userData.shimmer) shimmers.push(material.userData.shimmer);
```

In `reset()`:

```js
      for (const s of shimmers) s.uShimmerOn.value = 0;
```

In `update(time)`:

```js
      for (const s of shimmers) {
        s.uShimmerTime.value = time;
        s.uShimmerOn.value = 1;
      }
```

Update the file's top comment: "materials can pulse (lava) or shimmer (the rainbow's bands, in a shader)".

- [ ] **Step 4: The rainbow model in `src/island/models.js`**

Add the imports:

```js
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { softenColor } from '../core/soften.js';
import { shimmerBands } from './idle.js';
```

(`soften` is already imported; keep it.) Replace `rainbow()`:

```js
const BANDS = ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'];

/** Six bands in one mesh: each band's colour (softened here: soften() only sees the white material) and number. */
function rainbow() {
  const g = new THREE.Group();
  const bands = BANDS.map((color, i) => {
    const geo = new THREE.TorusGeometry(1.2 - i * 0.12, 0.06, 6, 28, Math.PI).toNonIndexed();
    geo.deleteAttribute('uv');
    const c = softenColor(new THREE.Color(color));
    const count = geo.getAttribute('position').count;
    geo.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [c.r, c.g, c.b]).flat(), 3));
    geo.setAttribute('band', new THREE.Float32BufferAttribute(new Array(count).fill(i), 1));
    return geo;
  });
  const material = shimmerBands(mat('#ffffff', { roughness: 0.6, vertexColors: true }));
  g.add(put(new THREE.Mesh(mergeGeometries(bands), material), 0, 0.06, 0));
  return g;
}
```

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Look at the rainbow (controller)**

On the island (1280 × 800, day/sun) the rainbow must look as before: same colours, the soft glow moving across the bands.

- [ ] **Step 7: Commit**

```bash
git add src/island/idle.js src/island/models.js tests/unit/idle.test.js tests/unit/island-models.test.js
git commit -m "Island rainbow: six bands in one mesh, shimmering in a shader"
```

---

### Task 5: Rain ripples and puddles, instanced

The 14 ripple rings are 14 meshes (each fades on its own) and the puddles 3 more.

**Files:**
- Modify: `src/island/weather.js`
- Test: `tests/unit/weather.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/weather.test.js`:

```js
  it('draws its drops, clouds, ripples and puddles in one call each', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    expect(rain.group.getObjectByName('Ripples').isInstancedMesh).toBe(true);
    expect(rain.group.getObjectByName('Puddles').isInstancedMesh).toBe(true);
    expect(drawCalls(rain.group)).toBe(4);
  });

  it('grows each ripple and fades it out by going dark', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    const ripples = rain.group.getObjectByName('Ripples');
    rain.update(0.016, 0.3);
    const shades = Array.from({ length: ripples.count }, (_, i) => ripples.instanceColor.getX(i));
    expect(Math.max(...shades)).toBeLessThanOrEqual(0.75);
    expect(Math.min(...shades)).toBeGreaterThanOrEqual(0);
    rain.setAmount(0);
    rain.update(0.016, 0.4);
    expect(Array.from({ length: ripples.count }, (_, i) => ripples.instanceColor.getX(i)).every((s) => s === 0)).toBe(true);
  });
```

In `'fades rain and snow in and out'`, replace the puddle line with:

```js
    const puddle = new THREE.Matrix4();
    rain.group.getObjectByName('Puddles').getMatrixAt(0, puddle);
    expect(new THREE.Vector3().setFromMatrixScale(puddle).x).toBeCloseTo(0.7);
```

(Import `* as THREE from 'three'` if the file does not yet.)

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/weather.test.js`
Expected: FAIL.

- [ ] **Step 3: Instance them in `createRain`**

Replace everything in `createRain` from `const ripples = new THREE.Group();` down to (and including) `let amount = 1;` with:

```js
  let amount = 1;
  const matrix = new THREE.Matrix4();
  const still = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const shade = new THREE.Color();

  // One instanced mesh for the ripples. Additive: a ring fades as its colour goes dark (instances share one opacity).
  const ripples = new THREE.InstancedMesh(
    new THREE.TorusGeometry(0.16, 0.013, 6, 32).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }),
    RIPPLES,
  );
  ripples.name = 'Ripples';
  ripples.frustumCulled = false;
  const rings = [];
  for (let i = 0; i < RIPPLES; i++) {
    const p = i < 6 ? waterways.river.getPointAt(rand()) : coastRing(rand() * Math.PI * 2);
    rings.push({ at: new THREE.Vector3(p.x, p.y + 0.02, p.z), phase: rand() });
  }
  group.add(ripples);

  const spots = [];
  for (let made = 0, tries = 0; made < 3 && tries < 200; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 3.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x, z) > islandRadius(a, GRASS_R) - 0.7) continue;
    if (keepOut.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 0.5)) continue;
    spots.push(new THREE.Vector3(x, 0.012, z));
    made++;
  }
  const water = new THREE.MeshStandardMaterial({ color: '#8fc8de', roughness: 0.1 });
  const puddles = new THREE.InstancedMesh(new THREE.CircleGeometry(0.32, 24).rotateX(-Math.PI / 2), water, spots.length);
  puddles.name = 'Puddles';
  group.add(puddles);

  /** Each ring grows from 0.4 to 1.6 and fades out, over and over. */
  function poseRipples(time) {
    rings.forEach(({ at, phase }, i) => {
      const k = (time * 0.6 + phase) % 1;
      ripples.setMatrixAt(i, matrix.compose(at, still, scale.setScalar(0.4 + k * 1.2)));
      ripples.setColorAt(i, shade.setScalar(0.75 * (1 - k) * amount));
    });
    ripples.instanceMatrix.needsUpdate = true;
    ripples.instanceColor.needsUpdate = true;
  }

  /** Puddles are as big as the rain is strong. */
  function posePuddles() {
    const s = Math.max(amount, 1e-3);
    spots.forEach((at, i) => puddles.setMatrixAt(i, matrix.compose(at, still, scale.set(1.4 * s, 1, 0.8 * s))));
    puddles.instanceMatrix.needsUpdate = true;
  }
  poseRipples(0);
  posePuddles();
```

Add `const RIPPLES = 14;` next to the other constants at the top. The random numbers are drawn in the same order as before, so the ripples and puddles stay where they were.

In `setAmount(k)`, replace the puddle loop (`const s = …` and the `for`) with `posePuddles();`. In `update(dt, time)`, replace the `for (const ring of rings)` loop with `poseRipples(time);`.

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Look at the rain (controller)**

Island at 1280 × 800 in day/rain: the rings must still grow and fade on the river and the coast, and the puddles grow and shrink with the rain.

- [ ] **Step 6: Commit**

```bash
git add src/island/weather.js tests/unit/weather.test.js
git commit -m "Rain: ripples and puddles as instanced meshes"
```

---

### Task 6: The island budget test

**Files:**
- Test: `tests/unit/draw-calls.test.js`

- [ ] **Step 1: Add the budget test**

Append to `tests/unit/draw-calls.test.js`:

```js
import { vi } from 'vitest';
import { createScene } from '../../src/scenes/island.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SKIES = ['morning', 'day', 'sunset', 'night'].flatMap((time) => ['sun', 'rain', 'snow'].map((weather) => [time, weather]));

describe('the island (spec §14: at most 60 draw calls)', () => {
  it.each(SKIES)('stays within budget at %s in %s', (time, weather) => {
    const view = createScene({ width: 1280, height: 800, section: 'nature', base: '/curiola/', sky: { time, weather } });
    view.update(0);
    view.update(2);
    expect(drawCalls(view.scene)).toBeLessThanOrEqual(60);
    view.dispose();
  });
});
```

(Merge the new `vi` import into the file's existing `vitest` import line.)

- [ ] **Step 2: Run it**

Run: `npx vitest run tests/unit/draw-calls.test.js`
Expected: PASS. Night with rain should be the highest, about 58. If any sky is over 60, do not merge more on your own: report the counts per top-level group (as the controller measured them before this plan) and stop.

- [ ] **Step 3: Commit**

```bash
git add tests/unit/draw-calls.test.js
git commit -m "Hold the island to 60 draw calls in all 12 skies"
```

---

### Task 7: Search words and the search helpers

**Files:**
- Modify: `content/things/*.json` (all 10), `src/content/schemas/thing.schema.json`, `src/content/client.js`
- Create: `src/app/search.js`
- Test: `tests/unit/content.test.js`, `tests/unit/search.test.js` (new)

- [ ] **Step 1: Write the failing tests**

`tests/unit/content.test.js`, inside `describe('loadContent')`:

```js
  it('gives every thing a few search words, lower case and not its own name', () => {
    const { things } = loadContent(REAL);
    for (const t of Object.values(things)) {
      expect(t.keywords?.length, t.slug).toBeGreaterThanOrEqual(3);
      for (const k of t.keywords) {
        expect(k, t.slug).toBe(k.toLowerCase());
        expect(k, t.slug).not.toBe(t.name.toLowerCase());
      }
    }
  });
```

`tests/unit/search.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { searchItems, matchScore, findMatches, tripHops, hrefFor } from '../../src/app/search.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';
import { sectionsInOrder } from '../../src/content/order.js';

const items = searchItems(sectionsInOrder(SECTIONS), THINGS, '/curiola/');
const names = (list) => list.map((i) => i.name);
const EARTH = { level: 'earth' };
const NATURE = { level: 'section', section: 'nature' };
const ANIMALS = { level: 'section', section: 'animals' };
const thing = (slug, section = 'nature') => ({ level: 'thing', section, slug });

describe('searchItems', () => {
  it('lists the open sections’ things in order, then every place', () => {
    expect(items.filter((i) => i.kind === 'thing')).toHaveLength(10);
    expect(items[0]).toMatchObject({ kind: 'thing', id: 'volcano', section: 'nature', name: 'Volcano', note: 'Nature', href: '/curiola/things/volcano/' });
    expect(items.find((i) => i.id === 'nature')).toMatchObject({ kind: 'place', open: true, note: 'Place', href: '/curiola/nature/' });
    expect(items.find((i) => i.id === 'animals')).toMatchObject({ kind: 'place', open: false, note: 'Soon', href: null });
  });
});

describe('matchScore and findMatches', () => {
  it('ranks the name first, then a word in the name, then a search word', () => {
    const volcano = items.find((i) => i.id === 'volcano');
    expect(matchScore(volcano, 'Vol')).toBe(0);
    expect(matchScore(items.find((i) => i.id === 'station'), 'stat')).toBe(1);   // "Space station"
    expect(matchScore(volcano, 'lava')).toBe(2);
    expect(matchScore(volcano, 'whale')).toBeNull();
  });

  it('finds things by name or search word, best first, ignoring case and accents', () => {
    expect(names(findMatches(items, 'rain'))).toEqual(['Rainbow', 'Cloud']);
    expect(names(findMatches(items, 'WHALE'))).toEqual(['Ocean']);
    expect(names(findMatches(items, 'ánim'))).toEqual(['Animals']);
    expect(findMatches(items, 'zzz')).toEqual([]);
  });

  it('lists every thing for an empty query', () => {
    expect(findMatches(items, '  ')).toHaveLength(10);
  });
});

describe('tripHops', () => {
  it('goes down from Earth: the island, then the thing', () => {
    expect(tripHops(EARTH, thing('volcano'))).toEqual([NATURE, thing('volcano')]);
    expect(tripHops(EARTH, NATURE)).toEqual([NATURE]);
  });

  it('goes back to the island before the next thing', () => {
    expect(tripHops(thing('rock'), thing('ocean'))).toEqual([NATURE, thing('ocean')]);
    expect(tripHops(thing('rock'), NATURE)).toEqual([NATURE]);
    expect(tripHops(NATURE, thing('ocean'))).toEqual([thing('ocean')]);
  });

  it('climbs to Earth to change sections or to reach Earth', () => {
    expect(tripHops(thing('rock'), EARTH)).toEqual([NATURE, EARTH]);
    expect(tripHops(NATURE, ANIMALS)).toEqual([EARTH, ANIMALS]);
    expect(tripHops(thing('rock'), thing('lion', 'animals'))).toEqual([NATURE, EARTH, ANIMALS, thing('lion', 'animals')]);
  });

  it('stays put when already there, and goes straight from pages without trips', () => {
    expect(tripHops(thing('rock'), thing('rock'))).toEqual([]);
    expect(tripHops({ level: 'list' }, thing('rock'))).toEqual([thing('rock')]);
  });
});

describe('hrefFor', () => {
  it('gives each level its page', () => {
    expect(hrefFor(EARTH, '/curiola/')).toBe('/curiola/');
    expect(hrefFor(NATURE, '/curiola/')).toBe('/curiola/nature/');
    expect(hrefFor(thing('rock'), '/curiola/')).toBe('/curiola/things/rock/');
  });
});
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/search.test.js`
Expected: FAIL.

- [ ] **Step 3: Add the search words**

Add a `"keywords"` line after the `"emoji"` line of each thing:

| File | `"keywords"` |
|---|---|
| `volcano.json` | `["lava", "magma", "erupt", "eruption", "hot"]` |
| `mountain.json` | `["peak", "hill", "climb", "snow", "plates"]` |
| `rainbow.json` | `["colours", "colors", "light", "prism"]` |
| `tree.json` | `["leaf", "leaves", "wood", "forest", "apple", "roots"]` |
| `mushroom.json` | `["fungus", "fungi", "spores", "toadstool"]` |
| `crystal.json` | `["gem", "jewel", "salt", "diamond", "sparkle"]` |
| `rock.json` | `["stone", "pebble", "fossil", "boulder"]` |
| `river.json` | `["stream", "water", "valley", "bridge", "flow"]` |
| `cloud.json` | `["rain", "vapour", "vapor", "sky", "weather", "droplets"]` |
| `ocean.json` | `["sea", "whale", "waves", "fish", "deep", "beach"]` |

In `src/content/schemas/thing.schema.json`, add to `properties` (after `emoji`; keep it out of `required`):

```json
    "keywords": { "type": "array", "minItems": 1, "maxItems": 8, "uniqueItems": true, "items": { "$ref": "#/definitions/text" } },
```

In `src/content/client.js`, add the import and the field:

```js
const keywords = import.meta.glob('../../content/things/*.json', { eager: true, import: 'keywords' });
```

```js
/** Every thing (slug, name, emoji, section, island, keywords), keyed by slug. */
export const THINGS = Object.freeze(Object.fromEntries(Object.keys(slugs).map((file) => [
  slugs[file],
  { slug: slugs[file], name: names[file], emoji: emojis[file], section: sections[file], island: islands[file], keywords: keywords[file] ?? [] },
])));
```

Update the comment above the globs: "A thing needs only six fields here."

- [ ] **Step 4: Write `src/app/search.js`**

```js
// Search (spec §10): what can be found, how well it fits a query, and the pages a search trip passes through.

const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const words = (text) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** The page for a route: Earth, a section's island or a thing. */
export function hrefFor(route, base) {
  if (route.level === 'thing') return `${base}things/${route.slug}/`;
  if (route.level === 'section') return `${base}${route.section}/`;
  return base;
}

/**
 * Everything search can find: the things of open sections (in section order), then every place.
 * @param sections in display order (sectionsInOrder)
 * @param things by slug, with keywords (THINGS)
 */
export function searchItems(sections, things, base) {
  const items = [];
  for (const s of sections) {
    if (s.status !== 'open') continue;
    for (const slug of s.things) {
      const t = things[slug];
      if (!t) continue;
      items.push({
        kind: 'thing', id: t.slug, section: s.id, name: t.name, emoji: t.emoji, keywords: t.keywords ?? [],
        note: s.name, href: hrefFor({ level: 'thing', slug: t.slug }, base),
      });
    }
  }
  for (const s of sections) {
    const open = s.status === 'open';
    items.push({
      kind: 'place', id: s.id, section: s.id, name: s.name, emoji: s.emoji, keywords: [], open,
      note: open ? 'Place' : 'Soon', href: open ? hrefFor({ level: 'section', section: s.id }, base) : null,
    });
  }
  return items;
}

/** How well `query` fits an item: 0 the name starts with it, 1 a word in the name does, 2 a search word does; null when nothing does. */
export function matchScore(item, query) {
  const q = fold(query);
  if (!q) return null;
  if (fold(item.name).startsWith(q)) return 0;
  if (words(item.name).some((w) => w.startsWith(q))) return 1;
  if (item.keywords.some((k) => words(k).some((w) => w.startsWith(q)) || fold(k).startsWith(q))) return 2;
  return null;
}

/** Items that fit `query`, best first (ties keep their order). An empty query lists every thing, for browsing. */
export function findMatches(items, query) {
  if (!fold(query)) return items.filter((i) => i.kind === 'thing');
  return items
    .map((item, index) => ({ item, index, score: matchScore(item, query) }))
    .filter((m) => m.score !== null)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map((m) => m.item);
}

const same = (a, b) => a.level === b.level && a.section === b.section && a.slug === b.slug;

/**
 * The pages a search trip passes through to reach `target`, each one a trip the app already plays:
 * out to the thing's island, up to Earth when the section changes, down to the island, on to the thing.
 * Empty when already there. From a page without trips (the list, 404), straight to the target.
 */
export function tripHops(from, target) {
  if (same(from, target)) return [];
  if (!['earth', 'section', 'thing'].includes(from.level)) return [target];
  const hops = [];
  let here = from;
  const go = (route) => {
    hops.push(route);
    here = route;
  };
  if (here.level === 'thing') go({ level: 'section', section: here.section });
  if (here.level === 'section' && (target.level === 'earth' || here.section !== target.section)) go({ level: 'earth' });
  if (here.level === 'earth' && target.level !== 'earth') go({ level: 'section', section: target.section });
  if (target.level === 'thing') go(target);
  return hops;
}
```

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS. (`tests/unit/search.test.js`'s `tripHops` tests compare routes with `toEqual`; the routes above have no `slug: undefined` keys, so they match.)

- [ ] **Step 6: Commit**

```bash
git add content/things src/content src/app/search.js tests/unit/content.test.js tests/unit/search.test.js
git commit -m "Search words for each thing, and the search helpers (match, rank, plan the hops)"
```

---

### Task 8: The search panel

**Files:**
- Create: `src/ui/search.js`
- Modify: `src/pages/layout.js`, `src/styles/base.css`
- Test: `tests/unit/search-ui.test.js` (new), `tests/unit/render.test.js`

- [ ] **Step 1: Write the failing tests**

`tests/unit/render.test.js`, in `'wraps the stage and the overlay in .world and adds the passport'`:

```js
    expect(html).toContain('<a class="pill search-link" href="/curiola/list/"><span aria-hidden="true">🔍</span> <span class="pill-text">Search</span></a>');
    expect(html).toContain('<button type="button" class="pill search-btn" aria-expanded="false" aria-controls="search" hidden>');
    expect(html).toContain('<section id="search" class="search-panel" aria-label="Search" hidden></section>');
```

`tests/unit/search-ui.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createSearch } from '../../src/ui/search.js';

const ITEMS = [
  { kind: 'thing', id: 'volcano', section: 'nature', name: 'Volcano', emoji: '🌋', keywords: ['lava'], note: 'Nature', href: '/curiola/things/volcano/' },
  { kind: 'thing', id: 'ocean', section: 'nature', name: 'Ocean', emoji: '🌊', keywords: ['whale'], note: 'Nature', href: '/curiola/things/ocean/' },
  { kind: 'place', id: 'animals', section: 'animals', name: 'Animals', emoji: '🐾', keywords: [], open: false, note: 'Soon', href: null },
];

let onPick, search;
const $ = (s) => document.querySelector(s);
const type = (text) => {
  $('.search-input').value = text;
  $('.search-input').dispatchEvent(new Event('input'));
};

beforeEach(() => {
  document.body.innerHTML = `<a class="search-link" href="/curiola/list/">Search</a>
<button type="button" class="search-btn" aria-expanded="false" aria-controls="search" hidden>Search</button>
<section id="search" hidden></section>`;
  onPick = vi.fn();
  search = createSearch({ link: $('.search-link'), button: $('.search-btn'), panel: $('#search'), items: ITEMS, onPick });
});

describe('createSearch', () => {
  it('swaps the list link for the button, which opens the panel and focuses the field', () => {
    expect($('.search-link').hidden).toBe(true);
    expect($('.search-btn').hidden).toBe(false);
    $('.search-btn').click();
    expect($('#search').hidden).toBe(false);
    expect($('.search-btn').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe($('.search-input'));
    expect(document.querySelectorAll('.search-result')).toHaveLength(2);   // every thing, before typing
  });

  it('filters as you type and says how many it found', () => {
    search.open(true);
    type('whale');
    expect([...document.querySelectorAll('.search-result')].map((r) => r.textContent)).toEqual(['🌊 Ocean Nature']);
    expect($('#search-count').textContent).toBe('1 found');
    type('zzz');
    expect($('.search-empty').textContent).toBe('No match. Try “volcano” or “rain”.');
  });

  it('picks the first result on Enter and closes', () => {
    search.open(true);
    type('lav');
    $('.search-form').dispatchEvent(new Event('submit', { cancelable: true }));
    expect(onPick).toHaveBeenCalledWith(ITEMS[0]);
    expect($('#search').hidden).toBe(true);
    expect($('.search-input').value).toBe('');
  });

  it('picks a clicked result, a link or a soon place', () => {
    search.open(true);
    type('anim');
    $('.search-result').click();
    expect(onPick).toHaveBeenCalledWith(ITEMS[2]);
    search.open(true);
    type('oce');
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('.search-result').dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);                             // the app plans the trip
    expect(onPick).toHaveBeenLastCalledWith(ITEMS[1]);
  });

  it('moves through the results with the arrow keys', () => {
    search.open(true);
    $('.search-input').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(document.querySelectorAll('.search-result')[0]);
    document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe($('.search-input'));
  });

  it('closes on Escape and gives the focus back to the button', () => {
    search.open(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect($('#search').hidden).toBe(true);
    expect(document.activeElement).toBe($('.search-btn'));
  });
});
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/search-ui.test.js tests/unit/render.test.js`
Expected: FAIL.

- [ ] **Step 3: The header in `src/pages/layout.js`**

Replace the `bar-actions` line and the passport section line, so the header and the sections below it read:

```js
  <div class="bar-actions">${actions}</div>
  <a class="pill search-link" href="${esc(base)}list/"><span aria-hidden="true">🔍</span> <span class="pill-text">Search</span></a>
  <button type="button" class="pill search-btn" aria-expanded="false" aria-controls="search" hidden><span aria-hidden="true">🔍</span> <span class="pill-text">Search</span></button>
  <button type="button" class="pill passport-btn" aria-expanded="false" aria-controls="passport" hidden><span aria-hidden="true">🛂</span> <span class="pill-text">Passport</span></button>
</header>
<section id="passport" class="passport" aria-label="Explorer passport" hidden></section>
<section id="search" class="search-panel" aria-label="Search" hidden></section>
```

- [ ] **Step 4: Write `src/ui/search.js`**

```js
// The header search (spec §10): type a name or a word ("lava", "whale"), pick a result, and Ola travels there.
// Without JavaScript the 🔍 pill is a link to /list/; createSearch swaps in a button that opens this panel.
import { esc } from '../pages/html.js';
import { findMatches } from '../app/search.js';

const MAX_RESULTS = 8;

function resultHtml(item, index) {
  const label = `<span aria-hidden="true">${esc(item.emoji)}</span> ${esc(item.name)} <small>${esc(item.note)}</small>`;
  return item.href
    ? `<li><a class="search-result" href="${esc(item.href)}" data-index="${index}">${label}</a></li>`
    : `<li><button type="button" class="search-result" data-index="${index}">${label}</button></li>`;
}

/**
 * @param link the 🔍 link to /list/ (hidden once this runs)
 * @param button the 🔍 button that opens the panel
 * @param panel the empty #search section
 * @param items from searchItems()
 * @param onPick called with the chosen item, after the panel has closed
 */
export function createSearch({ link, button, panel, items, onPick, doc = document }) {
  if (!button || !panel) return null;
  panel.innerHTML = `<form class="search-form" role="search">
<label class="sr-only" for="search-input">Search Curiola</label>
<input id="search-input" class="search-input" type="search" autocomplete="off" spellcheck="false" placeholder="Volcano, whale, lava…" aria-describedby="search-count">
</form>
<p id="search-count" class="sr-only" aria-live="polite"></p>
<ul class="search-results"></ul>`;
  const input = panel.querySelector('.search-input');
  const count = panel.querySelector('#search-count');
  const list = panel.querySelector('.search-results');
  let shown = [];

  function render() {
    const query = input.value.trim();
    shown = findMatches(items, query).slice(0, MAX_RESULTS);
    list.innerHTML = shown.length
      ? shown.map(resultHtml).join('')
      : '<li class="search-empty">No match. Try “volcano” or “rain”.</li>';
    count.textContent = query ? `${shown.length} found` : '';
  }

  function open(on) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
    if (!on) return;
    render();
    input.focus();
  }

  function pick(item) {
    if (!item) return;
    open(false);
    input.value = '';
    onPick(item);
  }

  if (link) link.hidden = true;
  button.hidden = false;
  button.addEventListener('click', () => open(panel.hidden));
  input.addEventListener('input', render);
  panel.querySelector('.search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    pick(shown[0]);
  });
  list.addEventListener('click', (e) => {
    const result = e.target.closest('.search-result');
    if (!result || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;   // a new tab follows the link
    e.preventDefault();                                                          // the app plans the trip
    pick(shown[Number(result.dataset.index)]);
  });
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const stops = [input, ...list.querySelectorAll('.search-result')];
    const at = stops.indexOf(doc.activeElement);
    stops[Math.max(0, Math.min(stops.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
    e.preventDefault();
  });
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      open(false);
      button.focus();
    }
  });
  doc.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) open(false);
  });
  return { open, element: panel };
}
```

- [ ] **Step 5: Styles in `src/styles/base.css`**

After the passport block (`.passport p { … }`), add:

```css
/* search */
.search-btn { border: 0; font: inherit; font-weight: 800; cursor: pointer; }
.js .search-link { display: none; }   /* the button takes over (src/ui/search.js) */
.search-panel {
  position: absolute; right: 24px; top: 76px; z-index: 5; width: 320px; padding: 12px;
  background: var(--cream); color: var(--ink); border-radius: var(--radius); box-shadow: 0 8px 24px rgba(20, 24, 52, 0.25);
}
.search-input {
  box-sizing: border-box; width: 100%; min-height: 44px; padding: 10px 16px; border: 2px solid var(--line); border-radius: 999px;
  font: inherit; font-weight: 700; color: var(--ink); background: #fff;
}
.search-results { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 2px; max-height: 60vh; overflow-y: auto; }
.search-result {
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 8px 12px; border: 0; border-radius: 12px;
  background: none; font: inherit; font-weight: 800; color: var(--ink); text-decoration: none; text-align: left; cursor: pointer;
}
.search-result:hover, .search-result:focus-visible { background: var(--leaf-bg); }
.search-result small { margin-left: auto; font-weight: 600; color: var(--ink2); }
.search-empty { padding: 8px 12px; font-weight: 600; color: var(--ink2); }
```

In the first `@media (max-width: 899px)` block (the one with the phone header rules):
- add `.search-link .pill-text, .search-btn .pill-text` to the rule that hides `.alt-text, .passport-btn .pill-text`;
- change `.passport-btn { padding: 10px 12px; }` to `.passport-btn, .search-link, .search-btn { padding: 10px 12px; }`;
- replace `.bar-actions:empty + .passport-btn { margin-left: auto; }` with `.bar-actions:empty + .search-link, .bar-actions:empty + .search-link + .search-btn { margin-left: auto; }`;
- add `.search-panel { left: 12px; right: 12px; top: 64px; width: auto; }`.

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/ui/search.js src/pages/layout.js src/styles/base.css tests/unit/search-ui.test.js tests/unit/render.test.js
git commit -m "Search panel in the header (a link to the list without JavaScript)"
```

---

### Task 9: Search trips

**Files:**
- Modify: `src/main.js`, `src/app/greeting.js`
- Test: `tests/e2e/search.spec.js` (new)

- [ ] **Step 1: Write the failing e2e tests**

`tests/e2e/search.spec.js`:

```js
import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
}));
async function search(page, text) {
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search Curiola' }).fill(text);
}

test('search chains the trips: from Earth, the dive, then the boat to the Volcano', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await expect(html(page)).toHaveAttribute('data-scene', 'earth');
  await search(page, 'lava');
  await page.locator('.search-result', { hasText: 'Volcano' }).click();
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');
  await page.goBack();
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
});

test('from a thing page, search goes back to the island and on to the next thing', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/rock/');
  await expect(html(page)).toHaveAttribute('data-scene', 'thing');
  await search(page, 'whale');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/curiola\/things\/ocean\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
});

test('a place under the clouds: Ola says it is coming soon', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await search(page, 'anim');
  await page.locator('.search-result', { hasText: 'Animals' }).click();
  await expect(page.locator('.bubble')).toHaveText('Animals is still under the clouds. Coming soon!');
  await expect(page).toHaveURL(/\/curiola\/$/);
});

test('searching for where you are: Ola says so', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await search(page, 'nature');
  await page.keyboard.press('Enter');
  await expect(page.locator('.bubble')).toHaveText('We’re already here! 👋');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('search goes straight there', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('');
    await search(page, 'volcano');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
    await expect(html(page)).toHaveAttribute('data-last-trip', 'fade');
    await page.goBack();
    await expect(page).toHaveURL(/\/curiola\/$/);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the search pill is a link to the list of every thing', async ({ page }) => {
    await page.goto('');
    await expect(page.getByRole('link', { name: 'Search' })).toHaveAttribute('href', '/curiola/list/');
  });
});
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npm run build && npx playwright test tests/e2e/search.spec.js`
Expected: FAIL (the search button does nothing yet, except the no-JavaScript test, which passes).

- [ ] **Step 3: Ola's line in `src/app/greeting.js`**

```js
/** What Ola says when a search asks for the page you are on. */
export const HERE_ALREADY = 'We’re already here! 👋';
```

- [ ] **Step 4: Wire search in `src/main.js`**

Add the imports:

```js
import { searchItems, tripHops, hrefFor } from './app/search.js';
import { createSearch } from './ui/search.js';
```

and add `HERE_ALREADY` to the `./app/greeting.js` import.

Right after `let router = null;`, add:

```js
  // Search (spec §10): each hop is a trip the app already plays, so Back walks the same path in reverse.
  let searchRun = 0;        // a newer search, or any other page change, ends a search trip
  let stopOver = false;     // the page being arrived at is a stop on the way: Ola keeps quiet there
  createSearch({
    link: document.querySelector('.search-link'),
    button: document.querySelector('.search-btn'),
    panel: document.getElementById('search'),
    items: searchItems(sections, THINGS, base),
    onPick: (item) => searchTo(item),
  });

  async function searchTo(item) {
    const run = ++searchRun;
    if (item.kind === 'place' && !item.open) {
      director?.view?.focusPlace?.(item.id);
      bubble.say(soonText(SECTIONS[item.id]));
      return;
    }
    const target = item.kind === 'thing'
      ? { level: 'thing', section: item.section, slug: item.id }
      : { level: 'section', section: item.id };
    const from = routeOf(document.body);
    // With the 3D stage the trips chain; with reduced motion or without it, one fade straight there.
    const chain = Boolean(director?.view) && !reduceMotion();
    const hops = chain ? tripHops(from, target) : sceneKey(from) === sceneKey(target) ? [] : [target];
    if (!hops.length) {
      bubble.say(HERE_ALREADY);
      return;
    }
    for (const [i, hop] of hops.entries()) {
      stopOver = i < hops.length - 1;
      await router.navigate(hrefFor(hop, base));
      stopOver = false;
      if (run !== searchRun || sceneKey(routeOf(document.body)) !== sceneKey(hop)) return;   // something else took over
    }
  }
```

In `arrive`, add a `quiet` option and use it right after `thingPage.leave();`:

```js
  async function arrive(route, { firstLoad = false, visit = record(route), quiet = false } = {}) {
```

```js
    thingPage.leave();
    if (quiet) {             // a stop on a search trip: no hello until the end
      bubble.hide();
      return;
    }
```

In `createRouter({ … })`, pass it on:

```js
    onRoute: (route) => arrive(route, { quiet: stopOver }),
```

- [ ] **Step 5: Run the tests**

Run: `npm test && npm run build && npx playwright test tests/e2e/search.spec.js`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/main.js src/app/greeting.js tests/e2e/search.spec.js
git commit -m "Search trips: chain the dive, back and travel trips to the result"
```

---

### Task 10: The island starts turned on phones

**Files:**
- Modify: `src/content/schemas/section.schema.json`, `content/sections/nature.json`, `src/scenes/island.js`, `src/app/director.js`
- Test: `tests/unit/island-scene.test.js`, `tests/unit/director.test.js`, `tests/e2e/island.spec.js`

- [ ] **Step 1: Write the failing tests**

`tests/unit/island-scene.test.js` (add `startTurn` to the `island.js` import):

```js
describe('narrow screens', () => {
  it('start turned by the section’s portraitTurn, so every thing is in view', () => {
    expect(startTurn(390 / 700, SECTIONS.nature.island)).toBe(90);
    expect(startTurn(1280 / 800, SECTIONS.nature.island)).toBe(0);
    expect(createScene({ width: 390, height: 700, section: 'nature', base: '/curiola/' }).heading).toBeCloseTo(90);
    expect(createScene({ width: 1280, height: 800, section: 'nature', base: '/curiola/' }).heading).toBeCloseTo(0);
  });

  it('turn once landed after a dive, so the cut from the unrolled land stays invisible', () => {
    const view = createScene({ width: 390, height: 700, section: 'nature', base: '/curiola/', start: { dive: true } });
    expect(view.heading).toBeCloseTo(0);
    for (let i = 0; i < 120; i++) view.update(1 / 60);
    expect(view.heading).toBeCloseTo(90, 0);
  });
});
```

`tests/unit/director.test.js`, in `'dives from Earth into a section'`:

```js
    expect(built[1].opts.start).toEqual({ dive: true });
```

`tests/e2e/island.spec.js`:

```js
test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the island starts turned, so all ten things are in view', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('nature/');
    await expect(html(page)).toHaveAttribute('data-scene', 'section');
    await expect(page.locator('.compass i')).toHaveAttribute('style', /rotate\(90deg\)/);
    await expect(page.locator('.tags a.tag:not(.away)')).toHaveCount(10);
  });
});
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/island-scene.test.js tests/unit/director.test.js`
Expected: FAIL.

- [ ] **Step 3: The data**

In `src/content/schemas/section.schema.json`, add to the island's `properties` (next to `props`):

```json
        "portraitTurn": { "enum": [0, 90, 180, 270] },
```

In `content/sections/nature.json`, add to `"island"`: `"portraitTurn": 90,` (90° clockwise, one ⟳ press: the Ocean corner comes to the front).

- [ ] **Step 4: Turn the island in `src/scenes/island.js`**

Near the other constants:

```js
const PORTRAIT = 1.2;                               // narrower than this (width / height), the island starts turned
```

Below `viewHeight`:

```js
/** How far the island starts turned, in degrees clockwise: on narrow screens, by the section's portraitTurn. */
export function startTurn(aspect, island) {
  return aspect < PORTRAIT ? island.portraitTurn ?? 0 : 0;
}
```

Just before `if (start?.from && models.has(start.from)) aim(…)` (after the label points are taken, while the island is still unturned):

```js
  // On a narrow screen the island starts turned so every thing is in view. After a dive it lands unturned
  // and turns once it is on stage, so the cut from the unrolled land stays invisible.
  const turn = startTurn(width / height, data.island);
  let turnOnLanding = start?.dive ? turn : 0;
  if (!start?.dive) angles.yaw = -THREE.MathUtils.degToRad(turn);
```

Change `let easedYaw = 0;` to `let easedYaw = angles.yaw;`.

Move the body of `rotateBy` into a function above the returned object, and call it from both places:

```js
  /** Turn the island by `degrees` (clockwise seen from above), eased. */
  function turnBy(degrees) {
    turnTarget = (turnTarget ?? angles.yaw) - THREE.MathUtils.degToRad(degrees);
    if (reduceMotion()) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }
```

```js
    /** Turn the island by `degrees` (clockwise seen from above), eased. */
    rotateBy(degrees) {
      turnBy(degrees);
    },
```

At the top of `update(dt)`, after `time += dt;`:

```js
      if (turnOnLanding) {
        turnBy(turnOnLanding);
        turnOnLanding = 0;
      }
```

- [ ] **Step 5: The dive says so in `src/app/director.js`**

In `dive()`:

```js
    const loading = build(to, { start: { dive: true } });
```

- [ ] **Step 6: Run the tests**

Run: `npm test && npm run build && npx playwright test tests/e2e/island.spec.js tests/e2e/earth.spec.js`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/content/schemas/section.schema.json content/sections/nature.json src/scenes/island.js src/app/director.js tests/unit/island-scene.test.js tests/unit/director.test.js tests/e2e/island.spec.js
git commit -m "Phones: the island starts a quarter turn round, so the Ocean is in view"
```

---

### Task 11: Ola's bubble: an owl when docked, and labels move out of its way

**Files:**
- Modify: `src/ui/labels.js`, `src/ui/bubble.js`, `src/main.js`, `src/styles/base.css`
- Test: `tests/unit/labels.test.js`, `tests/unit/overlay-ui.test.js`

- [ ] **Step 1: Write the failing tests**

`tests/unit/labels.test.js`:

```js
  it('pushes labels up out of fixed boxes (Ola’s bubble)', () => {
    const bubble = { left: 60, top: 60, right: 140, bottom: 100 };
    expect(deoverlap([{ x: 100, y: 100, w: 80, h: 30 }], 4, [bubble])).toEqual([-44]);
    expect(deoverlap([{ x: 300, y: 100, w: 80, h: 30 }], 4, [bubble])).toEqual([0]);
  });
```

`tests/unit/overlay-ui.test.js`, in `describe('createBubble')`:

```js
  it('tells where it is above Ola, and nothing when hidden or docked', () => {
    const bubble = createBubble(document.createElement('div'));
    bubble.place({ x: 120, y: 80, visible: true });
    expect(bubble.rect()).toBeNull();                      // hidden
    bubble.say('Hi!');
    expect(bubble.rect()).toEqual({ left: 120, top: 70, right: 120, bottom: 70 });   // jsdom has no sizes
    bubble.place(null);
    expect(bubble.rect()).toBeNull();                      // docked
  });
```

- [ ] **Step 2: Run them to make sure they fail**

Run: `npx vitest run tests/unit/labels.test.js tests/unit/overlay-ui.test.js`
Expected: FAIL.

- [ ] **Step 3: Fixed boxes in `src/ui/labels.js`**

Change `deoverlap`'s comment and signature, and start `placed` with the fixed boxes:

```js
/**
 * Push overlapping labels up so none cover another, or a fixed box (Ola's bubble: { left, top, right, bottom }).
 * Boxes are anchored at their bottom centre: { x, y, w, h } in pixels. Returns a y offset (≤ 0) per box.
 */
export function deoverlap(boxes, gap = 4, fixed = []) {
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].y - boxes[a].y);
  const offsets = boxes.map(() => 0);
  const placed = [...fixed];
```

In `createLabels`, `place(points)` becomes `place(points, { avoid = [] } = {})`, and passes `avoid` on:

```js
      const offsets = deoverlap(shown.map(({ entry, y }, i) => ({ x: lefts[i] + entry.w / 2, y, w: entry.w, h: entry.h })), 4, avoid);
```

Add to the `createLabels` doc comment: "`place(points, { avoid })` keeps labels out of the `avoid` boxes."

- [ ] **Step 4: `rect()` in `src/ui/bubble.js`**

Keep where the bubble points; add `rect()`:

```js
  let spot = null;   // the point the bubble sits above (after clamping), or null when docked
```

In `place(point)`: set `spot = null;` in the docked branch, and in the other branch, after computing `x`, `spot = { x, y: point.y };`.

```js
    /** Where the bubble is over the stage ({ left, top, right, bottom }), or null when hidden or docked. */
    rect() {
      if (!spot || el.classList.contains('is-hidden') || el.classList.contains('docked')) return null;
      const left = spot.x - el.offsetWidth * 0.22;
      const bottom = spot.y - 10;
      return { left, top: bottom - el.offsetHeight, right: left + el.offsetWidth, bottom };
    },
```

(These match the CSS transform in `place`: `translate(-22%, calc(-100% - 10px))`.)

- [ ] **Step 5: Labels avoid the bubble in `src/main.js`**

In `stage.onFrame`, place the bubble first, then the labels:

```js
      const points = view.anchors(stage.size());
      bubble.place(points.find((p) => p.id === 'ola'));
      const bubbleBox = bubble.rect();
      labels.place(points, { avoid: bubbleBox ? [bubbleBox] : [] });
```

- [ ] **Step 6: The owl in a docked bubble (`src/styles/base.css`)**

Replace `.bubble.docked { left: 16px; top: 16px; }` and `.bubble.docked::before { display: none; }` with:

```css
.bubble.docked { left: 16px; top: 16px; padding-left: 44px; }
/* docked away from Ola: a small owl shows who is talking (the empty alt text keeps screen readers quiet about it) */
.bubble.docked::before {
  content: "🦉" / ""; left: 12px; top: 50%; bottom: auto; transform: translateY(-50%);
  border: 0; font-size: 22px; line-height: 1;
}
```

- [ ] **Step 7: Run the tests**

Run: `npm test && npm run build && npx playwright test`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/ui/labels.js src/ui/bubble.js src/main.js src/styles/base.css tests/unit/labels.test.js tests/unit/overlay-ui.test.js
git commit -m "Ola's bubble: an owl when docked, and labels move up out of its way"
```

---

### Task 12: Water in the River and Cloud pictures

The fallback pictures use the island models. The River's is a bridge and the Cloud's a cloud; on the plinth both stand over grass. A thing scene without a toy now adds a little water.

**Files:**
- Modify: `src/things/plinth.js`, `src/scenes/thing.js`
- Regenerate: `public/fallback/river.webp`, `public/fallback/cloud.webp`
- Test: `tests/unit/thing-scene.test.js`

- [ ] **Step 1: Write the failing test**

In `tests/unit/thing-scene.test.js`:

```js
  it('adds water under the River and the Cloud when they have no toy (the fallback pictures)', () => {
    for (const slug of ['river', 'cloud']) expect(createScene({ ...SIZE, slug }).scene.getObjectByName('Scenery'), slug).toBeTruthy();
    expect(createScene({ ...SIZE, slug: 'volcano' }).scene.getObjectByName('Scenery')).toBeUndefined();
    expect(make({ slug: 'river', thing: fakeThing().thing }).scene.getObjectByName('Scenery')).toBeUndefined();
  });
```

(`fakeThing()` is the helper at the top of the file; it returns `{ thing, calls }`.)

- [ ] **Step 2: Run it to make sure it fails**

Run: `npx vitest run tests/unit/thing-scene.test.js`
Expected: FAIL.

- [ ] **Step 3: `scenery()` in `src/things/plinth.js`**

```js
// Water a thing needs but only its toy brings: a stream under the River's bridge, a pond under the Cloud.
// Sizes are [across, along] in world units; the stream is as wide as the bridge (which is scaled to fit).
const PONDS = { river: (scale) => [0.42 * scale, 1.7], cloud: (scale) => [Math.min(0.6 * scale, 1.4), Math.min(0.6 * scale, 1.4)] };

/** Water for a thing with no toy (the fallback pictures), or null. `scale` is the model's fit scale. */
export function scenery(slug, scale) {
  const size = PONDS[slug]?.(scale);
  if (!size) return null;
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat('#6cc0e4', { roughness: 0.2 }));   // the island river's blue
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(size[0], size[1], 1);
  pond.position.y = 0.012;
  pond.receiveShadow = true;
  const group = new THREE.Group();
  group.name = 'Scenery';
  group.add(pond);
  return soften(group);
}
```

- [ ] **Step 4: Use it in `src/scenes/thing.js`**

Import `scenery` with `buildPlinth`. After `stage.add(holder);`:

```js
  // without a toy (the fallback pictures), a little water the toy would have brought
  const water = made ? null : scenery(slug, fit.scale);
  if (water) {
    water.rotation.y = holder.rotation.y;   // turned like the model
    stage.add(water);
  }
```

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Make the two pictures again (controller, on the Mac)**

Run: `npm run pictures`
Then keep only the two that should change:

```bash
git checkout -- public/fallback/volcano.webp public/fallback/mountain.webp public/fallback/rainbow.webp public/fallback/tree.webp public/fallback/mushroom.webp public/fallback/crystal.webp public/fallback/rock.webp public/fallback/ocean.webp
```

Look at `public/fallback/river.webp` and `cloud.webp`: a stream under the bridge, a pond under the cloud, nothing floating. (The pictures also pick up Tasks 2 and 3; that is expected.)

- [ ] **Step 7: Commit**

```bash
git add src/things/plinth.js src/scenes/thing.js tests/unit/thing-scene.test.js public/fallback/river.webp public/fallback/cloud.webp
git commit -m "Fallback pictures: a stream under the River's bridge, a pond under the Cloud"
```

---

### Task 13: Island review in every sky, docs and final checks

**Files:**
- Modify: `README.md`, `docs/superpowers/specs/2026-12-28-curiola-v1-design.md`

- [ ] **Step 1: Screenshots (controller)**

From a fresh build, with a returning visitor (`seen: ['greet:earth', 'greet:nature']`) and `sky` set in `curiola:progress`:
- the island at 1280 × 800 in all 12 skies (morning, day, sunset, night × sun, rain, snow);
- the island on a 390 × 844 phone in day/sun, night/rain and day/snow;
- the search panel open on Earth (desktop and phone), and halfway through a search trip;
- the Volcano thing page (Ola close up), next to the "before" shot.

Check against the "before" shots: Ola, the boat, the rainbow, the flowers, the slabs, the rain and the snowman look the same; nothing is missing or floating; labels and the bubble do not cover each other. Fix anything wrong in its own commit, then take that shot again.

- [ ] **Step 2: README**

In `README.md`, add to the thing-pages paragraph (or a new paragraph after it):

> Search: `src/app/search.js` finds things by name or by their `keywords` (in the content) and plans the hops of a search trip (out to the island, up to Earth, down, on to the thing); `src/ui/search.js` is the header panel; `main.js` walks the hops with the router, so each hop is a trip the app already plays. Without JavaScript the 🔍 pill links to `/list/`. Draw calls: `drawCalls()` (`src/core/draw-calls.js`) counts what the camera draws, and `tests/unit/draw-calls.test.js` holds the island to 60 in every sky. To stay inside it, `mergeByMaterial(group, { paint: true })` puts plain colours into vertex colours (soften first). On narrow screens the island starts turned by its section's `island.portraitTurn`.

- [ ] **Step 3: Spec notes**

In `docs/superpowers/specs/2026-12-28-curiola-v1-design.md`:
- §10, after the trip rules: *Part 4d notes: search chains the trips (Earth → island → thing; a thing page goes back to its island first), each hop a history entry; with reduced motion or without WebGL it goes straight there. Each thing has `keywords` for search.*
- §14, after the performance budget: *Part 4d: the island is held to 60 draw calls (camera pass) by a unit test in all 12 skies; plain colours are painted into vertex colours when merging; Ola is 7 draw calls. The shadow pass is not counted.*
- §17, Part 4: change the split to "4a (…), 4b (…), 4c (…) and 4d (search, draw-call budget, island review, last fixes)".

- [ ] **Step 4: Final checks**

Run:

```bash
npm test
npm run build && npm run check:budget
npm run test:e2e
```

Expected: all pass; first-load JS stays under 300 KB (it was 215.8 KB; search adds a few KB).

- [ ] **Step 5: Commit**

```bash
git add README.md docs/superpowers/specs/2026-12-28-curiola-v1-design.md
git commit -m "Document search, the draw-call budget and the phone island turn"
```

---

## Done when

- Searching "lava" on Earth dives to Nature and sails to the Volcano; Back returns to Nature, then Earth.
- `tests/unit/draw-calls.test.js` passes for all 12 skies (≤ 60), and the island looks as before.
- On a 390 × 844 phone the island shows all ten labels on arrival.
- The docked bubble shows 🦉; labels never sit under the bubble.
- The River and Cloud fallback pictures show water.
- All unit and e2e tests pass; the JS budget holds.
