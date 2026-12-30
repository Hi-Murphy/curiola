# Part 4c: The Last Four Toys and Fallback Pictures Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the Rock, River, Cloud and Ocean their own toy and cut-away (spec §9), so all 10 Nature things can be played, and give every thing page a real fallback picture for visitors without WebGL (spec §15).

**Architecture:** Each thing gets a lazy module in `src/things/<slug>.js` with the same `createThing()` contract as the toys from 4a and 4b, built from the shared kit in `src/things/parts.js`. Only one small new idea is needed: the Rock's button moves through **stages** (Break → Press → Heat). The words stay in the page HTML (`toy.stages`), and the module says which stage it is at (`stage`). The fallback pictures are WebP files in `public/fallback/`, made by a script that opens each thing page with `?shot` (the island model on its plinth, no toy) in Chromium and saves the stage.

**Tech Stack:** Three.js 0.188 (vanilla), Vite 8, Vitest (+ jsdom where noted), Playwright (also used by the picture script).

---

## Scope

| Plan | What |
|---|---|
| 4a (merged, PR #9) | Thing page template, zoom, Look inside, quiz, stickers, the Volcano |
| 4b (merged, PR #10) | Toy kinds (hold, two buttons, slider), hints, Mountain, Tree, Mushroom, Crystal, Rainbow |
| **4c (this plan)** | Toy stages; toys and cut-aways for **Rock, River, Cloud, Ocean**; fallback pictures for all 10 things |

## The four toys

Each toy works with one finger or the keyboard, takes under 20 s, has a clear done moment (a burst plus the sticker), is calmer with reduced motion, and ignores a quick extra press for a short rest after it finishes.

| Thing | Play | Done moment | Reduced motion | Look inside (steps 1 · 2 · 3) |
|---|---|---|---|---|
| Rock | One button that names the next step: **🔨 Break** (the rock cracks into pebbles and sand) → **💪 Press** (a heavy stone squashes the sand into layered rock) → **🔥 Heat** (it glows, melts, and cools into a dark new rock). Then it says Break again: it is a cycle | Sparks fly off the new rock | Each step is a quick swap; no shaking, no press stone | A cut boulder with coloured layers and a shell fossil; deep under the ground a glowing zone squeezed by arrows: Layers · Fossil · Change |
| River | **↘️ Tilt!** tips the land one notch (three notches). Water runs from the spring down to the sea, faster when steeper, and once it reaches the sea it carves a valley. Meter "Valley" | A splash where the river meets the sea | The land tips at once and the water is there at once; the flowing dots stay still | The land along the river: a hill with the spring on the right, the river running down its top to the sea on the left, Ola on a little beach: Spring · River · Sea |
| Cloud | **♨️ Puff!** sends warm vapour up from the pond; the cloud grows bigger, greyer and lower. Six puffs. Meter "Raindrops" | It rains for 3 s, the pond fills, drops splash | The cloud jumps to its size; rain starts sooner and falls slower | A half cloud above the block, its cut face full of tiny droplets; vapour rising from a pond; raindrops falling: Vapour · Droplets · Raindrops |
| Ocean | **Hold 💨 Make waves**: the wind blows and the waves grow; they die down slowly when it stops. A click with no hold gives a small gust. Three short holds in a row: Ola says "Hold Make waves down to keep the wind blowing! 💨". Meter "Waves" | The whale leaps out of the big waves and splashes down | The waves move slowly, no wind streaks; the whale spouts instead of leaping | A deep column of sea cut open: a sunny zone with fish and sunbeams, a twilight zone with a glowing jellyfish, the deep dark with an anglerfish and its light: Sunny zone · Twilight zone · Deep dark |

## Design choices

- **Rock stages, not three buttons.** Three toy buttons plus Spin and Look inside will not fit on one row on a phone. So one button walks the cycle, and its words change: `toy.stages` in the content (`[{ label, icon }]`, 2 to 4) becomes `data-toy-stages` (JSON) on `.facts`; the module has `stage` (0, 1, …); the page relabels the button when the stage changes. The button only moves on once a step has finished playing, so a tap mid-step does nothing.
- **River: Tilt! presses, not a drag or a slider.** Each press tips the land one notch. Even one press finishes the toy (slowly); three presses finish it fast. This teaches "steeper, faster" without a wrong way to play, so it needs no hint.
- **Ocean: hold, not a drag.** Dragging the stage spins it (the reason the Rainbow got a slider). Holding the button is "the wind keeps blowing"; letting go calms the sea. "Dive down" is the Look inside, which goes from the sunny zone to the deep dark.
- **Fallback pictures show the island model, not the toy.** A toy starts small or half done (a low mountain, a seedling, a small cloud). The island model is the thing as the child met it on the island. The picture is the stage on a plinth with Ola, 800 × 800 WebP, loaded lazily (`loading="lazy"` inside a hidden figure is never fetched while WebGL works).
- **The picture script runs by hand.** `npm run pictures` builds the site, starts a preview, renders each thing with Chromium and writes `public/fallback/<slug>.webp`. The pictures are committed; CI only checks that each one exists, is 800 × 800 and is small.

## File map

| File | Change |
|---|---|
| `src/content/schemas/thing.schema.json` | `toy.stages` |
| `content/things/rock.json`, `river.json`, `ocean.json` | Rock stages; River meter; Ocean meter and hint |
| `src/pages/views/thing.js` | `data-toy-stages`; the fallback `<img>` |
| `src/ui/thing-controls.js` | `relabel()` |
| `src/scenes/thing.js` | `toyStage` |
| `src/app/thing-page.js` | relabels a staged toy's button |
| `src/things/parts.js` | `createRain()` |
| `src/things/index.js` | the four modules; `stage` in the contract comment |
| `src/things/rock.js`, `river.js`, `cloud.js`, `ocean.js` | **new.** the toys |
| `src/scenes/index.js`, `src/main.js` | `?shot`: load a thing scene without its toy |
| `scripts/fallback-pictures.js`, `package.json` | **new.** the picture script, `npm run pictures` |
| `public/fallback/*.webp` | **new.** 10 pictures |
| `src/styles/base.css` | `.fallback-pic` |
| Tests | `content`, `render`, `thing-controls`, `thing-scene`, `thing-page`, `things`, `parts`, `scenes`, `volcano`, one per toy (new), `fallback` (new); e2e `thing.spec.js`, `smoke.spec.js` |
| Docs | README, spec §9 and §15 notes |

## Global constraints (every task)

- Branch `task/thing-toys-c`. Commit at the end of each task with the message given, plus your own `Co-Authored-By:` line.
- Match the surrounding style: small named functions, short comments that say *why*, semicolons, 2-space indent, single quotes. Read `src/things/mushroom.js` and `src/things/mountain.js` first: they are the house style for a tap toy and a hold toy.
- Never write "she" or "he" for Ola in code, comments or text. Use "Ola".
- Run `npm test` before each commit (all must pass). Tasks that change pages or the browser flow also run `npm run test:e2e`. If one random, unrelated e2e test times out with the default parallel workers, run `CI=1 npm run test:e2e` (one worker) and report both.
- Thing modules stay lazy (only `src/things/index.js` imports them, with `import()`). The first-load JS budget is 300 KB gzipped (`npm run build && node scripts/check-budget.js`).
- Model space: a thing stands at the origin with the ground at y = 0. The scene scales it to fit, so plan sizes in model units. A cut-away faces +z, with the cut face on the z = 0 plane. Toy models must not use `userData.motion` (the scene's idle loops would move them).
- The kit (`src/things/parts.js`): `mat`, `put`, `GROUND` (0.08, the cut block's grass top), `OLA_ON_BLOCK` (frozen: always `.clone()` it), `REST_SECONDS` (1.5), `approach`, `pop`, `castShadows`, `cutBlock`, `flat`, `strip`, `createBurst` (option `floor`, default 0.03), `flowDots`.
- Plinth decor: trees at about 60°, 115°, 160° and 210°, bushes at 255° and 285°, all at radius 2.15 stage units (angle from +x toward +z). Ola stands near 11°. Toy pieces stay clear of them (Task 8 checks by eye).

---

### Task 1: Toy words for the Rock's stages and the River and Ocean meters

**Files:**
- Modify: `src/content/schemas/thing.schema.json`
- Modify: `content/things/rock.json`, `content/things/river.json`, `content/things/ocean.json`
- Modify: `src/pages/views/thing.js`
- Test: `tests/unit/content.test.js`, `tests/unit/render.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/content.test.js`, after the test `'gives the Tree two buttons, the Rainbow a sun slider, and hints where a toy can be played wrong'`, add:

```js
  it('gives the Rock a button that moves round the cycle, and the River and Ocean their meters', () => {
    const { things } = loadContent(REAL);
    expect(things.rock.toy.stages).toEqual([
      { label: 'Break', icon: '🔨' },
      { label: 'Press', icon: '💪' },
      { label: 'Heat', icon: '🔥' },
    ]);
    expect(things.river.toy.meter).toBe('Valley');
    expect(things.ocean.toy.meter).toBe('Waves');
    expect(things.ocean.toy.hint).toBe('Hold Make waves down to keep the wind blowing! 💨');
  });

  it('checks a toy’s stages', () => {
    const t = volcano();
    t.toy.stages = [{ label: 'Break', icon: '🔨' }];
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/toy\/stages must NOT have fewer than 2 items/);
  });
```

In `tests/unit/render.test.js`, after the test `'gives a thing page its second toy button, slider and hint when the toy has them'`, add:

```js
  it('gives a toy that moves through stages its stage words', () => {
    const rock = render(routes.find((r) => r.kind === 'thing' && r.slug === 'rock'));
    const facts = new JSDOM(rock).window.document.querySelector('.facts');
    expect(JSON.parse(facts.dataset.toyStages)).toEqual([
      { label: 'Break', icon: '🔨' },
      { label: 'Press', icon: '💪' },
      { label: 'Heat', icon: '🔥' },
    ]);
    expect(render(route('thing'))).not.toContain('data-toy-stages');
  });
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/render.test.js`
Expected: FAIL. `stages` is undefined for the Rock, the River has no meter, and the schema does not know `stages` (the "fewer than 2" test fails with "must NOT have additional properties" instead).

- [ ] **Step 3: Add `stages` to the schema**

In `src/content/schemas/thing.schema.json`, inside `properties.toy.properties`, add this property after `"hint"` (keep the file's formatting):

```json
"stages": {
  "type": "array",
  "minItems": 2,
  "maxItems": 4,
  "items": {
    "type": "object",
    "additionalProperties": false,
    "required": ["label", "icon"],
    "properties": {
      "label": { "$ref": "#/definitions/text" },
      "icon": { "$ref": "#/definitions/text" }
    }
  }
},
```

- [ ] **Step 4: Add the toy words**

In `content/things/rock.json`, replace the `"toy"` line with:

```json
  "toy": {
    "label": "Rock cycle",
    "icon": "🔄",
    "stages": [
      { "label": "Break", "icon": "🔨" },
      { "label": "Press", "icon": "💪" },
      { "label": "Heat", "icon": "🔥" }
    ],
    "cheer": "Round and round the rock cycle! 🪨",
    "done": "You went round the rock cycle."
  },
```

In `content/things/river.json`, replace the `"toy"` line with:

```json
  "toy": { "label": "Tilt!", "icon": "↘️", "meter": "Valley", "cheer": "Splash! The water found its way! 🏞️", "done": "You carved a valley." },
```

In `content/things/ocean.json`, replace the `"toy"` line with:

```json
  "toy": { "label": "Make waves", "icon": "💨", "meter": "Waves", "hint": "Hold Make waves down to keep the wind blowing! 💨", "cheer": "Whoosh! Big waves! 🌊", "done": "You made waves." },
```

- [ ] **Step 5: Put the stages on the page**

In `src/pages/views/thing.js`, in the `toyData` list, add a line after `['toy-hint', t.toy.hint],`:

```js
    ['toy-stages', t.toy.stages && JSON.stringify(t.toy.stages)],
```

(`esc()` turns the quotes into `&quot;`; the browser's `dataset` turns them back.)

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add src/content/schemas/thing.schema.json content/things/rock.json content/things/river.json content/things/ocean.json src/pages/views/thing.js tests/unit/content.test.js tests/unit/render.test.js
git commit -m "Add toy words for the Rock's stages and the River and Ocean meters"
```

---

### Task 2: A toy button that moves through stages, and rain in the kit

**Files:**
- Modify: `src/ui/thing-controls.js`
- Modify: `src/scenes/thing.js`
- Modify: `src/app/thing-page.js`
- Modify: `src/things/index.js` (comment only)
- Modify: `src/things/parts.js`
- Test: `tests/unit/thing-controls.test.js`, `tests/unit/thing-scene.test.js`, `tests/unit/thing-page.test.js`, `tests/unit/things.test.js`, `tests/unit/parts.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/thing-controls.test.js`, inside `describe('createThingControls', …)`, add:

```js
  it('can change the toy button’s words, for a toy with stages', () => {
    controls.show({ toy: { label: 'Rock cycle', icon: '🔄' } });
    controls.relabel({ label: 'Press', icon: '💪' });
    expect(button('Press')).toBeTruthy();
    expect(button('Rock cycle')).toBeUndefined();
    button('Press').click();
    expect(handlers.onToy).toHaveBeenCalledWith('main');
  });
```

In `tests/unit/thing-scene.test.js`, after the test `'fits a module’s model by the size the module gives (a toy that starts small)'`, add:

```js
  it('says which stage a staged toy is at, and null for other things', () => {
    const model = new THREE.Group();
    model.name = 'Thing:staged';
    model.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshStandardMaterial()));
    const staged = { createThing: () => ({ model, press: () => true, stage: 1 }) };
    expect(make({ slug: 'volcano', thing: staged }).toyStage).toBe(1);
    expect(make({ slug: 'tree' }).toyStage).toBeNull();
  });
```

In `tests/unit/thing-page.test.js`, add `toyStage` to `fakeView` (replace the function):

```js
function fakeView({ toy = true, kind = 'tap', stage = null } = {}) {
  return {
    mode: 'play',
    hasToy: toy,
    toyKind: toy ? kind : null,
    toyStage: stage,
    meter: toy ? 0.3 : null,
    setMode: vi.fn(function setMode(next) { this.mode = next; }),
    spin: vi.fn(() => true),
    press: vi.fn(() => true),
    hold: vi.fn(),
    slide: vi.fn(),
  };
}
```

and inside `describe('createThingPage (stage)', …)` add:

```js
  it('names the toy button by the toy’s stage, and renames it when the stage moves on', () => {
    panel().querySelector('.facts').dataset.toyStages = JSON.stringify([
      { label: 'Break', icon: '🔨' }, { label: 'Press', icon: '💪' }, { label: 'Heat', icon: '🔥' },
    ]);
    const view = fakeView({ stage: 0 });
    stagePage.enter(VOLCANO, view);
    expect(button('Break')).toBeTruthy();
    expect(button('Erupt!')).toBeUndefined();
    view.toyStage = 1;
    stagePage.frame();
    expect(button('Press')).toBeTruthy();
    expect(button('Break')).toBeUndefined();
  });

  it('keeps the toy button’s words for a toy without stages', () => {
    stagePage.enter(VOLCANO, fakeView());
    stagePage.frame();
    expect(button('Erupt!')).toBeTruthy();
  });
```

In `tests/unit/things.test.js`, at the end of the `it.each(THING_SLUGS)(…)` body, add:

```js
    expect(typeof toy.stage === 'number', 'stages').toBe(Boolean(text.stages));
    if (text.stages) expect(toy.stage).toBe(0);
```

In `tests/unit/parts.test.js`, add `createRain` to the import from `../../src/things/parts.js` (and `import * as THREE from 'three';` if the file does not import it yet), then add:

```js
describe('createRain', () => {
  it('drops fall from the top to the floor over the area, again and again', () => {
    const rain = createRain({ count: 5, area: [-1, 1, -0.5, 0.5], top: 2, rand: () => 0.5 });
    expect(rain.mesh.name).toBe('Rain');
    expect(rain.mesh.visible).toBe(false);
    const m = new THREE.Matrix4();
    const at = (time) => {
      rain.pose(time);
      rain.mesh.getMatrixAt(0, m);
      return new THREE.Vector3().setFromMatrixPosition(m);
    };
    const first = at(0);
    expect(first.x).toBeCloseTo(0);
    expect(first.z).toBeCloseTo(0);
    expect(first.y).toBeLessThanOrEqual(2);
    expect(first.y).toBeGreaterThanOrEqual(0.03);
    expect(at(0.1).y).toBeLessThan(first.y);          // falling
    expect(at(0.1 + 1 / 1.1).y).toBeCloseTo(at(0.1).y);   // round again: this drop falls the whole way in 1 / 1.1 s
  });

  it('falls slower with a smaller pace', () => {
    const rain = createRain({ count: 1, top: 2, rand: () => 0.5 });
    const m = new THREE.Matrix4();
    const drop = (time, pace) => {
      rain.pose(time, pace);
      rain.mesh.getMatrixAt(0, m);
      return new THREE.Vector3().setFromMatrixPosition(m).y;
    };
    const start = drop(0, 1);
    expect(start - drop(0.1, 0.5)).toBeLessThan(start - drop(0.1, 1));
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/thing-controls.test.js tests/unit/thing-scene.test.js tests/unit/thing-page.test.js tests/unit/parts.test.js tests/unit/things.test.js`
Expected: FAIL: `relabel` is not a function, `toyStage` is undefined, the button keeps "Erupt!", and `createRain` is not exported. `things.test.js` still passes (no registered module has stages yet).

- [ ] **Step 3: Controls: `relabel()`**

In `src/ui/thing-controls.js`, add this method to the returned object, after `setMeter`:

```js
    /** New words for the toy button, for a toy that moves through stages (the Rock's Break, Press, Heat). */
    relabel(text) {
      label(toy, text);
    },
```

- [ ] **Step 4: Scene: `toyStage`**

In `src/scenes/thing.js`, after the `toyKind` getter, add:

```js
    /** Which of the page's toy stages the toy is at (0, 1, …), or null for a toy without stages. */
    get toyStage() { return typeof made?.stage === 'number' ? made.stage : null; },
```

- [ ] **Step 5: Page: rename the button by stage**

In `src/app/thing-page.js`:

Add this function after `stepItems`:

```js
/** The toy's stage words from the page (`data-toy-stages`), or null. */
function readStages(text) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}
```

Add two variables after `let lastHint = -Infinity;`:

```js
  let stages = null;           // the toy button's words for each stage, for a toy that moves through stages
  let shownStage = null;       // the stage the button is named for
```

In `enter()`, after `const toy = view.hasToy;`, add:

```js
      stages = toy ? readStages(data.toyStages) : null;
      shownStage = null;
```

and at the end of `enter()`, after `view.setMode('play');`, add:

```js
      if (stages) this.frame();        // name the button for the first stage at once
```

Replace `frame()` with:

```js
    /** Every frame: keep the meter, and a staged toy's button words, in step with the toy. */
    frame() {
      if (!view) return;
      if (view.meter !== null) controls?.setMeter(view.meter);
      const stage = stages ? view.toyStage : null;
      if (stage !== null && stage !== shownStage && stages[stage]) {
        shownStage = stage;
        controls?.relabel(stages[stage]);
      }
    },
```

- [ ] **Step 6: The contract comment**

In `src/things/index.js`, replace the comment block at the top (the lines before `const THING_MODULES`) with:

```js
// Things with their own toy and cut-away (Parts 4a–4c), one lazy chunk each.
// Things not listed here get their island model and no toy.
//
// A module's createThing({ rand, reduceMotion, onDone, onHint }) returns
//   { model, inside: { group, steps, olaSpot }, press(which), update(dt, time), meter?, kind?, hold?(on), slide?(value), size?, stage? }
// kind: 'tap' (default), 'hold' (the toy button is held: hold(on)), 'two' (a second button: press('second'))
// or 'slide' (a slider: slide(0..1)). size: { height, radius, bottom } of the full-grown thing, for a toy
// that starts small or adds pieces later. stage: for a toy whose button walks through the page's toy stages
// (the Rock's Break, Press, Heat), the stage it is at now: 0, 1, …. A module may animate its model; the scene scales a wrapper.
```

- [ ] **Step 7: Rain in the kit**

In `src/things/parts.js`, after the line `const wrap = (k) => ((k % 1) + 1) % 1;   // into [0, 1), even for negative k`, add:

```js
/**
 * Rain: thin drops falling from `top` to `floor` over an area ([x0, x1, z0, z1]), again and again. Hidden until
 * the toy shows it; call pose(time, pace) each frame while it rains (a smaller pace falls slower).
 */
export function createRain({ count = 40, area = [-0.5, 0.5, -0.4, 0.4], top = 2, floor = 0.03, color = '#8fc6f0', rand = Math.random } = {}) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.14, 0.018), mat(color, { roughness: 0.3 }), count);
  mesh.name = 'Rain';
  mesh.visible = false;
  mesh.frustumCulled = false;                 // the drops fall outside the mesh's bounds
  const [x0, x1, z0, z1] = area;
  const drops = Array.from({ length: count }, () => ({ x: x0 + rand() * (x1 - x0), z: z0 + rand() * (z1 - z0), phase: rand(), speed: 0.9 + rand() * 0.4 }));
  const dummy = new THREE.Object3D();
  const rain = {
    mesh,
    pose(time, pace = 1) {
      drops.forEach((d, i) => {
        const k = wrap(time * d.speed * pace + d.phase);
        dummy.position.set(d.x, floor + (top - floor) * (1 - k), d.z);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
  rain.pose(0);
  return rain;
}
```

(The Rainbow keeps its own rain for now; it was reviewed and is not touched here.)

- [ ] **Step 8: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 9: Commit**

```bash
git add src/ui/thing-controls.js src/scenes/thing.js src/app/thing-page.js src/things/index.js src/things/parts.js tests/unit/thing-controls.test.js tests/unit/thing-scene.test.js tests/unit/thing-page.test.js tests/unit/things.test.js tests/unit/parts.test.js
git commit -m "Let a toy's button walk through stages, and add rain to the toy kit"
```

---
### Task 3: The Rock

**Files:**
- Create: `src/things/rock.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/rock.test.js` (new), `tests/unit/volcano.test.js`, `tests/e2e/thing.spec.js`

The rock goes round the cycle in three steps. Each press plays one step; the button names the next step and only moves on when the step has finished.

| Step | What happens (normal) | Reduced motion |
|---|---|---|
| Break (1.2 s) | The rock shakes, then cracks: it disappears, pebbles burst out, a pile of sand pops up | Swap halfway, calm burst |
| Press (1.4 s) | A heavy stone comes down, squashes the sand flatter, and lifts away: the sand is now a stack of coloured rock layers | Swap halfway, no stone |
| Heat (2.2 s) | The layers glow orange, melt into a glowing blob, the blob cools dark, and a new dark rock pops up; sparks fly: **done** | Swap halfway, calm sparks |

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/rock.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, STAGES, STEP_SECONDS, CALM_SECONDS } from '../../src/things/rock.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS, GROUND } from '../../src/things/parts.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const rock = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  const part = (name) => rock.model.getObjectByName(name);
  return { rock, onDone, part };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const lightness = (material) => material.color.getHSL({}).l;

describe('rock toy', () => {
  it('is a boulder whose button starts at Break, with no meter', () => {
    const { rock, part } = make();
    expect(rock.model.name).toBe('Thing:rock');
    expect(rock.kind ?? 'tap').toBe('tap');
    expect('meter' in rock).toBe(false);
    expect(STAGES).toEqual(['break', 'press', 'heat']);
    expect(rock.stage).toBe(0);
    expect(part('Boulder').visible).toBe(true);
    for (const name of ['Sand', 'LayerRock', 'Melt', 'PressStone']) expect(part(name).visible, name).toBe(false);
    expect(rock.size.height).toBeGreaterThan(0.7);    // the boulder only: the press stone comes and goes
  });

  it('Break cracks the rock into pebbles and a pile of sand, then the button says Press', () => {
    const { rock, part } = make();
    expect(rock.press()).toBe(true);
    run(rock, 0.4);
    expect(part('Boulder').visible).toBe(false);
    expect(part('Pebbles').visible).toBe(true);
    expect(rock.stage).toBe(0);                       // still playing
    expect(rock.press()).toBe(false);                 // one step at a time
    run(rock, STEP_SECONDS.break);
    expect(part('Sand').visible).toBe(true);
    expect(rock.stage).toBe(1);
  });

  it('Press brings the stone down and turns the sand into layers, then the button says Heat', () => {
    const { rock, part } = make();
    rock.press();
    run(rock, 1.5);
    rock.press();
    run(rock, 0.3);
    expect(part('PressStone').visible).toBe(true);
    run(rock, STEP_SECONDS.press);
    expect(part('Sand').visible).toBe(false);
    expect(part('LayerRock').visible).toBe(true);
    expect(part('PressStone').visible).toBe(false);
    expect(rock.stage).toBe(2);
  });

  it('Heat makes the layers glow and melt, and they cool into a darker rock: done, once, with sparks', () => {
    const { rock, part, onDone } = make();
    const startLight = lightness(part('Boulder').children[0].material);
    rock.press();
    run(rock, 1.5);
    rock.press();
    run(rock, 1.6);
    rock.press();
    run(rock, 0.3);
    expect(part('LayerRock').children[0].material.emissiveIntensity).toBeGreaterThan(0);
    run(rock, 0.6);
    expect(part('Melt').visible).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
    run(rock, STEP_SECONDS.heat);
    expect(part('Melt').visible).toBe(false);
    expect(part('Boulder').visible).toBe(true);
    expect(lightness(part('Boulder').children[0].material)).toBeLessThan(startLight);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(rock.stage).toBe(0);                       // round again: Break
  });

  it('shows sparks when it is done, rests a moment, then goes round again', () => {
    const { rock, part, onDone } = make();
    for (const name of STAGES) {
      rock.press();
      for (let t = 0; t < STEP_SECONDS[name] + 0.1 && !onDone.mock.calls.length; t += 0.05) rock.update(0.05, t);
      if (name !== 'heat') run(rock, 0.3);
    }
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(part('Sparks').visible).toBe(true);
    expect(rock.press()).toBe(false);                 // a quick extra tap right after the cheer
    run(rock, REST_SECONDS);
    expect(rock.press()).toBe(true);                  // Break, again
    run(rock, 1.5);
    expect(part('Sand').visible).toBe(true);
  });

  it('with reduced motion each step is a quick swap, and the stone never shows', () => {
    const { rock, part, onDone } = make({ reduceMotion: () => true });
    let stoneSeen = false;
    for (let i = 0; i < STAGES.length; i++) {
      rock.press();
      for (let t = 0; t < CALM_SECONDS + 0.05; t += 0.05) {
        rock.update(0.05, t);
        stoneSeen ||= part('PressStone').visible;
      }
    }
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(stoneSeen).toBe(false);
    expect(part('Boulder').visible).toBe(true);
  });

  it('has a cut-away: layers and a fossil in the boulder, and a changing zone deep down', () => {
    const { rock } = make();
    const { group, steps, olaSpot } = rock.inside;
    expect(group.name).toBe('RockInside');
    expect(group.getObjectByName('Fossil')).toBeTruthy();
    const [layers, fossil, change] = steps;
    expect(layers.y).toBeGreaterThan(GROUND);
    expect(fossil.y).toBeGreaterThan(GROUND);
    expect(change.y).toBeLessThan(-0.5);
    expect(olaSpot.z).toBeLessThan(0);
    expect(olaSpot.x).toBeLessThan(-1);
  });

  it('makes the deep zone glow gently, and holds it still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { rock } = make({ reduceMotion: () => reduce });
      rock.inside.group.visible = true;
      const glow = rock.inside.group.getObjectByName('Change').material;
      rock.update(0.016, 0);
      const before = glow.emissiveIntensity;
      rock.update(0.016, 0.5);
      expect(glow.emissiveIntensity !== before).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('rock')).createThing).toBe('function');
  });
});
```

In `tests/unit/volcano.test.js`, the check for a thing without a module uses the Rock, which now has one. Change:

```js
    expect(await loadThing('rock')).toBeNull();
```

to:

```js
    expect(await loadThing('castle')).toBeNull();
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/rock.test.js`
Expected: FAIL with "Failed to resolve import ../../src/things/rock.js".

- [ ] **Step 3: Write the Rock**

Create `src/things/rock.js`:

```js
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
  group.add(big, put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), material), 0.68, 0.2, 0.18));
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
  const pebbles = createBurst({ name: 'Pebbles', count: 18, colors: ['#9a9590', '#b1aca6', '#d8c49a'], size: 0.07, rise: 1.2, spread: 0.9, gravity: 4, seconds: 1.1, rand });
  const sparks = createBurst({ name: 'Sparks', count: 22, colors: ['#ffb35c', '#ffd27a', '#ff7a3d'], size: 0.04, rise: 1.6, spread: 0.8, gravity: 2, seconds: 1.4, glow: true, rand });
  model.add(pebbles.mesh, sparks.mesh);
  soften(model);
  castShadows(model);
  const fireRock = softenColor(new THREE.Color(FIRE_ROCK));
  const cut = cutAway();
  let stage = 0;          // the next step: 0 Break, 1 Press, 2 Heat
  let step = null;        // { name, t, seconds } while a step plays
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
    const { name } = step;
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
    sparks.start(new THREE.Vector3(0, 0.6, 0), { calm: reduceMotion() });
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
      step = { name, t: 0, seconds: reduceMotion() ? CALM_SECONDS : STEP_SECONDS[name] };
      return true;
    },
    update(dt, time) {
      rest = Math.max(0, rest - dt);
      if (step) {
        step.t = Math.min(step.seconds, step.t + dt);
        PLAY[step.name](step.t / step.seconds, reduceMotion());
        if (step.t >= step.seconds) endStep();
      }
      pebbles.update(dt);
      sparks.update(dt);
      if (cut.group.visible) cut.glow.emissiveIntensity = reduceMotion() ? 0.5 : 0.45 + 0.2 * Math.sin(time * 3);
    },
  };
}
```

- [ ] **Step 4: Register it**

In `src/things/index.js`, add to `THING_MODULES`:

```js
  rock: () => import('./rock.js'),
