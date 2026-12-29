# Part 3c: Living Island Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Nature island feel alive: every thing gets a small idle motion, Ola breathes, blinks and bounces, the decor sways in the wind, the river flows, and changing the weather or time of day blends smoothly over 1.5 s instead of snapping.

**Architecture:** Moving pieces of each thing model are tagged as `part`s in `models.js` and merged on their own around a pivot, so `idle.js` can move them each frame (a few extra draw calls, no per-frame allocation). Sky changes go through a small blend (`sky-blend.js`) that eases lights, snow cover, rain grey, night glows and weather opacity; the CSS background eases with registered `@property` colours. Everything that moves stops, and every change is instant, with `prefers-reduced-motion`.

**Tech Stack:** Three.js 0.188 (vanilla), Vite 8, Vitest (+ jsdom where noted), Playwright.

---

## Design choices

- **Cheap motion.** Static parts stay merged. Only the moving piece of a thing is a separate mesh group (about 8 extra draw calls for all ten things). Decor trees and bushes sway in the vertex shader (one shared uniform, zero extra draw calls). The river flow is one instanced mesh.
- **Time-based, not frame-based.** All loops are functions of the scene's `time`, so they cannot drift. The sky blend advances by `dt` or wall time, whichever is longer (like trips), so slow frames cannot stretch it.
- **Structural changes stay immediate.** When the sky changes, feathers, Ola's awake/resting swap and *creating* the new weather happen at once (so labels, tests and quests behave as before). Only continuous looks blend: lights, colours, glows, weather opacity, puddle and snowman size. The old weather fades out, then is removed.
- **Reduced motion.** No idle motion, no wind, no flow, no Ola motion, no lantern flicker; sky changes jump (JS and CSS), exactly as today.
- **First load never animates the sky.** The scene starts in the saved sky instantly; the CSS background eases only when the visitor changes the sky (`body[data-sky-ease]`).

## What moves (summary)

| Component | Motion |
|---|---|
| Volcano | 3 smoke puffs rise, grow and loop; lava glow pulses |
| Mountain | a little bird circles the peak, flapping |
| Rainbow | a soft shimmer runs across the bands |
| Tree | crown sways in the breeze |
| Mushroom | cap gently "breathes" (squash and stretch) |
| Crystal | slowly turns and floats; night glow pulses |
| Rock | a butterfly flutters around it |
| River | foam flecks drift downstream to the sea |
| Cloud | drifts side to side and bobs |
| Ocean | whale bobs and rocks, spout puffs every 4 s, waves bob |
| Decor trees, bushes | sway in the wind (shader) |
| Background clouds | drift slowly |
| Leaf boat | bobs (existing) + gentle roll when parked |
| Lantern | flame flickers at night |
| Ola | breathes, blinks, waves; flaps when flying; squash-bounce on landing and on waking/sleeping |
| Feathers | spin and bob (existing) + pop in when they appear |
| Sky change | lights, background, stars and moon, snow cover, rain grey, night glows fade over 1.5 s |
| Rain / snow | fade in and out; puddles grow; snowman pops up |

## File map

| File | Change |
|---|---|
| `src/island/sky-blend.js` | **new.** `skyState`, `mixStates`, `createSkyBlend`, `BLEND_SECONDS` |
| `src/island/looks.js` | looks accept an amount 0..1; export `amount()` |
| `src/island/night.js` | lantern `setLit(amount)` + `update(time)` flicker; night `setAmount(glow, fireflies)` replaces `setFireflies`; crystal glow pulse |
| `src/island/weather.js` | rain and snow get `setAmount(k)`; rain clouds drift |
| `src/scenes/island.js` | sky blend, weather fade-out, feather pop-in, idle, wind, flow, fluff, boat roll, Ola motion |
| `src/styles/base.css` | `@property` sky colours, eased background, stars and moon as a fading layer |
| `src/main.js` | `paintSky(view, { ease })` |
| `src/island/models.js` | moving `part`s; `thingModel` merges parts separately |
| `src/core/merge.js` | merge key includes `sway` and `pulse` tags |
| `src/island/idle.js` | **new.** `createIdle(roots, { rand })` |
| `src/island/wind.js` | **new.** `wind` uniform, `sway(material, strength)` |
| `src/island/water.js` | **new.** `createRiverFlow(river, { rand })` |
| `src/island/diorama.js` | decor foliage uses `sway()` |
| `src/actors/ola.js` | `OlaRig` inner group; named `WingL`, `WingR`, `Eye` |
| `src/actors/ola-motion.js` | **new.** `createOlaMotion(ola, { rand })` |
| `src/scenes/earth.js` | Ola motion on the Earth home too |
| tests | `sky-blend`, `idle`, `wind`, `water`, `ola-motion` (new); `looks`, `night`, `weather`, `island-models`, `island-scene`, `sky.spec` (updated) |

Branch: `task/living-island` (from `main`).

---

### Task 1: Sky blend and part-way looks

**Files:**
- Create: `src/island/sky-blend.js`
- Modify: `src/island/looks.js`
- Test: `tests/unit/sky-blend.test.js` (new), `tests/unit/looks.test.js`

- [ ] **Step 1: Write the failing sky-blend test**

Create `tests/unit/sky-blend.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { skyState, mixStates, createSkyBlend, BLEND_SECONDS } from '../../src/island/sky-blend.js';
import { skyLook } from '../../src/island/sky.js';

const DAY = { weather: 'sun', time: 'day' };
const SNOWY_NIGHT = { weather: 'snow', time: 'night' };

describe('skyState', () => {
  it('has the lights and how much snow, rain and night there is', () => {
    const state = skyState(SNOWY_NIGHT);
    const look = skyLook(SNOWY_NIGHT);
    expect(state.hemi).toEqual(look.hemi);
    expect(state.sun).toEqual(look.sun);
    expect([state.snow, state.rain, state.night]).toEqual([1, 0, 1]);
  });
});

describe('mixStates', () => {
  const from = skyState(DAY);
  const to = skyState(SNOWY_NIGHT);

  it('is the start at 0 and the end at 1', () => {
    expect(mixStates(from, to, 0)).toEqual(from);
    expect(mixStates(from, to, 1)).toEqual(to);
  });

  it('mixes numbers, positions and colours in between', () => {
    const half = mixStates(from, to, 0.5);
    expect(half.night).toBe(0.5);
    expect(half.hemi.intensity).toBeCloseTo((from.hemi.intensity + to.hemi.intensity) / 2);
    expect(half.sun.position[0]).toBeCloseTo((from.sun.position[0] + to.sun.position[0]) / 2);
    expect(half.hemi.sky).toMatch(/^#[0-9a-f]{6}$/);
    expect(half.hemi.sky).not.toBe(from.hemi.sky);
    expect(half.hemi.sky).not.toBe(to.hemi.sky);
  });
});

describe('createSkyBlend', () => {
  let clock = 0;
  const now = () => clock;

  it('starts settled on the first sky', () => {
    const blend = createSkyBlend(DAY, { now });
    expect(blend.blending).toBe(false);
    expect(blend.state).toEqual(skyState(DAY));
    expect(blend.step(0.1)).toBe(false);
  });

  it('eases to a new sky over BLEND_SECONDS', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    expect(blend.state.night).toBe(0);
    blend.step(BLEND_SECONDS / 2);
    expect(blend.state.night).toBeCloseTo(0.5);
    expect(blend.blending).toBe(true);
    expect(blend.step(BLEND_SECONDS)).toBe(true);   // the landing frame still reports a change
    expect(blend.state).toEqual(skyState(SNOWY_NIGHT));
    expect(blend.blending).toBe(false);
  });

  it('carries on from wherever it got to when the sky changes again', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    blend.step(BLEND_SECONDS / 2);
    blend.set(DAY);
    expect(blend.state.night).toBeCloseTo(0.5);
    blend.step(BLEND_SECONDS);
    expect(blend.state.night).toBe(0);
  });

  it('jumps when asked', () => {
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT, { instant: true });
    expect(blend.state).toEqual(skyState(SNOWY_NIGHT));
    expect(blend.blending).toBe(false);
  });

  it('follows the wall clock when frames are slow', () => {
    clock = 0;
    const blend = createSkyBlend(DAY, { now });
    blend.set(SNOWY_NIGHT);
    clock = BLEND_SECONDS * 1000;
    blend.step(0.016);
    expect(blend.blending).toBe(false);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run tests/unit/sky-blend.test.js`
Expected: FAIL, cannot resolve `../../src/island/sky-blend.js`.

- [ ] **Step 3: Write `src/island/sky-blend.js`**

```js
// Smooth sky changes (Part 3c): lights and looks ease from the old sky to the new one.
import * as THREE from 'three';
import { skyLook } from './sky.js';
import { easeInOut, clamp01 } from '../core/trip.js';

export const BLEND_SECONDS = 1.5;

/** Everything a sky sets that can ease: its lights, and how much snow, rain and night (0..1). */
export function skyState(sky) {
  const look = skyLook(sky);
  return {
    hemi: { ...look.hemi },
    sun: { ...look.sun, position: [...look.sun.position] },
    snow: sky.weather === 'snow' ? 1 : 0,
    rain: sky.weather === 'rain' ? 1 : 0,
    night: sky.time === 'night' ? 1 : 0,
  };
}

const mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : a + (b - a) * k);
const ca = new THREE.Color();
const cb = new THREE.Color();
const mixColor = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : `#${ca.set(a).lerp(cb.set(b), k).getHexString()}`);

