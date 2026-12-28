# Part 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Curiola site skeleton: validated content, one real HTML page per route, a client router that swaps pages without reloading, a WebGL stage that shows Ola and the leaf boat, a no-WebGL fallback, and CI that tests, checks the JS budget and deploys to GitHub Pages.

**Architecture:** Content lives in `content/**/*.json`, validated by JSON Schema at build time. A Vite plugin renders every route to a static HTML file (and serves the same HTML in dev). In the browser, `src/main.js` adds the 3D stage on top of the HTML when WebGL works, and a small router intercepts internal links, fetches the next page's HTML and swaps the panel. Scenes are lazy-loaded per level; Part 1 uses one preview scene for every level.

**Tech Stack:** Node 24, Vite 8, three 0.188, Ajv 8, Vitest 5 (+ jsdom 31), Playwright 1.66, GitHub Actions (checkout v7, setup-node v7, upload-pages-artifact v5, deploy-pages v5).

**Spec:** `docs/superpowers/specs/2026-12-28-curiola-v1-design.md` (sections 3, 5, 13–17).

**Branch:** create `task/foundation` from `task/v1-design-spec` before Task 1:

```bash
git checkout task/v1-design-spec && git checkout -b task/foundation
```

**Refinements to the spec made here (tell Murphy at the end):**
- Things get an `emoji` field (used for links and the no-WebGL picture until Part 4 renders real fallback images).
- `sources` are objects `{ name, url }`, not strings.
- `--ink2` is darkened to `#5f6a84`, and two "strong" shades are added (`--coral-strong #a8502f`, `--leaf-strong #3d7f55`) because white text on the original coral/leaf fails WCAG AA. Coral and leaf stay for fills and accents.
- Only Volcano's content ships in Part 1 (`next: []`). The other nine things are added with the island (Part 3) and thing pages (Part 4).

---

## File map

| File | Responsibility |
|---|---|
| `package.json`, `vite.config.js`, `.gitignore` | Project setup, scripts, test config |
| `content/sections/nature.json`, `content/sections/animals.json` | Section data (one open, one "soon") |
| `content/things/volcano.json` | First thing |
| `src/content/schemas/section.schema.json`, `thing.schema.json` | JSON Schemas |
| `src/content/load.js` | Node-only: read, validate and cross-check content |
| `src/pages/html.js` | `esc()`, `crumbTrail()` |
| `src/pages/routes.js` | Route list, URL → route, route → output file |
| `src/pages/layout.js` | The shared HTML shell |
| `src/pages/views/{earth,section,thing,list,not-found}.js` | Body + metadata per route kind |
| `src/pages/render.js` | `renderPage(route, content, opts)` |
| `src/pages/emit.js` | Build-time list of page files + entry asset lookup |
| `vite/pages-plugin.js` | Vite plugin: dev middleware + build emit |
| `public/favicon.svg` | Icon |
| `src/styles/tokens.css`, `src/styles/base.css` | Palette + layout |
| `src/core/webgl.js` | WebGL detection |
| `src/core/loop.js` | Animation loop with pause reasons |
| `src/core/soften.js` | Palette softening pass for 3D materials |
| `src/core/dispose.js` | Free GPU resources of an object tree |
| `src/core/renderer.js` | The stage: renderer, resize, pause, context loss |
| `src/ui/say-it.js` | 🔊 "say it" button (Web Speech API) |
| `src/router.js` | Client router |
| `src/actors/kit.js`, `ola.js`, `leaf-boat.js` | Ola and the leaf boat (from the approved prototypes) |
| `src/scenes/index.js`, `src/scenes/preview.js` | Lazy scene map + Part 1 preview scene |
| `src/main.js` | Boot |
| `scripts/check-budget.js` | First-load JS budget check |
| `playwright.config.js`, `tests/e2e/smoke.spec.js` | Browser smoke tests |
| `tests/unit/*.test.js` | Unit tests |
| `.github/workflows/ci.yml` | Test, build, budget, e2e, deploy |

---

### Task 1: Project scaffold and HTML helpers

**Files:**
- Create: `package.json`, `.gitignore`, `vite.config.js`, `src/pages/html.js`
- Test: `tests/unit/html.test.js`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "curiola",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "description": "An adventurer's encyclopedia of things in this world.",
  "engines": { "node": ">=24" },
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview --port 4173 --strictPort --host 127.0.0.1",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "npm run build && playwright test",
    "check:budget": "node scripts/check-budget.js"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:
```bash
npm install three@^0.188.0
npm install -D vite@^8.4.6 vitest@^5.1.2 jsdom@^31.3.0 ajv@^8.21.0 @playwright/test@^1.66.1
```
Expected: `package-lock.json` created, no errors.

- [ ] **Step 3: Create `.gitignore`**

```
node_modules/
dist/
test-results/
playwright-report/
.DS_Store
```

- [ ] **Step 4: Create `vite.config.js`** (the pages plugin is added in Task 6)

```js
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/curiola/',
  appType: 'mpa',
  build: {
    manifest: true,
    rolldownOptions: { input: 'src/main.js' },
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
  },
});
```

- [ ] **Step 5: Write the failing test** — `tests/unit/html.test.js`

```js
import { describe, it, expect } from 'vitest';
import { esc, crumbTrail } from '../../src/pages/html.js';

describe('esc', () => {
  it('escapes HTML special characters', () => {
    expect(esc(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; &#39;Jerry&#39;&lt;/a&gt;',
    );
  });

  it('turns null and undefined into an empty string', () => {
    expect(esc(null)).toBe('');
    expect(esc(undefined)).toBe('');
  });

  it('stringifies numbers', () => {
    expect(esc(3)).toBe('3');
  });
});

describe('crumbTrail', () => {
  it('links every item but the last, which is marked as the current page', () => {
    expect(crumbTrail([{ label: 'Earth', href: '/curiola/' }, { label: 'Nature' }])).toBe(
      '<a href="/curiola/">Earth</a><span class="sep" aria-hidden="true">›</span><span aria-current="page">Nature</span>',
    );
  });

  it('escapes labels and links', () => {
    expect(crumbTrail([{ label: '<b>', href: '/?a="1"' }, { label: 'x' }])).toContain(
      '<a href="/?a=&quot;1&quot;">&lt;b&gt;</a>',
    );
  });
});
```

- [ ] **Step 6: Run the test to verify it fails**

Run: `npx vitest run tests/unit/html.test.js`
Expected: FAIL — cannot find module `../../src/pages/html.js`.

- [ ] **Step 7: Implement `src/pages/html.js`**

```js
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value for use in HTML text or a double-quoted attribute. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);

/** Breadcrumb links; the last item is the current page and is not a link. */
export function crumbTrail(items) {
  return items
    .map((item, i) =>
      i === items.length - 1
        ? `<span aria-current="page">${esc(item.label)}</span>`
        : `<a href="${esc(item.href)}">${esc(item.label)}</a>`,
    )
    .join('<span class="sep" aria-hidden="true">›</span>');
}
```

- [ ] **Step 8: Run the test to verify it passes**

Run: `npx vitest run tests/unit/html.test.js`
Expected: PASS (5 tests).

- [ ] **Step 9: Commit**

```bash
git add package.json package-lock.json .gitignore vite.config.js src/pages/html.js tests/unit/html.test.js
git commit -m "Scaffold Vite project and add HTML helpers"
```

---

### Task 2: Content files and schemas

**Files:**
- Create: `src/content/schemas/section.schema.json`, `src/content/schemas/thing.schema.json`, `content/sections/nature.json`, `content/sections/animals.json`, `content/things/volcano.json`

No test in this task; Task 3 tests the loader against these files.

- [ ] **Step 1: Create `src/content/schemas/section.schema.json`**

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["id", "name", "emoji", "status", "intro", "globe", "things"],
  "properties": {
    "id": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" },
    "name": { "type": "string", "minLength": 1 },
    "emoji": { "type": "string", "minLength": 1 },
    "status": { "enum": ["open", "soon"] },
    "intro": { "type": "string", "minLength": 1, "maxLength": 160 },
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
    "things": {
      "type": "array",
      "uniqueItems": true,
      "items": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" }
    }
  }
}
```

- [ ] **Step 2: Create `src/content/schemas/thing.schema.json`**

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": [
    "slug", "name", "emoji", "section", "sayIt", "description", "lead", "didYouKnow",
    "cards", "toy", "inside", "quiz", "grownUps", "next", "island", "sources"
  ],
  "definitions": {
    "slug": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" },
    "text": { "type": "string", "minLength": 1 }
  },
  "properties": {
    "slug": { "$ref": "#/definitions/slug" },
    "name": { "$ref": "#/definitions/text" },
    "emoji": { "$ref": "#/definitions/text" },
    "section": { "$ref": "#/definitions/slug" },
    "sayIt": { "$ref": "#/definitions/text" },
    "description": { "type": "string", "minLength": 1, "maxLength": 160 },
    "lead": { "$ref": "#/definitions/text" },
    "didYouKnow": { "$ref": "#/definitions/text" },
    "cards": {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["icon", "title", "text"],
        "properties": {
          "icon": { "$ref": "#/definitions/text" },
          "title": { "$ref": "#/definitions/text" },
          "text": { "$ref": "#/definitions/text" }
        }
      }
    },
    "toy": {
      "type": "object",
      "additionalProperties": false,
      "required": ["label", "icon"],
      "properties": {
        "label": { "$ref": "#/definitions/text" },
        "icon": { "$ref": "#/definitions/text" }
      }
    },
    "inside": {
      "type": "array",
      "minItems": 3,
      "maxItems": 3,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["title", "text"],
        "properties": {
          "title": { "$ref": "#/definitions/text" },
          "text": { "$ref": "#/definitions/text" }
        }
      }
    },
    "quiz": {
      "type": "object",
      "additionalProperties": false,
      "required": ["question", "options", "answer", "hint"],
      "properties": {
        "question": { "$ref": "#/definitions/text" },
        "options": { "type": "array", "minItems": 3, "maxItems": 3, "items": { "$ref": "#/definitions/text" } },
        "answer": { "type": "integer", "minimum": 0, "maximum": 2 },
        "hint": { "$ref": "#/definitions/text" }
      }
    },
    "grownUps": { "$ref": "#/definitions/text" },
    "next": { "type": "array", "maxItems": 3, "uniqueItems": true, "items": { "$ref": "#/definitions/slug" } },
    "island": {
      "type": "object",
      "additionalProperties": false,
      "required": ["x", "z"],
      "properties": {
        "x": { "type": "number" },
        "z": { "type": "number" },
        "dock": { "$ref": "#/definitions/slug" }
      }
    },
    "sources": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["name", "url"],
        "properties": {
          "name": { "$ref": "#/definitions/text" },
          "url": { "type": "string", "pattern": "^https://" }
        }
      }
    }
  }
}
```

- [ ] **Step 3: Create `content/sections/nature.json`**

```json
{
  "id": "nature",
  "name": "Nature",
  "emoji": "🌿",
  "status": "open",
  "intro": "Volcanoes, rainbows, crystals and more. Hop in Ola’s leaf boat and explore!",
  "globe": { "lat": 28, "lon": -28, "radius": 0.46, "color": "#9fd486" },
  "things": ["volcano"]
}
```

- [ ] **Step 4: Create `content/sections/animals.json`**

```json
{
  "id": "animals",
  "name": "Animals",
  "emoji": "🐾",
  "status": "soon",
  "intro": "Giraffes, whales and more are on their way.",
  "globe": { "lat": -14, "lon": 30, "radius": 0.44, "color": "#e3cf8c" },
  "things": []
}
```

- [ ] **Step 5: Create `content/things/volcano.json`**

