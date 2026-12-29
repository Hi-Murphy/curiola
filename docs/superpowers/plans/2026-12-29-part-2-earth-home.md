# Part 2: Earth Home Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder on `/` with the real Earth home: a spinnable globe whose continents come from content data, locked places under clouds, the Moon and a space station, labels you can tap or Tab to, Ola's greeting, the Explorer passport, the altitude bar, and the dive trip that flies down into a section and unrolls the land (with Back playing it in reverse).

**Architecture:** Section JSON gains `realm`, `order` and `landmarks`, so the globe is built from data. The Earth scene (`src/scenes/earth.js`) composes small modules under `src/earth/` (geometry math, globe meshes, landmarks, clouds, space objects, turntable controls). A new **director** (`src/app/director.js`) owns the 3D stage and decides how each page change looks: the **dive** (Earth → section), the **rise** (section → Earth), or a short **fade** for everything else. The router hands it `{ from, to }` and a `swap()` callback. HTML overlays (labels, bubble, altitude bar) sit in `#overlay` above the canvas and are positioned each frame from anchors the scene exposes. Progress (passport stamps, greeting flags) lives in `localStorage`.

**Tech Stack:** Same as Part 1: Node 24, Vite 8, three 0.188 (+ `three/addons` BufferGeometryUtils), Ajv 8, Vitest 5 (+ jsdom 31), Playwright 1.66.

**Spec:** `docs/superpowers/specs/2026-12-28-curiola-v1-design.md` (sections 5, 6, 10, 11, 12, 14, 15).

**Branch:** `task/earth-home` from `main` (already created):

```bash
git checkout main && git pull && git checkout -b task/earth-home
```

**What Part 2 does not do (later parts):** the real Nature island (Part 3; the dive lands on the Part 1 preview island until then, behind a short cloud cover), the section-level greeting and quests (Part 3), stickers and feathers (Parts 3–4), search (Part 4/5), balloon and rocket trips (Part 5).

**Refinements to the spec made here (tell Murphy at the end):**
- Sections get `order` (list and passport order), `realm` (`earth` or `space`) and `landmarks` (which models stand on the continent from orbit). Space places (`moon`, `station`) are sections with `realm: "space"` and a `body` instead of `globe`.
- New "soon" places from the approved Earth prototype: City, At home, Moon, Space station. The prototype's "Ocean" continent is dropped because Ocean is already one of the 10 Nature things.
- The globe has no shadows (the unroll morphs vertices in the shader, and shadow maps would not follow). Light and the day/night side do the shaping.
- The passport is a header pill that opens a small card on every page (the prototype showed it open on Earth only).
- Until Part 3 makes the island framing match the end of the dive, the cut to the section scene hides behind a soft cloud cover (≈250 ms). Reduced motion uses the same cover as its 300 ms crossfade.
- Part 1 follow-ups fixed here: no layout jump on first load, the WebGL probe context is released, dead code in `ola.js` removed, Back keeps the scroll position, and the quiz "Show the answer" target is 44 px. The leaf-boat hull stays unsoftened on purpose (that is the approved look).

---

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/pages/layout.js` | modify | `.world` wrapper with `#stage` + `#overlay`, passport pill + card, inline `webgl` class |
| `src/core/webgl.js` | modify | release the probe context |
| `src/actors/ola.js` | modify | remove dead code |
| `src/styles/tokens.css`, `src/styles/base.css` | modify | space colours; Earth full-screen layout, overlay, tags, bubble, altitude bar, passport, cover |
| `src/content/schemas/section.schema.json` | modify | `order`, `realm`, `landmarks`, `body` |
| `src/content/load.js` | modify | landmark and space-body checks |
| `src/content/order.js` | create | `sectionsInOrder()` (shared by build and browser) |
| `src/content/client.js` | create | sections JSON bundled for the browser |
| `src/earth/landmark-kinds.js` | create | list of landmark names (no three import; used by `load.js`) |
| `content/sections/*.json` | modify/create | new fields; City, At home, Moon, Space station |
| `src/pages/views/earth.js`, `list.js`, `src/pages/routes.js` | modify | order, realms, Earth fallback picture |
| `src/state/progress.js` | create | localStorage progress store |
| `src/core/trip.js` | create | trip timer, easing, skip, safety timeout |
| `src/core/random.js` | create | seeded random |
| `src/earth/geo.js` | create | lat/lon, land weight, place lookup, flatten math, face rotation |
| `src/earth/places.js` | create | sections → places with 3D centres |
| `src/earth/flatten.js` | create | GLSL unroll chunk for materials |
| `src/earth/globe.js` | create | ground, water, atmosphere, night lights |
| `src/earth/landmarks.js` | create | landmark models + placement on continents |
| `src/earth/clouds.js` | create | drifting clouds, lock clouds, fog clouds |
| `src/earth/space.js` | create | stars, Moon, space station |
| `src/earth/controls.js` | create | turntable drag, inertia, idle spin, tap, wheel/pinch |
| `src/transitions/dive.js` | create | dive / rise / intro camera and globe keyframes |
| `src/scenes/earth.js` | create | the Earth scene |
| `src/scenes/index.js` | modify | Earth level → Earth scene |
| `src/core/renderer.js` | modify | `attach()` hook for scenes, `onFrame()` |
| `src/ui/project.js` | create | anchors → screen positions |
| `src/ui/labels.js` | create | DOM labels + de-overlap |
| `src/ui/bubble.js` | create | Ola's speech bubble (aria-live) |
| `src/ui/altitude-bar.js` | create | Space / Earth / Sky / Land |
| `src/ui/passport.js` | create | passport pill + card |
| `src/router.js` | modify | `transition(swap, { from, to })`, no scroll on Back |
| `src/app/director.js` | create | stage owner: show, dive, rise, fade, intro, skip |
| `src/app/greeting.js` | create | first visit vs return text |
| `src/main.js` | modify | wire everything |
| `tests/unit/*.test.js` | create/modify | unit tests per module |
| `tests/e2e/earth.spec.js` | create | Earth, dive, Back, reduced motion, passport, greeting |

---
## Task 1: Part 1 follow-ups and the world shell

Fixes the small Part 1 leftovers and adds the HTML shell Part 2 builds on: a `.world` box that holds the canvas (`#stage`) and an HTML overlay (`#overlay`), plus the passport pill and card.

**Files:**
- Modify: `src/core/webgl.js`, `src/actors/ola.js`, `src/pages/layout.js`, `src/styles/base.css`, `src/main.js`
- Test: `tests/unit/webgl.test.js`, `tests/unit/render.test.js`

- [ ] **Step 1: Write the failing tests**

Add to `tests/unit/webgl.test.js` (also change the first import line to `import { describe, it, expect, vi } from 'vitest';`):

```js
  it('releases the probe context so it does not count against the browser limit', () => {
    const loseContext = vi.fn();
    const gl = { getExtension: (name) => (name === 'WEBGL_lose_context' ? { loseContext } : null) };
    expect(hasWebGL(docWith((kind) => (kind === 'webgl2' ? gl : null)))).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
  });
```

Add to `tests/unit/render.test.js` inside `describe('renderPage', …)`:

```js
  it('wraps the stage and the overlay in .world and adds the passport', () => {
    const html = render(route('earth'));
    expect(html).toContain('<div class="world">\n  <div id="stage" aria-hidden="true"></div>\n  <div id="overlay"></div>\n</div>');
    expect(html).toContain('class="pill passport-btn" aria-expanded="false" aria-controls="passport" hidden>');
    expect(html).toContain('<section id="passport" class="passport" aria-label="Explorer passport" hidden></section>');
  });

  it('marks the page as WebGL-capable before the stylesheet loads, so the layout does not jump', () => {
    const html = render(route('thing'));
    const script = html.indexOf("<script>document.documentElement.classList.add('webgl')</script>");
    expect(script).toBeGreaterThan(-1);
    expect(script).toBeLessThan(html.indexOf('<link rel="stylesheet"'));
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/webgl.test.js tests/unit/render.test.js`
Expected: FAIL — `loseContext` not called; `.world` and the inline script are missing.

- [ ] **Step 3: Release the probe context**

Replace `src/core/webgl.js` with:

```js
/** True when the browser can create a WebGL context. The probe context is released right away. */
export function hasWebGL(doc = document) {
  try {
    const canvas = doc.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    gl?.getExtension?.('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}
```

- [ ] **Step 4: Remove dead code from `src/actors/ola.js`**

Delete the unused `beakMaterial()` function:

```js
function beakMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  return m;
}
```

and the unused line at the top of `buildOla`:

```js
  const pose3 = pose; // wings: left/right poses
```

- [ ] **Step 5: Update the layout shell**

In `src/pages/layout.js`, add the inline class script right after the favicon line (before the stylesheets):

```js
<link rel="icon" href="${esc(base)}favicon.svg" type="image/svg+xml">
<script>document.documentElement.classList.add('webgl')</script>
```

and replace everything from `<header class="bar">` to the end of `</main>` with:

```js
<header class="bar">
  <a class="logo" href="${esc(base)}"><span class="logo-mark" aria-hidden="true">C</span>Curiola</a>
  <nav class="crumbs" aria-label="Breadcrumb">${crumbs}</nav>
  <div class="bar-actions">${actions}</div>
  <button type="button" class="pill passport-btn" aria-expanded="false" aria-controls="passport" hidden><span aria-hidden="true">🛂</span> Passport</button>
</header>
<section id="passport" class="passport" aria-label="Explorer passport" hidden></section>
<div class="world">
  <div id="stage" aria-hidden="true"></div>
  <div id="overlay"></div>
</div>
<main id="panel" tabindex="-1">${body}</main>
```

The inline script is optimistic: `main.js` swaps `webgl` for `no-webgl` when the probe fails, and without JavaScript the class is never added, so the world stays hidden.

- [ ] **Step 6: Point the layout CSS at `.world`**

In `src/styles/base.css`, replace the whole `/* 3D stage + fallback */` block with:

```css
/* 3D world: the canvas (#stage) with an HTML overlay on top */
.world { position: relative; overflow: hidden; background: linear-gradient(var(--sky-top), var(--sky-bottom)); }
#stage { position: absolute; inset: 0; }
#stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
#overlay { position: absolute; inset: 0; pointer-events: none; }
html:not(.webgl) .world { display: none; }
.webgl .fallback { display: none; }
body[data-level="earth"] .world, body[data-level="section"] .world { height: 56vh; min-height: 320px; }
body[data-level="thing"] .world { height: 50vh; min-height: 300px; }
body[data-level="list"] .world, body[data-level="not-found"] .world { display: none; }
```

In the `@media (min-width: 900px)` block, change the two thing-page rules that target `#stage` to target `.world`:

```css
  .webgl body[data-level="thing"] .world { height: auto; min-height: 0; margin: 24px 0 24px 32px; border-radius: var(--radius-lg); }
```

(The grid rule on `body` and the `.bar` and `#panel` rules stay as they are.)

Below the `.quiz-options li` rule, add a 44 px target for the answer toggle:

```css
.quiz details > summary { display: flex; align-items: center; min-height: 44px; font-weight: 700; cursor: pointer; }
```

- [ ] **Step 7: Let `main.js` correct the optimistic class**

In `src/main.js`, replace the final `else` branch of the WebGL check:

```js
  } else {
    root.classList.add('no-webgl');
  }
```

with:

```js
  } else {
    root.classList.remove('webgl');
    root.classList.add('no-webgl');
  }
```

(`fallBack()` already uses `classList.replace('webgl', 'no-webgl')`.)

- [ ] **Step 8: Run all unit tests**

Run: `npm test`
Expected: PASS (all tests, including the three new ones).

- [ ] **Step 9: Check the pages in a browser**

Run: `npm run test:e2e`
Expected: PASS (10 tests). The smoke tests still find `#stage canvas` and the `?nowebgl` picture.

- [ ] **Step 10: Commit**

```bash
git add src/core/webgl.js src/actors/ola.js src/pages/layout.js src/styles/base.css src/main.js tests/unit/webgl.test.js tests/unit/render.test.js
git commit -m "$(cat <<'EOF'
Add the world shell and fix Part 1 follow-ups

- .world wraps the canvas and a new HTML overlay; passport pill + card
- Inline webgl class so the stage does not pop in after load
- Release the WebGL probe context; remove dead code in ola.js
- 44 px target for the quiz answer toggle

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Places on Earth and in space (content)

Sections become the data for the globe: `order`, `realm`, `landmarks` for Earth places, `body` for space places. Adds City, At home, Moon and Space station as "soon" places.

**Files:**
- Create: `src/earth/landmark-kinds.js`, `src/content/order.js`, `src/content/client.js`, `content/sections/city.json`, `content/sections/home.json`, `content/sections/moon.json`, `content/sections/station.json`
- Modify: `src/content/schemas/section.schema.json`, `src/content/load.js`, `content/sections/nature.json`, `content/sections/animals.json`, `src/pages/routes.js`, `src/pages/views/earth.js`, `src/pages/views/list.js`
- Test: `tests/unit/content.test.js`, `tests/unit/render.test.js`, `tests/unit/order.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/content.test.js`, add a fixture next to `nature`:

```js
const moon = () => read('sections/moon.json');
```

change the expectation in `'loads the real content'` to:

```js
    expect(Object.keys(content.sections)).toEqual(['animals', 'city', 'home', 'moon', 'nature', 'station']);