/** The state `k` (0..1) of the way from `from` to `to`. */
export function mixStates(from, to, k) {
  return {
    hemi: {
      sky: mixColor(from.hemi.sky, to.hemi.sky, k),
      ground: mixColor(from.hemi.ground, to.hemi.ground, k),
      intensity: mix(from.hemi.intensity, to.hemi.intensity, k),
    },
    sun: {
      color: mixColor(from.sun.color, to.sun.color, k),
      intensity: mix(from.sun.intensity, to.sun.intensity, k),
      position: from.sun.position.map((v, i) => mix(v, to.sun.position[i], k)),
    },
    snow: mix(from.snow, to.snow, k),
    rain: mix(from.rain, to.rain, k),
    night: mix(from.night, to.night, k),
  };
}

const wallClock = () => globalThis.performance?.now() ?? Date.now();

/**
 * Eases between skies. set() starts a blend from wherever the last one had got to.
 * step(dt) moves it on by dt or the wall time since the last step, whichever is longer,
 * so slow frames cannot stretch it (like trips). `state` is the current mix.
 * @param now clock in milliseconds
 */
export function createSkyBlend(start, { seconds = BLEND_SECONDS, now = wallClock } = {}) {
  let to = skyState(start);
  let from = to;
  let state = to;
  let elapsed = seconds;
  let last = now();
  return {
    get state() { return state; },
    get blending() { return elapsed < seconds; },
    /** Head for `sky`; `instant` jumps straight there. */
    set(sky, { instant = false } = {}) {
      from = state;
      to = skyState(sky);
      elapsed = instant ? seconds : 0;
      last = now();
      state = instant ? to : from;
    },
    /** Move on. True when the state changed (including the frame that lands). */
    step(dt) {
      if (elapsed >= seconds) return false;
      const at = now();
      elapsed = Math.min(seconds, elapsed + Math.max(dt, (at - last) / 1000));
      last = at;
      state = elapsed >= seconds ? to : mixStates(from, to, easeInOut(clamp01(elapsed / seconds)));
      return true;
    },
  };
}
```

- [ ] **Step 4: Run it to see it pass**

Run: `npx vitest run tests/unit/sky-blend.test.js`
Expected: PASS (7 tests).

- [ ] **Step 5: Add failing part-way look tests**

Append inside the top-level `describe` of `tests/unit/looks.test.js` (keep the existing tests; add `amount` to the import from `../../src/island/looks.js`):

```js
  it('can be part-way, for smooth sky changes', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#000000' }), { snow: 1 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setSnow(mesh, 1);
    const full = m.color.r;
    setSnow(mesh, 0.5);
    expect(m.color.r).toBeGreaterThan(0);
    expect(m.color.r).toBeLessThan(full);
    setSnow(mesh, 0);
    expect(m.color.getHexString()).toBe('000000');
  });

  it('fades the night glow part-way too', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#9b7bff', emissive: '#3a1f99', emissiveIntensity: 0.35 }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setNightGlow(mesh, 0.5);
    expect(m.emissiveIntensity).toBeCloseTo(0.625);
    setNightGlow(mesh, 0);
    expect(m.emissiveIntensity).toBe(0.35);
  });

  it('reads true and false as 1 and 0', () => {
    expect([amount(true), amount(false), amount(0.3)]).toEqual([1, 0, 0.3]);
  });
```

Run: `npx vitest run tests/unit/looks.test.js`
Expected: FAIL (`amount` is not exported; part-way values wrong).

- [ ] **Step 6: Make looks take an amount**

In `src/island/looks.js`, update the header comment's last line and replace the three `set*` functions:

```js
// The first change remembers the original (softened) values, so turning a look off restores them exactly.
// Each look takes an amount from 0 to 1 (true and false work too), so sky changes can blend.
```

```js
const GLOW = new THREE.Color();
const mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : a + (b - a) * k);

/** A look's amount: 0..1, or true / false. */
export const amount = (on) => (typeof on === 'number' ? on : on ? 1 : 0);

export function setSnow(root, on) {
  const k = amount(on);
  eachMaterial(root, (m) => {
    if (m.userData.snow === undefined) return;
    m.color.copy(baseColor(m)).lerp(SNOW, m.userData.snow * k);
  });
}

export function setRainGrey(root, on) {
  const k = amount(on);
  eachMaterial(root, (m) => {
    if (!m.userData.rainGrey) return;
    m.color.copy(baseColor(m)).lerp(RAIN, 0.75 * k);
  });
}

export function setNightGlow(root, on) {
  const k = amount(on);
  eachMaterial(root, (m) => {
    const glow = m.userData.nightGlow;
    if (!glow) return;
    const day = (m.userData.dayGlow ??= { color: m.emissive.clone(), intensity: m.emissiveIntensity });
    m.emissive.copy(day.color).lerp(GLOW.set(glow.color), k);
    m.emissiveIntensity = mix(day.intensity, glow.intensity, k);
  });
}
```

- [ ] **Step 7: Run the unit tests**

Run: `npm test`
Expected: all pass (the existing looks tests still pass: `true` is 1, `false` is 0).

- [ ] **Step 8: Commit**

```bash
git add src/island/sky-blend.js src/island/looks.js tests/unit/sky-blend.test.js tests/unit/looks.test.js
git commit -m "Add sky blending and part-way island looks"
```

---

### Task 2: The island blends between skies

**Files:**
- Modify: `src/island/night.js`, `src/island/weather.js`, `src/scenes/island.js`
- Test: `tests/unit/night.test.js`, `tests/unit/weather.test.js`, `tests/unit/island-scene.test.js`

- [ ] **Step 1: Update the night and weather tests (failing)**

In `tests/unit/night.test.js`, replace the last two lines of the `createNight` test (`night.setFireflies(false); expect(flies.visible).toBe(false);`) with:

```js
    night.setAmount(1, 0);
    expect(flies.visible).toBe(false);
    night.setAmount(0.5);
    expect(flies.material.opacity).toBe(0.5);
    expect(night.group.getObjectByName('CrystalGlow').material.opacity).toBe(0.5);
    expect(night.group.visible).toBe(true);
    night.setAmount(0);
    expect(night.group.visible).toBe(false);
```

and add to the `createLantern` describe:

```js
  it('can be part-lit while the sky changes', () => {
    const lantern = createLantern({ x: 0, z: 0 });
    lantern.setLit(0.5);
    expect(lantern.group.getObjectByName('Lamp').material.emissiveIntensity).toBeCloseTo(0.8);
    expect(lantern.group.getObjectByName('Glow').material.opacity).toBe(0.5);
  });
```

In `tests/unit/weather.test.js`, add:

```js
describe('weather fades', () => {
  it('fades rain and snow in and out', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    rain.setAmount(0.5);
    expect(rain.group.getObjectByName('Drops').material.opacity).toBeCloseTo(0.35);
    expect(rain.group.getObjectByName('Puddles').children[0].scale.x).toBeCloseTo(0.7);
    const snow = createSnow({ rand: seeded(9), props: layout.props });
    snow.setAmount(0.25);
    expect(snow.group.getObjectByName('Flakes').material.opacity).toBeCloseTo(0.25);
    expect(snow.group.getObjectByName('Snowman').scale.x).toBeCloseTo(0.25);
  });
});
```

(`ways` and `layout` are already defined at the top of `weather.test.js`; if a name differs, use the file's own.)

Run: `npx vitest run tests/unit/night.test.js tests/unit/weather.test.js`
Expected: FAIL (`setAmount` is not a function).

- [ ] **Step 2: Night: amounts instead of on/off**

In `src/island/night.js`, add `import { amount } from './looks.js';` and change the lantern's returned object:

```js
  let lit = 0;
  return {
    group,
    /** How lit, 0..1 (true and false work too). */
    setLit(on) {
      lit = amount(on);
      lamp.material.emissiveIntensity = 1.6 * lit;
      glow.material.opacity = lit;
      glow.visible = lit > 0;
    },
  };
```

In `createNight`, keep a handle on the crystal glow (`let crystalGlow = null;` before the `if (crystalAt)` block, and assign `crystalGlow = glow;` inside it). Replace `setFireflies` with:

```js
    /** How much night (0..1), and how many fireflies (they only come out when it is dry). */
    setAmount(glow, fireflies = glow) {
      group.visible = glow > 0;
      flies.points.material.opacity = fireflies;
      flies.points.visible = fireflies > 0;
      if (crystalGlow) crystalGlow.material.opacity = glow;
    },
```

- [ ] **Step 3: Weather: `setAmount`**

In `src/island/weather.js`, `createRain`:

1. Give the rain clouds a fading material: `new THREE.MeshStandardMaterial({ color: '#9aa6b6', roughness: 1, flatShading: true, transparent: true })`, and keep it in a `const cloudMaterial` you pass to `cloudCluster`.
2. Replace the returned object with:

```js
  let amount = 1;
  return {
    group,
    /** Fade in or out, 0..1: drops and clouds fade, puddles grow and shrink. */
    setAmount(k) {
      amount = k;
      drops.mesh.material.opacity = 0.7 * k;
      cloudMaterial.opacity = k;
      const s = Math.max(k, 1e-3);
      for (const puddle of puddles.children) puddle.scale.set(1.4 * s, 0.8 * s, 1);
    },
    update(dt, time) {
      drops.update(dt, time);
      for (const ring of rings) {
        const k = (time * 0.6 + ring.userData.phase) % 1;
        ring.scale.setScalar(0.4 + k * 1.2);
        ring.material.opacity = 0.75 * (1 - k) * amount;
      }
    },
  };