```json
{
  "slug": "volcano",
  "name": "Volcano",
  "emoji": "🌋",
  "section": "nature",
  "sayIt": "vol·CAY·no",
  "description": "What is a volcano? Make one erupt, peek inside and find out where lava comes from. A 3D encyclopedia page for kids.",
  "lead": "A volcano is a mountain with a hole on top. Deep down it’s so hot that rock melts. When the melted rock pushes out, the volcano erupts!",
  "didYouKnow": "Under the ground, melted rock is called magma. When it comes out, it’s called lava.",
  "cards": [
    { "icon": "🔥", "title": "Super hot", "text": "Lava is hotter than an oven" },
    { "icon": "⛰️", "title": "It grows", "text": "Each eruption adds a new layer" },
    { "icon": "🪐", "title": "Biggest one", "text": "is on the planet Mars" }
  ],
  "toy": { "label": "Erupt!", "icon": "🌋" },
  "inside": [
    { "title": "Magma", "text": "Deep underground, rock gets so hot it melts. That’s magma." },
    { "title": "The pipe", "text": "Magma is lighter than rock, so it pushes up the pipe." },
    { "title": "Lava!", "text": "It bursts out the top as lava. Each time, the mountain grows!" }
  ],
  "quiz": {
    "question": "Under the ground, melted rock is called…",
    "options": ["Magma", "Lava", "Sand"],
    "answer": 0,
    "hint": "It starts with the letter M."
  },
  "grownUps": "Ask “Where does the lava come from?” then open Look inside together.",
  "next": [],
  "island": { "x": -1.6, "z": -1.4 },
  "sources": [
    { "name": "USGS Volcano Hazards Program", "url": "https://www.usgs.gov/programs/VHP" },
    { "name": "Smithsonian Global Volcanism Program", "url": "https://volcano.si.edu/" },
    { "name": "NASA Science: Mars", "url": "https://science.nasa.gov/mars/" }
  ]
}
```

- [ ] **Step 6: Commit**

```bash
git add src/content/schemas content
git commit -m "Add content schemas, Nature and Animals sections, and Volcano"
```

---

### Task 3: Content loader

**Files:**
- Create: `src/content/load.js`
- Test: `tests/unit/content.test.js`

- [ ] **Step 1: Write the failing test** — `tests/unit/content.test.js`

```js
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';

const REAL = resolve('content');
const read = (file) => JSON.parse(readFileSync(join(REAL, file), 'utf8'));
const nature = () => read('sections/nature.json');
const volcano = () => read('things/volcano.json');

let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'curiola-content-'));
  mkdirSync(join(dir, 'sections'));
  mkdirSync(join(dir, 'things'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const writeJson = (file, data) => writeFileSync(join(dir, file), JSON.stringify(data));
function write({ sections = [nature()], things = [volcano()] } = {}) {
  for (const s of sections) writeJson(`sections/${s.id}.json`, s);
  for (const t of things) writeJson(`things/${t.slug}.json`, t);
}

describe('loadContent', () => {
  it('loads the real content', () => {
    const content = loadContent(REAL);
    expect(Object.keys(content.sections)).toEqual(['animals', 'nature']);
    expect(content.things.volcano.name).toBe('Volcano');
  });

  it('accepts a valid copy', () => {
    write();
    expect(loadContent(dir).things.volcano.section).toBe('nature');
  });

  it('rejects a thing with a missing field', () => {
    const t = volcano();
    delete t.lead;
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/ must have required property 'lead'/);
  });

  it('rejects a thing without exactly 3 cards', () => {
    const t = volcano();
    t.cards = t.cards.slice(0, 2);
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/cards/);
  });

  it('rejects invalid JSON', () => {
    write({ things: [] });
    writeFileSync(join(dir, 'things', 'volcano.json'), '{ nope');
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: invalid JSON/);
  });

  it('rejects a file whose name does not match its slug', () => {
    write({ things: [] });
    writeJson('things/volcano.json', { ...volcano(), slug: 'lava' });
    expect(() => loadContent(dir)).toThrow(/file name must match slug "lava"/);
  });

  it('rejects a thing in an unknown section', () => {
    write({ things: [{ ...volcano(), section: 'space' }] });
    expect(() => loadContent(dir)).toThrow(/unknown section "space"/);
  });

  it('rejects a section that lists a missing thing', () => {
    write({ sections: [{ ...nature(), things: ['volcano', 'rainbow'] }] });
    expect(() => loadContent(dir)).toThrow(/lists unknown thing "rainbow"/);
  });

  it('rejects next links to unknown things', () => {
    write({ things: [{ ...volcano(), next: ['mountain'] }] });
    expect(() => loadContent(dir)).toThrow(/next points to unknown thing "mountain"/);
  });

  it('rejects an open section with no things', () => {
    write({ sections: [{ ...nature(), things: [] }], things: [] });
    expect(() => loadContent(dir)).toThrow(/open section "nature" has no things/);
  });

  it('reports every problem at once', () => {
    const t = volcano();
    delete t.lead;
    write({ sections: [{ ...nature(), things: ['volcano', 'rainbow'] }], things: [t] });
    let message = '';
    try { loadContent(dir); } catch (err) { message = err.message; }
    expect(message).toMatch(/'lead'/);
    expect(message).toMatch(/"rainbow"/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/content.test.js`
Expected: FAIL — cannot find module `../../src/content/load.js`.

- [ ] **Step 3: Implement `src/content/load.js`**

```js
// Node-only: reads content/**/*.json, validates it and checks cross-references.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import Ajv from 'ajv';

const readSchema = (name) =>
  JSON.parse(readFileSync(new URL(`./schemas/${name}.schema.json`, import.meta.url), 'utf8'));

const ajv = new Ajv({ allErrors: true });
const validateSection = ajv.compile(readSchema('section'));
const validateThing = ajv.compile(readSchema('thing'));

function readFolder(root, folder, validate, key, errors) {
  const out = {};
  const dir = join(root, folder);
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const file = `${folder}/${name}`;
    let data;
    try {
      data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    } catch (err) {
      errors.push(`${file}: invalid JSON (${err.message})`);
      continue;
    }
    if (!validate(data)) {
      for (const e of validate.errors) errors.push(`${file}: ${e.instancePath || '/'} ${e.message}`);
      continue;
    }
    if (data[key] !== basename(name, '.json')) {
      errors.push(`${file}: file name must match ${key} "${data[key]}"`);
      continue;
    }
    out[data[key]] = data;
  }
  return out;
}

/**
 * Load and validate all content under `root`.
 * @returns {{ sections: Record<string, object>, things: Record<string, object> }}
 * @throws {Error} listing every problem found.
 */
export function loadContent(root) {
  const errors = [];
  const sections = readFolder(root, 'sections', validateSection, 'id', errors);
  const things = readFolder(root, 'things', validateThing, 'slug', errors);

  for (const s of Object.values(sections)) {
    const file = `sections/${s.id}.json`;
    if (s.status === 'open' && s.things.length === 0) errors.push(`${file}: open section "${s.id}" has no things`);
    for (const slug of s.things) {
      const t = things[slug];
      if (!t) errors.push(`${file}: lists unknown thing "${slug}"`);
      else if (t.section !== s.id) errors.push(`${file}: lists "${slug}", but that thing belongs to "${t.section}"`);
    }
  }

  for (const t of Object.values(things)) {
    const file = `things/${t.slug}.json`;
    const s = sections[t.section];
    if (!s) errors.push(`${file}: unknown section "${t.section}"`);
    else if (!s.things.includes(t.slug)) errors.push(`${file}: section "${s.id}" does not list this thing`);
    for (const n of t.next) {
      if (n === t.slug) errors.push(`${file}: next cannot point to itself`);
      else if (!things[n]) errors.push(`${file}: next points to unknown thing "${n}"`);
    }
  }

  if (errors.length) throw new Error(`Content is invalid:\n- ${errors.join('\n- ')}`);
  return { sections, things };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/unit/content.test.js`
Expected: PASS (11 tests).

- [ ] **Step 5: Commit**

```bash
git add src/content/load.js tests/unit/content.test.js
git commit -m "Add content loader with schema validation and cross-checks"
```

---

### Task 4: Routes

**Files:**
- Create: `src/pages/routes.js`
- Test: `tests/unit/routes.test.js`

- [ ] **Step 1: Write the failing test** — `tests/unit/routes.test.js`

```js
import { describe, it, expect } from 'vitest';
import { listRoutes, routeFromPath, routeFile, NOT_FOUND } from '../../src/pages/routes.js';

const content = {
  sections: {
    animals: { id: 'animals', status: 'soon', things: [] },
    nature: { id: 'nature', status: 'open', things: ['volcano'] },
  },
  things: { volcano: { slug: 'volcano', section: 'nature' } },
};
const routes = listRoutes(content);

describe('listRoutes', () => {
  it('lists Earth, open sections, things and the list page', () => {
    expect(routes).toEqual([
      { kind: 'earth', path: '/' },
      { kind: 'section', path: '/nature/', section: 'nature' },
      { kind: 'thing', path: '/things/volcano/', section: 'nature', slug: 'volcano' },
      { kind: 'list', path: '/list/' },
    ]);
  });
});

describe('routeFromPath', () => {
  const at = (p, base = '/curiola/') => routeFromPath(p, routes, base);

  it('finds routes under the base path', () => {
    expect(at('/curiola/')).toEqual(routes[0]);
    expect(at('/curiola/nature/').section).toBe('nature');
    expect(at('/curiola/things/volcano/').slug).toBe('volcano');
  });

  it('accepts a missing trailing slash and index.html', () => {
    expect(at('/curiola').kind).toBe('earth');
    expect(at('/curiola/nature').section).toBe('nature');
    expect(at('/curiola/things/volcano/index.html').slug).toBe('volcano');
  });

  it('returns null for unknown or "soon" paths and paths outside the base', () => {
    expect(at('/curiola/animals/')).toBeNull();
    expect(at('/curiola/things/rainbow/')).toBeNull();
    expect(at('/elsewhere/')).toBeNull();
  });

  it('works with the root base', () => {
    expect(at('/list/', '/').kind).toBe('list');
  });
});

describe('routeFile', () => {
  it('maps routes to output files', () => {
    expect(routeFile(routes[0])).toBe('index.html');
    expect(routeFile(routes[2])).toBe('things/volcano/index.html');
    expect(routeFile(NOT_FOUND)).toBe('404.html');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/routes.test.js`
Expected: FAIL — cannot find module `../../src/pages/routes.js`.

- [ ] **Step 3: Implement `src/pages/routes.js`**

```js
export const NOT_FOUND = Object.freeze({ kind: 'not-found', path: '/404.html' });

/** Every page the site builds, in a stable order. "Soon" sections get no page. */
export function listRoutes(content) {
  const routes = [{ kind: 'earth', path: '/' }];
  for (const s of Object.values(content.sections)) {
    if (s.status === 'open') routes.push({ kind: 'section', path: `/${s.id}/`, section: s.id });
  }
  for (const t of Object.values(content.things)) {
    routes.push({ kind: 'thing', path: `/things/${t.slug}/`, section: t.section, slug: t.slug });
  }
  routes.push({ kind: 'list', path: '/list/' });
  return routes;
}

/** Match a URL pathname (including the base path) to a route, or null. */
export function routeFromPath(pathname, routes, base = '/') {
  if (`${pathname}/` === base) return routes.find((r) => r.path === '/') ?? null;
  if (!pathname.startsWith(base)) return null;
  let path = `/${pathname.slice(base.length)}`.replace(/index\.html$/, '');
  if (!path.endsWith('/')) path += '/';
  return routes.find((r) => r.path === path) ?? null;
}

/** Output file for a route, relative to the build folder. */
export function routeFile(route) {
  return route.path.endsWith('.html') ? route.path.slice(1) : `${route.path.slice(1)}index.html`;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/unit/routes.test.js`