```

- [ ] **Step 5: Run the unit tests**

Run: `npm test`
Expected: all pass, including `things.test.js` for `rock` (it has `stage` because the Rock's content has `stages`).

- [ ] **Step 6: Update the browser tests**

In `tests/e2e/thing.spec.js`, delete the test `'a thing without its own toy still has Spin and Look inside'` (after this plan every thing has a toy; `tests/unit/thing-page.test.js` and `tests/unit/thing-scene.test.js` still cover a thing without one).

Add, before `test.describe('reduced motion', …)`:

```js
test('taking the Rock round the cycle earns its sticker', async ({ page }) => {
  test.setTimeout(150_000);                      // each step plays on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/rock/');
  for (const name of ['Break', 'Press', 'Heat']) {
    // the button takes the next step's name once the step before has finished
    await page.getByRole('button', { name, exact: true }).click({ timeout: 60_000 });
  }
  await expect(page.locator('.sticker')).toContainText('New sticker! You went round the rock cycle.', { timeout: 60_000 });
  await expect(page.getByRole('button', { name: 'Break', exact: true })).toBeVisible({ timeout: 60_000 });
});
```

- [ ] **Step 7: Run the browser tests**

Run: `npm run test:e2e`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/things/rock.js src/things/index.js tests/unit/rock.test.js tests/unit/volcano.test.js tests/e2e/thing.spec.js
git commit -m "Add the Rock toy: Break, Press and Heat round the rock cycle, and its layers and fossil"
```