```

In `createSnow`: give the flakes `new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true })`, keep the snowman in `let man = null` (assigned inside the `if (props?.snowman)` block), and return:

```js
  return {
    group,
    /** Fade in or out, 0..1: flakes fade and the snowman pops up or melts away. */
    setAmount(k) {
      flakes.mesh.material.opacity = k;
      man?.scale.setScalar(Math.max(k, 1e-3));
    },
    update: (dt, time) => flakes.update(dt, time),
  };
```

Run: `npx vitest run tests/unit/night.test.js tests/unit/weather.test.js`
Expected: PASS.

- [ ] **Step 4: Update the island scene sky tests (failing)**

In `tests/unit/island-scene.test.js`:
- add `import { BLEND_SECONDS } from '../../src/island/sky-blend.js';`
- in `describe('sky', …)` add `const settle = (view) => view.update(2);   // let a sky blend finish`
- change three existing tests so they settle before checking:

```js
  it('snows, then clears up again', () => {
    const view = make();
    const sunny = grassColor(view);
    view.setSky({ weather: 'snow', time: 'day' });
    settle(view);
    expect(at(view, 'Snow')).toBeTruthy();
    expect(at(view, 'Snowman')).toBeTruthy();
    expect(grassColor(view)).not.toBe(sunny);
    view.setSky({ weather: 'sun', time: 'day' });
    settle(view);
    expect(at(view, 'Snow')).toBeUndefined();
    expect(grassColor(view)).toBe(sunny);
  });

  it('keeps the falling rain when only the time changes', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' } });
    const rain = at(view, 'Rain');
    view.setSky({ weather: 'rain', time: 'night' });
    expect(at(view, 'Rain')).toBe(rain);
    view.setSky({ weather: 'snow', time: 'night' });
    settle(view);
    expect(at(view, 'Rain')).toBeUndefined();
    expect(at(view, 'Snow')).toBeTruthy();
  });
```

and in `'dims the lights at night, lights the lantern and lets Ola rest'` add `settle(view);` right after the first `view.setSky(...)`.

Then add new tests to the same describe:

```js
  it('eases into the new sky instead of jumping', () => {
    const view = make();
    const hemi = view.scene.children.find((c) => c.isHemisphereLight);
    const day = skyLook({ weather: 'sun', time: 'day' }).hemi.intensity;
    const night = skyLook({ weather: 'sun', time: 'night' }).hemi.intensity;
    view.setSky({ weather: 'sun', time: 'night' });
    expect(hemi.intensity).toBeCloseTo(day);
    view.update(BLEND_SECONDS / 2);
    expect(hemi.intensity).toBeCloseTo((day + night) / 2);
    view.update(BLEND_SECONDS);
    expect(hemi.intensity).toBeCloseTo(night);
  });

  it('fades the old weather out, then removes it', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' } });
    view.setSky({ weather: 'sun', time: 'day' });
    expect(at(view, 'Rain')).toBeTruthy();
    view.update(BLEND_SECONDS / 2);
    expect(at(view, 'Drops').material.opacity).toBeGreaterThan(0);
    expect(at(view, 'Drops').material.opacity).toBeLessThan(0.7);
    settle(view);
    expect(at(view, 'Rain')).toBeUndefined();
  });

  it('keeps weather that comes back before it had gone', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' } });
    const rain = at(view, 'Rain');
    view.setSky({ weather: 'sun', time: 'day' });
    view.setSky({ weather: 'rain', time: 'day' });
    settle(view);
    expect(at(view, 'Rain')).toBe(rain);
  });

  it('changes at once with reduced motion', () => {
    const view = make({ sky: { weather: 'rain', time: 'day' }, reduceMotion: () => true });
    const hemi = view.scene.children.find((c) => c.isHemisphereLight);
    view.setSky({ weather: 'sun', time: 'night' });
    expect(hemi.intensity).toBeCloseTo(skyLook({ weather: 'sun', time: 'night' }).hemi.intensity);
    expect(at(view, 'Rain')).toBeUndefined();
  });
```

Run: `npx vitest run tests/unit/island-scene.test.js`
Expected: FAIL (the scene still jumps; `setFireflies` is gone).

- [ ] **Step 5: Blend the sky in the island scene**

In `src/scenes/island.js`:

1. Imports: add `import { createSkyBlend } from '../island/sky-blend.js';` and add `easeOut` to the `../core/trip.js` import.
2. Replace the block from `let sky = { ...DEFAULT_SKY };` to `let weatherKind = 'sun';` with:

```js
  let sky = { ...DEFAULT_SKY };
  let weather = null;
  let weatherKind = 'sun';                          // which weather `weather` was built for
  let leaving = null;                               // { effect, kind }: the last weather, fading out
  const blend = createSkyBlend(startSky);
```

3. Replace the whole `function applySky(next) { … }` and the `applySky(startSky);` call after it with:

```js
  function makeWeather(kind) {
    if (kind === 'rain') return createRain({ rand: seeded(9), waterways, keepOut: avoid });
    if (kind === 'snow') return createSnow({ rand: seeded(9), props });
    return null;
  }

  function dropWeather(effect) {
    world.remove(effect.group);
    disposeObject(effect.group);
  }

  /** Lights and looks for a sky state, which may be part-way between two skies. */
  function paintLook(state) {
    hemi.color.set(state.hemi.sky);
    hemi.groundColor.set(state.hemi.ground);
    hemi.intensity = state.hemi.intensity;
    sun.color.set(state.sun.color);
    sun.intensity = state.sun.intensity;
    sun.position.set(...state.sun.position);
    setSnow(world, state.snow);
    setRainGrey(world, state.rain);
    setNightGlow(world, state.night);
    lantern?.setLit(state.night);
    night.setAmount(state.night, state.night * (1 - state.rain - state.snow));
    weather?.setAmount(state[weatherKind]);
    leaving?.effect.setAmount(state[leaving.kind]);
  }

  /** Change the sky. Feathers, Ola and new weather change at once; lights and looks ease. */
  function applySky(next, { instant = false } = {}) {
    sky = { weather: next.weather, time: next.time };

    if (sky.weather !== weatherKind) {               // time-only changes keep the particles falling
      const back = leaving?.kind === sky.weather ? leaving.effect : null;   // changed back before it had gone
      if (leaving && !back) dropWeather(leaving.effect);
      leaving = weather ? { effect: weather, kind: weatherKind } : null;
      weatherKind = sky.weather;
      weather = back ?? makeWeather(sky.weather);
      if (weather && !back) world.add(weather.group);
    }
    blend.set(sky, { instant });
    if (instant && leaving) {
      dropWeather(leaving.effect);
      leaving = null;
    }
    paintLook(blend.state);

    const showing = new Set(visibleFeathers(data, sky, [...collected]).map((f) => f.id));
    for (const [id, model] of featherModels) {
      if (showing.has(id) && !model.visible) model.userData.grow = instant ? 1 : 0;   // pops in (see update)
      model.visible = showing.has(id);
    }

    if (!trip) showStanding((guide.visible ? guide : resting).position.clone());
  }
  applySky(startSky, { instant: true });
```

4. `setSky(next)` in the returned object becomes:

```js
    setSky(next) {
      applySky(next, { instant: reduceMotion() });
    },
```

5. In `update(dt)`, right after `resting.rotation.y = FACE_CAMERA - angles.yaw;`, add:

```js
      if (blend.step(dt)) {
        paintLook(blend.state);
        if (!blend.blending && leaving) {
          dropWeather(leaving.effect);
          leaving = null;
        }
      }
```

and change the `if (!reduceMotion()) { … }` block to:

```js
      if (!reduceMotion()) {
        weather?.update(dt, time);
        leaving?.effect.update(dt, time);
        if (night.group.visible) night.update(dt, time);
        for (const model of featherModels.values()) {
          if (!model.visible) continue;
          model.userData.grow = Math.min(1, (model.userData.grow ?? 1) + dt / 0.4);
          model.scale.setScalar(Math.max(easeOut(model.userData.grow), 1e-3));
          model.rotation.y += dt * 1.2;
          model.position.y = model.userData.baseY + Math.sin(time * 2) * 0.05;
        }
      }
```

- [ ] **Step 6: Run the unit tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add src/island/night.js src/island/weather.js src/scenes/island.js tests/unit/night.test.js tests/unit/weather.test.js tests/unit/island-scene.test.js
git commit -m "Blend island lights, looks and weather when the sky changes"
```

---

### Task 3: The page background eases too

**Files:**
- Modify: `src/styles/base.css`, `src/main.js`
- Test: `tests/e2e/sky.spec.js`

- [ ] **Step 1: Write the failing browser tests**

Add to `tests/e2e/sky.spec.js` (it already has the `returning` init script and a `body(page)` helper):

```js
const islandTop = (page) => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--island-top').trim());

test('the sky colour eases to night', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(body(page)).toHaveAttribute('data-sky-ease', '');
  // A registered colour property computes to rgb(); unregistered it would stay '#27314f'.
  await expect.poll(() => islandTop(page), { timeout: 5000 }).toBe('rgb(39, 49, 79)');
});

test('the sky colour changes at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(body(page)).toHaveAttribute('data-time', 'night');
  expect(await islandTop(page)).toBe('rgb(39, 49, 79)');
});
```

If the file has no `body(page)` helper, add `const body = (page) => page.locator('body');`.

Run: `npm run test:e2e -- tests/e2e/sky.spec.js`
Expected: the two new tests FAIL (no `data-sky-ease`; `--island-top` reads `#27314f`).

- [ ] **Step 2: Ease only when the visitor changes the sky**

In `src/main.js`, change `paintSky`:

```js
  // The island's sky colours the page behind the canvas (and turns the header light at night).
  // `ease` blends the colours (only when the visitor changes the sky, never on arrival).
  function paintSky(view, { ease = false } = {}) {
    const body = document.body;
    body.toggleAttribute('data-sky-ease', ease);
    if (view?.setSky) {
```