Expected: PASS (6 tests).

- [ ] **Step 5: Commit**

```bash
git add src/pages/routes.js tests/unit/routes.test.js
git commit -m "Add route list and URL matching"
```

---

### Task 5: Page rendering

**Files:**
- Create: `src/pages/layout.js`, `src/pages/views/earth.js`, `src/pages/views/section.js`, `src/pages/views/thing.js`, `src/pages/views/list.js`, `src/pages/views/not-found.js`, `src/pages/render.js`
- Test: `tests/unit/render.test.js`

- [ ] **Step 1: Write the failing test** — `tests/unit/render.test.js`

```js
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';
import { listRoutes, NOT_FOUND } from '../../src/pages/routes.js';
import { renderPage } from '../../src/pages/render.js';

const content = loadContent(resolve('content'));
const routes = listRoutes(content);
const route = (kind) => routes.find((r) => r.kind === kind);
const opts = { base: '/curiola/', scripts: ['/curiola/assets/main.js'], styles: ['/curiola/assets/main.css'] };
const render = (r, c = content) => renderPage(r, c, opts);

describe('renderPage', () => {
  it('links the script and stylesheet on every page', () => {
    for (const r of [...routes, NOT_FOUND]) {
      const html = render(r);
      expect(html).toContain('<script type="module" src="/curiola/assets/main.js"></script>');
      expect(html).toContain('<link rel="stylesheet" href="/curiola/assets/main.css">');
      expect(html).toContain('<div id="stage" aria-hidden="true"></div>');
      expect(html).toContain(`data-level="${r.kind}"`);
    }
  });

  it('renders Earth with open sections as links and soon sections as text', () => {
    const html = render(route('earth'));
    expect(html).toContain('<h1>Explore the world with Ola</h1>');
    expect(html).toContain('href="/curiola/nature/"');
    expect(html).toContain('Animals<small>soon</small>');
    expect(html).not.toContain('href="/curiola/animals/"');
    expect(html).toContain('<span aria-current="page">🌍 Earth</span>');
  });

  it('renders a section with its things', () => {
    const html = render(route('section'));
    expect(html).toContain('<title>Nature · Curiola</title>');
    expect(html).toContain('<h1>Nature</h1>');
    expect(html).toContain('href="/curiola/things/volcano/"');
    expect(html).toContain('data-section="nature"');
  });

  it('renders a thing with its facts, crumbs and back link', () => {
    const html = render(route('thing'));
    expect(html).toContain('<title>Volcano · Nature · Curiola</title>');
    expect(html).toContain('<meta name="description" content="What is a volcano?');
    expect(html).toContain('<h1>Volcano</h1>');
    expect(html).toContain('<a href="/curiola/nature/">🌿 Nature</a>');
    expect(html).toContain('<span aria-current="page">Volcano</span>');
    expect(html).toContain('↩ Back to Nature');
    expect(html).toContain('data-slug="volcano"');
    expect(html).toContain('Did you know?');
    expect(html).toContain('Super hot');
    for (const step of ['Magma', 'The pipe', 'Lava!']) expect(html).toContain(`<b>${step}</b>`);
    expect(html).toContain('Under the ground, melted rock is called…');
    expect(html).toContain('role="img" aria-label="Volcano"');
    expect(html).toContain('href="https://www.usgs.gov/programs/VHP"');
    expect(html).not.toContain('Next to explore');
  });

  it('renders the list page with every thing', () => {
    const html = render(route('list'));
    expect(html).toContain('<h1>All things</h1>');
    expect(html).toContain('href="/curiola/things/volcano/"');
  });

  it('renders the not-found page with a link home', () => {
    const html = render(NOT_FOUND);
    expect(html).toContain('<h1>Oops! Ola got lost.</h1>');
    expect(html).toContain('href="/curiola/"');
  });

  it('escapes content text', () => {
    const c = structuredClone(content);
    c.things.volcano.lead = '<script>alert(1)</script>';
    expect(render(route('thing'), c)).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('throws for an unknown route kind', () => {
    expect(() => render({ kind: 'moon', path: '/moon/' })).toThrow(/No view for route kind "moon"/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/render.test.js`
Expected: FAIL — cannot find module `../../src/pages/render.js`.

- [ ] **Step 3: Implement `src/pages/layout.js`**

```js
import { esc } from './html.js';

/** The HTML shell shared by every page. `body`, `crumbs` and `actions` are trusted HTML. */
export function layout({ title, description, base, scripts, styles, data, crumbs, actions = '', body }) {
  const dataAttrs = Object.entries(data)
    .filter(([, value]) => value)
    .map(([key, value]) => ` data-${key}="${esc(value)}"`)
    .join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="${esc(base)}favicon.svg" type="image/svg+xml">
${styles.map((href) => `<link rel="stylesheet" href="${esc(href)}">`).join('\n')}
${scripts.map((src) => `<script type="module" src="${esc(src)}"></script>`).join('\n')}
</head>
<body${dataAttrs}>
<a class="skip" href="#panel">Skip to content</a>
<header class="bar">
  <a class="logo" href="${esc(base)}"><span class="logo-mark" aria-hidden="true">C</span>Curiola</a>
  <nav class="crumbs" aria-label="Breadcrumb">${crumbs}</nav>
  <div class="bar-actions">${actions}</div>
</header>
<div id="stage" aria-hidden="true"></div>
<main id="panel" tabindex="-1">${body}</main>
</body>
</html>
`;
}
```

- [ ] **Step 4: Implement `src/pages/views/earth.js`**

```js
import { esc, crumbTrail } from '../html.js';

export function earthView(route, content, base) {
  const places = Object.values(content.sections)
    .map((s) => {
      const label = `<span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}`;
      if (s.status !== 'open') return `<li><span class="place soon">${label}<small>soon</small></span></li>`;
      const count = `${s.things.length} ${s.things.length === 1 ? 'thing' : 'things'}`;
      return `<li><a class="place" href="${esc(base)}${esc(s.id)}/">${label}<small>${count}</small></a></li>`;
    })
    .join('');
  return {
    title: 'Curiola · An adventurer’s encyclopedia',
    description:
      'Spin the Earth, fly down with Ola the owl and explore volcanoes, rainbows and more. A 3D encyclopedia for kids.',
    crumbs: crumbTrail([{ label: '🌍 Earth' }]),
    body: `<h1>Explore the world with Ola</h1>
<p class="lead">Pick a place on Earth and we’ll fly there!</p>
<ul class="places">${places}</ul>`,
  };
}
```

- [ ] **Step 5: Implement `src/pages/views/section.js`**

```js
import { esc, crumbTrail } from '../html.js';

export function sectionView(route, content, base) {
  const s = content.sections[route.section];
  const things = s.things
    .map((slug) => content.things[slug])
    .map(
      (t) =>
        `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
    )
    .join('');
  return {
    title: `${s.name} · Curiola`,
    description: s.intro,
    crumbs: crumbTrail([{ label: '🌍 Earth', href: base }, { label: `${s.emoji} ${s.name}` }]),
    body: `<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1>${esc(s.name)}</h1>
<p class="lead">${esc(s.intro)}</p>
<ul class="things">${things}</ul>`,
  };
}
```

- [ ] **Step 6: Implement `src/pages/views/thing.js`**

```js
import { esc, crumbTrail } from '../html.js';

export function thingView(route, content, base) {
  const t = content.things[route.slug];
  const s = content.sections[t.section];
  const sectionHref = `${base}${s.id}/`;

  const cards = t.cards
    .map(
      (c) =>
        `<li class="card"><span class="card-icon" aria-hidden="true">${esc(c.icon)}</span><b>${esc(c.title)}</b><span>${esc(c.text)}</span></li>`,
    )
    .join('');
  const steps = t.inside.map((step) => `<li><b>${esc(step.title)}</b> ${esc(step.text)}</li>`).join('');
  const options = t.quiz.options.map((o) => `<li>${esc(o)}</li>`).join('');
  const next = t.next
    .map((slug) => content.things[slug])
    .map(
      (n) =>
        `<li><a href="${esc(base)}things/${esc(n.slug)}/"><span aria-hidden="true">${esc(n.emoji)}</span> ${esc(n.name)}</a></li>`,
    )
    .join('');
  const sources = t.sources.map((src) => `<li><a href="${esc(src.url)}" rel="noopener">${esc(src.name)}</a></li>`).join('');

  return {
    title: `${t.name} · ${s.name} · Curiola`,
    description: t.description,
    crumbs: crumbTrail([
      { label: '🌍 Earth', href: base },
      { label: `${s.emoji} ${s.name}`, href: sectionHref },
      { label: t.name },
    ]),
    actions: `<a class="pill back" href="${esc(sectionHref)}">↩ Back to ${esc(s.name)}</a>`,
    body: `<figure class="fallback"><span class="fallback-art" role="img" aria-label="${esc(t.name)}">${esc(t.emoji)}</span></figure>
<article class="facts">
<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1>${esc(t.name)}</h1>
<p class="say">say it: <b>${esc(t.sayIt)}</b> <button type="button" class="say-btn" data-say="${esc(t.name)}" aria-label="Hear how to say ${esc(t.name)}" hidden>🔊</button></p>
<p class="lead">${esc(t.lead)}</p>
<aside class="dyk"><b>Did you know?</b> ${esc(t.didYouKnow)}</aside>
<ul class="cards">${cards}</ul>
<details class="inside">
<summary>🔍 Look inside</summary>
<ol class="steps">${steps}</ol>
<div class="quiz">
<p class="quiz-q"><span aria-hidden="true">🦉</span> ${esc(t.quiz.question)}</p>
<ul class="quiz-options">${options}</ul>
<details><summary>Show the answer</summary><p>${esc(t.quiz.options[t.quiz.answer])}</p></details>
</div>
</details>
${next ? `<nav class="next" aria-label="Next to explore"><b>Next to explore:</b><ul>${next}</ul></nav>` : ''}
<aside class="grown"><b>For grown-ups:</b> ${esc(t.grownUps)}</aside>
<footer class="sources"><b>Sources</b><ul>${sources}</ul></footer>
</article>`,
  };
}
```

- [ ] **Step 7: Implement `src/pages/views/list.js`**

```js
import { esc, crumbTrail } from '../html.js';

export function listView(route, content, base) {
  const groups = Object.values(content.sections)
    .filter((s) => s.status === 'open')
    .map((s) => {
      const items = s.things
        .map((slug) => content.things[slug])
        .map(
          (t) =>
            `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
        )
        .join('');
      return `<section class="list-section"><h2><span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}</h2><ul class="things">${items}</ul></section>`;
    })
    .join('');
  return {
    title: 'All things · Curiola',
    description: 'Every thing in Curiola, in one simple list.',
    crumbs: crumbTrail([{ label: '🌍 Earth', href: base }, { label: 'All things' }]),
    body: `<h1>All things</h1>${groups}`,
  };
}
```

- [ ] **Step 8: Implement `src/pages/views/not-found.js`**

```js
import { esc, crumbTrail } from '../html.js';

export function notFoundView(route, content, base) {
  return {
    title: 'Page not found · Curiola',
    description: 'This page does not exist.',
    crumbs: crumbTrail([{ label: '🌍 Earth', href: base }, { label: 'Lost' }]),
    body: `<h1>Oops! Ola got lost.</h1>
<p class="lead">We couldn’t find that page.</p>
<p><a class="pill" href="${esc(base)}">🌍 Back to Earth</a></p>`,
  };
}
```

- [ ] **Step 9: Implement `src/pages/render.js`**

```js
import { layout } from './layout.js';
import { earthView } from './views/earth.js';
import { sectionView } from './views/section.js';
import { thingView } from './views/thing.js';
import { listView } from './views/list.js';
import { notFoundView } from './views/not-found.js';