```

and add these tests inside `describe('loadContent', …)`:

```js
  it('accepts a space place', () => {
    write({ sections: [nature(), moon()] });
    expect(loadContent(dir).sections.moon.body).toBe('moon');
  });

  it('requires a globe position and landmarks for places on Earth', () => {
    const s = nature();
    delete s.globe;
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: \/ must have required property 'globe'/);
  });

  it('rejects a globe position on a space place', () => {
    write({ sections: [nature(), { ...moon(), globe: nature().globe }] });
    expect(() => loadContent(dir)).toThrow(/sections\/moon\.json: \/globe boolean schema is false/);
  });

  it('rejects unknown landmarks', () => {
    write({ sections: [{ ...nature(), landmarks: ['volcano', 'castle'] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: unknown landmark "castle"/);
  });

  it('rejects two places on the same space body', () => {
    write({ sections: [nature(), moon(), { ...moon(), id: 'moonbase', name: 'Moon base' }] });
    expect(() => loadContent(dir)).toThrow(/sections\/moonbase\.json: body "moon" is already used by "moon"/);
  });
```

Create `tests/unit/order.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { sectionsInOrder } from '../../src/content/order.js';
import { SECTIONS } from '../../src/content/client.js';

describe('sectionsInOrder', () => {
  it('sorts by order, then id', () => {
    const sections = { b: { id: 'b', order: 2 }, a: { id: 'a', order: 2 }, c: { id: 'c', order: 1 } };
    expect(sectionsInOrder(sections).map((s) => s.id)).toEqual(['c', 'a', 'b']);
  });
});

describe('SECTIONS (browser copy of the content)', () => {
  it('has every section keyed by id', () => {
    expect(sectionsInOrder(SECTIONS).map((s) => s.id)).toEqual(['nature', 'animals', 'city', 'home', 'moon', 'station']);
    expect(SECTIONS.nature.globe.lat).toBe(28);
  });
});
```

In `tests/unit/render.test.js`, replace the `'renders Earth with open sections as links and soon sections as text'` test with:

```js
  it('renders Earth with places on Earth and in space, in order', () => {
    const html = render(route('earth'));
    expect(html).toContain('<h1>Explore the world with Ola</h1>');
    expect(html).toContain('href="/curiola/nature/"');
    expect(html).toContain('Animals<small>soon</small>');
    expect(html).not.toContain('href="/curiola/animals/"');
    expect(html.indexOf('Nature')).toBeLessThan(html.indexOf('Animals'));
    expect(html).toContain('<h2 class="places-title">In space</h2>');
    expect(html).toContain('Moon<small>soon</small>');
    expect(html).toContain('role="img" aria-label="Earth"');
    expect(html).toContain('<span aria-current="page"><span aria-hidden="true">🌍</span> Earth</span>');
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/order.test.js tests/unit/render.test.js`
Expected: FAIL — `moon.json` and `src/content/order.js` do not exist.

- [ ] **Step 3: Add the landmark list**

Create `src/earth/landmark-kinds.js`:

```js
// Landmark models that can stand on a continent (built in src/earth/landmarks.js).
// Kept free of three.js so the Node content loader can import it.
export const LANDMARK_KINDS = Object.freeze(['volcano', 'mountain', 'rainbow', 'tree', 'acacia', 'giraffe', 'tower', 'house']);

// Small models scattered around a continent's landmarks to fill the land.
export const FILLER_KINDS = Object.freeze(['tree', 'acacia', 'tower', 'house']);
```

- [ ] **Step 4: Extend the section schema**

Replace `src/content/schemas/section.schema.json` with:

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["id", "name", "emoji", "status", "intro", "order", "realm", "things"],
  "properties": {
    "id": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" },
    "name": { "type": "string", "minLength": 1 },
    "emoji": { "type": "string", "minLength": 1 },
    "status": { "enum": ["open", "soon"] },
    "intro": { "type": "string", "minLength": 1, "maxLength": 160 },
    "order": { "type": "integer", "minimum": 0 },
    "realm": { "enum": ["earth", "space"] },
    "globe": {
      "type": "object",
      "additionalProperties": false,
      "required": ["lat", "lon", "radius", "color"],
      "properties": {
        "lat": { "type": "number", "minimum": -90, "maximum": 90 },
        "lon": { "type": "number", "minimum": -180, "maximum": 180 },
        "radius": { "type": "number", "exclusiveMinimum": 0, "maximum": 1 },
        "color": { "type": "string", "pattern": "^#[0-9a-f]{6}$" }
      }
    },
    "landmarks": {
      "type": "array",
      "minItems": 1,
      "maxItems": 6,
      "items": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" }
    },
    "body": { "enum": ["moon", "station"] },
    "things": {
      "type": "array",
      "uniqueItems": true,
      "items": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" }
    }
  },
  "if": { "properties": { "realm": { "const": "earth" } } },
  "then": { "type": "object", "required": ["globe", "landmarks"], "properties": { "body": false } },
  "else": { "type": "object", "required": ["body"], "properties": { "globe": false, "landmarks": false } }
}
```

- [ ] **Step 5: Check landmarks and space bodies in the loader**

In `src/content/load.js`, add the import under the Ajv import:

```js
import { LANDMARK_KINDS } from '../earth/landmark-kinds.js';
```

and replace the first loop in `loadContent` (`for (const s of Object.values(sections)) { … }`) with:

```js
  const bodies = new Map();
  for (const s of Object.values(sections)) {
    const file = `sections/${s.id}.json`;
    if (RESERVED_IDS.includes(s.id)) errors.push(`${file}: id "${s.id}" is reserved`);
    if (s.status === 'open' && s.things.length === 0) errors.push(`${file}: open section "${s.id}" has no things`);
    for (const kind of s.landmarks ?? []) {
      if (!LANDMARK_KINDS.includes(kind)) errors.push(`${file}: unknown landmark "${kind}" (${LANDMARK_KINDS.join(', ')})`);
    }
    if (s.body) {
      if (bodies.has(s.body)) errors.push(`${file}: body "${s.body}" is already used by "${bodies.get(s.body)}"`);
      else bodies.set(s.body, s.id);
    }
    for (const slug of s.things) {
      const t = things[slug];
      if (!t) errors.push(`${file}: lists unknown thing "${slug}"`);
      else if (t.section !== s.id) errors.push(`${file}: lists "${slug}", but that thing belongs to "${t.section}"`);
    }
  }
```

- [ ] **Step 6: Update and add the section files**

Replace `content/sections/nature.json`:

```json
{
  "id": "nature",
  "name": "Nature",
  "emoji": "🌿",
  "status": "open",
  "intro": "Volcanoes, rainbows, crystals and more. Hop in Ola’s leaf boat and explore!",
  "order": 1,
  "realm": "earth",
  "globe": { "lat": 28, "lon": -28, "radius": 0.46, "color": "#9fd486" },
  "landmarks": ["volcano", "mountain", "rainbow", "tree"],
  "things": ["volcano"]
}
```

Replace `content/sections/animals.json`:

```json
{
  "id": "animals",
  "name": "Animals",
  "emoji": "🐾",
  "status": "soon",
  "intro": "Giraffes, whales and more are on their way.",
  "order": 2,
  "realm": "earth",
  "globe": { "lat": -14, "lon": 30, "radius": 0.44, "color": "#e3cf8c" },
  "landmarks": ["giraffe", "acacia"],
  "things": []
}
```

Create `content/sections/city.json`:

```json
{
  "id": "city",
  "name": "City",
  "emoji": "🏙️",
  "status": "soon",
  "intro": "Bridges, trains and tall towers are on their way.",
  "order": 3,
  "realm": "earth",
  "globe": { "lat": 38, "lon": 58, "radius": 0.3, "color": "#c3c9dc" },
  "landmarks": ["tower"],
  "things": []
}
```

Create `content/sections/home.json`:

```json
{
  "id": "home",
  "name": "At home",
  "emoji": "🏡",
  "status": "soon",
  "intro": "Kitchens, gardens and how things work at home are on their way.",
  "order": 4,
  "realm": "earth",
  "globe": { "lat": -36, "lon": -36, "radius": 0.27, "color": "#f2cfa6" },
  "landmarks": ["house"],
  "things": []
}
```

Create `content/sections/moon.json`:

```json
{
  "id": "moon",
  "name": "Moon",
  "emoji": "🌙",
  "status": "soon",
  "intro": "Rockets, craters and moon dust are on their way.",
  "order": 5,
  "realm": "space",
  "body": "moon",
  "things": []
}
```

Create `content/sections/station.json`:

```json
{
  "id": "station",
  "name": "Space station",
  "emoji": "🛰️",
  "status": "soon",
  "intro": "Life in orbit, high above the clouds, is on its way.",
  "order": 6,
  "realm": "space",
  "body": "station",
  "things": []
}
```

- [ ] **Step 7: Add the shared ordering and the browser copy of the sections**

Create `src/content/order.js`:

```js
/** Sections sorted for display: by `order`, then by id. Works on plain JSON objects. */
export const sectionsInOrder = (sections) =>
  Object.values(sections).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
```

Create `src/content/client.js`:

```js
// Section JSON bundled for the browser (validated at build time by src/content/load.js).
const files = import.meta.glob('../../content/sections/*.json', { eager: true, import: 'default' });

/** Every section, keyed by id. */
export const SECTIONS = Object.freeze(Object.fromEntries(Object.values(files).map((s) => [s.id, s])));
```

- [ ] **Step 8: Use the order in routes and views**

In `src/pages/routes.js`, add `import { sectionsInOrder } from '../content/order.js';` at the top and change the section loop to:

```js
  for (const s of sectionsInOrder(content.sections)) {
```

In `src/pages/views/list.js`, add `import { sectionsInOrder } from '../../content/order.js';` and change `Object.values(content.sections)` to `sectionsInOrder(content.sections)`.

Replace `src/pages/views/earth.js` with:

```js
import { esc, crumbTrail } from '../html.js';
import { sectionsInOrder } from '../../content/order.js';

function placeItem(s, base) {
  const label = `<span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}`;
  if (s.status !== 'open') return `<li><span class="place soon">${label}<small>soon</small></span></li>`;
  const count = `${s.things.length} ${s.things.length === 1 ? 'thing' : 'things'}`;
  return `<li><a class="place" href="${esc(base)}${esc(s.id)}/">${label}<small>${count}</small></a></li>`;
}

export function earthView(route, content, base) {
  const places = (realm) =>
    sectionsInOrder(content.sections)
      .filter((s) => s.realm === realm)
      .map((s) => placeItem(s, base))
      .join('');
  return {
    title: 'Curiola · An adventurer’s encyclopedia',
    description:
      'Spin the Earth, fly down with Ola the owl and explore volcanoes, rainbows and more. A 3D encyclopedia for kids.',
    crumbs: crumbTrail([{ icon: '🌍', label: 'Earth' }]),
    body: `<figure class="fallback"><span class="fallback-art" role="img" aria-label="Earth">🌍</span></figure>
<h1>Explore the world with Ola</h1>
<p class="lead">Pick a place on Earth and we’ll fly there!</p>
<h2 class="places-title">On Earth</h2>
<ul class="places">${places('earth')}</ul>
<h2 class="places-title">In space</h2>
<ul class="places">${places('space')}</ul>`,
  };
}
```

Add to `src/styles/base.css` after the `.place.soon` rule:

```css
.places-title { font-size: 15px; text-transform: uppercase; letter-spacing: 0.5px; color: var(--ink2); margin: 14px 0 6px; }
```

- [ ] **Step 9: Run all unit tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 10: Commit**

```bash
git add content src/content src/earth/landmark-kinds.js src/pages src/styles/base.css tests/unit/content.test.js tests/unit/order.test.js tests/unit/render.test.js
git commit -m "$(cat <<'EOF'
Describe places on Earth and in space in section data

- order, realm, landmarks and space bodies, checked at build time
- City, At home, Moon and Space station as soon places
- Earth page lists places by realm, in order, with a fallback picture

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Progress store

Passport stamps and "seen" flags (for the greeting) stored in `localStorage`, with an in-memory fallback.

**Files:**
- Create: `src/state/progress.js`
- Test: `tests/unit/progress.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/progress.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createProgress, PROGRESS_KEY } from '../../src/state/progress.js';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => (key in data ? data[key] : null),
    setItem: (key, value) => { data[key] = String(value); },
    removeItem: (key) => { delete data[key]; },
  };
}

describe('createProgress', () => {
  it('starts empty', () => {
    expect(createProgress({ storage: fakeStorage() }).get()).toEqual({ v: 1, stamps: [], seen: [], last: null });
  });

  it('stamps a place once and saves it', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.stamp('nature')).toBe(true);
    expect(progress.stamp('nature')).toBe(false);
    expect(progress.hasStamp('nature')).toBe(true);
    expect(JSON.parse(storage.data[PROGRESS_KEY]).stamps).toEqual(['nature']);
  });

  it('reads what an earlier visit saved', () => {
    const storage = fakeStorage();
    createProgress({ storage }).stamp('nature');
    expect(createProgress({ storage }).hasStamp('nature')).toBe(true);
  });

  it('firstTime() is true once per key', () => {
    const progress = createProgress({ storage: fakeStorage() });
    expect(progress.firstTime('greet:earth')).toBe(true);
    expect(progress.firstTime('greet:earth')).toBe(false);
  });

  it('remembers the last place', () => {
    const progress = createProgress({ storage: fakeStorage() });
    progress.setLast('nature');
    expect(progress.get().last).toBe('nature');
  });

  it('ignores broken or old saved data', () => {
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: '{ nope' }) }).get().stamps).toEqual([]);
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: '{"v":0,"stamps":["x"]}' }) }).get().stamps).toEqual([]);
  });

  it('keeps working in memory when storage is missing or throws', () => {
    const memory = createProgress({ storage: null });
    expect(memory.stamp('nature')).toBe(true);
    expect(memory.hasStamp('nature')).toBe(true);
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); } };
    const progress = createProgress({ storage: broken });
    expect(progress.stamp('nature')).toBe(true);
    expect(progress.hasStamp('nature')).toBe(true);
  });

  it('tells subscribers about changes and returns a copy', () => {
    const progress = createProgress({ storage: fakeStorage() });
    const listener = vi.fn();
    const stop = progress.subscribe(listener);
    progress.stamp('nature');
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ stamps: ['nature'] }));
    stop();
    progress.stamp('animals');
    expect(listener).toHaveBeenCalledTimes(1);
    progress.get().stamps.push('hacked');
    expect(progress.hasStamp('hacked')).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/progress.test.js`
Expected: FAIL — cannot find `src/state/progress.js`.

- [ ] **Step 3: Write the store**

Create `src/state/progress.js`:

```js
// Explorer progress (spec §12), kept in localStorage. No accounts, no server.
export const PROGRESS_KEY = 'curiola:progress';
const VERSION = 1;

const empty = () => ({ v: VERSION, stamps: [], seen: [], last: null });

/** localStorage if it works (it can throw in private modes), else null. */
export function browserStorage(win = globalThis) {
  try {
    const storage = win.localStorage;
    storage.setItem('curiola:probe', '1');
    storage.removeItem('curiola:probe');
    return storage;
  } catch {
    return null;
  }
}

function load(storage) {
  try {
    const data = JSON.parse(storage?.getItem(PROGRESS_KEY) ?? 'null');
    if (data?.v === VERSION) return { ...empty(), ...data };
  } catch {
    // broken data: start fresh
  }
  return empty();
}

/**
 * @param {{ storage?: Storage | null }} [options] storage to use; null keeps progress in memory.
 */