---
### Task 4: The River

**Files:**
- Create: `src/things/river.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/river.test.js` (new), `tests/e2e/thing.spec.js`

The toy is a slab of land (2.2 × 1.3 model units) with a spring at the +x end and the sea past the −x end, and the island's little bridge over the river. The slab turns about its low (sea) edge, so the spring end rises. The land's top is a grid; its points sink along the river to carve the valley. The scene already turns the River 90° on the stage (`STAGE_TURN`), so the spring ends up at the back right and the sea at the front left, away from Ola.

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/river.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, TILTS, MAX_TILT, RIBBON, riverZ } from '../../src/things/river.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const river = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  return { river, onDone, part: (name) => river.model.getObjectByName(name) };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const shownWater = (river) => river.model.getObjectByName('Water').geometry.drawRange.count;
/** The height of the land's top on the river, in the middle of the land. */
function riverFloor(river) {
  const position = river.model.getObjectByName('Land').geometry.attributes.position;
  let best = Infinity;
  let y = 0;
  for (let i = 0; i < position.count; i++) {
    const d = Math.hypot(position.getX(i), position.getZ(i) - riverZ(0));
    if (position.getY(i) > 0.01 && d < best) {
      best = d;
      y = position.getY(i);
    }
  }
  return y;
}

describe('river toy', () => {
  it('is flat land with a spring, a bridge and the sea; no water runs yet', () => {
    const { river, part } = make();
    expect(river.model.name).toBe('Thing:river');
    expect(river.kind ?? 'tap').toBe('tap');
    expect(river.meter).toBe(0);
    for (const name of ['Land', 'Water', 'Spring', 'Bridge', 'Sea']) expect(part(name), name).toBeTruthy();
    run(river, 1);
    expect(part('Tilt').rotation.z).toBe(0);
    expect(shownWater(river)).toBe(0);
  });

  it('tips the land a notch for each Tilt!, three at most; the sea stays put', () => {
    const { river, part } = make();
    expect(river.press()).toBe(true);
    run(river, 2);
    expect(part('Tilt').rotation.z).toBeCloseTo(MAX_TILT / TILTS, 2);
    river.press();
    river.press();
    expect(river.press()).toBe(false);               // as steep as it goes
    run(river, 2);
    expect(part('Tilt').rotation.z).toBeCloseTo(MAX_TILT, 2);
    expect(part('Tilt').getObjectByName('Spring')).toBeTruthy();
    expect(part('Tilt').getObjectByName('Sea')).toBeUndefined();
  });

  it('runs the water downhill from the spring, and carves the valley once it reaches the sea', () => {
    const { river } = make();
    const flat = riverFloor(river);
    river.press();
    run(river, 0.3);
    expect(shownWater(river)).toBeGreaterThan(0);
    expect(shownWater(river)).toBeLessThan(RIBBON * 6);
    expect(river.meter).toBe(0);                     // still on its way to the sea
    run(river, 4);
    expect(shownWater(river)).toBe(RIBBON * 6);
    expect(river.meter).toBeGreaterThan(0);
    expect(riverFloor(river)).toBeLessThan(flat);
  });

  it('carves faster when the land is steeper', () => {
    const gentle = make().river;
    gentle.press();
    const steep = make().river;
    steep.press();
    steep.press();
    steep.press();
    run(gentle, 4);
    run(steep, 4);
    expect(steep.meter).toBeGreaterThan(gentle.meter * 2);
  });

  it('is done when the valley is carved, once, with a splash; then the next Tilt! starts over', () => {
    const { river, onDone, part } = make();
    river.press();
    river.press();
    river.press();
    for (let t = 0; t < 10 && !onDone.mock.calls.length; t += 0.05) river.update(0.05, t);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(river.meter).toBe(1);
    expect(part('Splash').visible).toBe(true);
    expect(river.press()).toBe(false);               // a quick extra tap right after the cheer
    run(river, REST_SECONDS);
    expect(river.press()).toBe(true);
    expect(river.meter).toBe(0);
    run(river, 3);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('with reduced motion tips at once and the water is there at once', () => {
    const { river, part } = make({ reduceMotion: () => true });
    river.press();
    river.update(0.016, 0);
    expect(part('Tilt').rotation.z).toBeCloseTo(MAX_TILT / TILTS);
    expect(shownWater(river)).toBe(RIBBON * 6);
  });

  it('has a cut-away from the spring on the hill down to the sea', () => {
    const { group, steps, olaSpot } = make().river.inside;
    expect(group.name).toBe('RiverInside');
    const [spring, flow, sea] = steps;
    expect(spring.y).toBeGreaterThan(flow.y);
    expect(flow.y).toBeGreaterThan(sea.y);
    expect(spring.x).toBeGreaterThan(flow.x);
    expect(flow.x).toBeGreaterThan(sea.x);
    expect(olaSpot.x).toBeLessThan(sea.x);           // on the beach past the sea
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('runs water dots down the river in the cut-away, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { river } = make({ reduceMotion: () => reduce });
      river.inside.group.visible = true;
      const dot = river.inside.group.getObjectByName('WaterDots').children[0];
      river.update(0.016, 0);
      const x = dot.position.x;
      river.update(0.016, 1);
      expect(dot.position.x !== x).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('river')).createThing).toBe('function');
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/river.test.js`
Expected: FAIL with "Failed to resolve import ../../src/things/river.js".

- [ ] **Step 3: Write the River**

Create `src/things/river.js`:

```js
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
const SEA_W = 0.45;
const WATER_UP = 0.025;                              // the water sits a little above the valley floor
const FULL = 1 - 1e-9;

/** Where the river runs across the land (its z for an x), winding a little. Land coordinates. */
export const riverZ = (x) => 0.2 * Math.sin(2.4 * x + 0.6);

/** How deep the valley is at a point, as a share of its full depth: 1 on the river, 0 at its edges and above the spring. */
function valley(x, z) {
  const d = Math.abs(z - riverZ(x));
  const across = d < HALF_W ? 0.5 * (1 + Math.cos((Math.PI * d) / HALF_W)) : 0;
  const along = Math.min(1, Math.max(0, (SPRING_X - x) / 0.3));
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
  const pool = put(new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), mat('#7ec8f0', { roughness: 0.3 })), SPRING_X, TOP + 0.012, z);
  pool.rotation.x = -Math.PI / 2;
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
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.05, 2.4), mat('#7ccbe2', { roughness: 0.3 })), -1.025, GROUND + 0.025, -1.2));   // the sea
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 2.4), mat('#f1dcae')), -1.75, GROUND + 0.015, -1.2));                          // a beach for Ola
  for (let i = 1; i < RIVER_LINE.length; i++) {
    const [a, b] = [RIVER_LINE[i - 1], RIVER_LINE[i]];
    g.add(strip([a[0], GROUND + a[1]], [b[0], GROUND + b[1]], 0.07, '#6fb8e8'));
  }
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), mat('#7ec8f0')), 1.55, GROUND + 0.94, -0.12));   // the spring on the hilltop
  const flow = flowDots(RIVER_LINE.map(([x, h]) => [x, GROUND + h, 0.02]), { count: 6, color: '#e6f6ff', size: 0.035, speed: 0.35 });
  flow.group.name = 'WaterDots';
  g.add(flow.group);
  soften(g);
  return {
    group: g,
    flow,
    steps: [new THREE.Vector3(1.55, GROUND + 1.15, 0.05), new THREE.Vector3(0.55, GROUND + 0.5, 0.05), new THREE.Vector3(-1.0, GROUND + 0.15, 0.05)],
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
  const river = water();
  const dots = flowDots([0.5, 0.2, -0.1, -0.4, -0.7, -1.0].map((x) => [x, TOP + WATER_UP + 0.01, riverZ(x)]), { count: 6, color: '#e6f6ff', size: 0.028, speed: 0.5 });
  dots.group.name = 'FlowDots';
  dots.group.visible = false;
  onLand.add(ground.mesh, river.mesh, dots.group, spring(), put(bridge(), 0, TOP - 0.06, riverZ(0)));
  const sea = put(new THREE.Mesh(new THREE.BoxGeometry(SEA_W, 0.1, LAND_D), mat('#7ccbe2', { roughness: 0.3 })), -LAND_W / 2 - SEA_W / 2, 0.05, 0);
  sea.name = 'Sea';
  const splash = createBurst({ name: 'Splash', count: 20, colors: ['#ffffff', '#bfe6ff', '#7ec8f0'], size: 0.035, rise: 1.2, spread: 0.5, gravity: 4, seconds: 1, rand });
  body.add(sea, splash.mesh);
  soften(model);
  castShadows(model);
  const cut = cutAway();
  const SPLASH_AT = new THREE.Vector3(-LAND_W / 2 - SEA_W / 2, 0.12, riverZ(-LAND_W / 2));
  let notch = 0;          // Tilt! presses so far, up to TILTS
  let angle = 0;          // how far the land is tipped now; it eases toward the notch
  let front = 0;          // 0..1: how far the water has run from the spring toward the sea
  let carve = 0;          // 0..1: how deep the valley is
  let carved = -1;        // the depth the land's grid shows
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
      const steep = angle / MAX_TILT;                // 0 flat … 1 the steepest
      if (steep > 0.01) front = calm ? 1 : Math.min(1, front + FLOW_RATE * steep * dt);
      if (front >= 1 && !done && steep > 0.01) {
        carve = Math.min(1, carve + CARVE_RATE * steep * dt);
        if (carve >= FULL) {
          carve = 1;
          finish();
        }
      }
      if (carve !== carved) {
        ground.carve(carve);
        carved = carve;
      }
      river.set(front, carve);
      flowTime += dt * steep;
      dots.group.visible = front >= 1;
      dots.group.position.y = -DEPTH * carve;        // the dots ride on the water as the valley deepens
      dots.update(flowTime, calm);
      splash.update(dt);
      if (cut.group.visible) cut.flow.update(time, calm);
    },
  };
}
```

- [ ] **Step 4: Register it**

In `src/things/index.js`, add to `THING_MODULES`:

```js
  river: () => import('./river.js'),