const VIEWS = {
  earth: earthView,
  section: sectionView,
  thing: thingView,
  list: listView,
  'not-found': notFoundView,
};

/** Render a full HTML document for a route. */
export function renderPage(route, content, { base, scripts, styles }) {
  const view = VIEWS[route.kind];
  if (!view) throw new Error(`No view for route kind "${route.kind}"`);
  return layout({
    ...view(route, content, base),
    base,
    scripts,
    styles,
    data: { level: route.kind, section: route.section, slug: route.slug },
  });
}
```

- [ ] **Step 10: Run the test to verify it passes**

Run: `npx vitest run tests/unit/render.test.js`
Expected: PASS (8 tests).

- [ ] **Step 11: Commit**

```bash
git add src/pages tests/unit/render.test.js
git commit -m "Render every route kind to a full HTML page"
```

---

### Task 6: Vite pages plugin, styles and first build

**Files:**
- Create: `src/pages/emit.js`, `vite/pages-plugin.js`, `src/styles/tokens.css`, `src/styles/base.css`, `public/favicon.svg`, `src/main.js` (temporary, replaced in Task 12)
- Modify: `vite.config.js`
- Test: `tests/unit/emit.test.js`

- [ ] **Step 1: Write the failing test** — `tests/unit/emit.test.js`

```js
import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';
import { buildPageFiles, entryAssets } from '../../src/pages/emit.js';

describe('buildPageFiles', () => {
  it('builds one HTML file per route plus 404.html', () => {
    const files = buildPageFiles(loadContent(resolve('content')), { base: '/curiola/', scripts: [], styles: [] });
    expect(files.map((f) => f.fileName)).toEqual([
      'index.html',
      'nature/index.html',
      'things/volcano/index.html',
      'list/index.html',
      '404.html',
    ]);
    expect(files[2].source).toContain('<h1>Volcano</h1>');
  });
});