export function createProgress({ storage = browserStorage() } = {}) {
  const state = load(storage);
  const listeners = new Set();
  const snapshot = () => structuredClone(state);

  function save() {
    try {
      storage?.setItem(PROGRESS_KEY, JSON.stringify(state));
    } catch {
      // storage full or blocked: keep going in memory
    }
    for (const listener of listeners) listener(snapshot());
  }

  function addOnce(list, value) {
    if (list.includes(value)) return false;
    list.push(value);
    save();
    return true;
  }

  return {
    get: snapshot,
    /** Add a passport stamp. True when it is new. */
    stamp: (placeId) => addOnce(state.stamps, placeId),
    hasStamp: (placeId) => state.stamps.includes(placeId),
    /** True the first time it is called for `key`, then false forever. */
    firstTime: (key) => addOnce(state.seen, key),
    setLast(place) {
      state.last = place;
      save();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/progress.test.js`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/state/progress.js tests/unit/progress.test.js
git commit -m "$(cat <<'EOF'
Add the progress store for stamps and first-visit flags

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Trip timer and seeded random

Every trip (dive, rise, intro) runs on the same small timer: driven by frame time, capped at 3 seconds, skippable, and guaranteed to finish even if frames stop (hidden tab).

**Files:**
- Create: `src/core/trip.js`, `src/core/random.js`
- Test: `tests/unit/trip.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/trip.test.js`:

```js
import { describe, it, expect, vi, afterEach } from 'vitest';
import { createTrip, easeInOut, easeOut, span, MAX_TRIP_SECONDS } from '../../src/core/trip.js';
import { seeded } from '../../src/core/random.js';

afterEach(() => vi.useRealTimers());

describe('easing', () => {
  it('starts at 0, ends at 1 and is half way in the middle', () => {
    for (const ease of [easeInOut, easeOut]) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
    }
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
  });

  it('span() maps a window of t to 0..1', () => {
    expect(span(0.1, 0.2, 0.6)).toBe(0);
    expect(span(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
    expect(span(0.9, 0.2, 0.6)).toBe(1);
  });
});

describe('createTrip', () => {
  it('reports progress as frames advance and resolves at the end', async () => {
    const seen = [];
    const trip = createTrip({ duration: 2, onUpdate: (t) => seen.push(t) });
    trip.advance(0.5);
    trip.advance(0.5);
    expect(trip.t).toBeCloseTo(0.5);
    trip.advance(1.5);
    await trip.done;
    expect(trip.finished).toBe(true);
    expect(seen).toEqual([0, 0.25, 0.5, 1]);
  });

  it('is never longer than 3 seconds', () => {
    const trip = createTrip({ duration: 10 });
    trip.advance(MAX_TRIP_SECONDS);
    expect(trip.finished).toBe(true);
  });

  it('skip() jumps to the end once', async () => {
    const onUpdate = vi.fn();
    const trip = createTrip({ duration: 2, onUpdate });
    trip.skip();
    trip.skip();
    trip.advance(1);
    await trip.done;
    expect(onUpdate.mock.calls.map(([t]) => t)).toEqual([0, 1]);
  });

  it('finishes on its own when frames stop coming', async () => {
    vi.useFakeTimers();
    const trip = createTrip({ duration: 2 });
    vi.advanceTimersByTime(3600);
    await trip.done;
    expect(trip.finished).toBe(true);
  });
});

describe('seeded', () => {
  it('repeats the same numbers for the same seed, in 0..1', () => {
    const a = seeded(7), b = seeded(7);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    for (const n of first) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
    }
    expect(seeded(8)()).not.toBe(first[0]);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/trip.test.js`
Expected: FAIL — cannot find `src/core/trip.js`.

- [ ] **Step 3: Write the trip timer**

Create `src/core/trip.js`:

```js
// Trip timing (spec §10): every move is a short trip, ≤ 3 s, skippable.
export const MAX_TRIP_SECONDS = 3;

export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t) => 1 - (1 - t) ** 3;
/** Progress of `t` inside the window [a, b], as 0..1. */
export const span = (t, a, b) => clamp01((t - a) / (b - a));

/**
 * A trip driven by frame time. The scene calls advance(dt) every frame; onUpdate(t) gets
 * 0 at the start and exactly 1 at the end. A timer ends the trip if frames stop coming
 * (hidden tab, paused stage), so navigation can never get stuck.
 */
export function createTrip({ duration = 2.4, onUpdate = () => {}, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const length = Math.min(duration, MAX_TRIP_SECONDS);
  let elapsed = 0;
  let finished = false;
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  let timer = null;

  function finish() {
    if (finished) return;
    finished = true;
    clearTimer(timer);
    onUpdate(1);
    resolve();
  }

  onUpdate(0);
  timer = setTimer(finish, (length + 1.5) * 1000);

  return {
    done,
    get t() { return finished ? 1 : elapsed / length; },
    get finished() { return finished; },
    advance(dt) {
      if (finished) return;
      elapsed += dt;
      if (elapsed >= length) finish();
      else onUpdate(elapsed / length);
    },
    skip: finish,
  };
}
```

Create `src/core/random.js`:

```js
/** Small seeded random generator (mulberry32): the same seed gives the same world every visit. */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/trip.test.js`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/trip.js src/core/random.js tests/unit/trip.test.js
git commit -m "$(cat <<'EOF'
Add the trip timer, easing helpers and seeded random

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Globe math and places

Pure functions the globe, the controls and the dive share. The Earth radius is 4 units; continents rise 0.12 above the sea.

**Files:**
- Create: `src/earth/geo.js`, `src/earth/places.js`
- Test: `tests/unit/geo.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/geo.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  EARTH_RADIUS, latLon, landWeight, placeAt, flattenPoint, faceAngles, shortestAngle, orbitDistance,
} from '../../src/earth/geo.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../../src/earth/places.js';
import { SECTIONS } from '../../src/content/client.js';

const places = toPlaces(SECTIONS);
const nature = places.find((p) => p.id === 'nature');

describe('latLon', () => {
  it('puts lat 0 / lon 0 at +z and the north pole at +y', () => {
    expect(latLon(0, 0).toArray().map((n) => +n.toFixed(6))).toEqual([0, 0, 1]);
    expect(latLon(90, 0).y).toBeCloseTo(1);
    expect(latLon(0, 90).x).toBeCloseTo(1);
  });
});

describe('land', () => {
  it('is land at a continent centre and sea far away', () => {
    expect(landWeight(nature.center, nature)).toBeCloseTo(1);
    expect(landWeight(latLon(-60, 120), nature)).toBe(0);
  });

  it('placeAt() finds the continent under a direction', () => {
    expect(placeAt(nature.center, earthPlaces(places))?.id).toBe('nature');
    expect(placeAt(latLon(0, -100), earthPlaces(places))).toBeNull();
  });
});

describe('flattenPoint', () => {
  const center = nature.center;
  const near = latLon(28 + 10, -28).multiplyScalar(EARTH_RADIUS);
  const reach = 0.6;

  it('changes nothing at amount 0', () => {
    expect(flattenPoint(near, center, 0, reach).distanceTo(near)).toBeCloseTo(0);
  });

  it('keeps the centre where it is', () => {
    const top = center.clone().multiplyScalar(EARTH_RADIUS);
    expect(flattenPoint(top, center, 1, reach).distanceTo(top)).toBeCloseTo(0);
  });

  it('lays nearby land on the tangent plane, keeping its distance along the surface', () => {
    const flat = flattenPoint(near, center, 1, reach);
    expect(flat.dot(center)).toBeCloseTo(EARTH_RADIUS, 4);
    const angle = near.angleTo(center);
    const offPlane = flat.clone().addScaledVector(center, -flat.dot(center));
    expect(offPlane.length()).toBeCloseTo(angle * EARTH_RADIUS, 4);
  });

  it('leaves the far side alone', () => {
    const far = latLon(-28, 152).multiplyScalar(EARTH_RADIUS);
    expect(flattenPoint(far, center, 1, reach).distanceTo(far)).toBeCloseTo(0);
  });
});

describe('faceAngles', () => {
  it('turns a place to face the camera (+z)', () => {
    const { tilt, yaw } = faceAngles(latLon(28, -28));
    const v = latLon(28, -28).applyEuler(new THREE.Euler(tilt, yaw, 0, 'XYZ'));
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(0);
    expect(v.z).toBeCloseTo(1);
  });
});

describe('shortestAngle', () => {
  it('goes the short way round', () => {
    expect(shortestAngle(0.1, 0.3)).toBeCloseTo(0.3);
    expect(shortestAngle(3, -3)).toBeCloseTo(2 * Math.PI - 3);
    expect(shortestAngle(-3, 3)).toBeCloseTo(3 - 2 * Math.PI);
  });
});

describe('orbitDistance', () => {
  it('backs the camera off on narrow screens', () => {
    expect(orbitDistance(16 / 9)).toBe(21);
    expect(orbitDistance(0.6)).toBeGreaterThan(30);
    expect(orbitDistance(0.1)).toBe(46);
  });
});

describe('toPlaces', () => {
  it('gives places on Earth a centre and radius, and space places a body', () => {
    expect(nature.center).toBeInstanceOf(THREE.Vector3);
    expect(nature.radius).toBe(0.46);
    expect(nature.landmarks).toContain('volcano');
    const moon = places.find((p) => p.id === 'moon');
    expect(moon.center).toBeNull();
    expect(moon.body).toBe('moon');
  });

  it('has wild lands for the unexplored parts', () => {
    expect(WILD_LANDS.filter((l) => l.fog).map((l) => l.id)).toEqual(['wild-east', 'wild-west']);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/geo.test.js`
Expected: FAIL — cannot find `src/earth/geo.js`.

- [ ] **Step 3: Write the math**

Create `src/earth/geo.js`:

```js
import * as THREE from 'three';

const { degToRad, smoothstep, clamp } = THREE.MathUtils;

export const EARTH_RADIUS = 4;
export const LAND_HEIGHT = 0.12;

/** Unit vector for latitude/longitude in degrees: lon 0 faces +z, north is +y. */
export function latLon(lat, lon, target = new THREE.Vector3()) {
  const la = degToRad(lat);
  const lo = degToRad(lon);
  return target.set(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo));
}

/** Angle from `dir` to a land's centre, with a little noise so coastlines wobble. */
function coastDistance(dir, center) {
  return dir.angleTo(center) + 0.05 * Math.sin(dir.x * 8 + dir.y * 6) + 0.035 * Math.cos(dir.z * 10 + dir.x * 3);
}

/** How much the unit direction `dir` is land of `land` ({ center, radius }): 0 sea … 1 inland. */
export function landWeight(dir, land) {
  return 1 - smoothstep(coastDistance(dir, land.center), land.radius - 0.05, land.radius + 0.05);
}

/** The land that covers `dir` (more than `threshold`), or null over open sea. */
export function placeAt(dir, lands, threshold = 0.5) {
  let best = null;
  let bestWeight = threshold;
  for (const land of lands) {
    const w = landWeight(dir, land);
    if (w > bestWeight) {
      best = land;
      bestWeight = w;
    }
  }
  return best;
}

/**
 * Unroll: move a point toward the plane that touches the globe at `center`, keeping its
 * distance along the surface (azimuthal equidistant projection). `amount` 0 = sphere,
 * 1 = flat for everything within `reach` radians, fading out by 1.8 × reach.
 * Mirrors the GLSL in src/earth/flatten.js.
 */
export function flattenPoint(point, center, amount, reach, target = new THREE.Vector3()) {
  const r = point.length();
  const dir = point.clone().divideScalar(r);
  const cosA = clamp(dir.dot(center), -1, 1);
  const angle = Math.acos(cosA);
  const tangent = dir.clone().addScaledVector(center, -cosA);
  const len = tangent.length();
  if (len > 1e-6) tangent.divideScalar(len);
  const flat = center.clone().multiplyScalar(r).addScaledVector(tangent, angle * EARTH_RADIUS);
  const weight = amount * (1 - smoothstep(angle, reach, reach * 1.8));
  return target.copy(point).lerp(flat, weight);
}

/** Globe rotation (Euler XYZ: tilt about x, yaw about y) that turns the unit direction `dir` to face +z. */
export function faceAngles(dir) {
  return { tilt: Math.asin(clamp(dir.y, -1, 1)), yaw: -Math.atan2(dir.x, dir.z) };
}

/** `to`, shifted by whole turns so it is the nearest to `from`. */
export function shortestAngle(from, to) {
  const turn = Math.PI * 2;
  const delta = ((((to - from + Math.PI) % turn) + turn) % turn) - Math.PI;
  return from + delta;
}

/** Camera distance from the globe centre in orbit view; narrow screens move back. */
export function orbitDistance(aspect) {
  if (aspect >= 1.4) return 21;
  return Math.min(46, Math.round(21 * (1.4 / aspect) ** 0.85 * 100) / 100);
}
```

- [ ] **Step 4: Write the places**

Create `src/earth/places.js`:

```js
import { latLon } from './geo.js';
import { sectionsInOrder } from '../content/order.js';

/** Sections as places: Earth places get a 3D centre on the unit sphere, space places a body. */
export function toPlaces(sections) {
  return sectionsInOrder(sections).map((s) => ({
    id: s.id,
    name: s.name,
    emoji: s.emoji,
    status: s.status,
    realm: s.realm,
    center: s.globe ? latLon(s.globe.lat, s.globe.lon) : null,
    radius: s.globe?.radius ?? 0,
    color: s.globe?.color ?? null,
    landmarks: s.landmarks ?? [],
    body: s.body ?? null,
  }));
}

export const earthPlaces = (places) => places.filter((p) => p.realm === 'earth');

/**
 * Land nobody has explored yet. Drawn on the globe like any continent; the ones with
 * `fog` sit under clouds with a "Not explored yet" label. Not sections: no pages, no stamps.
 */
export const WILD_LANDS = Object.freeze([
  { id: 'wild-north', center: latLon(90, 0), radius: 0.42, color: '#f3f7fb', fog: false },
  { id: 'wild-south', center: latLon(-90, 0), radius: 0.38, color: '#f3f7fb', fog: false },
  { id: 'wild-east', center: latLon(10, 160), radius: 0.55, color: '#b7d99a', fog: true },
  { id: 'wild-west', center: latLon(-30, -150), radius: 0.45, color: '#e3cf8c', fog: true },
]);
```

- [ ] **Step 5: Run the test**

Run: `npx vitest run tests/unit/geo.test.js`
Expected: PASS (13 tests).

- [ ] **Step 6: Commit**

```bash
git add src/earth/geo.js src/earth/places.js tests/unit/geo.test.js
git commit -m "$(cat <<'EOF'
Add globe math: lat/lon, land lookup, unroll and face angles

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: Globe meshes and landmarks

The ground (vertex-coloured continents from data), a soft water shell, a fresnel atmosphere, night lights, and the landmark models that stand on each continent. Ground, water and landmarks share one set of **unroll uniforms**, so the dive can flatten them together in the vertex shader.

**Files:**
- Create: `src/earth/flatten.js`, `src/earth/globe.js`, `src/earth/landmarks.js`
- Test: `tests/unit/globe.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/globe.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createGlobe, SUN_DIRECTION } from '../../src/earth/globe.js';
import { addFlatten, createFlattenUniforms } from '../../src/earth/flatten.js';
import { createLandmark, buildContinentDecor } from '../../src/earth/landmarks.js';
import { LANDMARK_KINDS } from '../../src/earth/landmark-kinds.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../../src/earth/places.js';
import { SECTIONS } from '../../src/content/client.js';
import { EARTH_RADIUS } from '../../src/earth/geo.js';
import { seeded } from '../../src/core/random.js';

const places = earthPlaces(toPlaces(SECTIONS));
const nature = places.find((p) => p.id === 'nature');

describe('addFlatten', () => {
  it('adds the unroll code and shares the uniforms', () => {
    const uniforms = createFlattenUniforms(EARTH_RADIUS);
    const material = addFlatten(new THREE.MeshStandardMaterial(), uniforms, 'test');
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader };
    material.onBeforeCompile(shader);
    expect(shader.vertexShader).toContain('vec3 flattenPoint(vec3 p)');
    expect(shader.vertexShader).toContain('transformed = flattenPoint(transformed);');
    expect(shader.vertexShader).toContain('objectNormal = normalize(mix(objectNormal, uCenter, flatWeight(position)));');
    expect(shader.uniforms.uFlat).toBe(uniforms.uFlat);
    expect(material.customProgramCacheKey()).toBe('flatten-test');
  });
});

describe('createGlobe', () => {
  const globe = createGlobe([...places, ...WILD_LANDS]);

  it('builds ground, water, night lights and atmosphere', () => {
    for (const name of ['Ground', 'Water', 'NightLights', 'Atmosphere']) {
      expect(globe.group.getObjectByName(name), name).toBeTruthy();
    }
  });

  it('paints a continent in its own colour and raises it above the sea', () => {
    const pos = globe.ground.geometry.attributes.position;
    const col = globe.ground.geometry.attributes.color;
    const dir = new THREE.Vector3();
    let best = -1;
    let index = 0;
    for (let i = 0; i < pos.count; i++) {
      const d = dir.fromBufferAttribute(pos, i).normalize().dot(nature.center);
      if (d > best) { best = d; index = i; }
    }
    const color = new THREE.Color().fromBufferAttribute(col, index);
    expect(color.getHexString()).toBe(new THREE.Color(nature.color).getHexString());
    expect(dir.fromBufferAttribute(pos, index).length()).toBeGreaterThan(EARTH_RADIUS + 0.08);
  });

  it('shares one set of unroll uniforms between ground and water', () => {
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader };
    globe.group.getObjectByName('Water').material.onBeforeCompile(shader);
    expect(shader.uniforms.uFlat).toBe(globe.flatten.uFlat);
  });

  it('setExtras() fades the atmosphere and night lights', () => {
    globe.setExtras(0.25);
    expect(globe.group.getObjectByName('Atmosphere').material.uniforms.uOpacity.value).toBe(0.25);
    expect(globe.group.getObjectByName('NightLights').material.uniforms.uOpacity.value).toBe(0.25);
  });

  it('lights the globe from the front left', () => {
    expect(SUN_DIRECTION.length()).toBeCloseTo(1);
    expect(SUN_DIRECTION.x).toBeLessThan(0);
    expect(SUN_DIRECTION.z).toBeGreaterThan(0);
  });
});

describe('landmarks', () => {
  it.each(LANDMARK_KINDS)('builds a %s that stands on the ground', (kind) => {
    const model = createLandmark(kind, seeded(1));
    const box = new THREE.Box3().setFromObject(model);
    expect(box.min.y).toBeGreaterThanOrEqual(-0.001);
    expect(box.max.y).toBeGreaterThan(0.05);
    expect(box.max.y).toBeLessThan(1);
  });

  it('rejects unknown kinds', () => {
    expect(() => createLandmark('castle', seeded(1))).toThrow(/Unknown landmark "castle"/);
  });

  it('decorates a continent with a few merged meshes on that continent', () => {
    const decor = buildContinentDecor(nature, seeded(3));
    const meshes = decor.children.filter((c) => c.isMesh);
    expect(meshes.length).toBeGreaterThan(3);
    expect(meshes.length).toBeLessThanOrEqual(20);
    for (const mesh of meshes) {
      mesh.geometry.computeBoundingSphere();
      const angle = mesh.geometry.boundingSphere.center.angleTo(nature.center);
      expect(angle).toBeLessThan(nature.radius + 0.1);
    }
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/globe.test.js`
Expected: FAIL — cannot find `src/earth/globe.js`.

- [ ] **Step 3: Write the unroll shader chunk**

Create `src/earth/flatten.js`:

```js
import * as THREE from 'three';

// GLSL twin of flattenPoint() in geo.js. Positions are in globe space.
const FLATTEN_GLSL = /* glsl */ `
uniform float uFlat;
uniform vec3 uCenter;
uniform float uReach;
uniform float uEarthR;
float flatWeight(vec3 p) {
  float a = acos(clamp(dot(normalize(p), uCenter), -1.0, 1.0));
  return uFlat * (1.0 - smoothstep(uReach, uReach * 1.8, a));
}
vec3 flattenPoint(vec3 p) {
  float r = length(p);
  vec3 d = p / r;
  float c = clamp(dot(d, uCenter), -1.0, 1.0);
  float a = acos(c);
  vec3 t = d - uCenter * c;
  float l = length(t);
  t = l > 1e-6 ? t / l : vec3(0.0);
  vec3 flatP = uCenter * r + t * a * uEarthR;
  return mix(p, flatP, flatWeight(p));
}
`;

/** Uniforms shared by every material that unrolls. uCenter is a unit vector in globe space. */
export function createFlattenUniforms(earthRadius) {
  return {
    uFlat: { value: 0 },
    uCenter: { value: new THREE.Vector3(0, 0, 1) },
    uReach: { value: 0.6 },
    uEarthR: { value: earthRadius },
  };
}

/** Patch a built-in material so its vertices follow the unroll. */
export function addFlatten(material, uniforms, key) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FLATTEN_GLSL}`)
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal = normalize(mix(objectNormal, uCenter, flatWeight(position)));',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = flattenPoint(transformed);');
  };
  material.customProgramCacheKey = () => `flatten-${key}`;
  return material;
}
```

- [ ] **Step 4: Write the globe**

Create `src/earth/globe.js`:

```js
import * as THREE from 'three';
import { EARTH_RADIUS as R, LAND_HEIGHT, landWeight } from './geo.js';
import { addFlatten, createFlattenUniforms } from './flatten.js';
import { seeded } from '../core/random.js';

const ss = THREE.MathUtils.smoothstep;
const SEA_DEEP = new THREE.Color('#5fa9c4');
const SEA_SHALLOW = new THREE.Color('#8fd0d6');
const SAND = new THREE.Color('#f1dcae');

/** World-space direction the sunlight comes from (front left, a little above). */
export const SUN_DIRECTION = new THREE.Vector3(-9, 4, 7).normalize();

function strongestLand(dir, lands) {
  let weight = 0;
  let land = null;
  for (const l of lands) {
    const w = landWeight(dir, l);
    if (w > weight) {
      weight = w;
      land = l;
    }
  }
  return { weight, land };
}

function groundGeometry(lands) {
  const geo = new THREE.SphereGeometry(R, 192, 144);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const dir = new THREE.Vector3();
  const color = new THREE.Color();
  const landColor = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    const { weight, land } = strongestLand(dir, lands);
    const hills = 0.02 * Math.sin(dir.x * 23 + dir.z * 17) * Math.cos(dir.y * 19) * ss(weight, 0.6, 1);
    color.copy(SEA_DEEP).lerp(SEA_SHALLOW, ss(weight, 0, 0.3)).lerp(SAND, ss(weight, 0.1, 0.35));
    if (land) color.lerp(landColor.set(land.color), ss(weight, 0.55, 0.85));
    color.toArray(colors, i * 3);
    dir.multiplyScalar(R + LAND_HEIGHT * ss(weight, 0.15, 0.75) + hills);
    pos.setXYZ(i, dir.x, dir.y, dir.z);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function atmosphere() {
  const material = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color('#9fd8ff') }, uOpacity: { value: 1 } },
    side: THREE.BackSide,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormal;
      void main() {
        float rim = pow(max(0.0, 0.68 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.2);
        gl_FragColor = vec4(uColor * rim * 1.6, rim) * uOpacity;
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.13, 64, 48), material);
  mesh.name = 'Atmosphere';
  return mesh;
}

// Warm dots on the night side: many on towns, a few campfires elsewhere.
const lightsFor = (land) =>
  land.landmarks?.includes('tower') ? 70 : land.landmarks?.includes('house') ? 30 : land.landmarks?.length ? 6 : 0;

function nightLights(lands, rand) {
  const points = [];
  const dir = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  for (const land of lands) {
    const count = lightsFor(land);
    e1.set(0, 1, 0).cross(land.center);
    if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0);
    e1.normalize();
    e2.crossVectors(land.center, e1);
    for (let made = 0, tries = 0; made < count && tries < count * 20; tries++) {
      dir.copy(land.center)
        .addScaledVector(e1, (rand() - 0.5) * 2 * land.radius)
        .addScaledVector(e2, (rand() - 0.5) * 2 * land.radius)
        .normalize();
      if (landWeight(dir, land) < 0.8) continue;
      dir.multiplyScalar(R + LAND_HEIGHT + 0.012);
      points.push(dir.x, dir.y, dir.z);
      made++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: SUN_DIRECTION },
      uColor: { value: new THREE.Color('#ffd88a') },
      uOpacity: { value: 1 },
      uSize: { value: 7 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform vec3 uSun;
      uniform float uOpacity;
      uniform float uSize;
      varying float vGlow;
      void main() {
        vec3 n = normalize(mat3(modelMatrix) * position);
        vGlow = smoothstep(0.05, -0.25, dot(n, uSun)) * uOpacity;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = uSize * (20.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vGlow;
      void main() {
        float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vGlow;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a);
      }`,
  });
  const lights = new THREE.Points(geo, material);
  lights.name = 'NightLights';
  return lights;
}

/**
 * The globe: ground + water (both unroll), atmosphere and night lights.
 * @param lands places on Earth and wild lands: [{ center, radius, color, landmarks? }]
 */
export function createGlobe(lands, { seed = 4 } = {}) {
  const group = new THREE.Group();
  group.name = 'Globe';
  const flatten = createFlattenUniforms(R);

  const ground = new THREE.Mesh(
    groundGeometry(lands),
    addFlatten(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), flatten, 'ground'),
  );
  ground.name = 'Ground';
  const water = new THREE.Mesh(
    new THREE.SphereGeometry(R + 0.065, 128, 96),
    addFlatten(new THREE.MeshStandardMaterial({ color: '#7cc6dc', roughness: 0.3, transparent: true, opacity: 0.85 }), flatten, 'water'),
  );
  water.name = 'Water';
  const lights = nightLights(lands, seeded(seed));
  const air = atmosphere();
  group.add(ground, water, lights, air);

  return {
    group,
    ground,
    flatten,
    /** Fade the atmosphere and night lights (0..1), used while the land unrolls. */
    setExtras(opacity) {
      air.material.uniforms.uOpacity.value = opacity;
      lights.material.uniforms.uOpacity.value = opacity;
    },
  };
}
```

- [ ] **Step 5: Write the landmarks**

Create `src/earth/landmarks.js`:

```js
// Low-poly landmark models at globe scale (Earth radius 4), standing on y = 0.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LANDMARK_KINDS, FILLER_KINDS } from './landmark-kinds.js';
import { EARTH_RADIUS as R, LAND_HEIGHT, landWeight } from './geo.js';
import { soften } from '../core/soften.js';

const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const at = (mesh, x, y, z) => { mesh.position.set(x, y, z); return mesh; };

function volcano() {
  const g = new THREE.Group();
  const coneGeo = new THREE.CylinderGeometry(0.1, 0.34, 0.42, 9, 2);
  const pos = coneGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i)) < 0.2) {
      pos.setX(i, pos.getX(i) * (1 + Math.sin(i * 7.1) * 0.08));
      pos.setZ(i, pos.getZ(i) * (1 + Math.cos(i * 3.3) * 0.08));
    }
  }
  g.add(at(new THREE.Mesh(coneGeo, flat('#9c6f58')), 0, 0.21, 0));
  const lava = flat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.6 });
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.02, 9), lava), 0, 0.42, 0));
  for (const a of [0.4, 2.6]) {
    const stream = at(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.02), lava), Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17);
    stream.lookAt(0, 0.3, 0);
    stream.rotateX(-0.5);
    g.add(stream);
  }
  const smoke = flat('#d9d4cf');
  for (const [x, y, r] of [[0, 0.5, 0.07], [0.05, 0.6, 0.055], [0.01, 0.68, 0.04]]) {
    g.add(at(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), smoke), x, y, 0));
  }
  return g;
}

function mountain() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 6), flat('#8593a3')), 0, 0.275, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 6), flat('#f6f3ee')), 0, 0.46, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.36, 6), flat('#7a8899')), 0.22, 0.18, 0.08));
  return g;
}

function rainbow() {
  const g = new THREE.Group();
  ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'].forEach((color, i) => {
    g.add(at(new THREE.Mesh(new THREE.TorusGeometry(0.3 - i * 0.03, 0.016, 6, 24, Math.PI), flat(color, { roughness: 0.6 })), 0, 0.016, 0));
  });
  return g;
}

function tree(h = 1, color = '#5fb874') {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.012 * h, 0.018 * h, 0.08 * h, 6), flat('#8a5a3b')), 0, 0.04 * h, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.075 * h, 0.13 * h, 7), flat(color)), 0, 0.13 * h, 0));
  g.add(at(new THREE.Mesh(new THREE.ConeGeometry(0.055 * h, 0.1 * h, 7), flat(color)), 0, 0.2 * h, 0));
  return g;
}

function grove(rand) {
  const g = new THREE.Group();
  for (const [x, z, h] of [[0, 0, 2.3], [0.12, 0.05, 1.8], [-0.08, 0.1, 1.9], [0.04, -0.11, 1.7]]) {
    g.add(at(tree(h + rand() * 0.2, rand() < 0.5 ? '#5fb874' : '#4fa866'), x, 0, z));
  }
  return g;
}

function acacia() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.12, 6), flat('#8a5a34')), 0, 0.06, 0));
  const crown = at(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 6), flat('#86b46f')), 0, 0.13, 0);
  crown.scale.set(1, 0.35, 1);
  g.add(crown);
  return g;
}

function giraffe() {
  const g = new THREE.Group();
  const skin = flat('#f2c46b');
  const body = at(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.072, 4, 10), skin), 0, 0.12, 0);
  body.rotation.z = Math.PI / 2;
  const neck = at(new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.021, 0.16, 8), skin), 0.05, 0.22, 0);
  neck.rotation.z = -0.25;
  g.add(body, neck, at(new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), skin), 0.072, 0.3, 0));
  for (const [x, z] of [[-0.036, 0.018], [-0.036, -0.018], [0.036, 0.018], [0.036, -0.018]]) {
    g.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.1, 6), skin), x, 0.05, z));
  }
  return g;
}

const TOWER_COLORS = ['#f7c7a8', '#bfe3c6', '#fff1dc', '#c9c2ff', '#a8d8ec'];
function tower(rand) {
  const g = new THREE.Group();
  const h = 0.1 + rand() * 0.2;
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.06), flat(TOWER_COLORS[Math.floor(rand() * TOWER_COLORS.length)])), 0, h / 2, 0));
  const glass = flat('#ffd88a', { emissive: '#f4b860', emissiveIntensity: 0.7 });
  for (let k = 0; k < 2; k++) {
    g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.016), glass), -0.012 + k * 0.024, h * (0.45 + 0.3 * k), 0.0305));
  }
  return g;
}

function house() {
  const g = new THREE.Group();
  g.add(at(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.08), flat('#fff1dc')), 0, 0.035, 0));
  const roof = at(new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.065, 4), flat('#ee8a5e')), 0, 0.1, 0);
  roof.rotation.y = Math.PI / 4;
  g.add(roof);
  return g;
}

const FACTORIES = {
  volcano: () => volcano(),
  mountain: () => mountain(),
  rainbow: () => rainbow(),
  tree: (rand) => grove(rand),
  acacia: () => acacia(),
  giraffe: () => giraffe(),
  tower: (rand) => tower(rand),
  house: () => house(),
};
const FILLERS = { tree: (rand) => tree(0.9 + rand() * 0.5, rand() < 0.5 ? '#6cc483' : '#56b871'), acacia, tower, house };

/** One landmark model (standing on y = 0, up = +y). */
export function createLandmark(kind, rand) {
  if (!LANDMARK_KINDS.includes(kind)) throw new Error(`Unknown landmark "${kind}"`);
  return FACTORIES[kind](rand);
}

/** Stand `object` on the globe surface at unit direction `dir`. */
function standOn(object, dir, spin) {
  object.position.copy(dir).multiplyScalar(R + LAND_HEIGHT - 0.015);
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  object.rotateY(spin);
}

const materialKey = (m) => `${m.color.getHexString()}|${m.emissive.getHexString()}|${m.emissiveIntensity}`;

/** Merge every mesh under `group` into one mesh per material, so a continent costs a few draw calls. */
function mergeByMaterial(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((object) => {
    if (!object.isMesh) return;
    const key = materialKey(object.material);
    let geo = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geo.deleteAttribute('uv');
    geo = geo.applyMatrix4(object.matrixWorld);
    if (!buckets.has(key)) buckets.set(key, { material: object.material, geometries: [] });
    buckets.get(key).geometries.push(geo);
  });
  const merged = new THREE.Group();
  for (const { material, geometries } of buckets.values()) {
    merged.add(new THREE.Mesh(mergeGeometries(geometries), material));
    for (const geo of geometries) geo.dispose();
  }
  return merged;
}

/**
 * A continent's landmarks (first one in the middle, the rest in a ring) plus filler models
 * scattered over the land, merged and softened. Geometry is in globe space.
 */
export function buildContinentDecor(place, rand) {
  const group = new THREE.Group();
  const c = place.center;
  const e1 = new THREE.Vector3(0, 1, 0).cross(c);
  if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0);
  e1.normalize();
  const e2 = new THREE.Vector3().crossVectors(c, e1);
  const dirAt = (u, v) => c.clone().addScaledVector(e1, u).addScaledVector(e2, v).normalize();

  const used = [];
  place.landmarks.forEach((kind, i) => {
    const angle = (i / Math.max(1, place.landmarks.length - 1)) * Math.PI * 2;
    const ring = i === 0 ? 0 : place.radius * 0.45;
    const dir = dirAt(Math.cos(angle) * ring, Math.sin(angle) * ring);
    const model = createLandmark(kind, rand);
    standOn(model, dir, rand() * Math.PI * 2);
    group.add(model);
    used.push({ dir, gap: 0.09 });
  });

  const fillerKind = place.landmarks.find((k) => FILLER_KINDS.includes(k));
  if (fillerKind) {
    const want = Math.round(place.radius * 50);
    for (let made = 0, tries = 0; made < want && tries < want * 15; tries++) {
      const dir = dirAt((rand() - 0.5) * 2 * place.radius, (rand() - 0.5) * 2 * place.radius);
      if (landWeight(dir, place) < 0.85) continue;
      if (used.some((u) => u.dir.angleTo(dir) < u.gap)) continue;
      const model = FILLERS[fillerKind](rand);
      standOn(model, dir, rand() * Math.PI * 2);
      group.add(model);
      used.push({ dir, gap: 0.035 });
      made++;
    }
  }

  const merged = mergeByMaterial(group);
  soften(merged);
  merged.name = `Decor:${place.id}`;
  return merged;
}
```

- [ ] **Step 6: Run the test**

Run: `npx vitest run tests/unit/globe.test.js`
Expected: PASS (17 tests).

- [ ] **Step 7: Commit**

```bash
git add src/earth/flatten.js src/earth/globe.js src/earth/landmarks.js tests/unit/globe.test.js
git commit -m "$(cat <<'EOF'
Add the globe: data-driven continents, water, atmosphere, landmarks

- One set of unroll uniforms drives ground, water and landmarks
- Night lights glow on the side away from the sun
- Landmarks merge per material to keep draw calls low

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: Clouds and space

Drifting clouds, thick "soon" clouds over locked continents, fog over unexplored land, stars, the Moon and the space station.

**Files:**
- Create: `src/earth/clouds.js`, `src/earth/space.js`
- Test: `tests/unit/sky.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/sky.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createClouds } from '../../src/earth/clouds.js';
import { createSpace } from '../../src/earth/space.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../../src/earth/places.js';
import { SECTIONS } from '../../src/content/client.js';
import { EARTH_RADIUS } from '../../src/earth/geo.js';
import { seeded } from '../../src/core/random.js';

const places = earthPlaces(toPlaces(SECTIONS));

describe('createClouds', () => {
  const clouds = createClouds(places, WILD_LANDS, seeded(5));

  it('has a drifting layer, lock clouds and fog, as three meshes', () => {
    expect(clouds.group.children.map((c) => c.name)).toEqual(['DriftClouds', 'LockClouds', 'FogClouds']);
  });

  it('covers soon places but not open ones', () => {
    const lock = clouds.group.getObjectByName('LockClouds').geometry;
    const pos = lock.attributes.position;
    const dir = new THREE.Vector3();
    const near = (id) => {
      const { center, radius } = places.find((p) => p.id === id);
      for (let i = 0; i < pos.count; i++) if (dir.fromBufferAttribute(pos, i).normalize().angleTo(center) < radius) return true;
      return false;
    };
    expect(near('animals')).toBe(true);
    expect(near('nature')).toBe(false);
  });

  it('floats above the ground and drifts', () => {
    const drift = clouds.group.getObjectByName('DriftClouds');
    drift.geometry.computeBoundingSphere();
    expect(drift.geometry.boundingSphere.radius).toBeGreaterThan(EARTH_RADIUS + 0.4);
    clouds.update(1);
    expect(drift.rotation.y).toBeGreaterThan(0);
  });

  it('setOpacity() fades every layer', () => {
    clouds.setOpacity(0.3);
    for (const mesh of clouds.group.children) expect(mesh.material.opacity).toBeCloseTo(0.3 * mesh.userData.baseOpacity);
  });
});

describe('createSpace', () => {
  it('builds stars plus the bodies it is given, with label anchors', () => {
    const space = createSpace(['moon', 'station'], seeded(6));
    expect(space.group.getObjectByName('Stars')).toBeTruthy();
    expect(space.group.getObjectByName('Moon')).toBeTruthy();
    expect(space.group.getObjectByName('Station')).toBeTruthy();
    expect(space.objects.get('station').name).toBe('Station');
    expect(space.anchors.get('moon').y).toBeGreaterThan(space.group.getObjectByName('Moon').position.y);
    expect(() => space.update(0.016)).not.toThrow();
  });

  it('skips bodies that are not in the content', () => {
    const space = createSpace([], seeded(6));
    expect(space.group.getObjectByName('Moon')).toBeUndefined();
    expect(space.anchors.size).toBe(0);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/sky.test.js`
Expected: FAIL — cannot find `src/earth/clouds.js`.

- [ ] **Step 3: Write the clouds**

Create `src/earth/clouds.js`:

```js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EARTH_RADIUS as R, latLon } from './geo.js';

const UP = new THREE.Vector3(0, 1, 0);
const PUFFS = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]];

/** One cloud (four soft lumps), placed at `dir` on a shell of `radius`. */
function cloud(dir, radius, scale, spin) {
  const parts = PUFFS.map(([x, y, z, r]) =>
    new THREE.IcosahedronGeometry(r * scale, 1).translate(x * scale, y * scale, z * scale));
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const rotation = new THREE.Quaternion().setFromUnitVectors(UP, dir)
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
  return geo.applyMatrix4(new THREE.Matrix4().compose(dir.clone().multiplyScalar(radius), rotation, new THREE.Vector3(1, 1, 1)));
}

function layer(name, geometries, color, opacity) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, transparent: true, opacity });
  const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
  for (const g of geometries) g.dispose();
  mesh.name = name;
  mesh.userData.baseOpacity = opacity;
  return mesh;
}

function around(land, rand, spread) {
  const offset = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(land.radius * spread * 2);
  return land.center.clone().add(offset).normalize();
}

/**
 * @param places places on Earth (soon ones get lock clouds)
 * @param wildLands unexplored lands (the ones with `fog` get fog clouds; the poles get caps)
 */
export function createClouds(places, wildLands, rand) {
  const drift = [];
  for (let i = 0; i < 16; i++) {
    drift.push(cloud(latLon(-60 + rand() * 120, rand() * 360 - 180), R + 0.55 + rand() * 0.3, 0.35 + rand() * 0.25, rand() * 6));
  }
  const locks = [];
  for (const place of places.filter((p) => p.status !== 'open')) {
    for (let i = 0; i < 6; i++) locks.push(cloud(around(place, rand, 0.55), R + 0.32 + rand() * 0.08, 0.32 + rand() * 0.15, rand() * 6));
  }
  const fog = [];
  for (const land of wildLands.filter((l) => l.fog)) {
    for (let i = 0; i < 9; i++) fog.push(cloud(around(land, rand, 0.6), R + 0.34 + rand() * 0.1, 0.36 + rand() * 0.2, rand() * 6));
  }
  for (let i = 0; i < 22; i++) {
    const lat = (i % 2 ? -1 : 1) * (68 + rand() * 22);
    fog.push(cloud(latLon(lat, rand() * 360 - 180), R + 0.33, 0.42 + rand() * 0.25, rand() * 6));
  }

  const group = new THREE.Group();
  group.name = 'Clouds';
  const driftMesh = layer('DriftClouds', drift, '#ffffff', 0.95);
  group.add(driftMesh, layer('LockClouds', locks, '#eef0f7', 1), layer('FogClouds', fog, '#e9ecf6', 1));

  return {
    group,
    update(dt) {
      driftMesh.rotation.y += dt * 0.012;
    },
    setOpacity(opacity) {
      for (const mesh of group.children) {
        mesh.material.opacity = mesh.userData.baseOpacity * opacity;
        mesh.visible = opacity > 0.01;
      }
    },
  };
}
```

- [ ] **Step 4: Write the space objects**

Create `src/earth/space.js`:

```js
import * as THREE from 'three';
import { soften } from '../core/soften.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function stars(rand) {
  const points = [];
  const dir = new THREE.Vector3();
  for (let i = 0; i < 700; i++) {
    dir.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize().multiplyScalar(70);
    points.push(dir.x, dir.y, dir.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const mesh = new THREE.Points(geo, new THREE.PointsMaterial({
    color: '#fff4d6', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false,
  }));
  mesh.name = 'Stars';
  return mesh;
}

function moon(rand) {
  const g = new THREE.Group();
  g.name = 'Moon';
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.05, 48, 36), mat('#cfcadf')));
  const crater = mat('#b0aac8');
  for (let i = 0; i < 10; i++) {
    const dir = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() * 0.9 + 0.1).normalize();
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.08 + rand() * 0.12, 20), crater);
    c.position.copy(dir).multiplyScalar(1.054);
    c.lookAt(dir.clone().multiplyScalar(2));
    g.add(c);
  }
  const flagDir = new THREE.Vector3(-0.3, 0.8, 0.5).normalize();
  const flag = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), mat('#fffaf0'));
  pole.position.set(0, 0.15, 0);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.09), mat('#ee8a5e', { side: THREE.DoubleSide }));
  cloth.position.set(0.07, 0.26, 0);
  flag.add(pole, cloth);
  flag.position.copy(flagDir).multiplyScalar(1.05);
  flag.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), flagDir);
  g.add(flag);
  g.position.set(7.6, -1.6, -2.5);
  return g;
}