```

- [ ] **Step 5: Run the unit tests**

Run: `npm test`
Expected: all pass, including `things.test.js` for `river` (meter "Valley").

- [ ] **Step 6: Add a browser test**

In `tests/e2e/thing.spec.js`, add before `test.describe('reduced motion', …)`:

```js
test('tilting the River carves a valley and earns its sticker', async ({ page }) => {
  test.setTimeout(150_000);                      // the water runs on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/river/');
  const tilt = page.getByRole('button', { name: 'Tilt!' });
  await expect(tilt).toBeVisible();
  for (let i = 0; i < 3; i++) await tilt.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You carved a valley.', { timeout: 120_000 });
});
```

- [ ] **Step 7: Run the browser tests**

Run: `npm run test:e2e`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/things/river.js src/things/index.js tests/unit/river.test.js tests/e2e/thing.spec.js
git commit -m "Add the River toy: tilt the land so the water carves a valley, and the river from spring to sea"
```

---
### Task 5: The Cloud

**Files:**
- Create: `src/things/cloud.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/cloud.test.js` (new), `tests/e2e/thing.spec.js`

A pond on the plinth, a small white cloud high above it and a little sun. Each Puff! sends vapour rising from the pond; the cloud grows, greys and sinks a little. The sixth puff makes it heavy: when that vapour has risen, it rains for 3 s (the done moment), the pond fills and drops splash. While it rains, presses wait; after the rain the cloud is small and light again, and the next Puff! starts over.

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/cloud.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, STEPS, RAIN_SECONDS, RAIN_DELAY, CALM_RAIN_DELAY } from '../../src/things/cloud.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const cloud = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  return { cloud, onDone, part: (name) => cloud.model.getObjectByName(name) };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const greyness = (cloud) => 1 - cloud.model.getObjectByName('Cloud').children[0].material.color.getHSL({}).l;
const puffAll = (cloud) => { for (let i = 0; i < STEPS; i++) { cloud.press(); run(cloud, 0.2); } };