describe('entryAssets', () => {
  it('uses the CSS imported by the entry chunk', () => {
    const bundle = {
      'assets/main-1.js': { type: 'chunk', isEntry: true, fileName: 'assets/main-1.js', viteMetadata: { importedCss: new Set(['assets/main-2.css']) } },
      'assets/other.css': { type: 'asset', fileName: 'assets/other.css' },
    };
    expect(entryAssets(bundle, '/curiola/')).toEqual({
      scripts: ['/curiola/assets/main-1.js'],
      styles: ['/curiola/assets/main-2.css'],
    });
  });

  it('falls back to every CSS asset when the chunk has no CSS metadata', () => {
    const bundle = {
      'assets/main-1.js': { type: 'chunk', isEntry: true, fileName: 'assets/main-1.js' },
      'assets/main-2.css': { type: 'asset', fileName: 'assets/main-2.css' },
    };
    expect(entryAssets(bundle, '/').styles).toEqual(['/assets/main-2.css']);
  });

  it('throws when there is no entry chunk', () => {
    expect(() => entryAssets({}, '/')).toThrow(/no entry chunk/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/emit.test.js`
Expected: FAIL — cannot find module `../../src/pages/emit.js`.

- [ ] **Step 3: Implement `src/pages/emit.js`**

```js
import { listRoutes, routeFile, NOT_FOUND } from './routes.js';
import { renderPage } from './render.js';

/** Every HTML file the build writes: [{ fileName, source }]. */
export function buildPageFiles(content, opts) {
  return [...listRoutes(content), NOT_FOUND].map((route) => ({
    fileName: routeFile(route),
    source: renderPage(route, content, opts),
  }));
}

/** Script and stylesheet URLs for the built entry chunk. */
export function entryAssets(bundle, base) {
  const items = Object.values(bundle);
  const entry = items.find((item) => item.type === 'chunk' && item.isEntry);
  if (!entry) throw new Error('curiola-pages: no entry chunk in the bundle');
  const imported = entry.viteMetadata?.importedCss;
  const css = imported?.size
    ? [...imported]
    : items.filter((item) => item.type === 'asset' && item.fileName.endsWith('.css')).map((item) => item.fileName);
  return { scripts: [base + entry.fileName], styles: css.map((file) => base + file) };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/unit/emit.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Create `vite/pages-plugin.js`**

```js
import { resolve } from 'node:path';
import { loadContent } from '../src/content/load.js';
import { listRoutes, routeFromPath } from '../src/pages/routes.js';
import { renderPage } from '../src/pages/render.js';
import { buildPageFiles, entryAssets } from '../src/pages/emit.js';

/** Serves route pages in dev and writes them as static files on build. */
export function curiolaPages({ contentDir = resolve('content'), entry = 'src/main.js' } = {}) {
  let base = '/';
  return {
    name: 'curiola-pages',
    configResolved(config) {
      base = config.base;
    },
    configureServer(server) {
      server.watcher.add(contentDir);
      server.watcher.on('change', (file) => {
        if (file.startsWith(contentDir)) server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next();
        try {
          const { pathname } = new URL(req.url, 'http://localhost');
          const content = loadContent(contentDir);
          const route = routeFromPath(pathname, listRoutes(content), base);
          if (!route) return next();
          const html = renderPage(route, content, { base, scripts: [`${base}${entry}`], styles: [] });
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(await server.transformIndexHtml(req.url, html));
        } catch (err) {
          next(err);
        }
      });
    },
    generateBundle(_options, bundle) {
      const content = loadContent(contentDir);
      const assets = entryAssets(bundle, base);
      for (const file of buildPageFiles(content, { base, ...assets })) {
        this.emitFile({ type: 'asset', fileName: file.fileName, source: file.source });
      }
    },
  };
}
```

- [ ] **Step 6: Register the plugin in `vite.config.js`** (full file)

```js
import { defineConfig } from 'vite';
import { curiolaPages } from './vite/pages-plugin.js';

export default defineConfig({
  base: '/curiola/',
  appType: 'mpa',
  plugins: [curiolaPages()],
  build: {
    manifest: true,
    rolldownOptions: { input: 'src/main.js' },
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
  },
});
```

- [ ] **Step 7: Create `src/styles/tokens.css`**

```css
/* Comfortable palette (spec §3). "-strong" shades carry white text at WCAG AA. */
:root {
  --cream: #fffdf8;
  --paper: #fbf6ec;
  --line: #eee4d3;
  --ink: #2b3a55;
  --ink2: #5f6a84;
  --coral: #ee8a5e;
  --coral-d: #cf6f45;
  --coral-strong: #a8502f;
  --leaf: #5fae7a;
  --leaf-strong: #3d7f55;
  --leaf-ink: #2f7048;
  --leaf-bg: #e4f2e7;
  --sun: #f4c455;
  --sun-bg: #fff3cf;
  --sky: #a8d8ec;
  --sky-top: #bfe1f0;
  --sky-bottom: #e3f1ee;
  --grass: #9fd486;
  --night: #27314f;
  --lava: #f08a4b;
  --lava-2: #f6c35a;
  --radius: 20px;
  --radius-lg: 28px;
  --shadow-pill: 0 3px 0 rgba(43, 58, 85, 0.12);
  --font: "Avenir Next", "Nunito", "Helvetica Neue", system-ui, sans-serif;
}
```

- [ ] **Step 8: Create `src/styles/base.css`**

```css
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; font-family: var(--font); color: var(--ink); background: var(--paper); line-height: 1.5; }
a { color: inherit; }
:focus-visible { outline: 3px solid var(--ink); outline-offset: 3px; border-radius: 8px; }
.skip { position: absolute; left: 12px; top: -60px; z-index: 10; background: var(--ink); color: #fff; padding: 8px 14px; border-radius: 12px; }
.skip:focus { top: 12px; }

/* header */
.bar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px 18px; padding: 14px 24px; background: var(--paper); border-bottom: 2px solid var(--line); }
.logo { display: flex; align-items: center; gap: 10px; font-weight: 800; font-size: 24px; letter-spacing: -0.5px; text-decoration: none; }
.logo-mark { width: 38px; height: 38px; border-radius: 12px; background: var(--coral); color: #fff; display: grid; place-items: center; box-shadow: 0 4px 0 var(--coral-d); }
.crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-weight: 600; color: var(--ink2); }
.crumbs a { text-decoration: none; }
.crumbs a:hover { text-decoration: underline; }
.crumbs [aria-current] { color: var(--ink); font-weight: 800; }
.bar-actions { margin-left: auto; display: flex; gap: 10px; }
.pill { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 10px 16px; border-radius: 999px; font-weight: 800; text-decoration: none; background: var(--cream); box-shadow: var(--shadow-pill); }
.pill.back { background: var(--leaf-strong); color: #fff; box-shadow: 0 3px 0 #2c5f3f; }

/* 3D stage + fallback */
#stage { position: relative; overflow: hidden; background: linear-gradient(var(--sky-top), var(--sky-bottom)); }
#stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.no-webgl #stage { display: none; }
.webgl .fallback { display: none; }
body[data-level="earth"] #stage, body[data-level="section"] #stage { height: 56vh; min-height: 320px; }
body[data-level="thing"] #stage { height: 50vh; min-height: 300px; }
body[data-level="list"] #stage, body[data-level="not-found"] #stage { display: none; }

/* panel */
#panel { padding: 24px; max-width: 1100px; outline: none; transition: opacity 150ms ease; }
#panel.is-leaving { opacity: 0; }
@media (min-width: 900px) {
  .webgl body[data-level="thing"] { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); height: 100vh; }
  .webgl body[data-level="thing"] .bar { grid-column: 1 / -1; }
  .webgl body[data-level="thing"] #stage { height: auto; min-height: 0; margin: 24px 0 24px 32px; border-radius: var(--radius-lg); }
  .webgl body[data-level="thing"] #panel { overflow: auto; padding: 24px 32px; }
}
@media (prefers-reduced-motion: reduce) { #panel { transition: none; } }

/* text */
h1 { font-size: clamp(36px, 5vw, 52px); line-height: 1.05; letter-spacing: -1px; margin: 8px 0 4px; }
.lead { font-size: 20px; margin: 12px 0 16px; }
.kicker { display: inline-block; font-size: 13px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; color: var(--leaf-ink); background: var(--leaf-bg); padding: 5px 11px; border-radius: 999px; }
.say { color: var(--ink2); font-weight: 600; margin: 0; }
.say b { color: var(--coral-strong); }
.say-btn { margin-left: 6px; width: 44px; height: 44px; border: 0; border-radius: 50%; background: var(--cream); box-shadow: var(--shadow-pill); font-size: 18px; cursor: pointer; }
.dyk { background: var(--sun-bg); border-radius: var(--radius); padding: 14px 18px; margin: 0 0 16px; }
.cards { list-style: none; padding: 0; margin: 0 0 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.card { display: grid; gap: 2px; text-align: center; background: var(--cream); border: 2px solid var(--line); border-radius: var(--radius); padding: 12px; }
.card-icon { font-size: 34px; }
.card span:last-child { color: var(--ink2); font-size: 14px; font-weight: 600; }
.inside { background: var(--cream); border: 2px solid var(--line); border-radius: var(--radius); padding: 4px 16px 12px; margin: 0 0 16px; }
.inside > summary { display: flex; align-items: center; min-height: 44px; font-weight: 800; cursor: pointer; }
.steps { padding-left: 22px; }
.steps li { margin: 6px 0; }
.quiz { background: var(--sun-bg); border-radius: var(--radius); padding: 12px 14px; }
.quiz-q { font-weight: 800; margin: 0 0 8px; }
.quiz-options { list-style: none; padding: 0; margin: 0 0 8px; display: flex; flex-wrap: wrap; gap: 8px; }
.quiz-options li { background: var(--cream); border-radius: 14px; padding: 8px 14px; font-weight: 700; }
.places, .things, .next ul { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.next { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 16px; }
.place, .thing-link, .next a { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 8px 16px; border-radius: 999px; background: var(--cream); border: 2px solid var(--line); font-weight: 800; text-decoration: none; }
.place small { font-size: 12px; font-weight: 700; color: var(--ink2); background: var(--paper); padding: 2px 8px; border-radius: 8px; }
.place.soon { color: var(--ink2); border-style: dashed; }
.grown { border: 2px dashed #e2d6c2; border-radius: var(--radius); padding: 10px 14px; color: var(--ink2); margin: 0 0 16px; }
.grown b { color: var(--ink); }
.sources { font-size: 13px; color: var(--ink2); }
.sources ul { padding-left: 18px; margin: 4px 0 0; }
.fallback { margin: 0 0 16px; }
.fallback-art { display: grid; place-items: center; height: 220px; border-radius: var(--radius-lg); background: linear-gradient(var(--sky-top), var(--sky-bottom)); font-size: 110px; }
.list-section h2 { font-size: 24px; margin: 20px 0 8px; }
```

- [ ] **Step 9: Create `public/favicon.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="4" y="4" width="56" height="56" rx="16" fill="#ee8a5e"/><text x="32" y="45" font-family="Avenir Next, Nunito, Helvetica, sans-serif" font-size="36" font-weight="800" fill="#fffdf8" text-anchor="middle">C</text></svg>
```

- [ ] **Step 10: Create a temporary `src/main.js`** (Task 12 replaces it)

```js
import './styles/tokens.css';
import './styles/base.css';
```

- [ ] **Step 11: Build and check the output**

Run: `npm run build && find dist -name '*.html' | sort && grep -o '<link rel="stylesheet" href="[^"]*"' dist/things/volcano/index.html`
Expected:
```
dist/404.html
dist/index.html
dist/list/index.html
dist/nature/index.html
dist/things/volcano/index.html
<link rel="stylesheet" href="/curiola/assets/main-<hash>.css"
```
If the build warns that `rolldownOptions` is unknown, rename it to `rollupOptions` and rebuild.

- [ ] **Step 12: Check the dev server**

Run: `npx vite --port 5173 --strictPort` in the background, then `curl -s http://localhost:5173/curiola/things/volcano/ | grep -c '<h1>Volcano</h1>'`
Expected: `1`. Stop the dev server.

- [ ] **Step 13: Run all unit tests and commit**

Run: `npm test`
Expected: PASS (all files).

```bash
git add src/pages/emit.js vite/pages-plugin.js vite.config.js src/styles public/favicon.svg src/main.js tests/unit/emit.test.js
git commit -m "Generate static route pages with a Vite plugin; add palette and base styles"
```

---

### Task 7: WebGL detection and the "say it" button

**Files:**
- Create: `src/core/webgl.js`, `src/ui/say-it.js`
- Test: `tests/unit/webgl.test.js`, `tests/unit/say-it.test.js`

- [ ] **Step 1: Write the failing tests**

`tests/unit/webgl.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { hasWebGL } from '../../src/core/webgl.js';

const docWith = (getContext) => ({ createElement: () => ({ getContext }) });

describe('hasWebGL', () => {
  it('is true when WebGL2 is available', () => {
    expect(hasWebGL(docWith((kind) => (kind === 'webgl2' ? {} : null)))).toBe(true);
  });

  it('falls back to WebGL1', () => {
    expect(hasWebGL(docWith((kind) => (kind === 'webgl' ? {} : null)))).toBe(true);
  });

  it('is false when neither is available', () => {
    expect(hasWebGL(docWith(() => null))).toBe(false);
  });

  it('is false when getContext throws', () => {
    expect(hasWebGL(docWith(() => { throw new Error('blocked'); }))).toBe(false);
  });
});
```

`tests/unit/say-it.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { wireSayIt } from '../../src/ui/say-it.js';

class FakeUtterance {
  constructor(text) { this.text = text; }
}

let wired;
beforeEach(() => {
  document.body.innerHTML = '<button type="button" data-say="Volcano" hidden>🔊</button>';
});
afterEach(() => wired?.destroy());

describe('wireSayIt', () => {
  it('shows the buttons and speaks the word slowly', () => {
    const speech = { speak: vi.fn(), cancel: vi.fn() };
    wired = wireSayIt(document, speech, FakeUtterance);
    const button = document.querySelector('button');
    expect(button.hidden).toBe(false);
    button.click();
    expect(speech.cancel).toHaveBeenCalledTimes(1);
    expect(speech.speak).toHaveBeenCalledTimes(1);
    const said = speech.speak.mock.calls[0][0];
    expect(said.text).toBe('Volcano');
    expect(said.rate).toBe(0.85);
    expect(said.lang).toBe('en-US');
  });

  it('keeps the buttons hidden without speech support', () => {
    wired = wireSayIt(document, undefined, undefined);
    expect(document.querySelector('button').hidden).toBe(true);
  });

  it('reveal() shows buttons added later', () => {
    wired = wireSayIt(document, { speak: vi.fn(), cancel: vi.fn() }, FakeUtterance);
    document.body.innerHTML = '<button type="button" data-say="Rainbow" hidden>🔊</button>';
    wired.reveal();
    expect(document.querySelector('button').hidden).toBe(false);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/unit/webgl.test.js tests/unit/say-it.test.js`
Expected: FAIL — modules not found.

- [ ] **Step 3: Implement `src/core/webgl.js`**

```js
/** True when the browser can create a WebGL context. */
export function hasWebGL(doc = document) {
  try {
    const canvas = doc.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}
```

- [ ] **Step 4: Implement `src/ui/say-it.js`**

```js
/**
 * Wire every [data-say] button to speak its word with the browser's voice.
 * Buttons ship `hidden` and are only shown when speech is supported.
 */
export function wireSayIt(
  doc = document,
  speech = globalThis.speechSynthesis,
  Utterance = globalThis.SpeechSynthesisUtterance,
) {
  const supported = Boolean(speech && Utterance);
  const reveal = () => {
    for (const button of doc.querySelectorAll('[data-say]')) button.hidden = !supported;
  };
  const onClick = (event) => {
    const button = event.target.closest?.('[data-say]');
    if (!button || !supported) return;
    speech.cancel();
    const utterance = new Utterance(button.dataset.say);
    utterance.rate = 0.85;
    utterance.lang = 'en-US';
    speech.speak(utterance);
  };
  doc.addEventListener('click', onClick);
  reveal();
  return { reveal, destroy: () => doc.removeEventListener('click', onClick) };
}
```

- [ ] **Step 5: Run the tests to verify they pass**

Run: `npx vitest run tests/unit/webgl.test.js tests/unit/say-it.test.js`
Expected: PASS (7 tests).

- [ ] **Step 6: Commit**

```bash
git add src/core/webgl.js src/ui/say-it.js tests/unit/webgl.test.js tests/unit/say-it.test.js
git commit -m "Add WebGL detection and the say-it button"
```

---

### Task 8: Animation loop

**Files:**
- Create: `src/core/loop.js`
- Test: `tests/unit/loop.test.js`

- [ ] **Step 1: Write the failing test** — `tests/unit/loop.test.js`

```js
import { describe, it, expect } from 'vitest';
import { createLoop } from '../../src/core/loop.js';

function fakeFrames() {
  let queue = [];
  let nextId = 0;
  return {
    raf: (cb) => { queue.push({ id: ++nextId, cb }); return nextId; },
    caf: (id) => { queue = queue.filter((f) => f.id !== id); },
    step(time) { const run = queue; queue = []; run.forEach((f) => f.cb(time)); },
    get pending() { return queue.length; },
  };
}

describe('createLoop', () => {
  it('calls frame callbacks with the time since the last frame in seconds', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    const deltas = [];
    loop.add((dt) => deltas.push(dt));
    loop.start();
    frames.step(1000);
    frames.step(1016);
    expect(deltas[0]).toBe(0);
    expect(deltas[1]).toBeCloseTo(0.016);
  });

  it('caps a long gap at 0.1 s', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    const deltas = [];
    loop.add((dt) => deltas.push(dt));
    loop.start();
    frames.step(1000);
    frames.step(5000);
    expect(deltas[1]).toBe(0.1);
  });

  it('does nothing until started', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    loop.resume('hidden');
    expect(frames.pending).toBe(0);
    expect(loop.running).toBe(false);
  });

  it('stays paused until every pause reason is cleared', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    loop.start();
    loop.pause('hidden');
    loop.pause('offscreen');
    expect(frames.pending).toBe(0);
    loop.resume('hidden');
    expect(frames.pending).toBe(0);
    loop.resume('offscreen');
    expect(frames.pending).toBe(1);
  });

  it('restarts with a zero delta after a pause', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    const deltas = [];
    loop.add((dt) => deltas.push(dt));
    loop.start();
    frames.step(1000);
    loop.pause('hidden');
    loop.resume('hidden');
    frames.step(9000);
    expect(deltas).toEqual([0, 0]);
  });

  it('stops calling a callback after it is removed', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    let calls = 0;
    const remove = loop.add(() => { calls += 1; });
    loop.start();
    frames.step(0);
    remove();
    frames.step(16);
    expect(calls).toBe(1);
  });

  it('stop() cancels the pending frame', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    loop.start();
    loop.stop();
    expect(frames.pending).toBe(0);
    expect(loop.running).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/loop.test.js`
Expected: FAIL — cannot find module `../../src/core/loop.js`.

- [ ] **Step 3: Implement `src/core/loop.js`**

```js
/**
 * requestAnimationFrame loop that can be paused for several reasons at once
 * (tab hidden, canvas offscreen, …). Runs only when started and not paused.
 */
export function createLoop({
  raf = (cb) => requestAnimationFrame(cb),
  caf = (id) => cancelAnimationFrame(id),
} = {}) {
  const callbacks = new Set();
  const pauseReasons = new Set();
  let wanted = false;
  let frameId = null;
  let last = null;

  const tick = (time) => {
    frameId = raf(tick);
    const dt = last === null ? 0 : Math.min((time - last) / 1000, 0.1);
    last = time;
    for (const cb of callbacks) cb(dt, time);
  };

  const sync = () => {
    const shouldRun = wanted && pauseReasons.size === 0;
    if (shouldRun && frameId === null) {
      last = null;
      frameId = raf(tick);
    } else if (!shouldRun && frameId !== null) {
      caf(frameId);
      frameId = null;
    }
  };

  return {
    add(cb) {
      callbacks.add(cb);
      return () => callbacks.delete(cb);
    },
    start() { wanted = true; sync(); },
    stop() { wanted = false; sync(); },
    pause(reason) { pauseReasons.add(reason); sync(); },
    resume(reason) { pauseReasons.delete(reason); sync(); },
    get running() { return frameId !== null; },
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/unit/loop.test.js`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add src/core/loop.js tests/unit/loop.test.js
git commit -m "Add animation loop with pause reasons"
```

---

### Task 9: Client router

**Files:**
- Create: `src/router.js`
- Test: `tests/unit/router.test.js`

- [ ] **Step 1: Write the failing test** — `tests/unit/router.test.js`

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { applyPage, isInternalLink, createRouter } from '../../src/router.js';

const page = ({ title, level, slug = '', crumbs, actions = '', panel }) => `<!doctype html><html><head>
<title>${title}</title><meta name="description" content="${title} description"></head>
<body data-level="${level}"${slug ? ` data-slug="${slug}"` : ''}>
<header class="bar"><nav class="crumbs">${crumbs}</nav><div class="bar-actions">${actions}</div></header>
<div id="stage"></div><main id="panel" tabindex="-1">${panel}</main></body></html>`;

const EARTH = page({ title: 'Earth', level: 'earth', crumbs: 'Earth', panel: '<h1>Earth</h1><a id="go" href="/curiola/nature/">Nature</a>' });
const NATURE = page({ title: 'Nature', level: 'section', crumbs: 'Earth › Nature', actions: '<a href="/curiola/">Home</a>', panel: '<h1>Nature</h1>' });
const VOLCANO = page({ title: 'Volcano', level: 'thing', slug: 'volcano', crumbs: '… › Volcano', panel: '<h1>Volcano</h1>' });

const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
function show(html) {
  const next = parse(html);
  document.head.innerHTML = next.head.innerHTML;
  document.body.innerHTML = next.body.innerHTML;
  for (const key of Object.keys(document.body.dataset)) delete document.body.dataset[key];
  Object.assign(document.body.dataset, next.body.dataset);
}

let router;
beforeEach(() => {
  window.history.replaceState({}, '', '/curiola/');
  show(EARTH);
});
afterEach(() => router?.stop());

const makeRouter = (overrides = {}) => {
  router = createRouter({
    base: '/curiola/',
    fetchPage: vi.fn(async () => NATURE),
    transition: (swap) => swap(),
    assign: vi.fn(),
    onRoute: vi.fn(),
    ...overrides,
  });
  return router;
};

describe('applyPage', () => {
  it('swaps title, description, crumbs, actions, panel and level', () => {
    const route = applyPage(document, parse(NATURE));
    expect(document.title).toBe('Nature');
    expect(document.querySelector('meta[name="description"]').content).toBe('Nature description');
    expect(document.querySelector('.crumbs').textContent).toBe('Earth › Nature');
    expect(document.querySelector('.bar-actions').innerHTML).toBe('<a href="/curiola/">Home</a>');
    expect(document.querySelector('#panel h1').textContent).toBe('Nature');
    expect(route).toEqual({ level: 'section', section: undefined, slug: undefined });
  });

  it('removes data attributes the next page does not have', () => {
    show(VOLCANO);
    applyPage(document, parse(EARTH));
    expect(document.body.dataset.slug).toBeUndefined();
    expect(document.body.dataset.level).toBe('earth');
  });
});

describe('isInternalLink', () => {
  const link = (href, attrs = {}) => {
    const a = document.createElement('a');
    a.href = href;
    for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
    return a;
  };
  const internal = (a) => isInternalLink(a, '/curiola/', window.location);

  it('accepts pages under the base path', () => {
    expect(internal(link('/curiola/nature/'))).toBe(true);
    expect(internal(link('/curiola/404.html'))).toBe(true);
  });

  it('rejects other sites, other paths, files, new tabs and downloads', () => {
    expect(internal(link('https://example.com/curiola/'))).toBe(false);
    expect(internal(link('/elsewhere/'))).toBe(false);
    expect(internal(link('/curiola/favicon.svg'))).toBe(false);
    expect(internal(link('/curiola/nature/', { target: '_blank' }))).toBe(false);
    expect(internal(link('/curiola/nature/', { download: '' }))).toBe(false);
  });

  it('rejects same-page anchors and missing links', () => {
    expect(internal(link('/curiola/#panel'))).toBe(false);
    expect(internal(null)).toBe(false);
  });
});

describe('createRouter', () => {
  it('navigate() fetches the page, swaps it in, pushes history and reports the route', async () => {
    const r = makeRouter();
    await r.navigate('/curiola/nature/');
    expect(document.querySelector('#panel h1').textContent).toBe('Nature');
    expect(window.location.pathname).toBe('/curiola/nature/');
    expect(document.activeElement).toBe(document.getElementById('panel'));
  });

  it('calls onRoute with the new level', async () => {
    const onRoute = vi.fn();
    const r = makeRouter({ onRoute });
    await r.navigate('/curiola/nature/');
    expect(onRoute).toHaveBeenCalledWith({ level: 'section', section: undefined, slug: undefined });
  });

  it('intercepts clicks on internal links', async () => {
    const fetchPage = vi.fn(async () => NATURE);
    const onRoute = vi.fn();
    makeRouter({ fetchPage, onRoute }).start();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    document.getElementById('go').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalled());
    expect(fetchPage).toHaveBeenCalledWith('http://localhost:3000/curiola/nature/');
  });

  it('leaves modified clicks alone', () => {
    const fetchPage = vi.fn(async () => NATURE);
    makeRouter({ fetchPage }).start();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true });
    document.getElementById('go').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('falls back to a full page load when fetching fails', async () => {
    const assign = vi.fn();
    const r = makeRouter({ fetchPage: vi.fn(async () => { throw new Error('offline'); }), assign });
    await r.navigate('/curiola/nature/');
    expect(assign).toHaveBeenCalledWith('/curiola/nature/');
    expect(document.querySelector('#panel h1').textContent).toBe('Earth');
  });

  it('handles Back without pushing a new history entry', async () => {
    const fetchPage = vi.fn(async () => EARTH);
    const onRoute = vi.fn();
    makeRouter({ fetchPage, onRoute }).start();
    const push = vi.spyOn(window.history, 'pushState');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalled());
    expect(fetchPage).toHaveBeenCalledWith(window.location.href);
    expect(push).not.toHaveBeenCalled();
    push.mockRestore();
  });
});
```

Note the jsdom default URL is `http://localhost:3000/`; the tests depend on it.

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/router.test.js`
Expected: FAIL — cannot find module `../../src/router.js`.

- [ ] **Step 3: Implement `src/router.js`**

```js
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SWAPPED = ['.crumbs', '.bar-actions', '#panel'];
const ROUTE_KEYS = ['level', 'section', 'slug'];

/** Should a click on this <a> be handled inside the app? */
export function isInternalLink(a, base, loc) {
  if (!a || !a.href) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download')) return false;
  const url = new URL(a.href, loc.href);
  if (url.origin !== loc.origin) return false;
  if (!url.pathname.startsWith(base)) return false;
  if (/\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith('.html')) return false;
  if (url.hash && url.pathname === loc.pathname && url.search === loc.search) return false;
  return true;
}

/** Copy the changing parts of `next` (a parsed page) into `doc`. Returns the new route. */
export function applyPage(doc, next) {
  doc.title = next.title;
  const description = next.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
  doc.querySelector('meta[name="description"]')?.setAttribute('content', description);
  for (const selector of SWAPPED) {
    const from = next.querySelector(selector);
    const to = doc.querySelector(selector);
    if (from && to) to.innerHTML = from.innerHTML;
  }
  for (const key of ROUTE_KEYS) {
    const value = next.body.dataset[key];
    if (value) doc.body.dataset[key] = value;
    else delete doc.body.dataset[key];
  }
  const { level, section, slug } = doc.body.dataset;
  return { level, section, slug };
}

/** Short fade of the panel around the swap; instant with reduced motion. */
export async function fadeSwap(doc, swap) {
  const panel = doc.getElementById('panel');
  const reduce = doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!panel || reduce) return swap();
  panel.classList.add('is-leaving');
  await wait(150);
  swap();
  panel.classList.remove('is-leaving');
}

async function fetchHtml(href) {
  const res = await fetch(href, { headers: { Accept: 'text/html' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

export function createRouter({
  base,
  onRoute = () => {},
  doc = document,
  win = window,
  fetchPage = fetchHtml,
  transition = (swap) => fadeSwap(doc, swap),
  assign = (url) => win.location.assign(url),
}) {
  let latest = null;

  async function navigate(href, { push = true } = {}) {
    const ticket = Symbol('navigation');
    latest = ticket;
    let html;
    try {
      html = await fetchPage(href);
    } catch {
      assign(href);
      return;
    }
    if (latest !== ticket) return;
    const next = new win.DOMParser().parseFromString(html, 'text/html');
    let route;
    await transition(() => { route = applyPage(doc, next); });
    if (push) win.history.pushState({ curiola: true }, '', href);
    doc.getElementById('panel')?.focus({ preventScroll: true });
    win.scrollTo?.(0, 0);
    onRoute(route);
  }

  function onClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a = event.target.closest?.('a');
    if (!isInternalLink(a, base, win.location)) return;
    event.preventDefault();
    navigate(a.href);
  }

  function onPopState() {
    navigate(win.location.href, { push: false });
  }

  return {
    navigate,
    start() {
      doc.addEventListener('click', onClick);
      win.addEventListener('popstate', onPopState);
    },
    stop() {
      doc.removeEventListener('click', onClick);
      win.removeEventListener('popstate', onPopState);
    },
  };
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run tests/unit/router.test.js`
Expected: PASS (11 tests). jsdom may print "Not implemented: window.scrollTo" or "navigation"; that is harmless.

- [ ] **Step 5: Commit**

```bash
git add src/router.js tests/unit/router.test.js
git commit -m "Add client router that swaps pages without reloading"
```

---

### Task 10: Ola, the leaf boat and 3D helpers

**Files:**
- Create: `src/actors/kit.js`, `src/actors/ola.js`, `src/actors/leaf-boat.js`, `src/core/soften.js`, `src/core/dispose.js`
- Test: `tests/unit/actors.test.js`, `tests/unit/three-helpers.test.js`

The approved models live in `docs/prototypes/` (`owl5.js` uses helpers from `mascots3.js`). They are copied, not rewritten, so the approved look is kept exactly.

- [ ] **Step 1: Write the failing tests**

`tests/unit/actors.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createOla, OLA_POSES } from '../../src/actors/ola.js';
import { createLeafBoat } from '../../src/actors/leaf-boat.js';

const sizeOf = (obj) => new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());

describe('createOla', () => {
  it.each(OLA_POSES)('builds Ola in the %s pose at her usual height', (pose) => {
    const ola = createOla({ pose });
    expect(ola).toBeInstanceOf(THREE.Group);
    expect(ola.name).toBe('Ola');
    expect(ola.userData.pose).toBe(pose);
    const { y } = sizeOf(ola);
    expect(y).toBeGreaterThan(1.0);
    expect(y).toBeLessThan(1.3);
  });

  it('has the four approved poses', () => {
    expect(OLA_POSES).toEqual(['idle', 'wave', 'fly', 'rest']);
  });

  it('defaults to idle', () => {
    expect(createOla().userData.pose).toBe('idle');
  });

  it('rejects unknown poses', () => {
    expect(() => createOla({ pose: 'dance' })).toThrow(/Unknown Ola pose "dance"/);
  });
});

describe('createLeafBoat', () => {
  it('builds a boat that is longer than it is wide, with a mast and pennant', () => {
    const boat = createLeafBoat();
    expect(boat.name).toBe('LeafBoat');
    const size = sizeOf(boat);
    expect(size.z).toBeGreaterThan(size.x);
    const types = [];
    boat.traverse((o) => o.isMesh && types.push(o.geometry.type));
    expect(types).toContain('CylinderGeometry');
    expect(types).toContain('ShapeGeometry');
  });
});
```

`tests/unit/three-helpers.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { soften } from '../../src/core/soften.js';
import { disposeObject } from '../../src/core/dispose.js';

const hsl = (color) => color.getHSL({});

describe('soften', () => {
  it('lowers saturation by 20% and lifts lightness by 8% of the remaining room', () => {
    const material = new THREE.MeshStandardMaterial({ color: 0xee8a5e });
    const before = hsl(material.color);
    soften(new THREE.Mesh(new THREE.BoxGeometry(), material));
    const after = hsl(material.color);
    expect(after.s).toBeCloseTo(before.s * 0.8, 4);
    expect(after.l).toBeCloseTo(before.l + (1 - before.l) * 0.08, 4);
  });

  it('leaves glowing materials alone', () => {
    const material = new THREE.MeshStandardMaterial({ color: 0xf08a4b, emissive: 0xe8692e });
    const before = material.color.getHex();
    soften(new THREE.Mesh(new THREE.BoxGeometry(), material));
    expect(material.color.getHex()).toBe(before);
  });

  it('softens a shared material only once', () => {
    const material = new THREE.MeshStandardMaterial({ color: 0x5fae7a });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), material), new THREE.Mesh(new THREE.BoxGeometry(), material));
    const before = hsl(material.color);
    soften(group);
    expect(hsl(material.color).s).toBeCloseTo(before.s * 0.8, 4);
  });

  it('handles material arrays and returns the root', () => {
    const a = new THREE.MeshStandardMaterial({ color: 0x9fd486 });
    const b = new THREE.MeshStandardMaterial({ color: 0x88b86f });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [a, b]);
    expect(soften(mesh)).toBe(mesh);
    expect(a.color.getHex()).not.toBe(0x9fd486);
    expect(b.color.getHex()).not.toBe(0x88b86f);
  });
});

describe('disposeObject', () => {
  it('disposes geometries, materials and textures once each', () => {
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const geometry = new THREE.BoxGeometry();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material));
    const spies = [vi.spyOn(geometry, 'dispose'), vi.spyOn(material, 'dispose'), vi.spyOn(texture, 'dispose')];
    disposeObject(group);
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `npx vitest run tests/unit/actors.test.js tests/unit/three-helpers.test.js`
Expected: FAIL — modules not found.

- [ ] **Step 3: Create `src/actors/kit.js` from the prototype helpers**

Lines 1–20 of `mascots3.js` are imports, `mat`, `glow`, `S`, `mesh`, `group` and the leather/brass materials; lines 40–122 are `goggles`, `belt`, `backpack` and `boot`. Lines 21–39 (other mascots' eyes) are not needed.

Run:
```bash
mkdir -p src/actors
{
  echo '// Ola'"'"'s adventurer kit and mesh helpers, copied from docs/prototypes/mascots3.js (approved v5.1).'
  sed -n '1,20p;40,122p' docs/prototypes/mascots3.js
  echo 'export { goggles, belt, backpack, boot, mesh, group, mat };'
} > src/actors/kit.js
```
Then check: `grep -c "^function goggles\|^function belt\|^function backpack\|^const boot" src/actors/kit.js`
Expected: `4`.

- [ ] **Step 4: Create `src/actors/ola.js` from the approved owl**

Run:
```bash
{
  echo '// Ola the owl, approved model v5.1 (docs/prototypes/owl5.js). Built ~1.1 units tall, facing +z.'
  sed -e "s#from './mascots3.js'#from './kit.js'#" -e 's/^export function owl5(/function buildOla(/' docs/prototypes/owl5.js
} > src/actors/ola.js
cat >> src/actors/ola.js <<'EOF'

export const OLA_POSES = Object.freeze(['idle', 'wave', 'fly', 'rest']);

/** Build Ola in one of the approved poses. */
export function createOla({ pose = 'idle' } = {}) {
  if (!OLA_POSES.includes(pose)) {
    throw new Error(`Unknown Ola pose "${pose}". Use one of: ${OLA_POSES.join(', ')}`);
  }
  const ola = buildOla({ pose });
  ola.name = 'Ola';
  ola.userData.pose = pose;
  return ola;
}
EOF
```
Then check: `grep -n "kit.js\|function buildOla\|export function createOla" src/actors/ola.js`
Expected: three matching lines.

- [ ] **Step 5: Create `src/actors/leaf-boat.js` from the approved boat**

Lines 1–51 of `boat.js` are the import and `leafBoat()`; the `waves`/`wake` helpers after it are not needed.

Run:
```bash
{
  echo '// Leaf boat, approved model (docs/prototypes/boat.js). Front = +z, built at Ola'"'"'s scale.'
  sed -n '1,51p' docs/prototypes/boat.js | sed 's/^export function leafBoat(/function buildLeafBoat(/'
} > src/actors/leaf-boat.js
cat >> src/actors/leaf-boat.js <<'EOF'

/** Build the Nature section's leaf boat. */
export function createLeafBoat() {
  const boat = buildLeafBoat();
  boat.name = 'LeafBoat';
  return boat;
}
EOF
```
Then check: `tail -n 12 src/actors/leaf-boat.js` shows `return g;` and `}` closing `buildLeafBoat` before `createLeafBoat`.

- [ ] **Step 6: Implement `src/core/soften.js`**

```js
const softened = new WeakSet();

/**
 * Palette pass for 3D materials (spec §3): saturation × 0.8, lightness +8% of the
 * remaining room. Glowing (emissive) materials are left alone. Each material once.
 */
export function soften(root, { saturation = 0.8, lift = 0.08 } = {}) {
  const hsl = {};
  root.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) {
      if (!material?.color || softened.has(material)) continue;
      if (material.emissive && material.emissive.getHex() !== 0) continue;
      material.color.getHSL(hsl);
      material.color.setHSL(hsl.h, hsl.s * saturation, hsl.l + (1 - hsl.l) * lift);
      softened.add(material);
    }
  });
  return root;
}
```

- [ ] **Step 7: Implement `src/core/dispose.js`**

```js
/** Free the GPU resources (geometries, materials, textures) under `root`, once each. */
export function disposeObject(root) {
  const done = new Set();
  const once = (resource) => {
    if (!resource || done.has(resource)) return false;
    done.add(resource);
    return true;
  };
  root.traverse((object) => {
    if (once(object.geometry)) object.geometry.dispose();
    for (const material of [object.material].flat()) {
      if (!once(material)) continue;
      for (const value of Object.values(material)) {
        if (value?.isTexture && once(value)) value.dispose();
      }
      material.dispose();
    }
  });
}
```

- [ ] **Step 8: Run the tests to verify they pass**

Run: `npx vitest run tests/unit/actors.test.js tests/unit/three-helpers.test.js`
Expected: PASS (13 tests).

- [ ] **Step 9: Commit**

```bash
git add src/actors src/core/soften.js src/core/dispose.js tests/unit/actors.test.js tests/unit/three-helpers.test.js
git commit -m "Add Ola, the leaf boat, and soften/dispose helpers"
```

---

### Task 11: Stage, preview scene and scene loader

**Files:**
- Create: `src/core/renderer.js`, `src/scenes/preview.js`, `src/scenes/index.js`
- Test: `tests/unit/scenes.test.js`

The stage needs a real WebGL context, so it is covered by the browser tests in Task 13. The scene itself is plain three.js and is unit-tested.

- [ ] **Step 1: Write the failing test** — `tests/unit/scenes.test.js`

```js
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { loadScene } from '../../src/scenes/index.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

describe('loadScene', () => {
  it('has no scene for the list and not-found pages', async () => {
    expect(await loadScene('list')).toBeNull();
    expect(await loadScene('not-found')).toBeNull();
  });

  it.each(['earth', 'section', 'thing'])('loads a scene factory for %s', async (level) => {
    const create = await loadScene(level);
    const view = create({ width: 800, height: 600, level });
    expect(view.scene).toBeInstanceOf(THREE.Scene);
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.scene.getObjectByName('Ola')).toBeTruthy();
    expect(view.scene.getObjectByName('LeafBoat')).toBeTruthy();
    view.resize(400, 400);
    expect(view.camera.aspect).toBe(1);
    expect(() => view.update(0.016)).not.toThrow();
    view.dispose();
  });

  it('Ola waves on Earth and stands idle elsewhere', async () => {
    const create = await loadScene('earth');
    expect(create({ width: 1, height: 1, level: 'earth' }).scene.getObjectByName('Ola').userData.pose).toBe('wave');
    expect(create({ width: 1, height: 1, level: 'thing' }).scene.getObjectByName('Ola').userData.pose).toBe('idle');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/scenes.test.js`
Expected: FAIL — cannot find module `../../src/scenes/index.js`.

- [ ] **Step 3: Implement `src/scenes/preview.js`**

```js
// Part 1 placeholder scene for every level: a small island with Ola and the leaf boat.
// Parts 2–4 replace it with the Earth, island and thing scenes.
import * as THREE from 'three';
import { createOla } from '../actors/ola.js';
import { createLeafBoat } from '../actors/leaf-boat.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';

const material = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function disc(radiusTop, radiusBottom, height, color, y, extra) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 48), material(color, extra));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

export function createScene({ width, height, level }) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe0cf, 1.3));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
  sun.position.set(6, 10, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const world = new THREE.Group();
  world.add(
    disc(3.2, 3.2, 0.3, 0x7ccbe2, -0.3, { roughness: 0.25 }),
    disc(2.0, 2.15, 0.22, 0xf1dcae, -0.12),
    disc(1.75, 1.85, 0.16, 0x9fd486, 0),
  );
  const ola = createOla({ pose: level === 'earth' ? 'wave' : 'idle' });
  ola.position.set(0.3, 0.08, 0.2);
  const boat = createLeafBoat();
  boat.scale.setScalar(0.5);
  boat.position.set(2.55, -0.15, 0.6);
  boat.rotation.y = -0.4;
  world.add(ola, boat);
  soften(world);
  scene.add(world);

  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
  camera.position.set(4.5, 3.6, 7.5);
  camera.lookAt(0.3, 0.5, 0);

  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let time = 0;

  return {
    scene,
    camera,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    update(dt) {
      if (motion?.matches) return;
      time += dt;
      boat.position.y = -0.15 + Math.sin(time * 1.6) * 0.03;
      boat.rotation.z = Math.sin(time * 1.3) * 0.04;
      ola.rotation.y = Math.sin(time * 0.6) * 0.15;
    },
    dispose() {
      disposeObject(scene);
    },
  };
}
```

- [ ] **Step 4: Implement `src/scenes/index.js`**

```js
// One lazy chunk per level. Parts 2–4 point these at the real scenes.
const LOADERS = {
  earth: () => import('./preview.js'),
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

- [ ] **Step 5: Run the test to verify it passes**

Run: `npx vitest run tests/unit/scenes.test.js`
Expected: PASS (5 tests).

- [ ] **Step 6: Implement `src/core/renderer.js`**

```js
import * as THREE from 'three';
import { createLoop } from './loop.js';

/**
 * The single WebGL stage. Scenes are objects with
 * { scene, camera, resize(w, h), update(dt), dispose() }.
 */
export function createStage(container, { onContextLost = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const loop = createLoop();
  let current = null;

  const size = () => ({ width: container.clientWidth || 1, height: container.clientHeight || 1 });
  const resize = () => {
    const { width, height } = size();
    renderer.setSize(width, height, false);
    current?.resize(width, height);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const visibilityObserver = new IntersectionObserver(([entry]) =>
    entry.isIntersecting ? loop.resume('offscreen') : loop.pause('offscreen'),
  );
  visibilityObserver.observe(container);
  const onVisibility = () => (document.hidden ? loop.pause('hidden') : loop.resume('hidden'));
  document.addEventListener('visibilitychange', onVisibility);
  const onLost = (event) => {
    event.preventDefault();
    loop.stop();
    onContextLost();
  };
  renderer.domElement.addEventListener('webglcontextlost', onLost);

  loop.add((dt) => {
    if (!current) return;
    current.update(dt);
    renderer.render(current.scene, current.camera);
  });

  return {
    size,
    setScene(next) {
      current?.dispose();
      current = next;
      if (current) {
        resize();
        loop.start();
      } else {
        loop.stop();
        renderer.clear();
      }
    },
    destroy() {
      loop.stop();
      current?.dispose();
      current = null;
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
```

- [ ] **Step 7: Commit**

```bash
git add src/core/renderer.js src/scenes tests/unit/scenes.test.js
git commit -m "Add the WebGL stage, preview scene and lazy scene loader"
```

---

### Task 12: Boot

**Files:**
- Modify: `src/main.js` (replace the temporary file from Task 6)

- [ ] **Step 1: Replace `src/main.js`**

```js
import './styles/tokens.css';
import './styles/base.css';
import { hasWebGL } from './core/webgl.js';
import { createRouter } from './router.js';
import { wireSayIt } from './ui/say-it.js';
import { loadScene } from './scenes/index.js';

const root = document.documentElement;

async function boot() {
  const sayIt = wireSayIt(document);
  const forceFallback = new URLSearchParams(location.search).has('nowebgl');
  let stage = null;

  const fallBack = () => {
    root.classList.replace('webgl', 'no-webgl');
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
    root.classList.add('no-webgl');
  }

  let request = 0;
  async function showScene(level) {
    if (!stage) return;
    const mine = ++request;
    try {
      const create = await loadScene(level);
      if (mine !== request || !stage) return;
      stage.setScene(create ? create({ ...stage.size(), level }) : null);
      root.dataset.scene = create ? level : 'none';
    } catch (err) {
      console.error(`Curiola: the ${level} scene failed to load`, err);
      fallBack();
    }
  }

  createRouter({
    base: import.meta.env.BASE_URL,
    onRoute: (route) => {
      sayIt.reveal();
      showScene(route.level);
    },
  }).start();

  showScene(document.body.dataset.level);
}

boot();
```

- [ ] **Step 2: Build and check by eye**

Run: `npm run build && npm run preview` in the background. Open `http://127.0.0.1:4173/curiola/things/volcano/` in a browser.
Expected: the facts column on the right, Ola and the leaf boat on a little island on the left, with a gentle bob. Clicking "🌿 Nature" in the breadcrumb changes the page without a white flash. `?nowebgl` shows the 🌋 picture instead of the stage. Stop the preview server.

- [ ] **Step 3: Run unit tests and commit**

Run: `npm test`
Expected: PASS.

```bash
git add src/main.js
git commit -m "Boot: WebGL stage over the HTML, router, say-it, fallback"
```

---

### Task 13: Browser smoke tests

**Files:**
- Create: `playwright.config.js`, `tests/e2e/smoke.spec.js`

- [ ] **Step 1: Install the Playwright browser**

Run: `npx playwright install chromium`
Expected: Chromium downloaded (or "already installed").

- [ ] **Step 2: Create `playwright.config.js`**

```js
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: 'http://127.0.0.1:4173/curiola/' },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        // Software WebGL so the canvas renders in headless CI.
        launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] },
      },
    },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://127.0.0.1:4173/curiola/',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
```

- [ ] **Step 3: Write the tests** — `tests/e2e/smoke.spec.js`

```js
import { test, expect } from '@playwright/test';

const WEBGL = /(^|\s)webgl(\s|$)/;
const PAGES = [
  ['', 'Explore the world with Ola'],
  ['nature/', 'Nature'],
  ['things/volcano/', 'Volcano'],
  ['list/', 'All things'],
];

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const [path, heading] of PAGES) {
    test(`/${path} shows its text`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    });
  }

  test('the thing page shows its facts and picture', async ({ page }) => {
    await page.goto('things/volcano/');
    await expect(page.getByText('Did you know?')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Volcano' })).toBeVisible();
  });
});

test('WebGL draws the 3D stage', async ({ page }) => {
  await page.goto('things/volcano/');
  await expect(page.locator('html')).toHaveClass(WEBGL);
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');
  const box = await page.locator('#stage canvas').boundingBox();
  expect(box.width).toBeGreaterThan(100);
  expect(box.height).toBeGreaterThan(100);
  await expect(page.getByRole('img', { name: 'Volcano' })).toBeHidden();
});

test('?nowebgl falls back to the picture', async ({ page }) => {
  await page.goto('things/volcano/?nowebgl');
  await expect(page.locator('html')).toHaveClass(/no-webgl/);
  await expect(page.locator('#stage canvas')).toHaveCount(0);
  await expect(page.getByRole('img', { name: 'Volcano' })).toBeVisible();
});

test('links travel inside the app and Back returns', async ({ page }) => {
  await page.goto('');
  await page.evaluate(() => { window.__sameDocument = true; });
  await page.locator('#panel').getByRole('link', { name: /Nature/ }).click();
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nature');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'section');

  await page.locator('#panel').getByRole('link', { name: /Volcano/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');
  await expect(page).toHaveTitle('Volcano · Nature · Curiola');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');

  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nature');
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('navigation still works', async ({ page }) => {
    await page.goto('nature/');
    await page.locator('#panel').getByRole('link', { name: /Volcano/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');
  });
});

test('the 404 page helps you home', async ({ page }) => {
  await page.goto('404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oops! Ola got lost.');
  await expect(page.getByRole('link', { name: /Back to Earth/ })).toHaveAttribute('href', '/curiola/');
});
```

- [ ] **Step 4: Run the browser tests**

Run: `npm run test:e2e`
Expected: PASS (10 tests). If "WebGL draws the 3D stage" fails with class `no-webgl`, the swiftshader flags were not applied; check that `launchOptions` sits inside the project's `use`.

- [ ] **Step 5: Commit**

```bash
git add playwright.config.js tests/e2e/smoke.spec.js
git commit -m "Add browser smoke tests for pages, WebGL, fallback and navigation"
```

---

### Task 14: JS budget check

**Files:**
- Create: `scripts/check-budget.js`
- Test: `tests/unit/budget.test.js`

- [ ] **Step 1: Write the failing test** — `tests/unit/budget.test.js`

```js
import { describe, it, expect } from 'vitest';
import { reachableFiles } from '../../scripts/check-budget.js';

const manifest = {
  'src/main.js': { file: 'assets/main.js', isEntry: true, imports: ['_shared.js'], dynamicImports: ['src/core/renderer.js'], css: ['assets/main.css'] },
  '_shared.js': { file: 'assets/shared.js' },
  'src/core/renderer.js': { file: 'assets/renderer.js', isDynamicEntry: true, imports: ['_shared.js'], dynamicImports: ['src/scenes/preview.js'] },
  'src/scenes/preview.js': { file: 'assets/preview.js', isDynamicEntry: true },
  'src/unused.js': { file: 'assets/unused.js' },
};

describe('reachableFiles', () => {
  it('follows static and dynamic imports once each, JS only', () => {
    expect(reachableFiles(manifest, 'src/main.js')).toEqual([
      'assets/main.js',
      'assets/shared.js',
      'assets/renderer.js',
      'assets/preview.js',
    ]);
  });

  it('throws for an unknown entry', () => {
    expect(() => reachableFiles(manifest, 'src/nope.js')).toThrow(/no entry "src\/nope.js"/);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run tests/unit/budget.test.js`
Expected: FAIL — cannot find module `../../scripts/check-budget.js`.

- [ ] **Step 3: Implement `scripts/check-budget.js`**

```js
// Fails when the JS a first visit can load is over budget (spec §14: ≤ 300 KB gzipped).
// Part 1 counts everything reachable from the entry. Later parts exclude per-thing chunks.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const LIMIT_BYTES = 300 * 1024;

/** JS files reachable from `entryKey` through static and dynamic imports. */
export function reachableFiles(manifest, entryKey) {
  const seen = new Set();
  const files = [];
  const visit = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Manifest has no entry "${key}"`);
    if (chunk.file.endsWith('.js')) files.push(chunk.file);
    for (const next of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) visit(next);
  };
  visit(entryKey);
  return files;
}

function main() {
  const dist = 'dist';
  const manifest = JSON.parse(readFileSync(join(dist, '.vite', 'manifest.json'), 'utf8'));
  let total = 0;
  for (const file of reachableFiles(manifest, 'src/main.js')) {
    const bytes = gzipSync(readFileSync(join(dist, file))).length;
    total += bytes;
    console.log(`${(bytes / 1024).toFixed(1).padStart(8)} KB  ${file}`);
  }
  console.log(`${(total / 1024).toFixed(1).padStart(8)} KB  total gzipped (limit ${LIMIT_BYTES / 1024} KB)`);
  if (total > LIMIT_BYTES) {
    console.error('Over the JS budget.');
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
```

- [ ] **Step 4: Run the test, then the real check**

Run: `npx vitest run tests/unit/budget.test.js`
Expected: PASS (2 tests).

Run: `npm run build && npm run check:budget`
Expected: a list of files and a total under 300 KB (three.js is most of it, roughly 150–190 KB), exit code 0.

- [ ] **Step 5: Commit**

```bash
git add scripts/check-budget.js tests/unit/budget.test.js
git commit -m "Add first-load JS budget check"
```

---

### Task 15: CI and Pages deploy

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: Create `.github/workflows/ci.yml`**

```yaml
name: CI and deploy

on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build
      - run: npm run check:budget
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test
      - if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'
        uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  deploy:
    if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'
    needs: build
    runs-on: ubuntu-latest
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

- [ ] **Step 2: Check the workflow parses**

Run: `npx --yes yaml-lint .github/workflows/ci.yml` (or `ruby -ryaml -e 'YAML.load_file(".github/workflows/ci.yml")'` if npx is unavailable)
Expected: no errors.

- [ ] **Step 3: Check the Pages source (read-only)**

Run: `gh api repos/Hi-Murphy/curiola/pages --jq .build_type`
Expected: `workflow`. If it prints `legacy`, **ask Murphy before changing it**; the change is:
`gh api -X PUT repos/Hi-Murphy/curiola/pages -f build_type=workflow`

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "Add CI: unit tests, build, budget, browser tests, Pages deploy"
```

---

### Task 16: README and final check

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Replace `README.md`**

```markdown
# Curiola

*An adventurer's encyclopedia of things in this world.*

A 3D encyclopedia for children. Spin the Earth, fly down with Ola the owl, and play
with volcanoes, rainbows and more. Every page is real HTML; the 3D is layered on top.

- Design: [docs/superpowers/specs/2026-12-28-curiola-v1-design.md](docs/superpowers/specs/2026-12-28-curiola-v1-design.md)
- Constraints: [HANDOFF.md](HANDOFF.md)

## Develop

```bash
npm install
npm run dev          # http://localhost:5173/curiola/
npm test             # unit tests
npm run test:e2e     # build + browser tests (run `npx playwright install chromium` once)
npm run build        # static site in dist/
npm run check:budget # first-load JS must stay ≤ 300 KB gzipped
```

## Content

- Sections: `content/sections/<id>.json`
- Things: `content/things/<slug>.json`

Both are validated against `src/content/schemas/` on every build and dev request.
Each thing becomes a page at `/things/<slug>/`.
```

- [ ] **Step 2: Run everything**

Run: `npm test && npm run test:e2e && npm run check:budget`
Expected: all unit tests pass, 10 browser tests pass, budget under 300 KB.

- [ ] **Step 3: Take screenshots for Murphy**

With `npm run preview` running, capture at 1280×800:
`http://127.0.0.1:4173/curiola/`, `…/nature/`, `…/things/volcano/`, `…/things/volcano/?nowebgl`, and `…/things/volcano/` at 390×844 (phone).
Show them to Murphy for the visual review (spec §16).

- [ ] **Step 4: Commit**

```bash
git add README.md
git commit -m "Update README with dev commands and content layout"
```

- [ ] **Step 5: Hand off**

Do not push or merge without asking. Report to Murphy: test results, budget numbers, screenshots, and the spec refinements listed at the top of this plan. Ask whether to push `task/foundation` and open a PR to `main` (merging deploys the site).