function station() {
  const g = new THREE.Group();
  g.name = 'Station';
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 16), mat('#fffaf0'));
  core.rotation.z = Math.PI / 2;
  g.add(core);
  for (const x of [-0.6, 0.6]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.28), mat('#6f9fd8', { metalness: 0.3, roughness: 0.4 }));
    panel.position.x = x;
    g.add(panel);
  }
  g.rotation.set(0.4, 0.3, 0.2);
  g.position.set(5.2, 3.4, 0.5);
  return g;
}

const BODIES = {
  moon: { build: moon, label: new THREE.Vector3(0, 1.6, 0) },
  station: { build: station, label: new THREE.Vector3(0, 0.55, 0) },
};

/**
 * Stars plus the space places in the content.
 * @param bodies body names from section data, e.g. ['moon', 'station']
 * @returns {{ group, objects: Map<string, THREE.Object3D>, anchors: Map<string, THREE.Vector3>, update(dt) }}
 *   objects are the body models (for picking); anchors are world points for their labels.
 */
export function createSpace(bodies, rand) {
  const group = new THREE.Group();
  group.name = 'Space';
  group.add(stars(rand));
  const objects = new Map();
  const anchors = new Map();
  const spinning = [];
  for (const name of bodies) {
    const body = BODIES[name];
    if (!body) continue;
    const object = body.build(rand);
    soften(object);
    group.add(object);
    spinning.push(object);
    objects.set(name, object);
    anchors.set(name, object.position.clone().add(body.label));
  }
  return {
    group,
    objects,
    anchors,
    update(dt) {
      for (const object of spinning) object.rotation.y += dt * 0.05;
    },
  };
}
```

- [ ] **Step 5: Run the test**

Run: `npx vitest run tests/unit/sky.test.js`
Expected: PASS (6 tests).

- [ ] **Step 6: Commit**

```bash
git add src/earth/clouds.js src/earth/space.js tests/unit/sky.test.js
git commit -m "$(cat <<'EOF'
Add clouds over locked and unexplored land, stars, Moon and station

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Turntable controls

Drag spins the globe like a turntable (yaw free, tilt within ±25°), with a little inertia and a slow idle spin. A tap, a scroll-up or a pinch-out over a continent asks the scene to dive there.

**Files:**
- Create: `src/earth/controls.js`
- Test: `tests/unit/controls.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/controls.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { dragTo, createTurntable, TILT_LIMIT } from '../../src/earth/controls.js';

const fire = (el, type, props = {}) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, { pointerId: 1, clientX: 0, clientY: 0, ...props });
  el.dispatchEvent(event);
  return event;
};

describe('dragTo', () => {
  it('spins with horizontal drags and tilts with vertical ones, within ±25°', () => {
    const next = dragTo({ yaw: 0, tilt: 0 }, 70, 0);
    expect(next.yaw).toBeGreaterThan(0);
    expect(next.tilt).toBe(0);
    expect(dragTo({ yaw: 0, tilt: 0 }, 0, 5000).tilt).toBeCloseTo(TILT_LIMIT);
    expect(dragTo({ yaw: 0, tilt: 0 }, 0, -5000).tilt).toBeCloseTo(-TILT_LIMIT);
  });
});

describe('createTurntable', () => {
  let el, state, onTap, onZoomIn, controls;
  beforeEach(() => {
    el = document.createElement('div');
    state = { yaw: 0, tilt: 0 };
    onTap = vi.fn();
    onZoomIn = vi.fn();
    controls = createTurntable(el, state, { onTap, onZoomIn });
  });

  it('drags the globe', () => {
    fire(el, 'pointerdown', { clientX: 100, clientY: 100 });
    fire(el, 'pointermove', { clientX: 140, clientY: 110 });
    fire(el, 'pointermove', { clientX: 180, clientY: 120 });
    fire(el, 'pointerup', { clientX: 180, clientY: 120 });
    expect(state.yaw).toBeGreaterThan(0);
    expect(state.tilt).toBeGreaterThan(0);
    expect(onTap).not.toHaveBeenCalled();
  });

  it('treats a press without much movement as a tap', () => {
    fire(el, 'pointerdown', { clientX: 100, clientY: 100 });
    fire(el, 'pointermove', { clientX: 103, clientY: 101 });
    fire(el, 'pointerup', { clientX: 103, clientY: 101 });
    expect(onTap).toHaveBeenCalledWith(103, 101);
    expect(state.yaw).toBe(0);
  });

  it('keeps spinning a little after a flick, then slows down', () => {
    fire(el, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el, 'pointermove', { clientX: 30, clientY: 0 });
    fire(el, 'pointermove', { clientX: 60, clientY: 0 });
    fire(el, 'pointerup', { clientX: 60, clientY: 0 });
    const after = state.yaw;
    controls.update(0.1);
    const step1 = state.yaw - after;
    controls.update(0.1);
    const step2 = state.yaw - after - step1;
    expect(step1).toBeGreaterThan(0);
    expect(step2).toBeLessThan(step1);
  });

  it('spins slowly by itself after 5 idle seconds, unless motion is reduced', () => {
    controls.update(4.9);
    expect(state.yaw).toBe(0);
    controls.update(0.2);
    expect(state.yaw).toBeGreaterThan(0);

    const still = { yaw: 0, tilt: 0 };
    const calm = createTurntable(document.createElement('div'), still, { reduceMotion: () => true });
    calm.update(10);
    expect(still.yaw).toBe(0);
  });

  it('zooms in on scroll up, at most once per 0.8 s', () => {
    const wheel = fire(el, 'wheel', { deltaY: -100, clientX: 50, clientY: 60 });
    fire(el, 'wheel', { deltaY: -100, clientX: 50, clientY: 60 });
    fire(el, 'wheel', { deltaY: 100, clientX: 50, clientY: 60 });
    expect(wheel.defaultPrevented).toBe(true);
    expect(onZoomIn).toHaveBeenCalledOnce();
    expect(onZoomIn).toHaveBeenCalledWith(50, 60);
    controls.update(1);
    fire(el, 'wheel', { deltaY: -100, clientX: 50, clientY: 60 });
    expect(onZoomIn).toHaveBeenCalledTimes(2);
  });

  it('zooms in on a pinch-out', () => {
    fire(el, 'pointerdown', { pointerId: 1, clientX: 100, clientY: 100 });
    fire(el, 'pointerdown', { pointerId: 2, clientX: 140, clientY: 100 });
    fire(el, 'pointermove', { pointerId: 2, clientX: 180, clientY: 100 });
    expect(onZoomIn).toHaveBeenCalledWith(140, 100);
  });

  it('ignores input while disabled and after detach', () => {
    controls.enabled = false;
    fire(el, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el, 'pointermove', { clientX: 80, clientY: 0 });
    fire(el, 'pointerup', { clientX: 80, clientY: 0 });
    controls.update(10);
    expect(state.yaw).toBe(0);
    controls.enabled = true;
    controls.detach();
    fire(el, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el, 'pointerup', { clientX: 0, clientY: 0 });
    expect(onTap).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/controls.test.js`
Expected: FAIL — cannot find `src/earth/controls.js`.

- [ ] **Step 3: Write the controls**

Create `src/earth/controls.js`:

```js
import * as THREE from 'three';

export const TILT_LIMIT = THREE.MathUtils.degToRad(25);
const SPIN_PER_PX = Math.PI / 700;
const DRAG_THRESHOLD = 6;      // px a press may wobble and still be a tap
const ZOOM_COOLDOWN = 0.8;     // s between two zoom-ins
const IDLE_BEFORE_SPIN = 5;    // s

/** Globe angles after dragging by dx, dy pixels. Tilt stays within ±25°. */
export function dragTo({ yaw, tilt }, dx, dy) {
  return {
    yaw: yaw + dx * SPIN_PER_PX,
    tilt: THREE.MathUtils.clamp(tilt + dy * SPIN_PER_PX, -TILT_LIMIT, TILT_LIMIT),
  };
}

/**
 * Pointer controls on `element` that change `state` ({ yaw, tilt }) in place.
 * onTap / onZoomIn get client coordinates; the scene works out what is there.
 */
export function createTurntable(element, state, {
  onTap = () => {},
  onZoomIn = () => {},
  reduceMotion = () => false,
  idleSpin = 0.05,
} = {}) {
  const pointers = new Map();
  let drag = null;
  let pinch = null;
  let velocity = 0;
  let idle = 0;
  let clock = 0;
  let lastZoom = -Infinity;
  let enabled = true;

  const distance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const midpoint = () => {
    const [a, b] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  function zoom(x, y) {
    if (clock - lastZoom < ZOOM_COOLDOWN) return;
    lastZoom = clock;
    onZoomIn(x, y);
  }

  function onDown(e) {
    if (!enabled) return;
    element.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    idle = 0;
    velocity = 0;
    if (pointers.size === 1) {
      drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false, lastDx: 0 };
    } else if (pointers.size === 2) {
      drag = null;
      pinch = distance();
    }
  }

  function onMove(e) {
    if (!enabled || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    idle = 0;
    if (pinch !== null && pointers.size === 2) {
      if (distance() > pinch * 1.4) {
        const { x, y } = midpoint();
        pinch = null;
        zoom(x, y);
      }
      return;
    }
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < DRAG_THRESHOLD) return;
    drag.moved = true;
    const dx = e.clientX - drag.x;
    Object.assign(state, dragTo(state, dx, e.clientY - drag.y));
    drag.lastDx = dx;
    drag.x = e.clientX;
    drag.y = e.clientY;
  }

  function onUp(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (drag && !drag.moved && e.type === 'pointerup') onTap(e.clientX, e.clientY);
    else if (drag?.moved) velocity = drag.lastDx * SPIN_PER_PX * 60;
    drag = null;
    if (pointers.size < 2) pinch = null;
  }

  function onWheel(e) {
    if (!enabled) return;
    e.preventDefault();
    idle = 0;
    if (e.deltaY < 0) zoom(e.clientX, e.clientY);
  }

  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onUp);
  element.addEventListener('wheel', onWheel, { passive: false });

  return {
    update(dt) {
      clock += dt;
      if (!enabled) return;
      idle += dt;
      if (Math.abs(velocity) > 1e-4) {
        state.yaw += velocity * dt;
        velocity *= Math.exp(-4 * dt);
      } else if (idle > IDLE_BEFORE_SPIN && !reduceMotion()) {
        state.yaw += idleSpin * dt;
      }
    },
    get enabled() { return enabled; },
    set enabled(value) {
      enabled = value;
      idle = 0;
      if (!value) {
        pointers.clear();
        drag = null;
        pinch = null;
        velocity = 0;
      }
    },
    detach() {
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
      element.removeEventListener('wheel', onWheel);
    },
  };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/controls.test.js`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/earth/controls.js tests/unit/controls.test.js