describe('cloud toy', () => {
  it('is a small white cloud over a pond, with a Raindrops meter', () => {
    const { cloud, part } = make();
    expect(cloud.model.name).toBe('Thing:cloud');
    expect(cloud.kind ?? 'tap').toBe('tap');
    expect(cloud.meter).toBe(0);
    for (const name of ['Cloud', 'Pond', 'Sun']) expect(part(name), name).toBeTruthy();
    expect(part('Rain').visible).toBe(false);
    expect(cloud.size.height).toBeGreaterThan(2.4);  // the cloud at its biggest, for the stage
    run(cloud, 0.1);
    expect(part('Cloud').scale.x).toBeLessThan(0.7);
  });

  it('each Puff! sends vapour up, and the cloud grows bigger and greyer', () => {
    const { cloud, part } = make();
    const grey = greyness(cloud);
    expect(cloud.press()).toBe(true);
    expect(part('Vapour').visible).toBe(true);
    expect(cloud.meter).toBeCloseTo(1 / STEPS);
    const before = part('Cloud').scale.x;
    cloud.press();
    cloud.press();
    run(cloud, 2);
    expect(part('Cloud').scale.x).toBeGreaterThan(before);
    expect(greyness(cloud)).toBeGreaterThan(grey);
  });

  it('rains once the sixth puff has risen: done, once; the pond fills, and presses wait while it rains', () => {
    const { cloud, part, onDone } = make();
    puffAll(cloud);
    expect(onDone).not.toHaveBeenCalled();
    run(cloud, RAIN_DELAY);
    expect(part('Rain').visible).toBe(true);
    expect(part('Splash').visible).toBe(true);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(cloud.press()).toBe(false);
    run(cloud, RAIN_SECONDS + 0.1);
    expect(part('Rain').visible).toBe(false);
    expect(part('Pond').scale.x).toBeGreaterThan(1.2);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('is light and small again after the rain, and the next Puff! starts over', () => {
    const { cloud, part } = make();
    puffAll(cloud);
    run(cloud, RAIN_DELAY + 0.2);
    const heavy = greyness(cloud);
    run(cloud, RAIN_SECONDS + 2);
    expect(greyness(cloud)).toBeLessThan(heavy);
    expect(cloud.press()).toBe(true);
    expect(cloud.meter).toBeCloseTo(1 / STEPS);
    expect(part('Pond').scale.x).toBe(1);
  });

  it('with reduced motion the cloud jumps to its size and the rain comes sooner', () => {
    const { cloud, part, onDone } = make({ reduceMotion: () => true });
    cloud.press();
    cloud.update(0.016, 0);
    const one = part('Cloud').scale.x;
    cloud.press();
    cloud.update(0.016, 0.016);
    expect(part('Cloud').scale.x).toBeGreaterThan(one);
    for (let i = 2; i < STEPS; i++) cloud.press();
    run(cloud, CALM_RAIN_DELAY + 0.05);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('has a cut-away: vapour from a pond, a cloud full of droplets, raindrops below it', () => {
    const { cloud } = make();
    const { group, steps, olaSpot } = cloud.inside;
    expect(group.name).toBe('CloudInside');
    expect(group.getObjectByName('Droplets').count).toBe(40);
    const [vapour, droplets, raindrops] = steps;
    expect(vapour.x).toBeGreaterThan(1);
    expect(droplets.y).toBeGreaterThan(vapour.y);
    expect(droplets.y).toBeGreaterThan(raindrops.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('moves the vapour and rain dots in the cut-away, and holds them still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { cloud } = make({ reduceMotion: () => reduce });
      cloud.inside.group.visible = true;
      const dot = cloud.inside.group.getObjectByName('VapourDots').children[0];
      cloud.update(0.016, 0);
      const y = dot.position.y;
      cloud.update(0.016, 1);
      expect(dot.position.y !== y).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('cloud')).createThing).toBe('function');
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/cloud.test.js`
Expected: FAIL with "Failed to resolve import ../../src/things/cloud.js".

- [ ] **Step 3: Write the Cloud**

Create `src/things/cloud.js`:

```js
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
const CLOUD_Y = 2.1;
const SMALL = 0.65;                       // the cloud's size before any puff, as a share of its full size
const SINK = 0.25;                        // a heavy cloud hangs a little lower
const RAINED_OUT = 0.3;                   // after the rain the cloud is light and small again: this much grown
const POND_R = 0.42;
const PUFFS = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3], [-0.12, 0.05, 0.25, 0.28]];   // [x, y, z, r] around the cloud's middle
const DROPLETS = 40;
// The cut cloud on the block: its middle (x, y), and its puffs [x, y, r] from there.
const CUT_CLOUD = [0.35, 1.55];
const CUT_PUFFS = [[0, 0, 0.5], [0.55, -0.08, 0.38], [-0.55, -0.1, 0.36], [0.2, 0.28, 0.36]];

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
  const droplets = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), mat('#9fd3f5'), DROPLETS);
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
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.02, 20), mat('#7ccbe2', { roughness: 0.3 })), 1.35, GROUND + 0.01, -0.5));   // the pond
  const vapour = flowDots([[1.35, GROUND + 0.05, -0.2], [1.2, 0.8, -0.1], [0.95, 1.3, 0.02]], { count: 4, color: '#ffffff', size: 0.04, speed: 0.35 });
  vapour.group.name = 'VapourDots';
  const drops = [0.05, 0.55].map((x) => {
    const flow = flowDots([[cx + x - 0.3, cy - 0.45, 0.03], [cx + x - 0.35, GROUND + 0.05, 0.03]], { count: 3, color: '#6fb8e8', size: 0.05, speed: 0.6 });
    flow.group.name = 'RainDots';
    return flow;
  });
  const flows = [vapour, ...drops];
  for (const flow of flows) g.add(flow.group);
  soften(g);
  return {
    group: g,
    flows,
    steps: [new THREE.Vector3(1.3, 0.75, 0.05), new THREE.Vector3(cx, cy + 0.15, 0.05), new THREE.Vector3(cx - 0.35, 0.65, 0.05)],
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
  const sun = put(new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), mat('#ffd34d', { emissive: '#ffb81c', emissiveIntensity: 0.7 })), -1.0, 2.75, -0.8);
  sun.name = 'Sun';
  model.add(cloud, pond, sun);
  const size = restingSize(model);                    // the cloud at its biggest: it starts small
  const vapour = createBurst({ name: 'Vapour', count: 8, colors: ['#ffffff', '#eef6ff'], size: 0.06, rise: 1.7, spread: 0.25, gravity: 0, seconds: 1.2, rand });
  const splash = createBurst({ name: 'Splash', count: 14, colors: ['#ffffff', '#bfe6ff'], size: 0.035, rise: 0.8, spread: 0.6, gravity: 3, seconds: 0.9, rand });
  const rain = createRain({ count: 36, area: [-0.55, 0.55, -0.35, 0.35], top: CLOUD_Y - SINK - 0.25, rand });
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
    pond.scale.set(1, 1, 1);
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
    get meter() { return puffs / STEPS; },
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
        if (raining === 0) rain.mesh.visible = false;
      }
      shown = calm ? level : approach(shown, level, dt, 3);
      pose(time, calm);
      vapour.update(dt);
      splash.update(dt);
      if (cut.group.visible) cut.flows.forEach((flow) => flow.update(time, calm));
    },
  };
}
```

- [ ] **Step 4: Register it**

In `src/things/index.js`, add to `THING_MODULES`:

```js
  cloud: () => import('./cloud.js'),