(the rest of the function stays). In `changeSky`, call `paintSky(view, { ease: true });`.

- [ ] **Step 3: CSS: registered colours, eased background, fading stars**

In `src/styles/base.css`:

1. Just above the `.webgl body[data-level="section"] { background: … }` rule (around line 92), add:

```css
/* the island sky colours are registered so the background can ease between them (Part 3c) */
@property --island-top { syntax: '<color>'; inherits: true; initial-value: #a8d8ec; }
@property --island-bottom { syntax: '<color>'; inherits: true; initial-value: #e8f4ee; }
```

2. Replace the whole `.webgl body[data-level="section"][data-time="night"] { background: … }` rule (the stars and moon) with a layer that fades:

```css
/* island at night: stars and a soft moon behind the canvas (a layer, so they can fade), and a light header */
.webgl body[data-level="section"]::before {
  content: ''; position: fixed; inset: 0; z-index: -1; pointer-events: none; opacity: 0;
  background:
    radial-gradient(circle at 14% 22%, rgba(255, 244, 207, 0.95) 0 22px, rgba(255, 240, 190, 0.25) 23px 48px, transparent 49px),
    radial-gradient(1.5px 1.5px at 30% 12%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 48% 26%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 62% 9%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 78% 21%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 88% 34%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 22% 40%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 70% 44%, #fff7d6 99%, transparent);
}
.webgl body[data-level="section"][data-time="night"]::before { opacity: 1; }
.webgl body[data-level="section"][data-sky-ease] { transition: --island-top 1.5s ease-in-out, --island-bottom 1.5s ease-in-out; }
.webgl body[data-level="section"][data-sky-ease]::before { transition: opacity 1.5s ease-in-out; }
.webgl body[data-level="section"][data-sky-ease] :is(.bar, .crumbs, .crumbs [aria-current]) { transition: color 1.5s ease-in-out, border-color 1.5s ease-in-out; }
@media (prefers-reduced-motion: reduce) {
  .webgl body[data-level="section"][data-sky-ease],
  .webgl body[data-level="section"][data-sky-ease]::before,
  .webgl body[data-level="section"][data-sky-ease] :is(.bar, .crumbs, .crumbs [aria-current]) { transition: none; }
}
```

Keep the existing night `.bar` / `.crumbs` colour rules below it.

- [ ] **Step 4: Check the stars layer is visible**

Run `npm run build && npx vite preview --port 4173 --strictPort` and open `http://127.0.0.1:4173/curiola/nature/` with Playwright (or a browser). Click **Night** and take a screenshot after 2 s: the moon (top left) and stars must show behind the canvas, and the island must render on top. If the layer is hidden (a parent paints over `z-index: -1`), use `z-index: 0` on the `::before` and give `.webgl body:is([data-level="earth"], [data-level="section"]) .world` `position: relative; z-index: 1` (it is already positioned), then check again. Stop the preview server afterwards.

- [ ] **Step 5: Run the tests**

Run: `npm test && npm run test:e2e`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/styles/base.css src/main.js tests/e2e/sky.spec.js
git commit -m "Ease the island background, stars and header when the sky changes"
```

---

### Task 4: Moving parts in the thing models

**Files:**
- Modify: `src/island/models.js` (full replacement below), `src/core/merge.js`
- Test: `tests/unit/island-models.test.js`

- [ ] **Step 1: Write the failing model tests**

In `tests/unit/island-models.test.js`, replace the first test (`'builds %s as a few shadow-casting meshes'`) with:

```js
  const meshesOf = (object) => {
    const list = [];
    object.traverse((o) => o.isMesh && list.push(o));
    return list;
  };
  const parts = (model) => model.children.filter((c) => c.userData.motion);

  it.each(SECTIONS.nature.things)('builds %s as a few shadow-casting meshes', (slug) => {
    const model = thingModel(slug);
    expect(model.name).toBe(`Thing:${slug}`);
    expect(model.userData.slug).toBe(slug);
    const meshes = meshesOf(model);
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.length).toBeLessThanOrEqual(8);
    expect(meshes.every((m) => m.castShadow)).toBe(true);
    expect(box(model).max.y).toBeLessThan(3.3);
  });

  it('keeps each moving part separate, with its own motion', () => {
    const motions = (slug) => parts(thingModel(slug)).map((p) => p.userData.motion);
    expect(motions('volcano')).toEqual(['smoke', 'smoke', 'smoke']);
    expect(motions('mountain')).toEqual(['circle']);
    expect(motions('rainbow')).toEqual([]);
    expect(motions('tree')).toEqual(['sway']);
    expect(motions('mushroom')).toEqual(['breathe']);
    expect(motions('crystal')).toEqual(['spin']);
    expect(motions('rock')).toEqual(['flutter']);
    expect(motions('river')).toEqual([]);
    expect(motions('cloud')).toEqual(['drift']);
    expect(motions('ocean')).toEqual(['surface', 'spout', 'wave', 'wave', 'wave']);
  });

  it('stays within a draw-call budget', () => {
    const total = SECTIONS.nature.things.reduce((n, slug) => n + meshesOf(thingModel(slug)).length, 0);
    expect(total).toBeLessThanOrEqual(36);
  });

  it('pivots the tree crown on top of the trunk, in the same place as before', () => {
    const tree = thingModel('tree');
    const [crown] = parts(tree);
    expect(crown.position.y).toBeCloseTo(0.65);
    expect(box(crown).min.y).toBeCloseTo(0.52, 2);
    expect(box(tree).max.y).toBeCloseTo(1.7875, 2);
  });

  it('tags the lava to pulse and the rainbow bands to shimmer', () => {
    const materials = (model) => meshesOf(model).map((m) => m.material);
    expect(materials(thingModel('volcano')).some((m) => m.userData.pulse)).toBe(true);
    expect(materials(thingModel('rainbow')).map((m) => m.userData.shimmer).sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });
```

Run: `npx vitest run tests/unit/island-models.test.js`
Expected: FAIL (no moving parts yet).

- [ ] **Step 2: Merge key includes the motion tags**

In `src/core/merge.js`, change the end of `materialKey` so materials that sway or pulse never merge with ones that do not:

```js
  [m.type, m.color?.getHexString(), m.emissive?.getHexString(), m.emissiveIntensity, m.flatShading, m.transparent, m.opacity, m.side, JSON.stringify({ s: m.userData.snow, r: m.userData.rainGrey, n: m.userData.nightGlow, w: m.userData.sway, p: m.userData.pulse })].join('|');
```

- [ ] **Step 3: Replace `src/island/models.js`**

```js
// The 10 Nature things at island scale (approved prototype shapes, soft palette). Ground is y = 0.
// Pieces that move on their own are `part`s (their loops are in idle.js); the rest is merged.
import * as THREE from 'three';
import { SEA_Y } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';
import { tag } from './looks.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

/**
 * A piece that moves on its own. `motion` names its loop in idle.js, `at` is its pivot,
 * and any other fields are settings for that loop. Meshes are placed relative to the pivot.
 */
function part({ motion, at = [0, 0, 0], ...settings }, ...meshes) {
  const g = new THREE.Group();
  Object.assign(g.userData, { motion, ...settings });
  g.position.set(...at);
  if (meshes.length) g.add(...meshes);
  return g;
}

const PUFF = 0.25;   // smoke puff radius before scaling

function volcano() {
  const g = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.5, 1.44, 1.62, 9, 3);
  const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i)) < 0.76) {
      pos.setX(i, pos.getX(i) * (1 + Math.sin(i * 7.1) * 0.08));
      pos.setZ(i, pos.getZ(i) * (1 + Math.cos(i * 3.3) * 0.08));
    }
  }
  body.computeVertexNormals();
  g.add(put(new THREE.Mesh(body, tag(mat('#9c6f58'), { snow: 0.35 })), 0, 0.81, 0));
  const lava = tag(mat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.6 }), { pulse: { min: 0.45, max: 0.85, speed: 2 } });
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.07, 9), lava), 0, 1.62, 0));
  for (const a of [0.3, 2.4, 4.4]) {
    const stream = put(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.99, 0.045), lava), Math.cos(a) * 0.74, 1.12, Math.sin(a) * 0.74);
    stream.lookAt(0, 1.12, 0);
    stream.rotateX(-0.55);
    g.add(stream);
  }
  const smoke = mat('#d9d4cf');
  [[0, 2.02, 0, 0.29], [0.22, 2.38, 0.09, 0.23], [0.05, 2.7, -0.09, 0.18]].forEach(([x, y, z, r], i) => {
    const puff = part({ motion: 'smoke', at: [x, y, z], phase: 0.15 + i / 3 }, new THREE.Mesh(new THREE.IcosahedronGeometry(PUFF, 0), smoke));
    puff.scale.setScalar(r / PUFF);
    g.add(puff);
  });
  return g;
}

function mountain() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.99, 1.8, 6), tag(mat('#8593a3'), { snow: 0.35 })), 0, 0.9, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.68, 6), mat('#f6f3ee')), 0, 1.48, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.17, 6), tag(mat('#7a8899'), { snow: 0.35 })), 0.72, 0.585, 0.27));
  // a little bird circling the peak: two wings in a V
  const bird = new THREE.Group();
  const feathers = mat('#5b4a44');
  for (const side of [-1, 1]) {
    const wing = put(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.06), feathers), side * 0.075, 0, 0);
    wing.rotation.z = side * 0.35;
    bird.add(wing);
  }
  g.add(part({ motion: 'circle', at: [0.75, 2.1, 0.05], center: [0.15, 2.1, 0.05], radius: 0.6, speed: 0.6 }, bird));
  return g;
}