git commit -m "$(cat <<'EOF'
Add turntable controls: drag, inertia, idle spin, tap, scroll and pinch

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: Dive, rise and intro keyframes

Pure functions that say where the globe, the camera, the clouds and Ola are at any moment of a trip. The Earth scene plays them with the trip timer.

The dive, in order: the globe turns the place to face you (0–45 %), the camera falls toward it (15–80 %), and the land unrolls while the lens narrows and the camera tips down to the island's angle (60–100 %). Narrowing the lens while backing off (a dolly zoom) keeps the land the same size, so the flat land ends up framed like the isometric island. Rise is the same trip played backwards.

**Files:**
- Create: `src/transitions/dive.js`
- Test: `tests/unit/dive.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/dive.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { diveFrame, introFrame, orbitCamera, ORBIT_FOV, DIVE_SECONDS, INTRO_SECONDS } from '../../src/transitions/dive.js';
import { EARTH_RADIUS, LAND_HEIGHT } from '../../src/earth/geo.js';

const from = { yaw: 0.25, tilt: 0.12 };
const to = { yaw: 0.49, tilt: 0.49 };
const opts = { from, to, distance: 21 };
const gapOf = (frame) => frame.position.distanceTo(frame.target);

describe('diveFrame', () => {
  it('starts in orbit', () => {
    const f = diveFrame(0, opts);
    const orbit = orbitCamera(21);
    expect(f.position.distanceTo(orbit.position)).toBeCloseTo(0);
    expect(f.target.distanceTo(orbit.target)).toBeCloseTo(0);
    expect(f).toMatchObject({ yaw: from.yaw, tilt: from.tilt, fov: ORBIT_FOV, flat: 0, clouds: 1, extras: 1, altitude: 'earth', ola: 0 });
  });

  it('ends on the flat land, looking down at about 40°', () => {
    const f = diveFrame(1, opts);
    expect(f).toMatchObject({ flat: 1, clouds: 0, extras: 0, altitude: 'land', ola: 1 });
    expect(f.yaw).toBeCloseTo(to.yaw);
    expect(f.tilt).toBeCloseTo(to.tilt);
    expect(f.target.z).toBeCloseTo(EARTH_RADIUS + LAND_HEIGHT);
    const view = f.position.clone().sub(f.target);
    expect(THREE.MathUtils.radToDeg(Math.asin(view.z / view.length()))).toBeCloseTo(40, 0);
  });

  it('keeps the land the same size while the lens narrows (dolly zoom)', () => {
    const size = (f) => gapOf(f) * Math.tan(THREE.MathUtils.degToRad(f.fov / 2));
    expect(size(diveFrame(0.8, opts))).toBeCloseTo(size(diveFrame(1, opts)), 3);
    expect(diveFrame(1, opts).fov).toBeLessThan(ORBIT_FOV);
  });

  it('passes through the sky on the way down', () => {
    expect(diveFrame(0.5, opts).altitude).toBe('sky');
  });

  it('turns the short way round', () => {
    const f = diveFrame(1, { ...opts, from: { yaw: 3, tilt: 0 }, to: { yaw: -3, tilt: 0 } });
    expect(f.yaw).toBeCloseTo(2 * Math.PI - 3);
  });
});

describe('introFrame', () => {
  it('glides in from deep space to orbit', () => {
    const start = introFrame(0, { from, distance: 21 });
    const end = introFrame(1, { from, distance: 21 });
    expect(start.position.z).toBeGreaterThan(50);
    expect(start.altitude).toBe('space');
    expect(end.position.distanceTo(orbitCamera(21).position)).toBeCloseTo(0);
    expect(end).toMatchObject({ yaw: from.yaw, tilt: from.tilt, altitude: 'earth' });
  });
});

describe('durations', () => {
  it('keeps every trip under 3 seconds', () => {
    expect(DIVE_SECONDS).toBeLessThanOrEqual(3);
    expect(INTRO_SECONDS).toBeLessThanOrEqual(3);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/dive.test.js`
Expected: FAIL — cannot find `src/transitions/dive.js`.

- [ ] **Step 3: Write the keyframes**

Create `src/transitions/dive.js`:

```js
// Earth trips as pure keyframes (spec §10). Scenes apply them; tests check them.
import * as THREE from 'three';
import { EARTH_RADIUS, LAND_HEIGHT, shortestAngle } from '../earth/geo.js';
import { easeInOut, easeOut, span } from '../core/trip.js';

const { lerp, degToRad } = THREE.MathUtils;

export const ORBIT_FOV = 32;
export const DIVE_SECONDS = 2.8;
export const INTRO_SECONDS = 2.6;

const SURFACE = EARTH_RADIUS + LAND_HEIGHT;
const ORBIT_LOOK = new THREE.Vector3(0.7, 0.2, 0);
const NEAR_GAP = 2.1;                     // camera height above the land when the fall ends
const END_FOV = 14;
const END_ELEVATION = degToRad(40);       // final look-down angle, like the island view

/** Orbit view for a camera distance (see orbitDistance in geo.js). */
export function orbitCamera(distance) {
  return { position: new THREE.Vector3(0, 1.8, distance), target: ORBIT_LOOK.clone(), fov: ORBIT_FOV };
}

/**
 * The dive at t (0..1). `from` are the globe angles when it starts, `to` the angles that
 * make the place face the camera (+z). Rise plays diveFrame(1 - t).
 */
export function diveFrame(t, { from, to, distance }) {
  const turn = easeInOut(span(t, 0, 0.45));
  const fall = easeInOut(span(t, 0.15, 0.8));
  const unroll = easeInOut(span(t, 0.6, 1));

  const fov = lerp(ORBIT_FOV, END_FOV, unroll);
  // dolly zoom: back off as the lens narrows so the land keeps its size on screen
  const gap = (NEAR_GAP * Math.tan(degToRad(ORBIT_FOV / 2))) / Math.tan(degToRad(fov / 2));
  const elevation = lerp(Math.PI / 2, END_ELEVATION, unroll);
  const target = new THREE.Vector3(0, 0, SURFACE);
  const close = target.clone().add(new THREE.Vector3(0, -Math.cos(elevation), Math.sin(elevation)).multiplyScalar(gap));
  const orbit = orbitCamera(distance);

  return {
    yaw: lerp(from.yaw, shortestAngle(from.yaw, to.yaw), turn),
    tilt: lerp(from.tilt, to.tilt, turn),
    position: orbit.position.lerp(close, fall),
    target: orbit.target.lerp(target, fall),
    fov,
    flat: unroll,
    clouds: 1 - span(t, 0.55, 0.85),
    extras: 1 - span(t, 0.5, 0.8),
    altitude: t < 0.3 ? 'earth' : t < 0.97 ? 'sky' : 'land',
    ola: easeInOut(span(t, 0, 0.75)),
  };
}

/** First visit: glide in from deep space while Earth turns into its home position. */
export function introFrame(t, { from, distance }) {
  const k = easeOut(t);
  const orbit = orbitCamera(distance);
  return {
    yaw: from.yaw - 1.2 * (1 - k),
    tilt: from.tilt,
    position: new THREE.Vector3(0, lerp(7.8, orbit.position.y, k), lerp(distance * 3, distance, k)),
    target: orbit.target,
    fov: ORBIT_FOV,
    altitude: t < 0.5 ? 'space' : 'earth',
  };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/dive.test.js`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/transitions/dive.js tests/unit/dive.test.js
git commit -m "$(cat <<'EOF'
Add dive, rise and intro keyframes with a dolly-zoom unroll

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: The Earth scene

Puts it all together: globe, landmarks, clouds, space, Ola beside Earth, the turntable, picking, label anchors, and the dive / rise / intro trips. Also teaches the stage two small things: scenes can `attach()` to the canvas (for controls), and the app can run code after every frame (`onFrame`, for the HTML overlay).

The scene stays the only place that knows three.js: it hands the app **screen positions** for labels (via `anchors(size)`), so `main.js` never imports three.

**Files:**
- Create: `src/ui/project.js`, `src/scenes/earth.js`
- Modify: `src/scenes/index.js`, `src/core/renderer.js`
- Test: `tests/unit/earth-scene.test.js`, `tests/unit/scenes.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/earth-scene.test.js`:

```js
import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { createScene } from '../../src/scenes/earth.js';
import { projectAnchors } from '../../src/ui/project.js';
import { latLon, EARTH_RADIUS, orbitDistance } from '../../src/earth/geo.js';
import { SECTIONS } from '../../src/content/client.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 800, height: 600 };
const RECT = { left: 0, top: 0, ...SIZE };
const make = (opts = {}) => createScene({ ...SIZE, base: '/curiola/', ...opts });
const run = (view, seconds) => { for (let t = 0; t < seconds; t += 0.1) view.update(0.1); };

describe('projectAnchors', () => {
  it('turns world points into pixels and hides points behind the camera', () => {
    const camera = new THREE.PerspectiveCamera(50, 800 / 600, 0.1, 100);
    camera.position.set(0, 0, 10);
    camera.updateMatrixWorld();
    const [front, behind] = projectAnchors([
      { id: 'a', position: new THREE.Vector3(0, 0, 0), visible: true },
      { id: 'b', position: new THREE.Vector3(0, 0, 20), visible: true },
    ], camera, SIZE);
    expect(front).toMatchObject({ id: 'a', visible: true });
    expect(front.x).toBeCloseTo(400);
    expect(front.y).toBeCloseTo(300);
    expect(behind.visible).toBe(false);
  });
});

describe('Earth scene', () => {
  let view;
  beforeAll(() => {
    view = make();
    view.update(0);
  });

  it('has the globe, clouds, space and Ola waving beside Earth', () => {
    for (const name of ['Globe', 'Clouds', 'Space', 'Ola', 'OlaFlying']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    expect(view.scene.getObjectByName('Ola').userData.pose).toBe('wave');
    expect(view.scene.getObjectByName('Decor:nature')).toBeTruthy();
    expect(view.altitude).toBe('earth');
  });

  it('offers a label for every place and for unexplored land', () => {
    expect(view.labelItems).toContainEqual({ id: 'nature', kind: 'open', text: '🌿 Nature', href: '/curiola/nature/' });
    expect(view.labelItems).toContainEqual({ id: 'animals', kind: 'soon', text: '🐾 Animals' });
    expect(view.labelItems).toContainEqual({ id: 'moon', kind: 'soon', text: '🌙 Moon' });
    expect(view.labelItems).toContainEqual({ id: 'wild-east', kind: 'fog', text: '❓ Not explored yet' });
  });

  it('gives screen positions for labels and Ola, hiding the far side', () => {
    const points = view.anchors(SIZE);
    const byId = Object.fromEntries(points.map((p) => [p.id, p]));
    expect(byId.nature.visible).toBe(true);
    expect(byId.nature.x).toBeGreaterThan(0);
    expect(byId.nature.x).toBeLessThan(800);
    expect(byId.ola.visible).toBe(true);
    expect(byId['wild-east'].visible).toBe(false);
  });

  it('picks the continent under a screen point', () => {
    const globe = view.scene.getObjectByName('Globe');
    globe.updateMatrixWorld(true);
    const { lat, lon } = SECTIONS.nature.globe;
    const point = globe.localToWorld(latLon(lat, lon).multiplyScalar(EARTH_RADIUS + 0.12));
    view.camera.updateMatrixWorld();
    const p = point.project(view.camera);
    expect(view.pickAt(((p.x + 1) / 2) * 800, ((1 - p.y) / 2) * 600, RECT)).toBe('nature');
    expect(view.pickAt(2, 2, RECT)).toBeNull();
  });

  it('keeps the camera at orbit distance after a resize', () => {
    view.resize(400, 800);
    expect(view.camera.aspect).toBe(0.5);
    expect(view.camera.position.z).toBeGreaterThan(30);
    view.resize(800, 600);
  });
});

describe('Earth trips', () => {
  it('dives into a place: the land unrolls and Ola flies', async () => {
    const view = make();
    const trip = view.dive('nature');
    view.update(0.8);
    expect(view.scene.getObjectByName('OlaFlying').visible).toBe(true);
    expect(view.scene.getObjectByName('Ola').visible).toBe(false);
    run(view, 3);
    await trip.done;
    expect(view.unroll).toBe(1);
    expect(view.altitude).toBe('land');
    expect(view.anchors(SIZE).find((p) => p.id === 'nature').visible).toBe(false);
  });

  it('returns null for places it cannot dive into', () => {
    const view = make();
    expect(view.dive('moon')).toBeNull();
    expect(view.dive('nowhere')).toBeNull();
  });

  it('can start dived in and rise back to orbit', async () => {
    const view = make({ start: { from: 'nature' } });
    expect(view.unroll).toBe(1);
    const trip = view.rise('nature');
    run(view, 3);
    await trip.done;
    expect(view.unroll).toBe(0);
    expect(view.altitude).toBe('earth');
    expect(view.scene.getObjectByName('Ola').visible).toBe(true);
  });

  it('plays the intro from deep space', async () => {
    const view = make();
    const trip = view.intro();
    expect(view.camera.position.z).toBeGreaterThan(50);
    expect(view.altitude).toBe('space');
    trip.skip();
    await trip.done;
    expect(view.camera.position.z).toBeCloseTo(orbitDistance(800 / 600));
  });

  it('frees its GPU resources', () => {
    const view = make();
    const geometry = view.scene.getObjectByName('Ground').geometry;
    const dispose = vi.spyOn(geometry, 'dispose');
    view.dispose();
    expect(dispose).toHaveBeenCalled();
  });
});
```

In `tests/unit/scenes.test.js`, replace the `it.each(['earth', 'section', 'thing'])` test and the `'Ola waves on Earth…'` test with:

```js
  it.each(['section', 'thing'])('loads the preview scene for %s', async (level) => {
    const create = await loadScene(level);
    const view = create({ width: 800, height: 600, level });
    expect(view.scene).toBeInstanceOf(THREE.Scene);
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.scene.getObjectByName('Ola').userData.pose).toBe('idle');
    expect(view.scene.getObjectByName('LeafBoat')).toBeTruthy();
    view.resize(400, 400);
    expect(view.camera.aspect).toBe(1);
    expect(() => view.update(0.016)).not.toThrow();
    view.dispose();
  });

  it('loads the Earth scene for earth', async () => {
    const create = await loadScene('earth');
    const view = create({ width: 800, height: 600, level: 'earth' });
    expect(view.scene.getObjectByName('Globe')).toBeTruthy();
    expect(typeof view.dive).toBe('function');
    view.dispose();
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/earth-scene.test.js tests/unit/scenes.test.js`
Expected: FAIL — cannot find `src/scenes/earth.js`; the earth level still loads the preview.

- [ ] **Step 3: Write the projection helper**

Create `src/ui/project.js`:

```js
import * as THREE from 'three';

const v = new THREE.Vector3();

/**
 * World anchors → stage pixels. anchors: [{ id, position: Vector3, visible }].
 * The camera's world matrix must be current.
 */
export function projectAnchors(anchors, camera, { width, height }) {
  return anchors.map(({ id, position, visible }) => {
    v.copy(position).project(camera);
    const inFront = v.z > -1 && v.z < 1;
    return { id, x: ((v.x + 1) / 2) * width, y: ((1 - v.y) / 2) * height, visible: visible && inFront };
  });
}
```

- [ ] **Step 4: Write the Earth scene**

Create `src/scenes/earth.js`:

```js
// The Earth home (spec §6): one globe, continents from section data, Ola beside it.
import * as THREE from 'three';
import { SECTIONS } from '../content/client.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../earth/places.js';
import { createGlobe, SUN_DIRECTION } from '../earth/globe.js';
import { buildContinentDecor } from '../earth/landmarks.js';
import { addFlatten } from '../earth/flatten.js';
import { createClouds } from '../earth/clouds.js';
import { createSpace } from '../earth/space.js';
import { createTurntable, TILT_LIMIT } from '../earth/controls.js';
import { EARTH_RADIUS as R, placeAt, faceAngles, orbitDistance } from '../earth/geo.js';
import { diveFrame, introFrame, orbitCamera, DIVE_SECONDS, INTRO_SECONDS } from '../transitions/dive.js';
import { createTrip } from '../core/trip.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { createOla } from '../actors/ola.js';
import { projectAnchors } from '../ui/project.js';

const HOME = Object.freeze({ yaw: 0.25, tilt: 0.12 });   // Nature and Animals both in view
const OLA_HOME = new THREE.Vector3(-6.1, -2.3, 3.2);
const OLA_HEAD = new THREE.Vector3(0.1, 1.15, 0);
const prefersReducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function createScene({
  width,
  height,
  base = '/',
  start = null,
  onPick = () => {},
  reduceMotion = prefersReducedMotion,
  sections = SECTIONS,
}) {
  const rand = seeded(4);
  const places = toPlaces(sections);
  const onEarth = earthPlaces(places);
  const byId = new Map(places.map((p) => [p.id, p]));
  const fogLands = WILD_LANDS.filter((l) => l.fog);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#7f86c0', 0.8));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.6);
  sun.position.copy(SUN_DIRECTION).multiplyScalar(20);
  scene.add(sun);

  const globe = createGlobe([...onEarth, ...WILD_LANDS]);
  for (const place of onEarth) {
    const decor = buildContinentDecor(place, rand);
    decor.traverse((o) => { if (o.isMesh) addFlatten(o.material, globe.flatten, 'decor'); });
    globe.group.add(decor);
  }
  const clouds = createClouds(onEarth, WILD_LANDS, rand);
  globe.group.add(clouds.group);
  scene.add(globe.group);

  const space = createSpace(places.filter((p) => p.body).map((p) => p.body), rand);
  for (const p of places) {
    const body = p.body && space.objects.get(p.body);
    if (body) body.userData.place = p.id; // lets a tap on the Moon find its place
  }
  scene.add(space.group);

  const guide = createOla({ pose: 'wave' });
  guide.scale.setScalar(0.95);
  guide.position.copy(OLA_HOME);
  guide.rotation.y = 0.5;
  const flyer = createOla({ pose: 'fly' });
  flyer.name = 'OlaFlying';
  flyer.visible = false;
  soften(guide);
  soften(flyer);
  scene.add(guide, flyer);
  const flight = new THREE.QuadraticBezierCurve3(
    OLA_HOME.clone().add(new THREE.Vector3(0, 0.5, 0)),
    new THREE.Vector3(-3, 3.5, 9),
    new THREE.Vector3(0.7, -0.6, R + 1.0),
  );

  const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 200);
  const raycaster = new THREE.Raycaster();
  const angles = { ...HOME };
  let distance = orbitDistance(width / height);
  let altitude = 'earth';
  let trip = null;
  let controls = null;
  let dived = false;
  let time = 0;

  function applyCamera({ position, target, fov }) {
    camera.position.copy(position);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.lookAt(target);
  }

  function setUnroll(place) {
    globe.flatten.uCenter.value.copy(place.center);
    globe.flatten.uReach.value = place.radius * 1.3;
  }

  function applyDive(frame) {
    angles.yaw = frame.yaw;
    angles.tilt = frame.tilt;
    applyCamera(frame);
    globe.flatten.uFlat.value = frame.flat;
    globe.setExtras(frame.extras);
    clouds.setOpacity(frame.clouds);
    altitude = frame.altitude;
    guide.visible = frame.ola === 0;
    flyer.visible = frame.ola > 0;
    if (flyer.visible) {
      flyer.position.copy(flight.getPoint(frame.ola));
      flyer.scale.setScalar(THREE.MathUtils.lerp(0.9, 0.3, frame.ola));
      flyer.rotation.set(0.3, -0.5 + frame.ola * 0.5, 0);
    }
  }

  function run(next, onDone) {
    trip?.skip();
    trip = next;
    if (controls) controls.enabled = false;
    next.done.then(() => {
      if (trip !== next) return;
      trip = null;
      onDone?.();
    });
    return next;
  }

  const placeFor = (id) => {
    const place = byId.get(id);
    return place?.center ? place : null;
  };

  if (start?.from && placeFor(start.from)) {
    const place = placeFor(start.from);
    const to = faceAngles(place.center);
    setUnroll(place);
    applyDive(diveFrame(1, { from: to, to, distance }));
    dived = true;
  } else {
    applyCamera(orbitCamera(distance));
  }

  function pickAt(clientX, clientY, rect) {
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const [hit] = raycaster.intersectObjects([globe.ground, ...space.objects.values()], true);
    if (!hit) return null;
    if (hit.object === globe.ground) {
      const dir = globe.group.worldToLocal(hit.point.clone()).normalize();
      return placeAt(dir, onEarth)?.id ?? null;
    }
    let object = hit.object;
    while (object && !object.userData.place) object = object.parent;
    return object?.userData.place ?? null;
  }

  const anchorDefs = [
    ...onEarth.map((p) => ({ id: p.id, dir: p.center, lift: p.status === 'open' ? 1.0 : 0.7 })),
    ...fogLands.map((l) => ({ id: l.id, dir: l.center, lift: 0.75 })),
  ];
  const normal = new THREE.Vector3();
  const toCamera = new THREE.Vector3();

  function anchors(size) {
    globe.group.updateMatrixWorld();
    camera.updateMatrixWorld();
    const list = anchorDefs.map(({ id, dir, lift }) => {
      const position = dir.clone().multiplyScalar(R + lift).applyMatrix4(globe.group.matrixWorld);
      normal.copy(dir).applyQuaternion(globe.group.quaternion);
      toCamera.copy(camera.position).sub(position).normalize();
      return { id, position, visible: !dived && normal.dot(toCamera) > 0.2 };
    });
    for (const p of places) {
      if (p.body && space.anchors.has(p.body)) list.push({ id: p.id, position: space.anchors.get(p.body), visible: !dived });
    }
    list.push({ id: 'ola', position: guide.position.clone().add(OLA_HEAD), visible: guide.visible });
    return projectAnchors(list, camera, size);
  }

  const labelItems = [
    ...places.map((p) => (p.status === 'open'
      ? { id: p.id, kind: 'open', text: `${p.emoji} ${p.name}`, href: `${base}${p.id}/` }
      : { id: p.id, kind: 'soon', text: `${p.emoji} ${p.name}` })),
    ...fogLands.map((l) => ({ id: l.id, kind: 'fog', text: '❓ Not explored yet' })),
  ];

  return {
    scene,
    camera,
    labelItems,
    anchors,
    pickAt,
    get altitude() { return altitude; },
    get unroll() { return globe.flatten.uFlat.value; },

    attach(element) {
      controls = createTurntable(element, angles, {
        onTap: (x, y) => { const id = pickAt(x, y, element.getBoundingClientRect()); if (id) onPick(id); },
        onZoomIn: (x, y) => { const id = pickAt(x, y, element.getBoundingClientRect()); if (id) onPick(id); },
        reduceMotion,
      });
      controls.enabled = !trip && !dived;
      return () => {
        controls?.detach();
        controls = null;
      };
    },

    /** Fly down into a place. Returns the trip, or null when the place is not on Earth. */
    dive(id) {
      const place = placeFor(id);
      if (!place) return null;
      setUnroll(place);
      const from = { ...angles };
      const to = faceAngles(place.center);
      return run(createTrip({ duration: DIVE_SECONDS, onUpdate: (t) => applyDive(diveFrame(t, { from, to, distance })) }), () => {
        dived = true;
      });
    },

    /** The dive in reverse: from the place's flat land back up to orbit. */
    rise(id) {
      const place = placeFor(id);
      if (!place) return null;
      setUnroll(place);
      const to = faceAngles(place.center);
      const back = { yaw: to.yaw, tilt: THREE.MathUtils.clamp(to.tilt, -TILT_LIMIT, TILT_LIMIT) };
      dived = false;
      return run(createTrip({ duration: DIVE_SECONDS, onUpdate: (t) => applyDive(diveFrame(1 - t, { from: back, to, distance })) }), () => {
        if (controls) controls.enabled = true;
      });
    },

    /** First visit: glide in from deep space. */
    intro() {
      const from = { ...angles };
      return run(createTrip({
        duration: INTRO_SECONDS,
        onUpdate: (t) => {
          const frame = introFrame(t, { from, distance });
          angles.yaw = frame.yaw;
          angles.tilt = frame.tilt;
          applyCamera(frame);
          altitude = frame.altitude;
        },
      }), () => {
        if (controls) controls.enabled = true;
      });
    },

    resize(w, h) {
      camera.aspect = w / h;
      distance = orbitDistance(w / h);
      if (!trip && !dived) applyCamera(orbitCamera(distance));
      else camera.updateProjectionMatrix();
    },

    update(dt) {
      time += dt;
      if (trip) trip.advance(dt);
      else controls?.update(dt);
      globe.group.rotation.set(angles.tilt, angles.yaw, 0);
      if (reduceMotion()) return;
      clouds.update(dt);
      space.update(dt);
      guide.position.y = OLA_HOME.y + Math.sin(time * 1.4) * 0.08;
    },

    dispose() {
      controls?.detach();
      disposeObject(scene);
    },
  };
}
```

- [ ] **Step 5: Point the earth level at the new scene**

Replace `src/scenes/index.js` with:

```js
// One lazy chunk per level. Parts 3–4 point section and thing at their real scenes.
const LOADERS = {
  earth: () => import('./earth.js'),
  section: () => import('./preview.js'),
  thing: () => import('./preview.js'),
};

/** Resolve the scene factory for a level, or null when the level has no 3D. */
export async function loadScene(level) {
  const load = LOADERS[level];
  if (!load) return null;
  const module = await load();
  return module.createScene;
}
```

- [ ] **Step 6: Give the stage `attach()` and `onFrame()`**

In `src/core/renderer.js`, update the JSDoc at the top to:

```js
/**
 * The single WebGL stage. Scenes are objects with
 * { scene, camera, resize(w, h), update(dt), dispose() } and optionally
 * attach(canvas) → detach(), called while the scene is on stage.
 */
```

Replace `const loop = createLoop();` and `let current = null;` with:

```js
  const loop = createLoop();
  const frameListeners = new Set();
  let current = null;
  let detach = null;
```

Replace the `loop.add(…)` block with:

```js
  loop.add((dt) => {
    if (!current) return;
    current.update(dt);
    renderer.render(current.scene, current.camera);
    for (const listener of frameListeners) listener(current);
  });
```

and replace the returned object's `setScene` and `destroy`, and add `onFrame`:

```js
    setScene(next) {
      detach?.();
      detach = null;
      current?.dispose();
      current = next;
      if (current) {
        detach = current.attach?.(renderer.domElement) ?? null;
        resize();
        loop.start();
      } else {
        loop.stop();
        renderer.clear();
      }
    },
    /** Run `listener(scene)` after every rendered frame. Returns an unsubscribe function. */
    onFrame(listener) {
      frameListeners.add(listener);
      return () => frameListeners.delete(listener);
    },
    destroy() {
      loop.stop();
      detach?.();
      detach = null;
      current?.dispose();
      current = null;
      frameListeners.clear();
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.dispose();
      renderer.domElement.remove();
    },
```

- [ ] **Step 7: Run all unit tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 8: Look at it**

Run: `npm run dev`, open `http://localhost:5173/curiola/`. Expected: the globe with Nature (green, volcano, mountain, rainbow, trees) facing left of centre, Animals under clouds on the right, the Moon and station on the right, Ola waving at the lower left. Dragging spins the globe; the tilt stops at ±25°. (Labels and the dive come in Tasks 11–15.) Stop the server.

- [ ] **Step 9: Commit**

```bash
git add src/ui/project.js src/scenes/earth.js src/scenes/index.js src/core/renderer.js tests/unit/earth-scene.test.js tests/unit/scenes.test.js
git commit -m "$(cat <<'EOF'
Add the Earth scene with picking, label anchors and dive/rise/intro trips

- Stage scenes can attach to the canvas; the app can hook every frame
- The earth level now loads the globe instead of the preview island

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 11: Labels

Every place on Earth gets a real HTML label in `#overlay`: a link for open places (the router turns a click or Enter into the dive), a button for soon places, and plain text over unexplored land. Labels follow the globe each frame, hide on the far side (which also takes them out of the Tab order), and push each other up so none overlap.

**Files:**
- Create: `src/ui/labels.js`
- Test: `tests/unit/labels.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/labels.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { deoverlap, createLabels } from '../../src/ui/labels.js';

describe('deoverlap', () => {
  it('leaves labels that do not touch where they are', () => {
    expect(deoverlap([{ x: 100, y: 100, w: 80, h: 40 }, { x: 300, y: 100, w: 80, h: 40 }])).toEqual([0, 0]);
  });

  it('pushes the higher of two overlapping labels up', () => {
    const offsets = deoverlap([{ x: 100, y: 100, w: 80, h: 40 }, { x: 110, y: 90, w: 80, h: 40 }]);
    expect(offsets[0]).toBe(0);
    expect(offsets[1]).toBe(-(90 - (100 - 40)) - 4);
  });

  it('stacks three labels in a column', () => {
    const boxes = [0, 1, 2].map((i) => ({ x: 100, y: 200 - i, w: 80, h: 40 }));
    const tops = deoverlap(boxes).map((dy, i) => boxes[i].y - boxes[i].h + dy);
    const sorted = [...tops].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i] - sorted[i - 1]).toBeGreaterThanOrEqual(44);
  });
});

describe('createLabels', () => {
  let container, onSoon, labels;
  const ITEMS = [
    { id: 'nature', kind: 'open', text: '🌿 Nature', href: '/curiola/nature/' },
    { id: 'animals', kind: 'soon', text: '🐾 Animals' },
    { id: 'wild-east', kind: 'fog', text: '❓ Not explored yet' },
  ];

  beforeEach(() => {
    container = document.createElement('div');
    onSoon = vi.fn();
    labels = createLabels(container, { onSoon });
    labels.set(ITEMS);
  });

  const tag = (id) => container.querySelector(`[data-id="${id}"]`);

  it('makes a link for open places, a button for soon places and text for fog', () => {
    expect(tag('nature').tagName).toBe('A');
    expect(tag('nature').getAttribute('href')).toBe('/curiola/nature/');
    expect(tag('nature').className).toBe('tag open');
    expect(tag('animals').tagName).toBe('BUTTON');
    expect(tag('animals').textContent).toBe('🐾 Animals soon');
    expect(tag('wild-east').tagName).toBe('SPAN');
  });

  it('starts hidden and shows labels that are on the visible side', () => {
    expect(tag('nature').hidden).toBe(true);
    labels.place([{ id: 'nature', x: 200, y: 150, visible: true }, { id: 'animals', x: 0, y: 0, visible: false }]);
    expect(tag('nature').hidden).toBe(false);
    expect(tag('nature').style.transform).toBe('translate(200px, 150px)');
    expect(tag('animals').hidden).toBe(true);
  });

  it('tells the app when a soon place is pressed', () => {
    tag('animals').click();
    expect(onSoon).toHaveBeenCalledWith('animals');
  });

  it('can make a label glow', () => {
    labels.glow('nature');
    expect(tag('nature').classList.contains('glow')).toBe(true);
    labels.glow('nature', false);
    expect(tag('nature').classList.contains('glow')).toBe(false);
  });

  it('replaces all labels on set() and clears them with an empty list', () => {
    labels.set([ITEMS[0]]);
    expect(container.querySelectorAll('.tag')).toHaveLength(1);
    labels.set([]);
    expect(container.querySelectorAll('.tag')).toHaveLength(0);
  });
});
```

(In jsdom every element measures 0 × 0, so the transform is just the anchor point.)

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/labels.test.js`
Expected: FAIL — cannot find `src/ui/labels.js`.

- [ ] **Step 3: Write the labels**

Create `src/ui/labels.js`:

```js
// HTML labels over the 3D world (spec §15: real buttons and links, reachable by Tab).

/**
 * Push overlapping labels up so none cover another. Boxes are anchored at their
 * bottom centre: { x, y, w, h } in pixels. Returns a y offset (≤ 0) per box.
 */
export function deoverlap(boxes, gap = 4) {
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].y - boxes[a].y);
  const offsets = boxes.map(() => 0);
  const placed = [];
  for (const i of order) {
    const b = boxes[i];
    let rect = { left: b.x - b.w / 2, right: b.x + b.w / 2, top: b.y - b.h, bottom: b.y };
    for (let tries = 0; tries < 6; tries++) {
      const hit = placed.find((p) =>
        rect.left < p.right + gap && rect.right > p.left - gap && rect.top < p.bottom + gap && rect.bottom > p.top - gap);
      if (!hit) break;
      const dy = rect.bottom - hit.top + gap;
      rect = { ...rect, top: rect.top - dy, bottom: rect.bottom - dy };
      offsets[i] -= dy;
    }
    placed.push(rect);
  }
  return offsets;
}

function makeTag(item, onSoon) {
  let el;
  if (item.kind === 'open') {
    el = document.createElement('a');
    el.href = item.href;
  } else if (item.kind === 'soon') {
    el = document.createElement('button');
    el.type = 'button';
    el.addEventListener('click', () => onSoon(item.id));
  } else {
    el = document.createElement('span');
  }
  el.className = `tag ${item.kind}`;
  el.dataset.id = item.id;
  el.textContent = item.text;
  if (item.kind === 'soon') {
    const small = document.createElement('small');
    small.textContent = 'soon';
    el.append(' ', small);
  }
  el.hidden = true;
  return el;
}

/**
 * Labels inside `container`. set(items) builds them ({ id, kind: open|soon|fog, text, href? });
 * place(points) moves them each frame (points: { id, x, y, visible } in stage pixels).
 */
export function createLabels(container, { onSoon = () => {} } = {}) {
  const root = document.createElement('div');
  root.className = 'tags';
  container.append(root);
  let entries = new Map();

  return {
    element: root,
    set(items) {
      root.replaceChildren();
      entries = new Map();
      for (const item of items) {
        const el = makeTag(item, onSoon);
        root.append(el);
        entries.set(item.id, { el, w: 0, h: 0, visible: false });
      }
    },
    place(points) {
      const shown = [];
      for (const p of points) {
        const entry = entries.get(p.id);
        if (!entry) continue;
        if (entry.visible !== p.visible) {
          entry.el.hidden = !p.visible;
          entry.visible = p.visible;
        }
        if (!p.visible) continue;
        if (!entry.w) {
          entry.w = entry.el.offsetWidth;
          entry.h = entry.el.offsetHeight;
        }
        shown.push({ entry, x: p.x, y: p.y });
      }
      const offsets = deoverlap(shown.map(({ entry, x, y }) => ({ x, y, w: entry.w, h: entry.h })));
      shown.forEach(({ entry, x, y }, i) => {
        const left = Math.round(x - entry.w / 2);
        const top = Math.round(y - entry.h - (entry.h ? 8 : 0) + offsets[i]);
        entry.el.style.transform = `translate(${left}px, ${top}px)`;
      });
    },
    glow(id, on = true) {
      entries.get(id)?.el.classList.toggle('glow', on);
    },
  };
}
```

(The 8 px lift leaves room for the label's little pointer.)

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/labels.test.js`
Expected: PASS (8 tests).

- [ ] **Step 5: Commit**

```bash
git add src/ui/labels.js tests/unit/labels.test.js
git commit -m "$(cat <<'EOF'
Add HTML place labels that follow the globe and never overlap

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 12: Bubble, altitude bar, passport and the Earth layout

Ola's speech bubble, the altitude bar (Space / Earth / Sky / Land), the Explorer passport, and the CSS that makes the globe fill the screen with the facts panel floating on it.

**Files:**
- Create: `src/ui/bubble.js`, `src/ui/altitude-bar.js`, `src/ui/passport.js`
- Modify: `src/styles/tokens.css`, `src/styles/base.css`
- Test: `tests/unit/overlay-ui.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/overlay-ui.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createBubble } from '../../src/ui/bubble.js';
import { createAltitudeBar, altitudeFor } from '../../src/ui/altitude-bar.js';
import { createPassport, passportSummary } from '../../src/ui/passport.js';
import { createProgress } from '../../src/state/progress.js';

describe('createBubble', () => {
  it('says something politely, then hides after a while', () => {
    vi.useFakeTimers();
    const container = document.createElement('div');
    const bubble = createBubble(container);
    expect(bubble.element.getAttribute('role')).toBe('status');
    bubble.say('Hi!', { seconds: 2 });
    expect(bubble.element.textContent).toBe('Hi!');
    expect(bubble.element.classList.contains('is-hidden')).toBe(false);
    vi.advanceTimersByTime(2100);
    expect(bubble.element.classList.contains('is-hidden')).toBe(true);
    vi.useRealTimers();
  });

  it('follows a point, or docks in the corner when there is none', () => {
    const bubble = createBubble(document.createElement('div'));
    bubble.place({ x: 120.4, y: 80.6, visible: true });
    expect(bubble.element.classList.contains('docked')).toBe(false);
    expect(bubble.element.style.transform).toContain('translate(120px, 81px)');
    bubble.place(null);
    expect(bubble.element.classList.contains('docked')).toBe(true);
  });
});

describe('altitude bar', () => {
  it('maps levels to altitudes', () => {
    expect(altitudeFor('earth')).toBe('earth');
    expect(altitudeFor('section')).toBe('land');
    expect(altitudeFor('thing')).toBe('land');
    expect(altitudeFor('list')).toBeNull();
  });

  it('marks where you are', () => {
    const container = document.createElement('div');
    const bar = createAltitudeBar(container);
    bar.set('sky');
    expect(container.querySelector('[aria-current="location"]').textContent).toContain('Sky');
    expect(container.querySelectorAll('[aria-current]')).toHaveLength(1);
    bar.set(null);
    expect(bar.element.hidden).toBe(true);
  });
});