```

- [ ] **Step 5: Run the unit tests**

Run: `npm test`
Expected: all pass, including `things.test.js` for `cloud` (meter "Raindrops").

- [ ] **Step 6: Add a browser test**

In `tests/e2e/thing.spec.js`, add before `test.describe('reduced motion', …)`:

```js
test('puffing the Cloud makes it rain and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/cloud/');
  const puff = page.getByRole('button', { name: 'Puff!' });
  await expect(puff).toBeVisible();
  for (let i = 0; i < 6; i++) await puff.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You made it rain.', { timeout: 45_000 });
  await expect(page.locator('.bubble')).toHaveText('Plip, plop! Rain! 🌧️');
});
```

(Both the Mushroom and the Cloud have a "Puff!" button; each test opens its own page, so the names do not clash.)

- [ ] **Step 7: Run the browser tests**

Run: `npm run test:e2e`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/things/cloud.js src/things/index.js tests/unit/cloud.test.js tests/e2e/thing.spec.js
git commit -m "Add the Cloud toy: puff vapour up until it rains, and droplets joining inside"
```

---
### Task 6: The Ocean

**Files:**
- Create: `src/things/ocean.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/ocean.test.js` (new), `tests/e2e/thing.spec.js`

A round patch of wavy sea (radius 1.5 model units) on the sea plinth, with the whale in the middle. Holding Make waves blows the wind: white streaks fly across and the waves grow (about 3 s to full). Without wind they die down slowly. At full strength the whale leaps out and splashes down. The module reports a sea-level `bottom`, so the scene gives it the sea plinth and a sand bank for Ola, as it does for the island Ocean. The hold works like the Mountain's: timed with a clock, a lone click is a gust, three short holds bring a hint, and a hold that starts in the rest after the leap waits for the rest to end.

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/ocean.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, BLOW_RATE, CALM_RATE, TAP, NUDGE, LEAP_SECONDS } from '../../src/things/ocean.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';
import { SEA_Y } from '../../src/island/shape.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const onHint = vi.fn();
  let clock = 0;
  const ocean = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, onHint, now: () => clock, ...opts });
  const tick = (seconds, dt = 0.05) => {
    for (let t = 0; t < seconds; t += dt) {
      clock += dt * 1000;
      ocean.update(dt, clock / 1000);
    }
  };
  return { ocean, onDone, onHint, tick, part: (name) => ocean.model.getObjectByName(name) };
};
/** The highest point of the wavy sea. */
function crest(ocean) {
  const position = ocean.model.getObjectByName('Waves').geometry.attributes.position;
  let top = -Infinity;
  for (let i = 0; i < position.count; i++) top = Math.max(top, position.getY(i));
  return top;
}
const holdUntilDone = (ocean, onDone, tick) => {
  ocean.hold(true);
  for (let t = 0; t < 6 && !onDone.mock.calls.length; t += 0.05) tick(0.05);
};