function rainbow() {
  const g = new THREE.Group();
  ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'].forEach((color, i) => {
    const band = tag(mat(color, { roughness: 0.6 }), { shimmer: i });
    g.add(put(new THREE.Mesh(new THREE.TorusGeometry(1.2 - i * 0.12, 0.06, 6, 28, Math.PI), band), 0, 0.06, 0));
  });
  return g;
}

function tree() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.13, 0.65, 6), mat('#8a5a3b')), 0, 0.325, 0));
  const leaves = tag(mat('#5fb874'), { snow: 0.55 });
  g.add(part({ motion: 'sway', at: [0, 0.65, 0] },
    put(new THREE.Mesh(new THREE.ConeGeometry(0.546, 0.91, 7), leaves), 0, 0.325, 0),
    put(new THREE.Mesh(new THREE.ConeGeometry(0.416, 0.715, 7), leaves), 0, 0.78, 0)));
  return g;
}

function mushroom() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8), mat('#f4ead8')), 0, 0.26, 0));
  const cap = part({ motion: 'breathe', at: [0, 0.494, 0] },
    new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), tag(mat('#e0705a'), { snow: 0.15 })));
  const dot = tag(mat('#fff6e8'), { nightGlow: { color: '#bfffe0', intensity: 1.2 } });
  for (const [x, y, z] of [[0.156, 0.78, 0.195], [-0.195, 0.754, 0.065], [0.026, 0.858, -0.195], [0.26, 0.676, -0.13]]) {
    cap.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.0585, 6, 4), dot), x, y - 0.494, z));
  }
  g.add(cap);
  return g;
}

function crystal() {
  const g = new THREE.Group();
  const glass = tag(mat('#9b7bff', { roughness: 0.25, metalness: 0.1, emissive: '#3a1f99', emissiveIntensity: 0.35 }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });
  const cluster = part({ motion: 'spin' });
  for (const [x, y, z, s, r] of [[0, 0.495, 0, 0.55, 0], [0.275, 0.33, 0.11, 0.352, 0.4], [-0.242, 0.308, 0.055, 0.33, -0.35]]) {
    const c = put(new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), glass), x, y, z);
    c.scale.set(0.55, 1.4, 0.55);
    c.rotation.z = r;
    cluster.add(c);
  }
  g.add(cluster);
  return g;
}

function rock() {
  const g = new THREE.Group();
  const big = put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), tag(mat('#9a9590'), { snow: 0.35 })), 0, 0.28, 0);
  big.scale.set(1.2, 0.8, 1);
  g.add(big, put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), tag(mat('#b1aca6'), { snow: 0.35 })), 0.45, 0.15, 0.1));
  // a butterfly fluttering over the rock: two flat wings and a body, facing +z
  const butterfly = new THREE.Group();
  const wings = mat('#f6a5c0', { side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const wing = put(new THREE.Mesh(new THREE.CircleGeometry(0.07, 8), wings), side * 0.06, 0, 0);
    wing.rotation.x = -Math.PI / 2;
    butterfly.add(wing);
  }
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.08, 2, 6), mat('#5b4a44'));
  body.rotation.x = Math.PI / 2;
  butterfly.add(body);
  g.add(part({ motion: 'flutter', at: [0.1, 0.75, 0], center: [0.1, 0.75, 0], radius: 0.55, speed: 0.8 }, butterfly));
  return g;
}

// River: a little wooden bridge over the island's river (it spans along x).
function river() {
  const g = new THREE.Group();
  const wood = mat('#b08158');
  const rail = mat('#8a5a3b');
  for (let i = 0; i < 8; i++) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.42), wood), -0.49 + i * 0.14, 0.1 + 0.08 * Math.sin((Math.PI * i) / 7), 0));
  }
  for (const z of [-0.2, 0.2]) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.04), rail), 0, 0.34, z));
    for (const x of [-0.5, 0.5]) g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6), rail), x, 0.17, z));
  }
  return g;
}

function cloud() {
  const g = new THREE.Group();
  const puff = tag(mat('#ffffff', { roughness: 1 }), { rainGrey: true });
  const drifting = part({ motion: 'drift' });
  for (const [x, y, z, r] of [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]]) {
    drifting.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), puff), x, 2.3 + y, z));
  }
  g.add(drifting);
  return g;
}

// Ocean: a whale surfacing among little waves.
function ocean() {
  const g = new THREE.Group();
  const whale = mat('#6f8fc4');
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), whale);
  back.scale.set(1.6, 0.6, 0.8);
  const fluke = put(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.2), whale), 0.85, 0.3, 0);
  fluke.rotation.z = 0.35;
  g.add(part({ motion: 'surface', at: [0, SEA_Y, 0] }, back, fluke));
  const foam = mat('#f4fbff', { roughness: 0.6 });
  const spout = part({ motion: 'spout', at: [0, SEA_Y + 0.3, 0] });
  for (const [x, y] of [[-0.05, 0], [0.05, 0.12], [-0.02, 0.24]]) {
    spout.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), foam), x, y, 0));
  }
  g.add(spout);
  [[-0.9, 0.5], [0.4, -0.7], [1.1, 0.6]].forEach(([x, z], i) => {
    g.add(part({ motion: 'wave', at: [x, SEA_Y, z], phase: i * 2.1 }, new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI), foam)));
  });
  return g;
}

// Any thing without its own model gets a little wooden sign.
function sign() {
  const g = new THREE.Group();
  const wood = mat('#b08158');
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), wood), 0, 0.35, 0));
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.32, 0.06), mat('#fff1dc')), 0, 0.62, 0.03));
  return g;
}

const MODELS = { volcano, mountain, rainbow, tree, mushroom, crystal, rock, river, cloud, ocean };

/** A moving part, merged on its own around its pivot so idle.js can turn and move it. */
function mergePart(piece) {
  const pose = { position: piece.position.clone(), quaternion: piece.quaternion.clone(), scale: piece.scale.clone() };
  piece.position.set(0, 0, 0);
  piece.quaternion.identity();
  piece.scale.set(1, 1, 1);
  const merged = mergeByMaterial(piece, { shadows: true });
  merged.position.copy(pose.position);
  merged.quaternion.copy(pose.quaternion);
  merged.scale.copy(pose.scale);
  Object.assign(merged.userData, piece.userData);
  return merged;
}

/** The island model for a thing (by slug): merged, softened and casting shadows, with its moving parts kept apart. */
export function thingModel(slug) {
  const built = soften((MODELS[slug] ?? sign)());
  const moving = built.children.filter((child) => child.userData.motion);
  for (const piece of moving) built.remove(piece);
  const model = mergeByMaterial(built, { shadows: true });
  for (const piece of moving) model.add(mergePart(piece));
  model.name = `Thing:${slug}`;
  model.userData.slug = slug;
  return model;
}
```

- [ ] **Step 4: Run the tests**

Run: `npm test`
Expected: all pass, including `island-layout.test.js` (layout rules 1–9). The mountain bird and the rock butterfly widen those models' boxes a little; if a layout rule fails because of them, move the part's `at`/`center` (keep it over its thing) rather than changing the rule, and say so in your report.

- [ ] **Step 5: Commit**

```bash
git add src/island/models.js src/core/merge.js tests/unit/island-models.test.js
git commit -m "Keep the moving parts of each island thing separate"
```

---

### Task 5: Idle motion for the things

**Files:**
- Create: `src/island/idle.js`
- Modify: `src/scenes/island.js`
- Test: `tests/unit/idle.test.js` (new), `tests/unit/island-scene.test.js`

- [ ] **Step 1: Write the failing idle test**

Create `tests/unit/idle.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { thingModel } from '../../src/island/models.js';
import { createIdle } from '../../src/island/idle.js';
import { seeded } from '../../src/core/random.js';

const partOf = (model, motion) => model.children.find((c) => c.userData.motion === motion);
const materialWith = (model, key) => {
  let found = null;
  model.traverse((o) => { if (o.isMesh && o.material.userData[key] !== undefined && !found) found = o.material; });
  return found;
};