describe('passport', () => {
  const sections = [
    { id: 'nature', name: 'Nature', emoji: '🌿' },
    { id: 'animals', name: 'Animals', emoji: '🐾' },
  ];
  const storage = () => ({ data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = v; } });

  it('summarises stamps', () => {
    expect(passportSummary(sections, ['nature'])).toEqual({
      items: [
        { id: 'nature', name: 'Nature', emoji: '🌿', done: true },
        { id: 'animals', name: 'Animals', emoji: '🐾', done: false },
      ],
      visited: 1,
      total: 2,
    });
  });

  let button, panel, progress;
  beforeEach(() => {
    document.body.innerHTML = '<button class="passport-btn" aria-expanded="false" hidden>Passport</button><section id="passport" hidden></section><p id="outside">x</p>';
    button = document.querySelector('.passport-btn');
    panel = document.getElementById('passport');
    progress = createProgress({ storage: storage() });
    createPassport({ button, panel, sections, progress });
  });

  it('shows the pill and opens and closes the card', () => {
    expect(button.hidden).toBe(false);
    button.click();
    expect(panel.hidden).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(panel.hidden).toBe(true);
    button.click();
    document.getElementById('outside').click();
    expect(panel.hidden).toBe(true);
  });

  it('updates when a place is stamped', () => {
    expect(panel.textContent).toContain('0 of 2 places visited');
    progress.stamp('nature');
    expect(panel.querySelectorAll('.stamp.done')).toHaveLength(1);
    expect(panel.textContent).toContain('1 of 2 places visited');
    expect(panel.textContent).toContain('Nature: visited');
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/overlay-ui.test.js`
Expected: FAIL — cannot find `src/ui/bubble.js`.

- [ ] **Step 3: Write the bubble**

Create `src/ui/bubble.js`:

```js
/** Ola's speech bubble. role="status" makes screen readers read it politely (spec §15). */
export function createBubble(container, { setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
  const el = document.createElement('p');
  el.className = 'bubble is-hidden docked';
  el.setAttribute('role', 'status');
  container.append(el);
  let timer = null;
  const hide = () => el.classList.add('is-hidden');

  return {
    element: el,
    say(text, { seconds = 7 } = {}) {
      clearTimer(timer);
      el.textContent = text;
      el.classList.remove('is-hidden');
      timer = seconds ? setTimer(hide, seconds * 1000) : null;
    },
    hide() {
      clearTimer(timer);
      hide();
    },
    /** Sit above a screen point (Ola's head), or dock in the corner without one. */
    place(point) {
      if (!point?.visible) {
        el.classList.add('docked');
        el.style.transform = '';
        return;
      }
      el.classList.remove('docked');
      el.style.transform = `translate(${Math.round(point.x)}px, ${Math.round(point.y)}px) translate(-22%, calc(-100% - 10px))`;
    },
  };
}
```

- [ ] **Step 4: Write the altitude bar**

Create `src/ui/altitude-bar.js`:

```js
export const ALTITUDES = Object.freeze([
  { id: 'space', icon: '🚀', label: 'Space' },
  { id: 'earth', icon: '🌍', label: 'Earth' },
  { id: 'sky', icon: '☁️', label: 'Sky' },
  { id: 'land', icon: '🌳', label: 'Land' },
]);

const BY_LEVEL = { earth: 'earth', section: 'land', thing: 'land' };

/** Altitude for a page level; null for pages without a world (list, 404). */
export const altitudeFor = (level) => BY_LEVEL[level] ?? null;

/** The always-visible "where am I" bar (spec §10). */
export function createAltitudeBar(container) {
  const list = document.createElement('ol');
  list.className = 'alt';
  list.setAttribute('aria-label', 'Where you are');
  for (const a of ALTITUDES) {
    const item = document.createElement('li');
    item.dataset.id = a.id;
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = a.icon;
    item.append(icon, ` ${a.label}`);
    list.append(item);
  }
  container.append(list);
  let current;

  return {
    element: list,
    set(id) {
      if (id === current) return;
      current = id;
      list.hidden = !id;
      for (const item of list.children) {
        if (item.dataset.id === id) item.setAttribute('aria-current', 'location');
        else item.removeAttribute('aria-current');
      }
    },
  };
}
```

- [ ] **Step 5: Write the passport**

Create `src/ui/passport.js`:

```js
import { esc } from '../pages/html.js';

/** Stamps for every place, in order. */
export function passportSummary(sections, stamps) {
  const items = sections.map((s) => ({ id: s.id, name: s.name, emoji: s.emoji, done: stamps.includes(s.id) }));
  return { items, visited: items.filter((i) => i.done).length, total: items.length };
}

/** The header pill and its card. Needs JavaScript (progress lives in localStorage), so the pill starts hidden. */
export function createPassport({ button, panel, sections, progress, doc = document }) {
  if (!button || !panel) return null;

  function render() {
    const { items, visited, total } = passportSummary(sections, progress.get().stamps);
    const stamps = items
      .map((i) => `<li class="stamp${i.done ? ' done' : ''}" title="${esc(i.name)}"><span aria-hidden="true">${esc(i.emoji)}</span><span class="sr-only">${esc(i.name)}: ${i.done ? 'visited' : 'not yet'}</span></li>`)
      .join('');
    panel.innerHTML = `<h2><span aria-hidden="true">🛂</span> Explorer passport</h2><ul class="stamps">${stamps}</ul><p>${visited} of ${total} places visited</p>`;
  }

  function open(on) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
  }

  button.hidden = false;
  button.addEventListener('click', () => open(panel.hidden));
  doc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      open(false);
      button.focus();
    }
  });
  doc.addEventListener('click', (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) open(false);
  });
  progress.subscribe(render);
  render();
  return { open, render };
}
```

- [ ] **Step 6: Add the styles**

In `src/styles/tokens.css`, add inside `:root` after `--night`:

```css
  --space-top: #1f2650;
  --space-bottom: #2e3166;
```

In `src/styles/base.css`, change the `.pill` rule so pills always have dark text (they sit on the dark Earth header too):

```css
.pill { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 10px 16px; border-radius: 999px; font-weight: 800; text-decoration: none; color: var(--ink); background: var(--cream); box-shadow: var(--shadow-pill); }
```

and append at the end of `src/styles/base.css`:

```css
/* ---------- Earth home, overlay, passport (Part 2) ---------- */
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

/* Earth: the globe fills the screen and the panel floats on it */
.webgl body[data-level="earth"] {
  display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr);
  height: 100vh; height: 100dvh; overflow: hidden; color: var(--ink);
  background:
    radial-gradient(circle at 18% 28%, rgba(186, 150, 255, 0.22), transparent 38%),
    radial-gradient(circle at 85% 75%, rgba(110, 205, 230, 0.16), transparent 42%),
    linear-gradient(var(--space-top), var(--space-bottom));
}
.webgl body[data-level="earth"] .bar { background: transparent; border-color: rgba(255, 253, 248, 0.12); color: var(--cream); position: relative; z-index: 3; }
.webgl body[data-level="earth"] .crumbs, .webgl body[data-level="earth"] .crumbs [aria-current] { color: var(--cream); }
.webgl body[data-level="earth"] .world { grid-row: 2; grid-column: 1; height: auto; min-height: 0; background: transparent; }
.webgl body[data-level="earth"] #panel {
  grid-row: 2; grid-column: 1; align-self: end; justify-self: start; position: relative; z-index: 2;
  width: min(360px, calc(100% - 48px)); max-height: calc(100% - 48px); overflow: auto;
  margin: 0 0 24px 24px; padding: 18px 20px; background: var(--cream);
  border-radius: var(--radius-lg); box-shadow: 0 10px 30px rgba(20, 24, 52, 0.35);
}
.webgl body[data-level="earth"] #panel h1 { font-size: 30px; letter-spacing: -0.5px; }
.webgl body[data-level="earth"] #panel .lead { font-size: 17px; margin: 6px 0 4px; }
body[data-level="earth"] #stage canvas { touch-action: none; cursor: grab; }
@media (max-width: 899px) {
  .webgl body[data-level="earth"] #panel { justify-self: stretch; width: auto; max-height: 40%; margin: 0; border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
}