describe('ocean toy', () => {
  it('is a calm sea with a whale, played by holding, out at sea', () => {
    const { ocean, part, tick } = make();
    expect(ocean.model.name).toBe('Thing:ocean');
    expect(ocean.kind).toBe('hold');
    expect(ocean.meter).toBe(0);
    expect(ocean.size.bottom).toBeLessThan(SEA_Y + 0.05);   // the scene gives it the sea plinth
    tick(0.5);
    expect(part('Whale')).toBeTruthy();
    expect(part('Wind').visible).toBe(false);
    expect(crest(ocean)).toBeLessThan(0.05);
  });

  it('holding blows the wind and the waves grow; letting go, they die down slowly', () => {
    const { ocean, part, tick } = make();
    ocean.hold(true);
    tick(1.5);
    expect(ocean.meter).toBeCloseTo(NUDGE + BLOW_RATE * 1.5, 1);
    expect(part('Wind').visible).toBe(true);
    expect(crest(ocean)).toBeGreaterThan(0.05);
    ocean.hold(false);
    const held = ocean.meter;
    tick(1);
    expect(ocean.meter).toBeCloseTo(held - CALM_RATE, 1);
  });

  it('a click with no hold is a small gust', () => {
    const { ocean } = make();
    expect(ocean.press()).toBe(true);
    expect(ocean.meter).toBeCloseTo(TAP);
  });

  it('big waves make the whale leap, once, with a splash; then the sea calms down', () => {
    const { ocean, onDone, tick, part } = make();
    holdUntilDone(ocean, onDone, tick);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(part('Splash').visible).toBe(true);
    tick(LEAP_SECONDS / 2);
    expect(part('Whale').position.y).toBeGreaterThan(SEA_Y + 0.5);
    ocean.hold(false);
    tick(3);
    expect(ocean.meter).toBeLessThan(1);
    expect(part('Whale').position.y).toBeLessThan(SEA_Y + 0.3);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('three short holds in a row: Ola says to keep holding; a long hold starts the count again', () => {
    const { ocean, onHint, tick } = make();
    for (let i = 0; i < 2; i++) {
      ocean.hold(true);
      tick(0.1);
      ocean.hold(false);
    }
    ocean.hold(true);
    tick(1);
    ocean.hold(false);
    expect(onHint).not.toHaveBeenCalled();
    for (let i = 0; i < 3; i++) {
      ocean.hold(true);
      tick(0.1);
      ocean.hold(false);
    }
    expect(onHint).toHaveBeenCalledTimes(1);
  });

  it('ignores a click in the short rest after the leap, and a hold begun then starts when the rest is over', () => {
    const { ocean, onDone, tick } = make();
    holdUntilDone(ocean, onDone, tick);
    ocean.hold(false);
    expect(ocean.press()).toBe(false);
    ocean.hold(true);                                    // straight away, in the rest
    tick(REST_SECONDS + 0.1);
    const after = ocean.meter;
    tick(1);
    expect(ocean.meter).toBeGreaterThan(after);          // the hold began once the rest was over
  });

  it('with reduced motion the whale spouts instead of leaping, and no wind streaks fly', () => {
    const { ocean, onDone, tick, part } = make({ reduceMotion: () => true });
    ocean.hold(true);
    tick(0.5);
    expect(part('Wind').visible).toBe(false);
    holdUntilDone(ocean, onDone, tick);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(part('Spout').visible).toBe(true);
    tick(LEAP_SECONDS / 2);
    expect(part('Whale').position.y).toBeLessThan(SEA_Y + 0.3);
  });

  it('has a cut-away: a sunny zone, a twilight zone and the deep dark, top to bottom, darker and darker', () => {
    const { ocean } = make();
    const { group, steps, olaSpot } = ocean.inside;
    expect(group.name).toBe('OceanInside');
    const [sunny, twilight, deep] = steps;
    expect(sunny.y).toBeLessThan(0);
    expect(twilight.y).toBeLessThan(sunny.y);
    expect(deep.y).toBeLessThan(twilight.y);
    const zones = group.children.filter((c) => c.name === 'Zone').map((z) => z.material.color.getHSL({}).l);
    expect(zones).toHaveLength(3);
    expect(zones[1]).toBeLessThan(zones[0]);
    expect(zones[2]).toBeLessThan(zones[1]);
    for (const name of ['Fish', 'Jellyfish', 'Anglerfish']) expect(group.getObjectByName(name), name).toBeTruthy();
    expect(olaSpot.y).toBeGreaterThan(0);                // on a sandy islet above the water
  });

  it('makes the anglerfish’s light pulse in the cut-away, and holds it still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { ocean } = make({ reduceMotion: () => reduce });
      ocean.inside.group.visible = true;
      const lure = ocean.inside.group.getObjectByName('Lure').material;
      ocean.update(0.016, 0);
      const before = lure.emissiveIntensity;
      ocean.update(0.016, 0.5);
      expect(lure.emissiveIntensity !== before).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('ocean')).createThing).toBe('function');
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/ocean.test.js`
Expected: FAIL with "Failed to resolve import ../../src/things/ocean.js".

- [ ] **Step 3: Write the Ocean**

Create `src/things/ocean.js`:

```js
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
const WAVE_H = 0.16;                      // wave height at full strength
const RIPPLE = 0.012;                     // tiny ripples, even without wind
const SEA_COLOR = '#7ccbe2';              // the plinth's sea
const FOAM = '#f4fbff';
const STREAKS = 8;
const FULL = 1 - 1e-9;

/** The sea's height at a point: waves rolling along +x with the wind, flat at the rim so they meet the calm sea around. */
export function waveHeight(x, z, time, strength) {
  const r = Math.hypot(x, z) / WAVE_R;
  const edge = Math.max(0, 1 - r * r);
  const roll = Math.sin(3.2 * x - 2.4 * time) + 0.35 * Math.sin(2.1 * z + 1.7 * x - 1.3 * time);
  return edge * (RIPPLE + WAVE_H * strength) * roll;
}

/** The wavy sea: a round grid whose points rise and fall, with foam on the high crests. */
function waves() {
  const geometry = new THREE.RingGeometry(0.02, WAVE_R, 48, 14);
  geometry.rotateX(-Math.PI / 2);
  const count = geometry.attributes.position.count;
  geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  const mesh = new THREE.Mesh(geometry, mat('#ffffff', { roughness: 0.35, vertexColors: true }));
  mesh.name = 'Waves';
  mesh.position.y = SEA_Y + 0.02;
  const position = geometry.attributes.position;
  const color = geometry.attributes.color;
  const sea = softenColor(new THREE.Color(SEA_COLOR));      // vertex colours get the palette pass by hand (the material is white)
  const foam = softenColor(new THREE.Color(FOAM));
  const mix = new THREE.Color();
  const sheet = {
    mesh,
    set(time, strength) {
      for (let i = 0; i < count; i++) {
        const h = waveHeight(position.getX(i), position.getZ(i), time, strength);
        position.setY(i, h);
        mix.copy(sea).lerp(foam, Math.min(1, Math.max(0, (h - 0.09) / 0.06)));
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

/** The island whale, with a pale belly that shows when it leaps. Its head is at −x, its tail at +x. */
function whale() {
  const g = new THREE.Group();
  g.name = 'Whale';
  const skin = mat('#6f8fc4');
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin);
  back.scale.set(1.6, 0.6, 0.8);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat('#dfe8f5'));
  belly.scale.set(1.6, 0.45, 0.8);
  const fluke = put(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.2), skin), 0.85, 0.3, 0);
  fluke.rotation.z = 0.35;
  g.add(back, belly, fluke);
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
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.14, 16), mat('#f1dcae')), -1.65, 0.07, -0.6));               // a sandy islet for Ola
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
    olaSpot: new THREE.Vector3(-1.65, 0.14, -0.6),        // on the islet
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
      splash.start(new THREE.Vector3(0.5, SEA_Y + 0.05, 0));
    }
    onDone();
  }
  function add(amount) {
    if (done) return;
    strength = Math.min(1, strength + amount);
    if (strength >= FULL) finish();
  }
  function startOver() {          // after the leap, the next blow builds the waves up again from where they are
    done = false;
  }
  function startHold() {
    holding = true;
    heldFrom = now();
    if (done) startOver();
    add(NUDGE);
  }
  function poseWhale(calm) {
    if (leap !== null && !calm) {
      const s = leap / LEAP_SECONDS;                   // 0 → 1: out of the sea head first, and back in
      body.position.set(0.5 - s, SEA_Y + Math.sin(Math.PI * s), 0);
      body.rotation.z = -0.6 + 1.2 * s;
      return;
    }
    body.position.set(0, SEA_Y + 0.6 * waveHeight(0, 0, waveTime, shown), 0);   // it rides the waves
    body.rotation.z = calm ? 0 : 0.6 * waveHeight(0.4, 0, waveTime, shown);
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
      if (holding && !done) add(BLOW_RATE * dt);
      else strength = Math.max(0, strength - CALM_RATE * dt);
      const calm = reduceMotion();
      shown = calm ? strength : approach(shown, strength, dt, 3);
      blow = calm ? 0 : approach(blow, holding ? 1 : 0, dt, 6);
      waveTime += dt * (calm ? 0.3 : 1);
      sea.set(waveTime, shown);
      if (leap !== null) {
        leap += dt;
        if (!landed && leap >= LEAP_SECONDS * 0.85) {
          landed = true;
          splash.start(new THREE.Vector3(-0.5, SEA_Y + 0.05, 0));
        }
        if (leap >= LEAP_SECONDS) {
          leap = null;
          body.rotation.z = 0;
        }
      }
      poseWhale(calm);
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
```

- [ ] **Step 4: Register it**

In `src/things/index.js`, add to `THING_MODULES`:

```js
  ocean: () => import('./ocean.js'),
```

- [ ] **Step 5: Run the unit tests**

Run: `npm test`
Expected: all pass, including `things.test.js` for `ocean` (kind `hold`, a hint, meter "Waves"), and the existing `thing-scene.test.js` sea checks (they use the island model, not this module).

- [ ] **Step 6: Add a browser test**

In `tests/e2e/thing.spec.js`, add before `test.describe('reduced motion', …)`:

```js
test('holding Make waves makes the whale leap and earns the Ocean’s sticker', async ({ page }) => {
  test.setTimeout(150_000);                      // the wind blows on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/ocean/');
  const blow = page.getByRole('button', { name: 'Make waves' });
  await expect(blow).toBeVisible();
  await blow.hover();
  await page.mouse.down();
  await expect(page.locator('.sticker')).toContainText('New sticker! You made waves.', { timeout: 120_000 });
  await page.mouse.up();
});
```

- [ ] **Step 7: Run the browser tests**

Run: `npm run test:e2e`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/things/ocean.js src/things/index.js tests/unit/ocean.test.js tests/e2e/thing.spec.js
git commit -m "Add the Ocean toy: hold to blow the wind until the whale leaps, and the zones of the deep"
```

---
### Task 7: Fallback pictures

**Files:**
- Modify: `src/scenes/index.js`
- Modify: `src/main.js`
- Create: `scripts/fallback-pictures.js`
- Modify: `package.json`
- Create: `public/fallback/<slug>.webp` (10 pictures, made by the script)
- Modify: `src/pages/views/thing.js`
- Modify: `src/styles/base.css`
- Test: `tests/unit/scenes.test.js`, `tests/unit/render.test.js`, `tests/unit/fallback.test.js` (new), `tests/e2e/smoke.spec.js`

Without WebGL (or when WebGL is lost, or a chunk fails), a thing page already hides the stage and shows `.fallback`. Today that is a big emoji. This task makes it a picture of the thing on its plinth with Ola.

- [ ] **Step 1: Write the failing tests**

In `tests/unit/scenes.test.js`, add inside `describe('loadScene', …)`:

```js
  it('can load a thing scene without its toy, for the fallback pictures (?shot)', async () => {
    const create = await loadScene('thing', { level: 'thing', section: 'nature', slug: 'tree' }, { toys: false });
    const view = create({ width: 800, height: 600, level: 'thing', slug: 'tree' });
    expect(view.hasToy).toBe(false);
    expect(view.scene.getObjectByName('Thing:tree')).toBeTruthy();   // the island tree, full grown
    view.dispose();
  });
```

In `tests/unit/render.test.js`, in the test `'renders a thing with its facts, crumbs and back link'`, replace:

```js
    expect(html).toContain('role="img" aria-label="Volcano"');
```

with:

```js
    expect(html).toContain('<img class="fallback-pic" src="/curiola/fallback/volcano.webp" width="800" height="800" loading="lazy" alt="Volcano on its little island, with Ola the owl">');
```

Create `tests/unit/fallback.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';

/** A WebP picture's width and height, from its header (simple lossy, lossless or extended). */
function webpSize(bytes) {
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === 'VP8X') return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
  throw new Error(`not a WebP picture (${chunk})`);
}

describe('fallback pictures', () => {
  const { things } = loadContent(resolve('content'));

  it.each(Object.keys(things))('%s has its picture: WebP, 800 × 800, and small', (slug) => {
    const file = resolve(`public/fallback/${slug}.webp`);
    expect(existsSync(file), `${file} (run npm run pictures)`).toBe(true);
    const bytes = readFileSync(file);
    expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
    expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
    expect(webpSize(bytes)).toEqual({ width: 800, height: 800 });
    expect(statSync(file).size).toBeLessThan(150_000);
  });
});
```

In `tests/e2e/smoke.spec.js`, replace the test `'?nowebgl falls back to the picture'` with:

```js
test('?nowebgl falls back to the picture', async ({ page }) => {
  await page.goto('things/volcano/?nowebgl');
  await expect(page.locator('html')).toHaveClass(/no-webgl/);
  await expect(page.locator('#stage canvas')).toHaveCount(0);
  const picture = page.getByRole('img', { name: 'Volcano' });
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate((img) => img.naturalWidth)).toBe(800);
});

test('?shot shows the island model with no toy, for the picture script', async ({ page }) => {
  await page.goto('things/volcano/?shot');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');
  await expect(page.getByRole('button', { name: 'Spin' })).toBeVisible();
  await expect(page.locator('[data-act="toy"]')).toBeHidden();
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/scenes.test.js tests/unit/render.test.js tests/unit/fallback.test.js`
Expected: FAIL. The scene still has the Tree's toy, the page still has the emoji, and no pictures exist.

- [ ] **Step 3: Load a thing scene without its toy**

In `src/scenes/index.js`, replace the file's `LOADERS.thing` and `loadScene` with:

```js
const LOADERS = {
  earth: () => import('./earth.js').then((m) => m.createScene),
  section: () => import('./island.js').then((m) => m.createScene),
  thing: async (route, { toys }) => {
    const [{ createScene }, thing] = await Promise.all([import('./thing.js'), toys ? loadThing(route.slug) : null]);
    return (options) => createScene({ ...options, thing });
  },
};

/**
 * Resolve the scene factory for a level (and route), or null when the level has no 3D.
 * `toys: false` stands a thing's island model on the stage instead of its toy (for the fallback pictures).
 */
export async function loadScene(level, route = {}, { toys = true } = {}) {
  const load = LOADERS[level];
  return load ? load(route, { toys }) : null;
}
```

In `src/main.js`, after the line `const forceFallback = new URLSearchParams(location.search).has('nowebgl');`, add:

```js
  const shot = new URLSearchParams(location.search).has('shot');   // island models only, for scripts/fallback-pictures.js
```

and in the options passed to the director, replace the line `loadScene,` with:

```js
      loadScene: shot ? (level, route) => loadScene(level, route, { toys: false }) : loadScene,
```

- [ ] **Step 4: The picture script**

Create `scripts/fallback-pictures.js`:

```js
// Renders each thing's fallback picture (spec §15): its island model on the plinth with Ola, 800 × 800 WebP,
// into public/fallback/. Run `npm run pictures` (it builds first) where Chromium can draw WebGL, then commit the pictures.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4179;
const BASE = `http://127.0.0.1:${PORT}/curiola/`;
const SIZE = 800;
const OUT = resolve('public/fallback');
const slugs = readdirSync(resolve('content/things')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
// the GPU on a Mac; software WebGL elsewhere (as in CI)
const args = process.platform === 'darwin'
  ? ['--use-angle=metal', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
// a returning visitor, so no greeting covers the stage
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
}));

async function waitForServer(url) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch { /* not up yet */ }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`the preview did not start at ${url}`);
}