describe('createIdle', () => {
  it('sways the tree crown a little', () => {
    const tree = thingModel('tree');
    const idle = createIdle([tree], { rand: seeded(1) });
    const crown = partOf(tree, 'sway');
    idle.update(1.3);
    expect(Math.abs(crown.rotation.z)).toBeGreaterThan(0);
    expect(Math.abs(crown.rotation.z)).toBeLessThanOrEqual(0.05);
  });

  it('lets the volcano smoke rise and start again every 3 s', () => {
    const volcano = thingModel('volcano');
    const idle = createIdle([volcano], { rand: seeded(1) });
    const puff = partOf(volcano, 'smoke');
    idle.update(0.3);
    const low = puff.position.y;
    idle.update(1.5);
    expect(puff.position.y).toBeGreaterThan(low);
    idle.update(3.3);
    expect(puff.position.y).toBeCloseTo(low);
  });

  it('circles the bird around the mountain top', () => {
    const mountain = thingModel('mountain');
    const idle = createIdle([mountain], { rand: seeded(1) });
    const bird = partOf(mountain, 'circle');
    const { center, radius } = bird.userData;
    for (const t of [0, 1, 2, 3]) {
      idle.update(t);
      expect(Math.hypot(bird.position.x - center[0], bird.position.z - center[2])).toBeCloseTo(radius);
    }
  });

  it('pulses the lava and shimmers the rainbow', () => {
    const volcano = thingModel('volcano');
    const rainbow = thingModel('rainbow');
    const idle = createIdle([volcano, rainbow], { rand: seeded(1) });
    const lava = materialWith(volcano, 'pulse');
    idle.update(0);
    const before = lava.emissiveIntensity;
    idle.update(0.8);
    expect(lava.emissiveIntensity).not.toBeCloseTo(before);
    const band = materialWith(rainbow, 'shimmer');
    expect(band.emissive.getHex()).toBe(band.color.getHex());
    idle.update(0.4);
    expect(band.emissiveIntensity).toBeGreaterThan(0);
  });

  it('bobs the whale and keeps the butterfly near its rock', () => {
    const ocean = thingModel('ocean');
    const rock = thingModel('rock');
    const idle = createIdle([ocean, rock], { rand: seeded(1) });
    const whale = partOf(ocean, 'surface');
    const fly = partOf(rock, 'flutter');
    const seen = new Set();
    for (let t = 0; t < 4; t += 0.5) {
      idle.update(t);
      seen.add(whale.position.y.toFixed(3));
      expect(Math.hypot(fly.position.x - fly.userData.center[0], fly.position.z - fly.userData.center[2])).toBeLessThanOrEqual(fly.userData.radius * 1.1);
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it('leaves things without moving parts alone', () => {
    expect(() => createIdle([thingModel('castle'), thingModel('river')]).update(1)).not.toThrow();
  });
});
```

Run: `npx vitest run tests/unit/idle.test.js`
Expected: FAIL, cannot resolve `../../src/island/idle.js`.

- [ ] **Step 2: Write `src/island/idle.js`**

```js
// Idle motion for the island things (Part 3c): small loops so the island feels alive.
// Moving parts are tagged in models.js (userData.motion and its settings); materials can
// pulse (lava) or shimmer (rainbow bands). Every loop is a function of time, so nothing drifts.
import { SEA_Y } from './shape.js';

const MOTIONS = {
  // rises from the crater, grows, and fades out at the top
  smoke(p, t) {
    const k = (t / 3 + p.userData.phase) % 1;
    p.position.set(0.25 * k, 1.95 + 0.85 * k, 0);
    p.scale.setScalar((0.8 + 0.7 * k) * Math.min(1, (1 - k) * 4, k * 8));
  },
  // flies round `center`, flapping (a negative y scale flips the V: wings down)
  circle(p, t) {
    const { center, radius, speed } = p.userData;
    const a = t * speed;
    p.position.set(center[0] + Math.cos(a) * radius, center[1] + Math.sin(t * 1.3) * 0.05, center[2] + Math.sin(a) * radius);
    p.rotation.y = -a;
    p.scale.y = Math.sin(t * 9);
  },
  sway(p, t) {
    p.rotation.z = Math.sin(t * 1.3 + p.userData.seed) * 0.05;
    p.rotation.x = Math.sin(t * 1.1 + p.userData.seed * 2) * 0.03;
  },
  breathe(p, t) {
    const s = Math.sin(t * 1.8 + p.userData.seed) * 0.05;
    p.scale.set(1 - s / 2, 1 + s, 1 - s / 2);
  },
  spin(p, t) {
    p.rotation.y = t * 0.35;
    p.position.y = 0.02 + Math.sin(t * 1.5) * 0.02;
  },
  // a figure of eight over `center`, facing where it goes, wings opening and closing
  flutter(p, t) {
    const { center, radius, speed, seed } = p.userData;
    const a = t * speed + seed;
    p.position.set(center[0] + Math.sin(a) * radius, center[1] + Math.sin(a * 3) * 0.1, center[2] + Math.sin(2 * a) * radius * 0.6);
    p.rotation.y = Math.atan2(Math.cos(a), 1.2 * Math.cos(2 * a));
    p.scale.x = 0.25 + 0.75 * Math.abs(Math.sin(t * 14));
  },
  drift(p, t) {
    p.position.set(Math.sin(t * 0.35) * 0.25, Math.sin(t * 0.9) * 0.06, 0);
  },
  surface(p, t) {
    p.position.y = SEA_Y + Math.sin(t * 0.9) * 0.05;
    p.rotation.z = Math.sin(t * 0.9 + 0.8) * 0.05;
  },
  // a puff every 4 s
  spout(p, t) {
    const k = (t / 4) % 1;
    p.scale.setScalar(Math.max(k < 0.3 ? Math.sin((k / 0.3) * Math.PI) : 0, 1e-3));
  },
  wave(p, t) {
    const s = Math.sin(t * 1.6 + p.userData.phase);
    p.position.y = SEA_Y + s * 0.03;
    p.scale.x = 1 + s * 0.1;
  },
};

/**
 * Finds the moving parts and glowing materials under `roots` (the thing models).
 * update(time) poses them all for that time in seconds.
 * @param rand random 0..1, so neighbours do not move in step
 */
export function createIdle(roots, { rand = Math.random } = {}) {
  const parts = [];
  const pulses = [];
  const shimmers = [];
  const seen = new Set();
  for (const root of roots) {
    root.traverse((o) => {
      if (MOTIONS[o.userData.motion]) {
        o.userData.seed ??= rand() * Math.PI * 2;
        parts.push(o);
      }
      if (!o.isMesh || seen.has(o.material)) return;
      seen.add(o.material);
      if (o.material.userData.pulse) pulses.push(o.material);
      if (o.material.userData.shimmer !== undefined) {
        o.material.emissive.copy(o.material.color);
        o.material.emissiveIntensity = 0;
        shimmers.push(o.material);
      }
    });
  }
  return {
    update(time) {
      for (const p of parts) MOTIONS[p.userData.motion](p, time);
      for (const m of pulses) {
        const { min, max, speed } = m.userData.pulse;
        m.emissiveIntensity = min + (max - min) * (0.5 + 0.5 * Math.sin(time * speed));
      }
      for (const m of shimmers) m.emissiveIntensity = 0.14 * (0.5 + 0.5 * Math.sin(time * 2.2 - m.userData.shimmer * 0.7));
    },
  };
}
```

Run: `npx vitest run tests/unit/idle.test.js`
Expected: PASS (6 tests).

- [ ] **Step 3: Scene test (failing)**

Add to `tests/unit/island-scene.test.js`:

```js
describe('idle motion', () => {
  const crownOf = (view) => view.scene.getObjectByName('Thing:tree').children.find((c) => c.userData.motion === 'sway');

  it('moves the things', () => {
    const view = make();
    view.update(1.3);
    expect(crownOf(view).rotation.z).not.toBe(0);
  });

  it('keeps them still with reduced motion', () => {
    const view = make({ reduceMotion: () => true });
    view.update(1.3);
    expect(crownOf(view).rotation.z).toBe(0);
  });
});
```

Run: `npx vitest run tests/unit/island-scene.test.js`
Expected: FAIL on `'moves the things'`.

- [ ] **Step 4: Wire idle into the island**

In `src/scenes/island.js`:
- import: `import { createIdle } from '../island/idle.js';`
- after the `for (const thing of list) { … }` loop that fills `models`, add: `const idle = createIdle([...models.values()], { rand: seeded(13) });`
- inside `update(dt)`'s `if (!reduceMotion()) {` block, first line: `idle.update(time);`

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/island/idle.js src/scenes/island.js tests/unit/idle.test.js tests/unit/island-scene.test.js
git commit -m "Give every island thing a small idle motion"
```

---

### Task 6: Wind, river flow and island life

**Files:**
- Create: `src/island/wind.js`, `src/island/water.js`
- Modify: `src/island/diorama.js`, `src/island/night.js`, `src/island/weather.js`, `src/scenes/island.js`
- Test: `tests/unit/wind.test.js` (new), `tests/unit/water.test.js` (new), `tests/unit/night.test.js`, `tests/unit/weather.test.js`

- [ ] **Step 1: Write the failing wind and water tests**

Create `tests/unit/wind.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { wind, sway } from '../../src/island/wind.js';
import { buildDiorama } from '../../src/island/diorama.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

describe('wind', () => {
  it('bends a tagged material in its vertex shader, on a shared clock', () => {
    const m = sway(new THREE.MeshStandardMaterial(), 0.03);
    expect(m.userData.sway).toBe(0.03);
    const shader = { uniforms: {}, vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}' };
    m.onBeforeCompile(shader);
    expect(shader.uniforms.uWind).toBe(wind);
    expect(shader.vertexShader).toContain('uniform float uWind;');
    expect(shader.vertexShader).toContain('transformed.x +=');
    expect(m.customProgramCacheKey()).toBe('sway:0.03');
  });

  it('moves the decor trees and bushes', () => {
    const layout = SECTIONS.nature.island;
    const diorama = buildDiorama(layout, buildWaterways(layout), { rand: seeded(5) });
    const swaying = diorama.getObjectByName('Decor').children.filter((m) => m.material.userData.sway);
    expect(swaying.length).toBeGreaterThanOrEqual(2);
  });
});
```

Create `tests/unit/water.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createRiverFlow } from '../../src/island/water.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

describe('createRiverFlow', () => {
  const ways = buildWaterways(SECTIONS.nature.island);
  const flow = createRiverFlow(ways.river, { rand: seeded(2) });
  const m = new THREE.Matrix4();
  const positions = () => Array.from({ length: flow.mesh.count }, (_, i) => {
    flow.mesh.getMatrixAt(i, m);
    return new THREE.Vector3().setFromMatrixPosition(m);
  });

  it('is one instanced mesh of foam flecks', () => {
    expect(flow.mesh.name).toBe('RiverFlow');
    expect(flow.mesh.isInstancedMesh).toBe(true);
  });

  it('drifts the flecks downstream, toward the sea', () => {
    const [a, b] = [ways.river.getPointAt(0), ways.river.getPointAt(1)];
    const mouth = a.length() > b.length() ? a : b;    // the end farther from the middle meets the sea
    flow.update(0);
    const before = positions();
    flow.update(1);
    const after = positions();
    const closer = after.filter((p, i) => p.distanceTo(mouth) < before[i].distanceTo(mouth)).length;
    expect(closer).toBeGreaterThan(flow.mesh.count * 0.7);
  });
});
```

Run: `npx vitest run tests/unit/wind.test.js tests/unit/water.test.js`
Expected: FAIL (modules missing).

- [ ] **Step 2: Write `src/island/wind.js`**

```js
// Wind for the island decor (Part 3c): tagged foliage bends a little in its vertex shader,
// so the merged trees and bushes sway with no extra draw calls. Shadows stay still (too small to see).
export const wind = { value: 0 };   // seconds; the island scene moves it on every frame

/** Let a material sway: the higher a vertex is above the ground (y = 0), the further it moves. */
export function sway(material, strength) {
  material.userData.sway = strength;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 windAt = modelMatrix * vec4(position, 1.0);
        float bend = ${strength.toFixed(4)} * max(position.y, 0.0) * max(position.y, 0.0);
        transformed.x += sin(uWind * 1.3 + windAt.x * 0.7 + windAt.z * 0.9) * bend;
        transformed.z += cos(uWind * 1.1 + windAt.x * 0.9 - windAt.z * 0.6) * bend * 0.6;`);
  };
  material.customProgramCacheKey = () => `sway:${strength}`;
  return material;
}
```

- [ ] **Step 3: Decor foliage sways**

In `src/island/diorama.js`, add `import { sway } from './wind.js';`. In `smallTree`, wrap both cone materials: `sway(tag(mat(color, { flatShading: true }), { snow: 0.55 }), 0.03)`. In `decor`, the bush material becomes `sway(tag(mat('#7fc48d', { flatShading: true }), { snow: 0.6 }), 0.08)`.

- [ ] **Step 4: Write `src/island/water.js`**

```js
// The river flows (Part 3c): foam flecks drift from the spring down to the sea, in one instanced mesh.
import * as THREE from 'three';
import { SEA_Y, RIVER_Y } from './shape.js';

const UP = new THREE.Vector3(0, 1, 0);
const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));