/* place labels */
.tags { position: absolute; inset: 0; transition: opacity 200ms ease; }
html[data-trip] .tags { opacity: 0; }
html[data-trip] .tag { pointer-events: none; }
.tag {
  --tag-bg: var(--cream);
  position: absolute; left: 0; top: 0; pointer-events: auto;
  display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 8px 14px;
  border: 0; border-radius: 999px; font: inherit; font-size: 16px; font-weight: 800; white-space: nowrap;
  text-decoration: none; color: var(--ink); background: var(--tag-bg);
  box-shadow: 0 3px 0 rgba(0, 0, 0, 0.18); cursor: pointer; will-change: transform;
}
.tag::after { content: ""; position: absolute; left: 50%; bottom: -6px; margin-left: -7px; border: 7px solid transparent; border-top-color: var(--tag-bg); border-bottom: 0; }
.tag.open { --tag-bg: var(--leaf-strong); color: #fff; font-size: 17px; }
.tag.soon { --tag-bg: rgba(255, 253, 248, 0.92); color: var(--ink2); }
.tag.fog { --tag-bg: rgba(43, 58, 85, 0.82); color: #e6e9f5; cursor: default; pointer-events: none; }
.tag small { font-size: 11px; font-weight: 800; background: #eef2f8; color: var(--ink2); padding: 2px 6px; border-radius: 6px; }
.tag:focus-visible { outline: 3px solid var(--sun); outline-offset: 3px; }
.tag.glow { animation: tag-glow 1.6s ease-in-out infinite; }
@keyframes tag-glow { 50% { box-shadow: 0 0 0 8px rgba(244, 196, 85, 0.45), 0 3px 0 rgba(0, 0, 0, 0.18); } }

/* Ola's bubble */
.bubble {
  position: absolute; left: 0; top: 0; z-index: 3; max-width: 240px; margin: 0; padding: 10px 14px;
  border-radius: 16px; background: var(--cream); color: var(--ink); font-weight: 800; line-height: 1.35;
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25); pointer-events: none; transition: opacity 200ms ease;
}
.bubble::before { content: ""; position: absolute; left: 22%; bottom: -7px; border: 7px solid transparent; border-top-color: var(--cream); border-bottom: 0; }
.bubble.docked { left: 16px; top: 16px; }
.bubble.docked::before { display: none; }
.bubble.is-hidden { opacity: 0; visibility: hidden; }

/* altitude bar */
.alt {
  position: absolute; right: 16px; top: 50%; transform: translateY(-50%); z-index: 2; margin: 0; padding: 10px 8px;
  list-style: none; display: flex; flex-direction: column; gap: 4px;
  background: rgba(255, 253, 248, 0.92); border-radius: 20px; box-shadow: 0 6px 18px rgba(0, 0, 0, 0.2);
}
.alt li { width: 72px; padding: 6px 0; border-radius: 12px; text-align: center; font-size: 12px; font-weight: 800; color: var(--ink2); }
.alt li[aria-current] { background: var(--coral-strong); color: #fff; }
@media (max-width: 899px) {
  .alt { top: 12px; right: 12px; transform: none; flex-direction: row; padding: 6px; }
  .alt li { width: auto; padding: 4px 8px; }
}

/* passport */
.passport-btn { border: 0; font: inherit; font-weight: 800; cursor: pointer; }
.passport {
  position: absolute; right: 24px; top: 76px; z-index: 5; width: 260px; padding: 14px 16px;
  background: var(--cream); color: var(--ink); border-radius: var(--radius); box-shadow: 0 8px 24px rgba(20, 24, 52, 0.25);
}
.passport h2 { font-size: 16px; margin: 0; }
.stamps { list-style: none; display: flex; flex-wrap: wrap; gap: 6px; padding: 0; margin: 10px 0 6px; }
.stamp { width: 40px; height: 40px; display: grid; place-items: center; font-size: 18px; border-radius: 50%; border: 2px dashed #d8cfbf; opacity: 0.55; }
.stamp.done { opacity: 1; border: 2px solid var(--leaf); background: var(--leaf-bg); }
.passport p { margin: 0; font-size: 13px; color: var(--ink2); }

/* soft cloud cover used to hide the cut between scenes (and as the reduced-motion crossfade) */
.cover {
  position: absolute; inset: 0; z-index: 4; pointer-events: none; opacity: 0; transition: opacity 250ms ease;
  background: radial-gradient(circle at 50% 45%, #ffffff 0%, #eef6f8 55%, #d7ebf2 100%);
}
.cover.on { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .cover { transition-duration: 150ms; }
  .tag.glow { animation: none; box-shadow: 0 0 0 4px rgba(244, 196, 85, 0.6); }
}
```

- [ ] **Step 7: Run the test**

Run: `npx vitest run tests/unit/overlay-ui.test.js`
Expected: PASS (7 tests).

- [ ] **Step 8: Commit**

```bash
git add src/ui/bubble.js src/ui/altitude-bar.js src/ui/passport.js src/styles/tokens.css src/styles/base.css tests/unit/overlay-ui.test.js
git commit -m "$(cat <<'EOF'
Add Ola's bubble, the altitude bar, the passport and the Earth layout

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 13: Router tells the trip where it goes

The router passes `{ from, to }` (the current and next page's level, section and slug) to the transition, so the director can choose dive, rise or fade. Back no longer jumps to the top of the page.

**Files:**
- Modify: `src/router.js`
- Test: `tests/unit/router.test.js`

- [ ] **Step 1: Write the failing tests**

Add inside `describe('createRouter', …)` in `tests/unit/router.test.js`:

```js
  it('tells the transition where the trip starts and ends', async () => {
    const transition = vi.fn((swap) => swap());
    const r = makeRouter({ transition });
    await r.navigate('/curiola/nature/');
    expect(transition).toHaveBeenCalledWith(expect.any(Function), {
      from: { level: 'earth', section: undefined, slug: undefined },
      to: { level: 'section', section: undefined, slug: undefined },
    });
  });

  it('scrolls to the top for new pages but not on Back', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const onRoute = vi.fn();
    const r = makeRouter({ onRoute, fetchPage: ok(NATURE) });
    r.start();
    await r.navigate('/curiola/nature/');
    expect(scrollTo).toHaveBeenCalledTimes(1);
    window.history.replaceState({}, '', '/curiola/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalledTimes(2));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    scrollTo.mockRestore();
  });
```

Add a test for the exported helper at the end of the file:

```js
describe('routeOf', () => {
  it('reads the route from a body element', () => {
    show(VOLCANO);
    expect(routeOf(document.body)).toEqual({ level: 'thing', section: undefined, slug: 'volcano' });
  });
});
```

and change the import line to:

```js
import { applyPage, isInternalLink, createRouter, routeOf } from '../../src/router.js';
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/router.test.js`
Expected: FAIL — `routeOf` is not exported; the transition gets one argument; Back scrolls.

- [ ] **Step 3: Update the router**

In `src/router.js`, add below `const ROUTE_KEYS = …`:

```js
/** The route a page describes, from its <body data-level/section/slug>. */
export function routeOf(body) {
  const { level, section, slug } = body.dataset;
  return { level, section, slug };
}
```

At the end of `applyPage`, replace:

```js
  const { level, section, slug } = doc.body.dataset;
  return { level, section, slug };
```

with:

```js
  return routeOf(doc.body);
```

Update the `createRouter` JSDoc-free signature comment by adding this line above `export function createRouter`:

```js
/** transition(swap, { from, to }) must call swap() once; it decides how the change looks. */
```

and replace the body of `navigate`'s `try` block with:

```js
      const { html, url } = await fetchPage(href);
      if (latest !== ticket) return;
      const next = new win.DOMParser().parseFromString(html, 'text/html');
      if (!next.querySelector('#panel')) throw new Error('Page has no #panel');
      const trip = { from: routeOf(doc.body), to: routeOf(next.body) };
      let route;
      await transition(() => { if (latest === ticket) route = applyPage(doc, next); }, trip);
      if (latest !== ticket) return;
      if (push) {
        win.history.pushState({ curiola: true }, '', url);
        win.scrollTo?.(0, 0);
      }
      current = pageKey(win.location);
      doc.getElementById('panel')?.focus({ preventScroll: true });
      onRoute(route);
```

- [ ] **Step 4: Run the tests**

Run: `npx vitest run tests/unit/router.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/router.js tests/unit/router.test.js
git commit -m "$(cat <<'EOF'
Pass from/to routes to the transition; keep scroll position on Back

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 14: The director

The director owns the stage and decides how each page change looks:

| From → to | Trip |
|---|---|
| Earth → section | **dive**: the Earth scene flies down (≤ 3 s) while the section scene loads; a soft cloud cover hides the cut |
| section → Earth | **rise**: the Earth scene is built already dived in, the cover lifts, and it flies back up |
| anything else, or reduced motion | **fade**: the panel fades and the cover crossfades the 3D (≈ 300 ms) |

Every trip can be skipped by a tap or a key. A newer navigation always wins: older trips skip to their end and throw away the scene they built.

**Files:**
- Create: `src/app/director.js`
- Test: `tests/unit/director.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/director.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createDirector, tripKind, sceneKey } from '../../src/app/director.js';

const EARTH = { level: 'earth' };
const NATURE = { level: 'section', section: 'nature' };
const VOLCANO = { level: 'thing', section: 'nature', slug: 'volcano' };
const LIST = { level: 'list' };

function fakeTrip() {
  let finish;
  const done = new Promise((r) => { finish = r; });
  return { done, skip: vi.fn(() => finish()), finish };
}

let stage, built, loadScene, world;
function makeView(level, opts) {
  const view = { level, opts, dispose: vi.fn() };
  if (level === 'earth') {
    view.dive = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    view.rise = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    view.intro = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
  }
  built.push(view);
  return view;
}

beforeEach(() => {
  document.body.innerHTML = '<div class="world"></div><main id="panel"></main>';
  delete document.documentElement.dataset.scene;
  delete document.documentElement.dataset.lastTrip;
  world = document.querySelector('.world');
  built = [];
  stage = { size: () => ({ width: 800, height: 600 }), setScene: vi.fn() };
  loadScene = vi.fn(async (level) => (level === 'list' ? null : (opts) => makeView(level, opts)));
});

const make = (overrides = {}) => createDirector({
  stage, loadScene, world, wait: () => Promise.resolve(), reduceMotion: () => false, ...overrides,
});
const root = () => document.documentElement;

describe('tripKind', () => {
  it('dives from Earth into a section, rises back, and fades otherwise', () => {
    expect(tripKind(EARTH, NATURE, { reduce: false, canDive: true })).toBe('dive');
    expect(tripKind(NATURE, EARTH, { reduce: false, canDive: false })).toBe('rise');
    expect(tripKind(NATURE, VOLCANO, { reduce: false, canDive: false })).toBe('fade');
    expect(tripKind(EARTH, NATURE, { reduce: true, canDive: true })).toBe('fade');
    expect(tripKind(EARTH, NATURE, { reduce: false, canDive: false })).toBe('fade');
  });

  it('keys scenes by level, section and slug', () => {
    expect(sceneKey(VOLCANO)).toBe('thing|nature|volcano');
    expect(sceneKey(EARTH)).toBe('earth||');
  });
});

describe('createDirector', () => {
  it('show() mounts the scene for a page once', async () => {
    const d = make({ sceneOptions: () => ({ base: '/curiola/' }) });
    await d.show(EARTH);
    await d.show(EARTH);
    expect(loadScene).toHaveBeenCalledTimes(1);
    expect(stage.setScene).toHaveBeenCalledWith(built[0]);
    expect(built[0].opts).toMatchObject({ width: 800, height: 600, level: 'earth', base: '/curiola/' });
    expect(root().dataset.scene).toBe('earth');
    expect(d.view).toBe(built[0]);
  });

  it('dives from Earth into a section', async () => {
    const swap = vi.fn();
    const onScene = vi.fn();
    const d = make({ onScene });
    await d.show(EARTH);
    await d.travel(EARTH, NATURE, swap);
    expect(built[0].dive).toHaveBeenCalledWith('nature');
    expect(swap).toHaveBeenCalledOnce();
    expect(stage.setScene).toHaveBeenLastCalledWith(built[1]);
    expect(onScene).toHaveBeenLastCalledWith(NATURE, built[1]);
    expect(root().dataset.lastTrip).toBe('dive');
    expect(root().dataset.scene).toBe('section');
    expect(world.querySelector('.cover').classList.contains('on')).toBe(false);
  });

  it('rises from a section back to Earth', async () => {
    const swap = vi.fn();
    const d = make();
    await d.show(NATURE);
    await d.travel(NATURE, EARTH, swap);
    const earth = built[1];
    expect(earth.opts.start).toEqual({ from: 'nature' });
    expect(earth.rise).toHaveBeenCalledWith('nature');
    expect(swap).toHaveBeenCalledOnce();
    expect(root().dataset.lastTrip).toBe('rise');
  });

  it('fades between other pages and when motion is reduced', async () => {
    const d = make({ reduceMotion: () => true });
    await d.show(EARTH);
    const swap = vi.fn();
    await d.travel(EARTH, NATURE, swap);
    expect(built[0].dive).not.toHaveBeenCalled();
    expect(swap).toHaveBeenCalledOnce();
    expect(root().dataset.lastTrip).toBe('fade');
    expect(root().dataset.scene).toBe('section');
  });

  it('clears the stage for pages without 3D', async () => {
    const d = make();
    await d.show(NATURE);
    await d.travel(NATURE, LIST, vi.fn());
    expect(stage.setScene).toHaveBeenLastCalledWith(null);
    expect(root().dataset.scene).toBe('none');
  });

  it('only swaps the panel when there is no stage', async () => {
    const d = make({ stage: null });
    const swap = vi.fn();
    await d.travel(EARTH, NATURE, swap);
    expect(swap).toHaveBeenCalledOnce();
    expect(loadScene).not.toHaveBeenCalled();
  });

  it('reports a scene that fails to load', async () => {
    const onFail = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    loadScene = vi.fn(async () => { throw new Error('chunk failed'); });
    const d = make({ onFail });
    await d.show(EARTH);
    expect(onFail).toHaveBeenCalledWith(expect.objectContaining({ message: 'chunk failed' }));
  });

  it('lets a newer navigation win and throws away the older scene', async () => {
    let release;
    const gate = new Promise((r) => { release = r; });
    const d = make();
    await d.show(NATURE);
    loadScene.mockImplementationOnce(async (level) => { await gate; return (opts) => makeView(level, opts); });
    const older = d.travel(NATURE, VOLCANO, vi.fn());
    const newer = d.travel(NATURE, LIST, vi.fn());
    release();
    await Promise.all([older, newer]);
    const volcano = built.find((v) => v.level === 'thing');
    expect(volcano.dispose).toHaveBeenCalled();
    expect(stage.setScene).not.toHaveBeenCalledWith(volcano);
    expect(root().dataset.scene).toBe('none');
  });

  it('skips a running trip on a key press', async () => {
    const trip = fakeTrip();
    const d = make();
    await d.show(EARTH);
    built[0].dive = vi.fn(() => trip);
    const travel = d.travel(EARTH, NATURE, vi.fn());
    await vi.waitFor(() => expect(root().dataset.trip).toBe('dive'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
    await travel;
    expect(trip.skip).toHaveBeenCalled();
    expect(root().dataset.trip).toBeUndefined();
  });

  it('plays the intro on Earth, but not with reduced motion', async () => {
    const d = make();
    await d.show(EARTH);
    await d.intro();
    expect(built[0].intro).toHaveBeenCalled();
    const calm = make({ reduceMotion: () => true });
    await calm.show(EARTH);
    await calm.intro();
    expect(built[1].intro).not.toHaveBeenCalled();
  });

  it('stop() lets go of the stage', async () => {
    const d = make();
    d.stop();
    const swap = vi.fn();
    await d.travel(EARTH, NATURE, swap);
    expect(swap).toHaveBeenCalledOnce();
    expect(loadScene).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/director.test.js`
Expected: FAIL — cannot find `src/app/director.js`.

- [ ] **Step 3: Write the director**

Create `src/app/director.js`:

```js
// Owns the 3D stage and decides how each page change looks (spec §10).
import { fadeSwap } from '../router.js';

const COVER_MS = 250;
const REDUCED_COVER_MS = 150;

export const sceneKey = (route) => `${route.level}|${route.section ?? ''}|${route.slug ?? ''}`;

/** Which trip a page change gets. */
export function tripKind(from, to, { reduce, canDive }) {
  if (reduce) return 'fade';
  if (from.level === 'earth' && to.level === 'section' && canDive) return 'dive';
  if (from.level === 'section' && to.level === 'earth') return 'rise';
  return 'fade';
}

/**
 * @param stage the WebGL stage, or null without WebGL
 * @param loadScene level → scene factory (or null)
 * @param world the .world element (the cover goes inside it)
 * @param sceneOptions route → extra options for the scene factory
 * @param onScene called after a scene is mounted: (route, view|null)
 * @param onFail called when a scene cannot be built
 */
export function createDirector({
  stage,
  loadScene,
  world,
  doc = document,
  root = doc.documentElement,
  reduceMotion = () => doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  sceneOptions = () => ({}),
  onScene = () => {},
  onFail = () => {},
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}) {
  let activeStage = stage;
  let current = { key: null, view: null };
  let request = 0;
  let activeTrip = null;

  const cover = doc.createElement('div');
  cover.className = 'cover';
  cover.setAttribute('aria-hidden', 'true');
  world?.append(cover);

  async function setCover(on) {
    if (cover.classList.contains('on') === on) return;
    cover.classList.toggle('on', on);
    await wait(reduceMotion() ? REDUCED_COVER_MS : COVER_MS);
  }

  /** Build the scene for a route. Never throws: resolves to { view } or { error }. */
  async function build(route, extra = {}) {
    try {
      const create = await loadScene(route.level);
      if (!create) return { view: null };
      const view = create({
        ...activeStage.size(),
        level: route.level,
        section: route.section,
        slug: route.slug,
        ...sceneOptions(route),
        ...extra,
      });
      return { view };
    } catch (error) {
      return { error };
    }
  }

  const discard = (result) => result?.view?.dispose();

  function mount(route, result) {
    if (result.error) {
      console.error(`Curiola: the ${route.level} scene failed to load`, result.error);
      onFail(result.error);
      return;
    }
    activeStage.setScene(result.view);
    current = { key: sceneKey(route), view: result.view };
    root.dataset.scene = result.view ? route.level : 'none';
    onScene(route, result.view);
  }

  /** Run a trip; any tap or key press skips to its end. */
  async function play(trip, kind) {
    if (!trip) return;
    activeTrip = trip;
    root.dataset.trip = kind;
    const skip = () => trip.skip();
    doc.addEventListener('pointerdown', skip);
    doc.addEventListener('keydown', skip);
    try {
      await trip.done;
    } finally {
      doc.removeEventListener('pointerdown', skip);
      doc.removeEventListener('keydown', skip);
      if (activeTrip === trip) {
        activeTrip = null;
        delete root.dataset.trip;
      }
    }
  }

  async function dive(to, swap, stale) {
    const loading = build(to);
    await play(current.view.dive(to.section), 'dive');
    if (stale()) return discard(await loading);
    await setCover(true);
    const result = await loading;
    if (stale()) return discard(result);
    swap();
    mount(to, result);
  }

  async function rise(from, to, swap, stale) {
    await setCover(true);
    if (stale()) return;
    const result = await build(to, { start: { from: from.section } });
    if (stale()) return discard(result);
    swap();
    mount(to, result);
    if (result.error) return;
    setCover(false);
    await play(result.view?.rise?.(from.section), 'rise');
  }

  async function fade(to, swap, stale) {
    if (sceneKey(to) === current.key) return fadeSwap(doc, swap);
    const loading = build(to);
    await Promise.all([setCover(true), fadeSwap(doc, swap)]);
    const result = await loading;
    if (stale()) return discard(result);
    mount(to, result);
  }

  return {
    get view() { return current.view; },

    /** Put the scene for `route` on stage with no trip (first load, or after a fade). */
    async show(route) {
      if (!activeStage || current.key === sceneKey(route)) return;
      const mine = ++request;
      const result = await build(route);
      if (mine !== request || !activeStage) return discard(result);
      mount(route, result);
    },

    /** Router transition: play the trip for from → to and call swap() once. */
    async travel(from, to, swap) {
      if (!activeStage) return fadeSwap(doc, swap);
      activeTrip?.skip();
      const mine = ++request;
      const stale = () => mine !== request || !activeStage;
      const kind = tripKind(from, to, { reduce: reduceMotion(), canDive: Boolean(current.view?.dive) });
      if (kind === 'dive') await dive(to, swap, stale);
      else if (kind === 'rise') await rise(from, to, swap, stale);
      else await fade(to, swap, stale);
      if (stale()) return;
      await setCover(false);
      root.dataset.lastTrip = kind;
    },

    /** First-visit glide in from space (Earth only; skipped with reduced motion). */
    async intro() {
      if (!activeStage || reduceMotion() || !current.view?.intro) return;
      await play(current.view.intro(), 'intro');
    },

    /** Forget the stage (after a WebGL failure); later trips just swap the panel. */
    stop() {
      activeStage = null;
      current = { key: null, view: null };
      activeTrip?.skip();
      cover.classList.remove('on');
    },
  };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/director.test.js`
Expected: PASS (13 tests).

- [ ] **Step 5: Commit**

```bash
git add src/app/director.js tests/unit/director.test.js
git commit -m "$(cat <<'EOF'
Add the director: dive, rise or fade for every page change

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 15: Greeting and wiring it all up

Ola greets first-time visitors with the intro glide and "Hi, I'm Ola! …", and the Nature label glows. Return visits get "Welcome back! Where to next?". Visiting a section stamps the passport. `main.js` connects the director, the router, the overlay and progress.

**Files:**
- Create: `src/app/greeting.js`
- Modify: `src/main.js`
- Test: `tests/unit/greeting.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/greeting.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { earthGreeting, soonText, GREETINGS } from '../../src/app/greeting.js';
import { createProgress } from '../../src/state/progress.js';

const sections = [
  { id: 'moon', realm: 'space', status: 'soon', name: 'Moon' },
  { id: 'nature', realm: 'earth', status: 'open', name: 'Nature' },
  { id: 'animals', realm: 'earth', status: 'soon', name: 'Animals' },
];

describe('earthGreeting', () => {
  it('plays the intro and points at the first open place on the first visit only', () => {
    const progress = createProgress({ storage: null });
    expect(earthGreeting(progress, sections)).toEqual({ intro: true, text: GREETINGS.first, glow: 'nature' });
    expect(earthGreeting(progress, sections)).toEqual({ intro: false, text: GREETINGS.back, glow: null });
  });

  it('uses Ola’s words from the spec', () => {
    expect(GREETINGS.first).toBe('Hi, I’m Ola! Tap a place on Earth and we’ll fly there!');
    expect(GREETINGS.back).toBe('Welcome back! Where to next?');
  });
});

describe('soonText', () => {
  it('says a place is still under the clouds', () => {
    expect(soonText({ name: 'Animals' })).toBe('Animals is still under the clouds. Coming soon!');
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/greeting.test.js`
Expected: FAIL — cannot find `src/app/greeting.js`.

- [ ] **Step 3: Write the greeting**

Create `src/app/greeting.js`:

```js
// What Ola says (spec §11).
export const GREETINGS = Object.freeze({
  first: 'Hi, I’m Ola! Tap a place on Earth and we’ll fly there!',
  back: 'Welcome back! Where to next?',
});

/** Arriving on Earth: the first visit gets the intro and a glowing first place; later visits a short hello. */
export function earthGreeting(progress, sections) {
  if (!progress.firstTime('greet:earth')) return { intro: false, text: GREETINGS.back, glow: null };
  const first = sections.find((s) => s.realm === 'earth' && s.status === 'open');
  return { intro: true, text: GREETINGS.first, glow: first?.id ?? null };
}

export const soonText = (section) => `${section.name} is still under the clouds. Coming soon!`;
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/greeting.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Wire up `main.js`**

Replace `src/main.js` with (three.js stays out of this file; it only arrives with the stage and scene chunks):

```js
import './styles/tokens.css';
import './styles/base.css';
import { hasWebGL } from './core/webgl.js';
import { createRouter, fadeSwap, routeOf } from './router.js';
import { wireSayIt } from './ui/say-it.js';
import { loadScene } from './scenes/index.js';
import { SECTIONS } from './content/client.js';
import { sectionsInOrder } from './content/order.js';
import { createProgress } from './state/progress.js';
import { createDirector } from './app/director.js';
import { earthGreeting, soonText } from './app/greeting.js';
import { createLabels } from './ui/labels.js';
import { createBubble } from './ui/bubble.js';
import { createAltitudeBar, altitudeFor } from './ui/altitude-bar.js';
import { createPassport } from './ui/passport.js';

const root = document.documentElement;
const base = import.meta.env.BASE_URL;
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

async function boot() {
  const sayIt = wireSayIt(document);
  const progress = createProgress();
  const sections = sectionsInOrder(SECTIONS);
  createPassport({
    button: document.querySelector('.passport-btn'),
    panel: document.getElementById('passport'),
    sections,
    progress,
  });

  const overlay = document.getElementById('overlay');
  const bubble = createBubble(overlay);
  const altitude = createAltitudeBar(overlay);
  const labels = createLabels(overlay, { onSoon: (id) => bubble.say(soonText(SECTIONS[id])) });

  const forceFallback = new URLSearchParams(location.search).has('nowebgl');
  let stage = null;
  let director = null;
  let router = null;

  const fallBack = () => {
    root.classList.replace('webgl', 'no-webgl');
    director?.stop();
    stage?.destroy();
    stage = null;
    root.dataset.scene = 'none';
  };

  if (!forceFallback && hasWebGL(document)) {
    root.classList.add('webgl');
    try {
      const { createStage } = await import('./core/renderer.js');
      stage = createStage(document.getElementById('stage'), { onContextLost: fallBack });
    } catch (err) {
      console.error('Curiola: the 3D stage failed to start', err);
      fallBack();
    }
  } else {
    root.classList.remove('webgl');
    root.classList.add('no-webgl');
  }

  // Tapping a place on the globe: open places start the dive, soon places explain.
  const pick = (id) => {
    const section = SECTIONS[id];
    if (!section) return;
    if (section.status === 'open') router.navigate(`${base}${id}/`);
    else bubble.say(soonText(section));
  };

  if (stage) {
    director = createDirector({
      stage,
      loadScene,
      world: document.querySelector('.world'),
      reduceMotion,
      sceneOptions: () => ({ base, onPick: pick, reduceMotion }),
      onScene: (route, view) => {
        labels.set(view?.labelItems ?? []);
        bubble.place(null);
        altitude.set(altitudeFor(route.level));
      },
      onFail: fallBack,
    });
    stage.onFrame((view) => {
      if (!view.anchors || !stage) return;
      const points = view.anchors(stage.size());
      labels.place(points);
      bubble.place(points.find((p) => p.id === 'ola'));
      if (view.altitude) altitude.set(view.altitude);
    });
  }

  async function arrive(route) {
    sayIt.reveal();
    if (route.level === 'section') {
      progress.stamp(route.section);
      progress.setLast(route.section);
    }
    if (route.level !== 'earth') {
      bubble.hide();
      return;
    }
    const hello = earthGreeting(progress, sections);
    if (hello.intro) await director?.intro();
    if (hello.glow) labels.glow(hello.glow);
    bubble.say(hello.text);
  }

  router = createRouter({
    base,
    transition: (swap, trip) => (director ? director.travel(trip.from, trip.to, swap) : fadeSwap(document, swap)),
    onRoute: arrive,
  });
  router.start();

  const route = routeOf(document.body);
  await director?.show(route);
  arrive(route);
}

boot();
```

- [ ] **Step 6: Run all unit tests and the existing browser tests**

Run: `npm test && npm run test:e2e`
Expected: all unit tests PASS; the 10 existing e2e tests PASS (the "links travel inside the app" test now plays the dive from Earth to Nature and still finishes within the default 5 s per step).

- [ ] **Step 7: Try it**

Run: `npm run dev` and open `http://localhost:5173/curiola/` in a fresh private window. Expected:
- First visit: the camera glides in from space; Ola says "Hi, I'm Ola! …"; the Nature label glows.
- Tapping the Nature label (or Nature on the globe, or scrolling up over it) plays the dive: Earth turns, the camera falls, the land unrolls, a soft cloud cover, then the Nature page with the preview island. The altitude bar goes Earth → Sky → Land.
- Back plays the rise. Tapping during a trip skips it.
- Tapping Animals says it is still under the clouds.
- The passport shows a Nature stamp. Reload: "Welcome back! Where to next?".

- [ ] **Step 8: Commit**

```bash
git add src/app/greeting.js src/main.js tests/unit/greeting.test.js
git commit -m "$(cat <<'EOF'
Wire up the Earth home: director, labels, bubble, passport, greeting

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 16: Browser tests, budget and review

**Files:**
- Create: `tests/e2e/earth.spec.js`
- Modify: `README.md`

- [ ] **Step 1: Write the browser tests**

Create `tests/e2e/earth.spec.js`:

```js
import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const natureTag = (page) => page.locator('.tags a.tag', { hasText: 'Nature' });
const animalsTag = (page) => page.locator('.tags button.tag', { hasText: 'Animals' });
// Skip the first-visit intro so labels hold still.
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({ v: 1, stamps: [], seen: ['greet:earth'], last: null }));

test('Earth shows the globe with places to tap', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await expect(html(page)).toHaveAttribute('data-scene', 'earth');
  await expect(natureTag(page)).toBeVisible();
  await expect(animalsTag(page)).toBeVisible();
  await expect(page.locator('.alt [aria-current]')).toContainText('Earth');
  const box = await page.locator('#stage canvas').boundingBox();
  expect(box.height).toBeGreaterThan(400);
});

test('tapping Nature dives into it, and Back rises to Earth', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await natureTag(page).click();
  await expect(html(page)).toHaveAttribute('data-trip', 'dive');
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'dive');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nature');
  await expect(page.locator('.alt [aria-current]')).toContainText('Land');

  await page.goBack();
  await expect(html(page)).toHaveAttribute('data-last-trip', 'rise');
  await expect(html(page)).toHaveAttribute('data-scene', 'earth');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore the world with Ola');
});

test('a key press skips the trip', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await natureTag(page).click();
  await expect(html(page)).toHaveAttribute('data-trip', 'dive');
  const start = Date.now();
  await page.keyboard.press('Shift');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  expect(Date.now() - start).toBeLessThan(2000);
});

test('places can be reached with the keyboard', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await natureTag(page).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
});

test('a soon place says it is still under the clouds', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await animalsTag(page).click();
  await expect(page.locator('.bubble')).toHaveText('Animals is still under the clouds. Coming soon!');
});

test('Ola greets first-time visitors and welcomes them back', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('.bubble')).toHaveText('Hi, I’m Ola! Tap a place on Earth and we’ll fly there!', { timeout: 8000 });
  await expect(natureTag(page)).toHaveClass(/glow/);
  await page.reload();
  await expect(page.locator('.bubble')).toHaveText('Welcome back! Where to next?');
});

test('visiting Nature stamps the passport', async ({ page }) => {
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Passport' }).click();
  await expect(page.locator('#passport')).toBeVisible();
  await expect(page.locator('#passport .stamp.done')).toHaveCount(1);
  await expect(page.locator('#passport')).toContainText('1 of 6 places visited');
  await page.keyboard.press('Escape');
  await expect(page.locator('#passport')).toBeHidden();
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the dive becomes a short fade and there is no intro', async ({ page }) => {
    await page.goto('');
    await expect(page.locator('.bubble')).toHaveText(/Hi, I’m Ola!/);
    await natureTag(page).click();
    await expect(html(page)).toHaveAttribute('data-last-trip', 'fade');
    await expect(html(page)).toHaveAttribute('data-scene', 'section');
  });
});

test('without WebGL, Earth is a plain page with a picture and links', async ({ page }) => {
  await page.goto('?nowebgl');
  await expect(page.getByRole('img', { name: 'Earth' })).toBeVisible();
  await expect(page.locator('#panel').getByRole('link', { name: /Nature/ })).toBeVisible();
  await expect(page.locator('.tags .tag')).toHaveCount(0);
});
```

- [ ] **Step 2: Run the browser tests**

Run: `npm run test:e2e`
Expected: PASS (19 tests: 10 smoke + 9 Earth).

- [ ] **Step 3: Check the budget**

Run: `npm run check:budget`
Expected: total under 300 KB gzipped (Part 1 was 149 KB; the Earth chunk adds roughly 15–25 KB).

- [ ] **Step 4: Update the README**

In `README.md`, under the section that describes the content folder, add:

```markdown
Sections describe a place on the Earth home: `realm` is `earth` (with a `globe` position, size and colour, plus `landmarks` shown from orbit) or `space` (with a `body`: `moon` or `station`). `order` sets the order in lists and the passport. Places with `"status": "soon"` sit under clouds until they open.
```

- [ ] **Step 5: Screenshots for Murphy**

With `npm run preview` running, capture (Playwright, software WebGL flags as in `playwright.config.js`):
1. Earth, desktop 1280 × 800, returning visitor
2. Earth, phone 390 × 844
3. The dive about half way (click Nature, wait ~1.4 s)
4. Nature after the dive
5. Earth without WebGL (`?nowebgl`)

Save them to `/tmp/curiola-shots/part2-*.png`. Look at each one: colours soft, labels readable and not overlapping, nothing cut off on the phone.

- [ ] **Step 6: Commit**

```bash
git add tests/e2e/earth.spec.js README.md
git commit -m "$(cat <<'EOF'
Add Earth browser tests and document section places in the README

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

- [ ] **Step 7: Report**

Do not push or merge without asking. Report to Murphy: test results, budget, screenshots, and the spec refinements listed at the top of this plan. Ask whether to push `task/earth-home` and open a PR to `main` (merging deploys the site).