/** In the page: crop the middle square of a PNG, scale it to SIZE and encode it as WebP. */
async function toWebp({ png, size }) {
  const img = new Image();
  img.src = `data:image/png;base64,${png}`;
  await img.decode();
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/webp', 0.82).split(',')[1];
}

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' });
try {
  await waitForServer(BASE);
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await context.addInitScript(returning);
  const page = await context.newPage();
  for (const slug of slugs) {
    await page.goto(`${BASE}things/${slug}/?shot`);
    await page.waitForSelector('html[data-scene="thing"]');
    await page.addStyleTag({ content: '#overlay { visibility: hidden !important; }' });   // no buttons, labels or bubble
    await page.waitForTimeout(1500);                                                       // the stage settles
    const png = (await page.locator('.world').screenshot()).toString('base64');
    const webp = await page.evaluate(toWebp, { png, size: SIZE });
    writeFileSync(resolve(OUT, `${slug}.webp`), Buffer.from(webp, 'base64'));
    console.log(`public/fallback/${slug}.webp`);
  }
  await browser.close();
} finally {
  server.kill();
}
```

In `package.json`, add to `"scripts"` (after `"check:budget"`):

```json
    "pictures": "npm run build && node scripts/fallback-pictures.js"
```

(and add the comma after the `"check:budget"` line).

- [ ] **Step 5: Show the picture on the page**

In `src/pages/views/thing.js`, replace the start of `body`:

```js
    body: `<figure class="fallback"><span class="fallback-art" role="img" aria-label="${esc(t.name)}">${esc(t.emoji)}</span></figure>
```

with:

```js
    // lazy: while WebGL works the figure is hidden, so the picture is never fetched
    body: `<figure class="fallback"><img class="fallback-pic" src="${esc(base)}fallback/${esc(t.slug)}.webp" width="800" height="800" loading="lazy" alt="${esc(t.name)} on its little island, with Ola the owl"></figure>
```

In `src/styles/base.css`, after the `.fallback-art` rule, add:

```css
.fallback-pic { display: block; width: 100%; max-width: 480px; height: auto; aspect-ratio: 1; margin: 0 auto; border-radius: var(--radius-lg); background: linear-gradient(var(--sky-top), var(--sky-bottom)); }
```

(The Earth page keeps its `.fallback-art` emoji.)

- [ ] **Step 6: Make the pictures**

Run: `npm run pictures`
Expected: it prints `public/fallback/<slug>.webp` for the 10 things. Open two or three of them (the Read tool shows images) and check: the thing on its plinth with Ola, no buttons, labels or bubble, nothing cut off. If a picture is blank, Chromium could not draw WebGL: on a Mac the script uses the GPU (`--use-angle=metal`); report it rather than committing blank pictures.

- [ ] **Step 7: Run all the tests**

Run: `npm test && npm run test:e2e`
Expected: all pass, including the 10 `fallback.test.js` cases.

- [ ] **Step 8: Commit**

```bash
git add src/scenes/index.js src/main.js scripts/fallback-pictures.js package.json public/fallback src/pages/views/thing.js src/styles/base.css tests/unit/scenes.test.js tests/unit/render.test.js tests/unit/fallback.test.js tests/e2e/smoke.spec.js
git commit -m "Show a real picture of each thing without WebGL, made by npm run pictures"
```

---

### Task 8: Browser checks, docs and the full run

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-12-28-curiola-v1-design.md`
- Modify (only if the screenshots show a problem): the four toy modules, `src/styles/base.css`

- [ ] **Step 1: Run everything**

Run: `npm test && npm run build && node scripts/check-budget.js && npm run test:e2e`
Expected: all pass; the first-load size stays under 300 KB (it should barely move: the toys are lazy chunks and the pictures are not JS). Report the numbers.

- [ ] **Step 2: Screenshots for review**

Build, then run `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` in the background. Write a throwaway Playwright script in `/tmp/curiola-p4c/`: seed localStorage like `returning` in `thing.spec.js`, and launch Chromium with `--use-angle=metal`. At 1280 × 800, for each of `rock`, `river`, `cloud`, `ocean`, save:
- `<slug>-start.png`: 1 s after the page loads;
- `<slug>-done.png`: 2.5 s after the done moment. Rock: click Break, Press, Heat, each once its name shows. River: click Tilt! 3×. Cloud: click Puff! 6×. Ocean: hold the mouse on Make waves until the sticker shows;
- `<slug>-mid.png` for the Rock (in the middle of Press, with the stone coming down) and the River (2 s after the first Tilt!, the water half way);
- `<slug>-inside.png`: 1 s after clicking 🔍 Look inside.

At 390 × 844, also save `<slug>-phone.png` (start) for all four, and `ocean-phone-hold.png` while holding Make waves. Also save `volcano-nowebgl.png` at 1280 × 800 and 390 × 844 from `things/volcano/?nowebgl`.

Look at each with Read and check:
- the thing stays in frame, and its pieces stay off Ola and the plinth's trees and bushes (the Rock's press stone, the River's high end, the Cloud's rain, the Ocean's whale when it leaps);
- the done moment is visible (sparks and the dark rock, the splash and the carved valley, the rain, the leap);
- the Rock's button reads Break, Press, Heat in turn, and fits on one row with Spin and Look inside on the phone;
- in Look inside, the cut face faces the camera, labels 1–3 sit on the parts they name and not under Ola's bubble, and Ola stands on the block (the beach for the River, the islet for the Ocean);
- the fallback picture shows the Volcano on its plinth with Ola, sharp, not stretched.

Fix what is wrong by changing positions, sizes or CSS only. Then stop the server.

- [ ] **Step 3: Docs**

In `README.md`, in the "Thing pages:" paragraph, replace the sentence that starts "A toy is tapped, held" with:

```markdown
A toy is tapped, held (`hold`), played with two buttons (`two`) or with a slider (`slide`), can walk its button through stages (`stage`, the Rock's Break, Press, Heat) and can ask Ola for a hint.
```

and add at the end of the paragraph:

```markdown
Without WebGL a thing page shows its picture from `public/fallback/<slug>.webp`. `npm run pictures` makes them again: it opens each thing page with `?shot` (the island model, no toy) in Chromium and saves the stage; commit the results.
```

In the spec, at the end of §9 (after the "Part 4b notes" line), add:

```markdown
Part 4c notes: the Rock's button walks the cycle (Break → Press → Heat) instead of three buttons, so the stage buttons fit a phone. The River tips a notch per Tilt! press. The Ocean's wind is held, not dragged (dragging spins the stage); diving down is its Look inside.
```

At the end of §15's fallback bullet (the one ending "generated by a script that renders each model once and committed)."), add a new bullet after it:

```markdown
- Part 4c: `npm run pictures` (scripts/fallback-pictures.js) renders the island model on its plinth with Ola, 800 × 800 WebP; pictures load lazily, so WebGL visitors never fetch them.
```

- [ ] **Step 4: Commit**

```bash
git add README.md docs/superpowers/specs/2026-12-28-curiola-v1-design.md
git commit -m "Check the last four toys in the browser and document stages and fallback pictures"
```

(Add any files you fixed in Step 2 to the same commit.)

---

## Self-review

- **Spec coverage (§9, §15, §16):** Rock: heat, press, break round the rock cycle; inside, layers with a fossil (Task 3) ✓. River: tilt the land, water runs downhill and carves a valley; inside, spring → river → sea (Task 4) ✓. Cloud: puff warm vapour up, the cloud grows heavy, rain; inside, droplets join into raindrops (Task 5) ✓. Ocean: wind makes waves; inside, sunny → twilight → deep dark, the "dive down" (Task 6) ✓. Toy rules: one finger or the keyboard (plain buttons; the Ocean's hold also takes Space/Enter and a lone click), under 20 s (3 steps ≈ 5 s, 1–3 tilts ≈ 5–13 s, 6 puffs + rain, about 3 s of holding), a clear done moment (sparks, splash, rain, leap) plus the sticker, calmer with reduced motion (each task) ✓. Each cut-away has 3 `steps`, in content order ✓. Fallback picture per thing, ≤ 1024 px, made by a script and committed; e2e checks it shows without WebGL (Task 7) ✓.
- **Names used across tasks:** content `toy.stages` → `data-toy-stages` → page `readStages` → controls `relabel({ label, icon })`; module `stage` → scene `toyStage`. Kit: `createRain({ count, area, top, floor, color, rand })` with `mesh / pose(time, pace)`. Modules: `createThing({ rand, reduceMotion, onDone, onHint?, now? })`; Rock `{ model, size, inside, stage, press, update }`; River `{ model, inside, meter, press, update }`; Cloud `{ model, size, inside, meter, press, update }`; Ocean `{ model, kind: 'hold', size, inside, meter, hold, press, update }`. Scenes: `loadScene(level, route, { toys })`. Object names the tests use: `Boulder`, `Sand`, `LayerRock`, `Melt`, `PressStone`, `Pebbles`, `Sparks`, `RockInside`, `Fossil`, `Change`; `Land`, `Water`, `Spring`, `Bridge`, `Sea`, `Tilt`, `Splash`, `RiverInside`, `WaterDots`; `Cloud`, `Pond`, `Sun`, `Rain`, `Vapour`, `CloudInside`, `Droplets`, `VapourDots`; `Waves`, `Whale`, `Wind`, `Spout`, `OceanInside`, `Zone`, `Fish`, `Jellyfish`, `Anglerfish`, `Lure`. Consistent.
- **Checked against the code while writing:** `things.test.js` requires a hint only for non-tap kinds (only the Ocean), and `'meter' in toy` to match the content (River, Cloud, Ocean have meters; the Rock has none). The scene keeps toy models out of the idle loops only if they have no `userData.motion` (none here). `restingSize` counts hidden meshes, so each `size` is measured before pieces are added or shrunk. `fitModel` treats a `bottom` below `SEA_Y + 0.05` as a sea thing (the Ocean's whale belly reaches `SEA_Y − 0.19`). `STAGE_TURN` already turns the River and the Ocean 90°. Box faces are ordered +x, −x, +y, −y, +z, −z (the River's grass top is material 2); `ExtrudeGeometry` puts the caps in material 0 and the sides in material 1. Still to watch: the Rock's press stone near the top of the frame, and the Ocean's leap height (Task 8 screenshots).