/**
 * @param river the river curve (waterways.river)
 * @param speed share of the river's length a fleck travels per second
 */
export function createRiverFlow(river, { rand, count = 22, speed = 0.035 }) {
  const mesh = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.05, 10),
    new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.7, depthWrite: false }),
    count,
  );
  mesh.name = 'RiverFlow';
  mesh.frustumCulled = false;
  // Water runs from the spring to the coast: the end farther from the island's middle.
  const toSea = river.getPointAt(0).length() > river.getPointAt(1).length() ? -1 : 1;
  const flecks = Array.from({ length: count }, () => ({ t: rand(), side: (rand() - 0.5) * 0.4 }));
  const matrix = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const yaw = new THREE.Quaternion();
  const turn = new THREE.Quaternion();
  const size = new THREE.Vector3();

  function update(time) {
    flecks.forEach((f, i) => {
      const t = (((f.t + toSea * speed * time) % 1) + 1) % 1;
      river.getPointAt(t, p);
      river.getTangentAt(t, tangent);
      p.x -= tangent.z * f.side;
      p.z += tangent.x * f.side;
      p.y = THREE.MathUtils.clamp(p.y, SEA_Y + 0.01, RIVER_Y) + 0.012;
      yaw.setFromAxisAngle(UP, Math.atan2(-tangent.z, tangent.x));   // long side along the flow
      turn.copy(yaw).multiply(FLAT);
      const fade = Math.min(1, t * 12, (1 - t) * 12);                 // small at the spring and the mouth
      size.set(1.8 * fade + 1e-3, 0.6 * fade + 1e-3, 1);
      mesh.setMatrixAt(i, matrix.compose(p, turn, size));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { mesh, update };
}
```

Run: `npx vitest run tests/unit/wind.test.js tests/unit/water.test.js`
Expected: PASS.

- [ ] **Step 5: Lantern flicker, crystal glow pulse, drifting rain clouds (failing tests first)**

Add to `tests/unit/night.test.js`:

```js
describe('night life', () => {
  it('flickers the lantern only while lit', () => {
    const lantern = createLantern({ x: 0, z: 0 });
    const glow = lantern.group.getObjectByName('Glow');
    lantern.update(0.2);
    expect(glow.scale.x).toBeCloseTo(0.9);
    lantern.setLit(true);
    lantern.update(0.2);
    expect(glow.scale.x).not.toBeCloseTo(0.9, 3);
  });

  it('pulses the crystal glow', () => {
    const night = createNight({ rand: seeded(3), crystalAt: new THREE.Vector3(0, 0.6, 0) });
    const glow = night.group.getObjectByName('CrystalGlow');
    night.update(0.1, 1);
    expect(glow.scale.x).not.toBeCloseTo(2.2, 3);
  });
});
```

Add to `tests/unit/weather.test.js` inside `describe('weather fades', …)`:

```js
  it('drifts the rain clouds', () => {
    const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });
    const clouds = rain.group.getObjectByName('RainClouds');
    rain.update(0.1, 2);
    expect(clouds.position.x).not.toBe(0);
  });
```

Run: `npx vitest run tests/unit/night.test.js tests/unit/weather.test.js`
Expected: FAIL.

Then implement:
- `src/island/night.js`, lantern returned object, add:

```js
    /** A soft flicker while lit. */
    update(time) {
      if (lit <= 0) return;
      const flicker = 1 + Math.sin(time * 9) * 0.05 + Math.sin(time * 13.7) * 0.03;
      glow.scale.setScalar(0.9 * flicker);
      lamp.material.emissiveIntensity = 1.6 * lit * flicker;
    },
```

- `createNight`'s `update(dt, time)`, after the fireflies loop: `crystalGlow?.scale.setScalar(2.2 * (1 + Math.sin(time * 1.6) * 0.08));`
- `createRain`'s `update(dt, time)`, first line: `clouds.position.x = Math.sin(time * 0.2) * 0.4;`

Run: `npx vitest run tests/unit/night.test.js tests/unit/weather.test.js`
Expected: PASS.

- [ ] **Step 6: Wire it all into the island**

In `src/scenes/island.js`:
- imports: `import { wind } from '../island/wind.js';` and `import { createRiverFlow } from '../island/water.js';`
- after `world.add(buildDiorama(...));` add:

```js
  const flow = createRiverFlow(waterways.river, { rand: seeded(7) });
  world.add(flow.mesh);
  const fluff = world.getObjectByName('Fluff');
```

- inside `update(dt)`'s `if (!reduceMotion()) {` block, after `idle.update(time);`:

```js
        wind.value = time;
        flow.update(time);
        if (fluff) fluff.position.x = Math.sin(time * 0.15) * 0.4;
        lantern?.update(time);
```

- replace the boat bob line `if (!reduceMotion() && !trip) boat.position.y = …;` with:

```js
      if (!reduceMotion() && !trip) {
        boat.position.y = boatY + Math.sin(time * 1.6) * 0.02;
        boat.rotation.z = Math.sin(time * 1.3) * 0.04;     // a gentle roll at the dock
      } else if (trip) boat.rotation.z = 0;
```

- [ ] **Step 7: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/island/wind.js src/island/water.js src/island/diorama.js src/island/night.js src/island/weather.js src/scenes/island.js tests/unit/wind.test.js tests/unit/water.test.js tests/unit/night.test.js tests/unit/weather.test.js
git commit -m "Add wind, river flow, drifting clouds, a rocking boat and a flickering lantern"
```

---

### Task 7: Ola comes alive

**Files:**
- Create: `src/actors/ola-motion.js`
- Modify: `src/actors/ola.js`, `src/scenes/island.js`, `src/scenes/earth.js`
- Test: `tests/unit/ola-motion.test.js` (new)

- [ ] **Step 1: Write the failing test**

Create `tests/unit/ola-motion.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { createOla } from '../../src/actors/ola.js';
import { createOlaMotion } from '../../src/actors/ola-motion.js';
import { seeded } from '../../src/core/random.js';

const setup = (pose) => {
  const ola = createOla({ pose });
  return { ola, motion: createOlaMotion(ola, { rand: seeded(1) }), rig: ola.getObjectByName('OlaRig') };
};

describe('createOlaMotion', () => {
  it('has a rig, two named wings and two eyes to move', () => {
    const { ola } = setup('idle');
    expect(ola.children).toEqual([ola.getObjectByName('OlaRig')]);
    expect(ola.getObjectByName('WingL')).toBeTruthy();
    expect(ola.getObjectByName('WingR')).toBeTruthy();
    const eyes = [];
    ola.traverse((o) => o.name === 'Eye' && eyes.push(o));
    expect(eyes).toHaveLength(2);
  });

  it('breathes', () => {
    const { motion, rig } = setup('idle');
    const seen = new Set();
    for (let i = 0; i < 20; i++) {
      motion.update(0.1);
      seen.add(rig.scale.y.toFixed(4));
      expect(Math.abs(rig.scale.y - 1)).toBeLessThan(0.05);
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('blinks briefly every few seconds', () => {
    const { ola, motion } = setup('idle');
    const eye = ola.getObjectByName('Eye');
    const open = eye.scale.y;
    let closed = 0;
    for (let i = 0; i < 300; i++) {          // 6 s
      motion.update(0.02);
      if (eye.scale.y < open / 2) closed++;
    }
    expect(closed).toBeGreaterThan(0);
    expect(closed).toBeLessThan(40);
  });

  it('keeps the eyes shut while resting', () => {
    const { ola, motion } = setup('rest');
    const eye = ola.getObjectByName('Eye');
    const shut = eye.scale.y;
    for (let i = 0; i < 300; i++) motion.update(0.02);
    expect(eye.scale.y).toBe(shut);
  });

  it('flaps both wings, mirrored, when flying', () => {
    const { ola, motion } = setup('fly');
    const right = ola.getObjectByName('WingR');
    const left = ola.getObjectByName('WingL');
    const base = right.rotation.z;
    motion.update(0.05);
    expect(right.rotation.z).not.toBeCloseTo(base, 3);
    expect(left.rotation.z + base).toBeCloseTo(-(right.rotation.z - base));
  });

  it('waves the raised wing', () => {
    const { ola, motion } = setup('wave');
    const right = ola.getObjectByName('WingR');
    const base = right.rotation.z;
    motion.update(0.2);
    expect(right.rotation.z).not.toBeCloseTo(base, 3);
  });

  it('squashes on landing, then settles', () => {
    const { motion, rig } = setup('rest');
    motion.squash();
    motion.update(0.09);
    expect(rig.scale.y).toBeLessThan(0.97);
    motion.update(0.5);
    expect(Math.abs(rig.scale.y - 1)).toBeLessThan(0.04);
  });
});
```

Run: `npx vitest run tests/unit/ola-motion.test.js`
Expected: FAIL (module missing).

- [ ] **Step 2: Name Ola's moving bits and add a rig**

In `src/actors/ola.js`:
- in `placeWing`, after `const w = group(...)`: `w.name = side > 0 ? 'WingR' : 'WingL';`
- in `buildOla`'s `EYES.forEach`, after creating `eye`: `eye.name = 'Eye';`
- `createOla` becomes:

```js
/** Build Ola in one of the approved poses. Everything sits in an inner `OlaRig` group, so motion can squash it from the feet. */
export function createOla({ pose = 'idle' } = {}) {
  if (!OLA_POSES.includes(pose)) {
    throw new Error(`Unknown Ola pose "${pose}". Use one of: ${OLA_POSES.join(', ')}`);
  }
  const rig = buildOla({ pose });
  rig.name = 'OlaRig';
  const ola = new THREE.Group();
  ola.add(rig);
  ola.name = 'Ola';
  ola.userData.pose = pose;
  return ola;
}
```

- [ ] **Step 3: Write `src/actors/ola-motion.js`**

```js
// Ola's little life (Part 3c): breathing, blinking, waving or flapping, and a squash-and-stretch
// bounce when Ola lands. Works on any Ola from createOla (it finds OlaRig, WingL, WingR and Eye).

const SQUASH_SECONDS = 0.35;

/**
 * update(dt) every frame; squash() starts a landing bounce.
 * @param rand random 0..1, so several Olas do not blink together
 */
export function createOlaMotion(ola, { rand = Math.random } = {}) {
  const rig = ola.getObjectByName('OlaRig');
  const pose = ola.userData.pose;
  const eyes = [];
  ola.traverse((o) => { if (o.name === 'Eye') eyes.push({ mesh: o, open: o.scale.y }); });
  const [left, right] = ['WingL', 'WingR'].map((name) => {
    const wing = ola.getObjectByName(name);
    return { wing, z: wing.rotation.z };
  });
  let time = rand() * 10;
  let nextBlink = 1 + rand() * 3;
  let blinkLeft = 0;
  let squashLeft = 0;

  return {
    squash() {
      squashLeft = SQUASH_SECONDS;
    },
    update(dt) {
      time += dt;

      // breathing: slow and deep at rest, small and quicker when awake
      const breath = pose === 'rest' ? Math.sin(time * 1.2) * 0.035 : Math.sin(time * 2.2) * 0.02;
      let sy = 1 + breath;
      let sxz = 1 - breath / 2;
      if (squashLeft > 0) {
        squashLeft = Math.max(0, squashLeft - dt);
        const k = 1 - squashLeft / SQUASH_SECONDS;                     // 0 → 1
        const bounce = Math.sin(k * Math.PI * 2) * (1 - k) * 0.18;     // squash, stretch, settle
        sy -= bounce;
        sxz += bounce / 2;
      }
      rig.scale.set(sxz, sy, sxz);

      // blinking (resting eyes are already closed)
      if (pose !== 'rest') {
        nextBlink -= dt;
        if (nextBlink <= 0) {
          blinkLeft = 0.14;
          nextBlink = 2.5 + rand() * 3;
        }
        const shut = blinkLeft > 0;
        blinkLeft = Math.max(0, blinkLeft - dt);
        for (const eye of eyes) eye.mesh.scale.y = shut ? eye.open * 0.12 : eye.open;
      }

      // wings: flap in flight, a little wave with the raised wing
      if (pose === 'fly') {
        const flap = Math.sin(time * 10) * 0.45;
        left.wing.rotation.z = left.z - flap;
        right.wing.rotation.z = right.z + flap;
      } else if (pose === 'wave') {
        right.wing.rotation.z = right.z + Math.sin(time * 5) * 0.22;
      }
    },
  };
}
```

Run: `npx vitest run tests/unit/ola-motion.test.js`
Expected: PASS (7 tests). Then run `npm test`: the actor tests must still pass.

- [ ] **Step 4: Ola moves on the island**

In `src/scenes/island.js`:
- import: `import { createOlaMotion } from '../actors/ola-motion.js';`
- after the `for (const actor of [boat, guide, flyer, resting]) { … }` loop: 

```js
  const olaMotions = [guide, flyer, resting].map((ola, i) => createOlaMotion(ola, { rand: seeded(21 + i) }));
  const bounce = () => { if (!reduceMotion()) for (const m of olaMotions) m.squash(); };
```

- in `update(dt)`'s `if (!reduceMotion()) {` block: `for (const m of olaMotions) m.update(dt);`
- in `travelTo`'s `onUpdate`, after `placeOla();`: `bounce();   // a little squash as Ola lands`
- in `applySky`, record `const wasNight = sky.time === 'night';` as its first line, and change its last line to:

```js
    if (!trip) {
      showStanding((guide.visible ? guide : resting).position.clone());
      if (!instant && wasNight !== (sky.time === 'night')) bounce();   // wakes up or settles down with a bounce
    }
```

- [ ] **Step 5: Ola moves on the Earth home too**

In `src/scenes/earth.js`:
- import: `import { createOlaMotion } from '../actors/ola-motion.js';`
- after `guide` and `flyer` are created: `const olaMotions = [guide, flyer].map((ola, i) => createOlaMotion(ola, { rand: seeded(31 + i) }));`
- in `update(dt)`, after `guide.position.y = …;` (that is, past the reduced-motion return): `for (const m of olaMotions) m.update(dt);`

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add src/actors/ola.js src/actors/ola-motion.js src/scenes/island.js src/scenes/earth.js tests/unit/ola-motion.test.js
git commit -m "Ola breathes, blinks, waves, flaps and bounces on landing"
```

---

### Task 8: Docs and full check

**Files:**
- Modify: `README.md`, `docs/superpowers/specs/2026-12-28-curiola-v1-design.md`

- [ ] **Step 1: README**

In `README.md`, after the paragraph about quests and feathers, add:

```markdown
Island motion: a thing model's moving pieces are `part`s in `src/island/models.js` (`motion` names a loop in `src/island/idle.js`); decor foliage sways via `sway()` in `src/island/wind.js`; Ola's idle motion is `src/actors/ola-motion.js`. Sky changes ease over 1.5 s (`src/island/sky-blend.js`). With `prefers-reduced-motion`, nothing idles and sky changes are instant.
```

- [ ] **Step 2: Spec**

In `docs/superpowers/specs/2026-12-28-curiola-v1-design.md` §7 (Nature island), after the **Time of day** bullet, add:

```markdown
- **Living island (Part 3c):** every thing has a small idle motion (smoke, a circling bird, a shimmer, swaying, a butterfly, a flowing river, a bobbing whale), decor sways in the wind, Ola breathes, blinks and bounces on landing, and weather or time changes ease over 1.5 s. All of it stops with reduced motion.
```

- [ ] **Step 3: Full check**

Run: `npm test && npm run test:e2e && npm run build && npm run check:budget`
Expected: all unit and browser tests pass; first-load JS stays ≤ 300 KB gzipped (three.js is still only in the lazy chunks).

- [ ] **Step 4: Commit**

```bash
git add README.md docs/superpowers/specs/2026-12-28-curiola-v1-design.md
git commit -m "Document the living island"
```

---

## Self-review

- **Coverage:** idle motion for all ten things (Tasks 4–5; River's motion is the flow in Task 6), Ola idle and squash (Task 7), smooth sky changes for lights, looks, weather, feathers (Task 2) and background, stars, header (Task 3), decor and island life (Task 6), reduced motion everywhere (Tasks 2, 3, 5, 6, 7 each test or guard it).
- **Names used across tasks:** `createSkyBlend` / `blend.step` / `blend.blending` / `blend.state` (Tasks 1–2); `amount()` (Tasks 1–2); `setAmount` on night, rain and snow (Task 2); `part` / `userData.motion` / `pulse` / `shimmer` (Tasks 4–5); `createIdle(roots).update(time)` (Task 5); `wind`, `sway()`, `createRiverFlow().update(time)`, `lantern.update(time)` (Task 6); `OlaRig`, `WingL`, `WingR`, `Eye`, `createOlaMotion().update(dt)/squash()` (Task 7).
- **Known risks:** the `::before` stars layer depends on stacking (Task 3 Step 4 checks it with a screenshot); the bird and butterfly can nudge layout rules (Task 4 Step 4 says how to fix it).
