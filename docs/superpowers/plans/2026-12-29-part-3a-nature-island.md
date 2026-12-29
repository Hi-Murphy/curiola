# Part 3a: Nature Island Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder on `/nature/` with the real isometric Nature island: the 10 things standing on it, a river, docks, the leaf boat and Ola, a turnable view, labels, Ola's island greeting, and the travel rule (sail to a dock, then fly) when you tap a thing. All 10 things get a real page.

**Architecture:** The island layout is data: `content/sections/nature.json` gains an `island` block (river points, docks), and each thing's `island` block says where it stands. Pure modules work out the coastline, the waterways (a small graph of the coast ring and the river) and the travel plan (which dock, sail or fly). Three.js modules build the diorama and the thing models. `src/scenes/island.js` puts it together with an orthographic camera. The director gets a fourth trip kind, **travel** (section → thing): Ola's journey on the island, then the usual fade to the thing page. Back on the island, Ola stands by the last thing she visited.

**Tech Stack:** Same as Parts 1–2: Node 24, Vite 8, three 0.188 (+ `three/addons` RoundedBoxGeometry and BufferGeometryUtils), Ajv 8, Vitest 5 (+ jsdom 31), Playwright 1.66.

**Spec:** `docs/superpowers/specs/2026-12-28-curiola-v1-design.md` (sections 7, 9, 10, 11, 12, 13, 15).

**Branch:** `task/nature-island` from `main` (already created).

**Part 3 is split in two.** This plan (3a) is the island and travel. **3b** adds weather (sun / rain / snow), time of day (morning / day / sunset / night), quests and golden feathers.

**Not in 3a:** weather, time, quests, feathers (3b); the zoom-to-thing trip, per-thing 3D models on thing pages, toys, Look inside and the quiz (Part 4). Thing pages keep the Part 1 preview island until Part 4.

**Refinements to the spec made here (tell Murphy at the end):**
- Docks are data: a coast dock is an angle around the island; a river dock is a fraction along the river. So docks always sit on water, whatever the coastline.
- Things can say `dock` (sail to this one), `stand` (where Ola stands, for things in the sea or air) and `turn` (model rotation). Without `dock`, the nearest dock is used.
- The River thing is a small wooden bridge over the island's river; the Ocean thing is waves and a whale tail in the sea.
- Content for the 9 new things (lead, cards, steps, quiz, tip, sources) is written here. **Murphy should read it** before merge; every source link is checked to load.
- On the island the panel is a small title card, like Earth; the labels are the links.
- The Earth dive now ends at the island's camera angle (35.26° look-down) so the cut behind the cloud cover is softer. The two scenes still differ in detail, so the short cover stays.
- Island greeting: first landing says "Tap anything you want to explore." and the first thing glows; later landings say "Where to next?". During travel Ola says "Wheee! To the Crystal!".

---

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/content/schemas/section.schema.json`, `thing.schema.json` | modify | `island` block (river, docks); thing `stand`, `turn` |
| `src/content/load.js` | modify | island checks (open sections, one home dock, dock ids) |
| `src/content/client.js` | modify | `THINGS` for the browser |
| `src/state/progress.js` | modify | discovered things, last thing per section |
| `content/sections/nature.json`, `content/things/*.json` | modify/create | island layout; 9 new things; volcano `next` |
| `src/core/merge.js` | create | merge meshes per material (moved out of landmarks.js) |
| `src/earth/landmarks.js` | modify | use `src/core/merge.js` |
| `src/earth/controls.js` | modify | `tiltLimit` option (the island turns but never tilts) |
| `src/island/shape.js` | create | coastline radius, island outline, coast ring, river curve |
| `src/island/waterways.js` | create | coast + river graph, docks, shortest water path |
| `src/island/travel.js` | create | travel plan (fly / sail legs), stand spots, leg sampling |
| `src/island/models.js` | create | the 10 thing models at island scale (+ a fallback sign) |
| `src/island/diorama.js` | create | tile, sea, sand, grass, river, piers, decor |
| `src/scenes/island.js` | create | the island scene |
| `src/scenes/index.js` | modify | section level → island |
| `src/ui/labels.js` | modify | `thing` labels with a ★ when discovered |
| `src/ui/rotate-control.js` | create | ⟲ compass ⟳ |
| `src/styles/base.css` | modify | island full-screen layout, thing labels, rotate control |
| `src/app/director.js` | modify | `travel` trip kind |
| `src/app/greeting.js` | modify | island greeting, travel line |
| `src/transitions/dive.js` | modify | end at the island's camera angle |
| `src/main.js` | modify | wiring |
| `tests/unit/*.test.js`, `tests/e2e/*.spec.js` | create/modify | tests per task |

---
## Task 1: Island data, discovered things and the browser copy of things

The section gets an `island` layout (river points and docks). Things may name a `dock`, a `stand` spot and a model `turn`. Progress learns which things you have discovered and the last thing you visited in each section.

**Files:**
- Modify: `src/content/schemas/section.schema.json`, `src/content/schemas/thing.schema.json`, `src/content/load.js`, `content/sections/nature.json`, `src/content/client.js`, `src/state/progress.js`
- Test: `tests/unit/content.test.js`, `tests/unit/order.test.js`, `tests/unit/progress.test.js`

- [ ] **Step 1: Write the failing tests**

Add inside `describe('loadContent', …)` in `tests/unit/content.test.js`:

```js
  it('requires an island for open sections', () => {
    const s = nature();
    delete s.island;
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: open section "nature" needs an island/);
  });

  it('requires exactly one home dock', () => {
    const s = nature();
    s.island.docks = s.island.docks.map((d) => ({ ...d, home: undefined }));
    write({ sections: [JSON.parse(JSON.stringify(s))] });
    expect(() => loadContent(dir)).toThrow(/island needs exactly one home dock \(found 0\)/);
  });

  it('rejects a dock listed twice', () => {
    const s = nature();
    s.island.docks.push({ id: 'east', coast: 20 });
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: dock "east" is listed twice/);
  });

  it('rejects a dock that is neither on the coast nor on the river, or both', () => {
    const s = nature();
    s.island.docks.push({ id: 'nowhere' }, { id: 'both', coast: 10, river: 0.5 });
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/\/island\/docks\/6 must match exactly one schema in oneOf/);
  });

  it('rejects a thing that sails to a dock the island does not have', () => {
    write({ things: [{ ...volcano(), island: { x: -1.6, z: -1.4, dock: 'moon-dock' } }] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: dock "moon-dock" is not on the nature island/);
  });
```

Add to `tests/unit/order.test.js` (and add `THINGS` to its import from `client.js`):

```js
describe('THINGS (browser copy of the content)', () => {
  it('has every thing keyed by slug', () => {
    expect(THINGS.volcano.name).toBe('Volcano');
    expect(THINGS.volcano.island).toEqual({ x: -1.6, z: -1.4 });
  });
});
```

In `tests/unit/progress.test.js`, change the `'starts empty'` expectation to:

```js
    expect(createProgress({ storage: fakeStorage() }).get()).toEqual({ v: 1, stamps: [], seen: [], things: [], lastThing: {}, last: null });
```

and add:

```js
  it('remembers discovered things and the last thing per section', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.visit('volcano', 'nature')).toBe(true);
    expect(progress.visit('volcano', 'nature')).toBe(false);
    progress.visit('crystal', 'nature');
    expect(progress.hasThing('volcano')).toBe(true);
    expect(progress.lastThingIn('nature')).toBe('crystal');
    expect(progress.lastThingIn('animals')).toBeNull();
    expect(createProgress({ storage }).get().things).toEqual(['volcano', 'crystal']);
  });

  it('upgrades progress saved before things were tracked', () => {
    const old = JSON.stringify({ v: 1, stamps: ['nature'], seen: [], last: 'nature' });
    const progress = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: old }) });
    expect(progress.hasStamp('nature')).toBe(true);
    expect(progress.get().things).toEqual([]);
    expect(progress.lastThingIn('nature')).toBeNull();
  });

  it('ignores a broken things list', () => {
    const bad = JSON.stringify({ v: 1, stamps: [], seen: [], things: 'volcano', lastThing: [] });
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: bad }) }).get().things).toEqual([]);
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/order.test.js tests/unit/progress.test.js`
Expected: FAIL — no island checks yet, no `THINGS`, no `visit`.

- [ ] **Step 3: Extend the schemas**

In `src/content/schemas/section.schema.json`, add this property after `"body"`:

```json
    "island": {
      "type": "object",
      "additionalProperties": false,
      "required": ["river", "docks"],
      "properties": {
        "river": {
          "type": "array",
          "minItems": 2,
          "items": {
            "type": "array",
            "minItems": 2,
            "maxItems": 2,
            "items": { "type": "number", "minimum": -6.5, "maximum": 6.5 }
          }
        },
        "docks": {
          "type": "array",
          "minItems": 1,
          "items": {
            "type": "object",
            "additionalProperties": false,
            "required": ["id"],
            "properties": {
              "id": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" },
              "coast": { "type": "number", "minimum": -180, "maximum": 180 },
              "river": { "type": "number", "minimum": 0, "maximum": 1 },
              "home": { "type": "boolean" }
            },
            "oneOf": [{ "required": ["coast"] }, { "required": ["river"] }]
          }
        }
      }
    },
```

and in the `"else"` branch add `"island": false` next to `"globe": false, "landmarks": false`.

In `src/content/schemas/thing.schema.json`, replace the `"island"` property with:

```json
    "island": {
      "type": "object",
      "additionalProperties": false,
      "required": ["x", "z"],
      "properties": {
        "x": { "type": "number", "minimum": -6.8, "maximum": 6.8 },
        "z": { "type": "number", "minimum": -6.8, "maximum": 6.8 },
        "dock": { "$ref": "#/definitions/slug" },
        "stand": {
          "type": "object",
          "additionalProperties": false,
          "required": ["x", "z"],
          "properties": {
            "x": { "type": "number", "minimum": -6.8, "maximum": 6.8 },
            "z": { "type": "number", "minimum": -6.8, "maximum": 6.8 }
          }
        },
        "turn": { "type": "number", "minimum": -180, "maximum": 180 }
      }
    },
```

- [ ] **Step 4: Check islands in the loader**

In `src/content/load.js`, inside the section loop, after the `open section … has no things` line, add:

```js
    if (s.status === 'open' && !s.island) errors.push(`${file}: open section "${s.id}" needs an island`);
    if (s.island) {
      const ids = s.island.docks.map((d) => d.id);
      const twice = ids.find((id, i) => ids.indexOf(id) !== i);
      if (twice) errors.push(`${file}: dock "${twice}" is listed twice`);
      const homes = s.island.docks.filter((d) => d.home).length;
      if (homes !== 1) errors.push(`${file}: island needs exactly one home dock (found ${homes})`);
    }
```

and inside the thing loop, after the `does not list this thing` check (still inside the `else` chain's scope, so `s` is defined), add:

```js
    if (s?.island && t.island.dock && !s.island.docks.some((d) => d.id === t.island.dock)) {
      errors.push(`${file}: dock "${t.island.dock}" is not on the ${s.id} island`);
    }
```

- [ ] **Step 5: Give Nature its island**

In `content/sections/nature.json`, add after `"landmarks"`:

```json
  "island": {
    "river": [[0.3, 5.6], [0.1, 3.7], [-0.1, 2.3], [0.15, 1.0], [-0.25, 0.0], [-0.55, -0.55]],
    "docks": [
      { "id": "home", "coast": 80, "home": true },
      { "id": "east", "coast": -5 },
      { "id": "north", "coast": -95 },
      { "id": "west", "coast": 170 },
      { "id": "river-mid", "river": 0.45 },
      { "id": "river-top", "river": 0.92 }
    ]
  },
```

(Angles are `atan2(z, x)` in degrees: 90 is south, toward the viewer; −90 is north. River fractions run from the mouth, 0, to the spring, 1.)

- [ ] **Step 6: Bundle things for the browser**

Replace `src/content/client.js` with:

```js
// Content JSON bundled for the browser (validated at build time by src/content/load.js).
const sectionFiles = import.meta.glob('../../content/sections/*.json', { eager: true, import: 'default' });
const thingFiles = import.meta.glob('../../content/things/*.json', { eager: true, import: 'default' });

/** Every section, keyed by id. */
export const SECTIONS = Object.freeze(Object.fromEntries(Object.values(sectionFiles).map((s) => [s.id, s])));

/** Every thing, keyed by slug. */
export const THINGS = Object.freeze(Object.fromEntries(Object.values(thingFiles).map((t) => [t.slug, t])));
```

- [ ] **Step 7: Track discovered things**

In `src/state/progress.js`, replace `empty` and `load` with:

```js
const empty = () => ({ v: VERSION, stamps: [], seen: [], things: [], lastThing: {}, last: null });

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

function valid(data) {
  return data?.v === VERSION
    && Array.isArray(data.stamps)
    && Array.isArray(data.seen)
    && (data.things === undefined || Array.isArray(data.things))
    && (data.lastThing === undefined || isPlainObject(data.lastThing));
}

function load(storage) {
  try {
    const data = JSON.parse(storage?.getItem(PROGRESS_KEY) ?? 'null');
    if (valid(data)) return { ...empty(), ...data };
  } catch {
    // broken data: start fresh
  }
  return empty();
}
```

and add these methods to the returned object, after `hasStamp`:

```js
    /** A thing page was opened. True the first time (it is now discovered). */
    visit(slug, section) {
      const isNew = !state.things.includes(slug);
      if (isNew) state.things.push(slug);
      state.lastThing[section] = slug;
      save();
      return isNew;
    },
    hasThing: (slug) => state.things.includes(slug),
    lastThingIn: (section) => state.lastThing[section] ?? null,
```

- [ ] **Step 8: Run all unit tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/content content/sections/nature.json src/state/progress.js tests/unit/content.test.js tests/unit/order.test.js tests/unit/progress.test.js
git commit -m "$(cat <<'EOF'
Describe the Nature island in data and track discovered things

- Section island block: river points, coast and river docks, one home dock
- Things may name a dock, a stand spot and a model turn
- Progress remembers discovered things and the last thing per section

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: The other nine things

Adds Mountain, Rainbow, Tree, Mushroom, Crystal, Rock, River, Cloud and Ocean, so every thing on the island has a page. Toys, Look inside visuals and per-thing 3D come in Part 4; the toy label and the inside steps are already in the data (the steps show in the HTML now).

**Files:**
- Create: `content/things/{mountain,rainbow,tree,mushroom,crystal,rock,river,cloud,ocean}.json`
- Modify: `content/things/volcano.json`, `content/sections/nature.json`, `tests/unit/content.test.js`, `tests/unit/render.test.js`

- [ ] **Step 1: Keep the content tests' fixtures small**

The loader tests build a tiny copy of the content with only Nature and Volcano. Once Nature lists ten things and Volcano points at three, that copy would be invalid. In `tests/unit/content.test.js`, change the two fixtures to:

```js
const nature = () => ({ ...read('sections/nature.json'), things: ['volcano'] });
const volcano = () => ({ ...read('things/volcano.json'), next: [] });
```

and in `'loads the real content'` add:

```js
    expect(Object.keys(content.things)).toHaveLength(10);
    expect(content.sections.nature.things).toHaveLength(10);
```

In `tests/unit/render.test.js`, in `'renders a thing with its facts, crumbs and back link'`, replace:

```js
    expect(html).not.toContain('Next to explore');
```

with:

```js
    expect(html).toContain('Next to explore');
    expect(html).toContain('href="/curiola/things/mountain/"');
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/render.test.js`
Expected: FAIL — only one thing exists; Volcano has no next links.

- [ ] **Step 3: Write the nine things**

Create `content/things/mountain.json`:

```json
{
  "slug": "mountain",
  "name": "Mountain",
  "emoji": "🏔️",
  "section": "nature",
  "sayIt": "MOWN·tin",
  "description": "How do mountains grow? Push the land together, peek at folded rock layers and see why peaks wear snow. A 3D encyclopedia page for kids.",
  "lead": "A mountain is land that rises high above everything around it. Most mountains grow when giant pieces of the Earth push together and crumple upward.",
  "didYouKnow": "Mount Everest is still growing, a few millimetres taller every year.",
  "cards": [
    { "icon": "⛰️", "title": "Super tall", "text": "Everest is the tallest of all" },
    { "icon": "❄️", "title": "Cold on top", "text": "The higher you go, the colder it gets" },
    { "icon": "🐐", "title": "Climbers", "text": "Mountain goats hop up steep cliffs" }
  ],
  "toy": { "label": "Push!", "icon": "🏔️" },
  "inside": [
    { "title": "Plates", "text": "The outside of the Earth is broken into huge pieces called plates. They move very slowly." },
    { "title": "Squeeze", "text": "When two plates push together, the rock between them has nowhere to go." },
    { "title": "Fold up", "text": "The rock bends and folds upward, like a rug pushed against a wall. A mountain grows!" }
  ],
  "quiz": {
    "question": "Most mountains grow when giant pieces of land…",
    "options": ["Push together", "Melt away", "Float off"],
    "answer": 0,
    "hint": "Think of pushing a rug against a wall."
  },
  "grownUps": "Push a towel together on the table and watch it fold into little mountains.",
  "next": ["volcano", "rock", "river"],
  "island": { "x": 2.2, "z": -2.4 },
  "sources": [
    { "name": "USGS: This Dynamic Earth", "url": "https://pubs.usgs.gov/gip/dynamic/dynamic.html" },
    { "name": "National Geographic Education", "url": "https://education.nationalgeographic.org/resource/mountain/" }
  ]
}
```

Create `content/things/rainbow.json`:

```json
{
  "slug": "rainbow",
  "name": "Rainbow",
  "emoji": "🌈",
  "section": "nature",
  "sayIt": "RAIN·bow",
  "description": "Why do rainbows appear? Put the sun behind you, add some rain and watch light split into colours. A 3D encyclopedia page for kids.",
  "lead": "A rainbow is sunlight split into colours by raindrops. You see one when the sun is behind you and rain is falling in front of you.",
  "didYouKnow": "Every rainbow is really a whole circle. From the ground we only see the top part.",
  "cards": [
    { "icon": "☀️", "title": "Sun behind you", "text": "Then look toward the rain" },
    { "icon": "💧", "title": "Tiny prisms", "text": "Each raindrop bends the light" },
    { "icon": "🎨", "title": "Seven colours", "text": "Red, orange, yellow, green, blue, indigo, violet" }
  ],
  "toy": { "label": "Make rain", "icon": "🌧️" },
  "inside": [
    { "title": "White light", "text": "Sunlight looks white, but it is really many colours mixed together." },
    { "title": "Into a drop", "text": "Light bends as it goes into a raindrop, and each colour bends a different amount." },
    { "title": "Out again", "text": "The light bounces off the back of the drop and comes out split into colours." }
  ],
  "quiz": {
    "question": "To see a rainbow, where should the sun be?",
    "options": ["Behind you", "In front of you", "Under the ground"],
    "answer": 0,
    "hint": "Your shadow points toward the rainbow."
  },
  "grownUps": "On a sunny day, stand with your backs to the sun and spray a fine mist from a hose. Look for the rainbow together.",
  "next": ["cloud", "crystal", "ocean"],
  "island": { "x": 0.6, "z": -3.4 },
  "sources": [
    { "name": "Met Office: Rainbows", "url": "https://www.metoffice.gov.uk/weather/learn-about/weather/optical-effects/rainbows" },
    { "name": "NOAA SciJinks: What causes a rainbow?", "url": "https://scijinks.gov/rainbow/" }
  ]
}
```

Create `content/things/tree.json`:

```json
{
  "slug": "tree",
  "name": "Tree",
  "emoji": "🌳",
  "section": "nature",
  "sayIt": "TREE",
  "description": "How does a tree grow? Give it sun and water, watch the seasons change and count the rings inside. A 3D encyclopedia page for kids.",
  "lead": "A tree is a tall plant with a woody trunk. It makes its own food from sunlight, water and air, and some trees live for hundreds of years.",
  "didYouKnow": "You can tell how old a tree is by counting the rings inside its trunk. Most trees add one ring every year.",
  "cards": [
    { "icon": "☀️", "title": "Sun food", "text": "Leaves turn sunlight into food" },
    { "icon": "💧", "title": "Thirsty roots", "text": "Roots drink water from the soil" },
    { "icon": "🍂", "title": "Seasons", "text": "Many trees drop their leaves in autumn" }
  ],
  "toy": { "label": "Grow!", "icon": "🌱" },
  "inside": [
    { "title": "Roots", "text": "Roots spread under the ground and drink water from the soil." },
    { "title": "Trunk", "text": "The trunk carries water up to the leaves, and it grows a new ring each year." },
    { "title": "Leaves", "text": "Leaves catch sunlight and use it to make food for the whole tree." }
  ],
  "quiz": {
    "question": "How can you tell how old a tree is?",
    "options": ["Count its rings", "Count its leaves", "Measure its shadow"],
    "answer": 0,
    "hint": "Look inside the trunk."
  },
  "grownUps": "Find a tree stump together and try to count its rings.",
  "next": ["mushroom", "rainbow", "river"],
  "island": { "x": -3.4, "z": 0.6 },
  "sources": [
    { "name": "USDA Forest Service", "url": "https://www.fs.usda.gov/" },
    { "name": "NOAA: Tree rings", "url": "https://www.ncei.noaa.gov/products/paleoclimatology/tree-ring" }
  ]
}
```

Create `content/things/mushroom.json`:

```json
{
  "slug": "mushroom",
  "name": "Mushroom",
  "emoji": "🍄",
  "section": "nature",
  "sayIt": "MUSH·room",
  "description": "What is a mushroom? Puff some spores, find baby mushrooms and see the hidden web under the ground. A 3D encyclopedia page for kids.",
  "lead": "A mushroom is the part of a fungus that pops up above the ground. Most of the fungus hides underground as a web of tiny threads.",
  "didYouKnow": "Fungi are not plants. They are their own group of living things, and they are more closely related to animals than to plants!",
  "cards": [
    { "icon": "🌬️", "title": "Spores", "text": "Tiny specks that grow new fungi" },
    { "icon": "🕸️", "title": "Hidden web", "text": "Threads spread under the soil" },
    { "icon": "♻️", "title": "Recyclers", "text": "They break down old leaves and wood" }
  ],
  "toy": { "label": "Puff!", "icon": "💨" },
  "inside": [
    { "title": "Spores", "text": "A mushroom drops millions of tiny spores, and the wind carries them far away." },
    { "title": "Threads", "text": "A spore grows into thin threads that spread through the soil like a web." },
    { "title": "Pop up", "text": "When the ground is damp, the threads grow a new mushroom above the ground." }
  ],
  "quiz": {
    "question": "Where does most of a fungus live?",
    "options": ["Under the ground", "Up in the sky", "Inside rocks"],
    "answer": 0,
    "hint": "Think of the hidden web."
  },
  "grownUps": "Some mushrooms are poisonous. Look with your eyes, not your hands, and never eat wild mushrooms.",
  "next": ["tree", "rock", "cloud"],
  "island": { "x": -1.2, "z": 1.9 },
  "sources": [
    { "name": "Royal Botanic Gardens, Kew", "url": "https://www.kew.org/" },
    { "name": "Britannica: Fungus", "url": "https://www.britannica.com/science/fungus" }
  ]
}
```

Create `content/things/crystal.json`:

```json
{
  "slug": "crystal",
  "name": "Crystal",
  "emoji": "💎",
  "section": "nature",
  "sayIt": "KRIS·tul",
  "description": "How do crystals grow? Add salty water, watch flat faces appear and see tiny pieces line up in a pattern. A 3D encyclopedia page for kids.",
  "lead": "A crystal is a solid whose tiny pieces line up in a neat, repeating pattern. That pattern gives crystals their flat faces and sharp edges.",
  "didYouKnow": "Salt is made of crystals. Look at salt through a magnifying glass and you can see tiny cubes!",
  "cards": [
    { "icon": "🧂", "title": "Salt", "text": "Grows into little cubes" },
    { "icon": "❄️", "title": "Snowflakes", "text": "Ice crystals with six sides" },
    { "icon": "💎", "title": "Gems", "text": "Some crystals are precious stones" }
  ],
  "toy": { "label": "Add water", "icon": "💧" },
  "inside": [
    { "title": "Tiny pieces", "text": "Everything is made of tiny pieces called atoms, far too small to see." },
    { "title": "Line up", "text": "In a crystal, the pieces stack in the same pattern again and again." },
    { "title": "Faces grow", "text": "As more pieces join, the pattern grows bigger, face by face." }
  ],
  "quiz": {
    "question": "What makes a crystal special?",
    "options": ["Its pieces line up in a pattern", "It is always purple", "It is soft and squishy"],
    "answer": 0,
    "hint": "Think of neat rows of building blocks."
  },
  "grownUps": "Stir salt into warm water, pour it into a dish and leave it for a few days. Watch crystals appear as the water dries.",
  "next": ["rock", "mountain", "volcano"],
  "island": { "x": 3.2, "z": 0.9 },
  "sources": [
    { "name": "Smithsonian Geogallery", "url": "https://geogallery.si.edu/" },
    { "name": "Britannica: Crystal", "url": "https://www.britannica.com/science/crystal" }
  ]
}
```

Create `content/things/rock.json`:

```json
{
  "slug": "rock",
  "name": "Rock",
  "emoji": "🪨",
  "section": "nature",
  "sayIt": "ROK",
  "description": "How are rocks made? Heat, press and break them to travel the rock cycle, and find a fossil hiding inside. A 3D encyclopedia page for kids.",
  "lead": "Rocks are made of minerals packed together. Over a very long time, heat, squeezing, wind and water turn one kind of rock into another.",
  "didYouKnow": "Some rocks hold fossils: the shapes of plants and animals that lived millions of years ago.",
  "cards": [
    { "icon": "🔥", "title": "Fire rock", "text": "Made when hot lava cools" },
    { "icon": "🏖️", "title": "Layer rock", "text": "Sand and mud pressed into layers" },
    { "icon": "💪", "title": "Squeezed rock", "text": "Changed by heat and pressure deep down" }
  ],
  "toy": { "label": "Rock cycle", "icon": "🔄" },
  "inside": [
    { "title": "Layers", "text": "Sand and mud settle in layers, and the layers slowly press into rock." },
    { "title": "Fossil", "text": "A shell trapped in the layers can turn into a fossil inside the rock." },
    { "title": "Change", "text": "Deep underground, heat and pressure can change the rock into a new kind." }
  ],
  "quiz": {
    "question": "What can you sometimes find inside layered rock?",
    "options": ["A fossil", "A rainbow", "A cloud"],
    "answer": 0,
    "hint": "Something that lived long, long ago."
  },
  "grownUps": "Collect a few pebbles and sort them together: smooth or rough, stripy or speckled.",
  "next": ["crystal", "volcano", "mountain"],
  "island": { "x": 1.3, "z": 2.6 },
  "sources": [
    { "name": "British Geological Survey: Discovering Geology", "url": "https://www.bgs.ac.uk/discovering-geology/" },
    { "name": "Britannica: Rock", "url": "https://www.britannica.com/science/rock-geology" }
  ]
}
```

Create `content/things/river.json`:

```json
{
  "slug": "river",
  "name": "River",
  "emoji": "🏞️",
  "section": "nature",
  "sayIt": "RIV·er",
  "description": "Where do rivers go? Tilt the land, watch water carve a valley and follow it from the spring to the sea. A 3D encyclopedia page for kids.",
  "lead": "A river is fresh water flowing downhill across the land. It starts small, up high, and grows bigger as streams join it on the way to the sea.",
  "didYouKnow": "The Nile and the Amazon are the longest rivers on Earth. Each one is more than 6,000 kilometres long!",
  "cards": [
    { "icon": "⛰️", "title": "Starts high", "text": "Springs, rain and melting snow" },
    { "icon": "🌊", "title": "Ends in the sea", "text": "Downhill all the way" },
    { "icon": "🐟", "title": "Full of life", "text": "Fish, frogs and otters live here" }
  ],
  "toy": { "label": "Tilt!", "icon": "↘️" },
  "inside": [
    { "title": "Spring", "text": "A river starts high up, where rain, snow or a spring feeds a little stream." },
    { "title": "River", "text": "Streams join together, and the water carves a valley as it flows." },
    { "title": "Sea", "text": "At the end, the river flows into a lake or the sea." }
  ],
  "quiz": {
    "question": "Which way does river water always flow?",
    "options": ["Downhill", "Uphill", "In circles"],
    "answer": 0,
    "hint": "Think of a ball rolling."
  },
  "grownUps": "Pour water onto a tilted tray of sand and watch it carve its own little river.",
  "next": ["ocean", "cloud", "mountain"],
  "island": { "x": -0.1, "z": 2.3, "dock": "river-mid", "turn": -8 },
  "sources": [
    { "name": "USGS Water Science School", "url": "https://www.usgs.gov/special-topics/water-science-school" },
    { "name": "National Geographic Education", "url": "https://education.nationalgeographic.org/resource/river/" }
  ]
}
```

Create `content/things/cloud.json`:

```json
{
  "slug": "cloud",
  "name": "Cloud",
  "emoji": "☁️",
  "section": "nature",
  "sayIt": "KLOWD",
  "description": "How do clouds make rain? Puff warm vapour up, watch the cloud grow heavy and let it rain. A 3D encyclopedia page for kids.",
  "lead": "A cloud is made of billions of tiny water drops or ice crystals floating in the air. When the drops grow too heavy, they fall as rain or snow.",
  "didYouKnow": "A big fluffy cloud can weigh as much as a hundred elephants, but its drops are so spread out that it floats!",
  "cards": [
    { "icon": "♨️", "title": "Warm air rises", "text": "It carries invisible water vapour" },
    { "icon": "🥶", "title": "Cools down", "text": "Vapour turns into tiny drops" },
    { "icon": "🌧️", "title": "Rain", "text": "Heavy drops fall to the ground" }
  ],
  "toy": { "label": "Puff!", "icon": "♨️" },
  "inside": [
    { "title": "Vapour", "text": "The sun warms water, and some of it rises into the air as invisible vapour." },
    { "title": "Droplets", "text": "High up it is cold, so the vapour turns into tiny droplets that make a cloud." },
    { "title": "Raindrops", "text": "Droplets bump and join until they are heavy enough to fall as rain." }
  ],
  "quiz": {
    "question": "What is a cloud made of?",
    "options": ["Tiny water drops", "Cotton wool", "Smoke"],
    "answer": 0,
    "hint": "It can turn into rain."
  },
  "grownUps": "Breathe on a cold window and watch a tiny cloud of droplets appear.",
  "next": ["rainbow", "river", "ocean"],
  "island": { "x": -4.2, "z": 2.4 },
  "sources": [
    { "name": "Met Office: Clouds", "url": "https://www.metoffice.gov.uk/weather/learn-about/weather/types-of-weather/clouds" },
    { "name": "NASA Space Place", "url": "https://spaceplace.nasa.gov/" }
  ]
}
```

Create `content/things/ocean.json`:

```json
{
  "slug": "ocean",
  "name": "Ocean",
  "emoji": "🌊",
  "section": "nature",
  "sayIt": "OH·shun",
  "description": "What is the ocean like? Make waves with the wind, then dive from sunny water down to the dark deep. A 3D encyclopedia page for kids.",
  "lead": "The ocean is the huge body of salty water that covers most of our planet. Whales, fish, coral and many creatures we haven’t even found yet live there.",
  "didYouKnow": "The ocean covers about 70 out of every 100 parts of the Earth’s surface.",
  "cards": [
    { "icon": "🧂", "title": "Salty", "text": "You can’t drink sea water" },
    { "icon": "💨", "title": "Wind makes waves", "text": "Stronger wind, bigger waves" },
    { "icon": "🐋", "title": "Giants", "text": "The blue whale lives here" }
  ],
  "toy": { "label": "Make waves", "icon": "💨" },
  "inside": [
    { "title": "Sunny zone", "text": "Near the top, sunlight shines through and most sea life lives here." },
    { "title": "Twilight zone", "text": "Deeper down it is dim and blue, and some animals make their own light." },
    { "title": "Deep dark", "text": "At the bottom it is pitch black and very cold, but some creatures still live there." }
  ],
  "quiz": {
    "question": "What makes most ocean waves?",
    "options": ["The wind", "Fish swimming", "The moon’s light"],
    "answer": 0,
    "hint": "Blow on a bowl of water to find out."
  },
  "grownUps": "Blow across a shallow dish of water through a straw. Do stronger puffs make bigger waves?",
  "next": ["river", "cloud", "rainbow"],
  "island": { "x": 6.4, "z": -2.6, "dock": "east", "stand": { "x": 5.2, "z": -1.9 } },
  "sources": [
    { "name": "NOAA Ocean Service: How deep is the ocean?", "url": "https://oceanservice.noaa.gov/facts/oceandepth.html" },
    { "name": "NOAA Ocean Exploration", "url": "https://oceanexplorer.noaa.gov/" }
  ]
}
```

- [ ] **Step 4: Link them up**

In `content/sections/nature.json`, set:

```json
  "things": ["volcano", "mountain", "rainbow", "tree", "mushroom", "crystal", "rock", "river", "cloud", "ocean"]
```

In `content/things/volcano.json`, set `"next": ["mountain", "crystal", "rock"]`.

- [ ] **Step 5: Run all unit tests and build**

Run: `npm test && npm run build`
Expected: PASS; the build writes `dist/things/<slug>/index.html` for all 10 things.

- [ ] **Step 6: Check every source link**

Run:

```bash
node -e "
const fs = require('fs');
const urls = fs.readdirSync('content/things').flatMap((f) => JSON.parse(fs.readFileSync('content/things/' + f)).sources.map((s) => s.url));
(async () => { for (const u of urls) { try { const r = await fetch(u, { redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0' } }); console.log(r.status, u); } catch (e) { console.log('ERR', u, e.message); } } })();
"
```

Expected: every line `200` (or another 2xx). For any link that fails or answers 404, replace it with the same organisation's home page (for example `https://www.metoffice.gov.uk/`), keeping the `name` honest (drop the page title from it), and run the check again. Some sites block scripts with 403 even though the page works in a browser; for those, open the link with `curl -sIL -A 'Mozilla/5.0'` and keep it if the final status is 200. Mention any replaced link in your report.

- [ ] **Step 7: Commit**

```bash
git add content tests/unit/content.test.js tests/unit/render.test.js
git commit -m "$(cat <<'EOF'
Add the other nine Nature things

Mountain, Rainbow, Tree, Mushroom, Crystal, Rock, River, Cloud and Ocean,
each with facts, steps, a quiz, a grown-ups tip and checked sources.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Coastline, waterways and a shared merge helper

Pure geometry for the island: the coastline's radius at any angle, the ring of water the boat sails around the island, the river, and the docks on both. A tiny graph (coast ring + river, joined at the river mouth) gives the shortest water path between two docks. The mesh-merging helper from the Earth landmarks moves to `src/core/merge.js` so the island can use it too.

Island coordinates: ground at y = 0, the sea's surface at y = −0.39, the tile is 13.6 units across. World angle θ = `atan2(z, x)`.

**Files:**
- Create: `src/core/merge.js`, `src/island/shape.js`, `src/island/waterways.js`
- Modify: `src/earth/landmarks.js`
- Test: `tests/unit/waterways.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/waterways.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { islandRadius, coastRing, riverCurve, TILE, SEA_Y, SAND_R } from '../../src/island/shape.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { mergeByMaterial } from '../../src/core/merge.js';
import { SECTIONS } from '../../src/content/client.js';

const layout = SECTIONS.nature.island;
const ways = buildWaterways(layout);
const angleOf = (p) => Math.atan2(p.z, p.x);
const radiusOf = (p) => Math.hypot(p.x, p.z);

describe('shape', () => {
  it('wobbles the coastline around the sand radius', () => {
    const radii = Array.from({ length: 72 }, (_, k) => islandRadius((k / 72) * Math.PI * 2));
    expect(Math.min(...radii)).toBeGreaterThan(SAND_R - 0.55);
    expect(Math.max(...radii)).toBeLessThan(SAND_R + 0.55);
  });

  it('keeps the coast ring in the sea and on the tile', () => {
    for (let k = 0; k < 72; k++) {
      const theta = (k / 72) * Math.PI * 2;
      const p = coastRing(theta);
      expect(radiusOf(p)).toBeGreaterThan(islandRadius(theta) + 0.2);
      expect(Math.abs(p.x)).toBeLessThan(TILE / 2);
      expect(Math.abs(p.z)).toBeLessThan(TILE / 2);
      expect(p.y).toBe(SEA_Y);
    }
  });

  it('runs the river through the data points', () => {
    const curve = riverCurve(layout.river);
    expect(curve.getPointAt(0).x).toBeCloseTo(0.3);
    expect(curve.getPointAt(1).z).toBeCloseTo(-0.55);
  });
});

describe('buildWaterways', () => {
  it('has every dock and one home', () => {
    expect([...ways.docks.keys()]).toEqual(['home', 'east', 'north', 'west', 'river-mid', 'river-top']);
    expect(ways.home.id).toBe('home');
  });

  it('puts coast boats in the sea and river boats on the river', () => {
    const east = ways.docks.get('east');
    expect(east.water).toBe('sea');
    expect(radiusOf(east.boat)).toBeGreaterThan(islandRadius(angleOf(east.boat)) + 0.2);
    const mid = ways.docks.get('river-mid');
    expect(mid.water).toBe('river');
    expect(mid.boat.distanceTo(ways.river.getPointAt(0.45))).toBeLessThan(0.01);
  });

  it('gives each dock a pier and a spot where Ola waits', () => {
    for (const dock of ways.docks.values()) {
      expect(dock.pier.length).toBeGreaterThan(0.2);
      expect(dock.stand.distanceTo(dock.boat)).toBeLessThan(0.9);
    }
  });

  it('sails from the home dock up the river through its mouth', () => {
    const path = ways.path('home', 'river-top');
    expect(path[0].distanceTo(ways.home.boat)).toBeCloseTo(0);
    expect(path.at(-1).distanceTo(ways.docks.get('river-top').boat)).toBeCloseTo(0);
    expect(path.some((p) => p.distanceTo(ways.river.getPointAt(0)) < 0.01)).toBe(true);
  });

  it('sails around the island, never across it', () => {
    for (const p of ways.path('east', 'west')) {
      expect(radiusOf(p)).toBeGreaterThan(islandRadius(angleOf(p)) + 0.2);
    }
  });

  it('stays put when the dock is the same', () => {
    expect(ways.path('north', 'north')).toHaveLength(1);
  });
});

describe('mergeByMaterial', () => {
  it('merges meshes that share a material look into one mesh each', () => {
    const group = new THREE.Group();
    const red = () => new THREE.MeshStandardMaterial({ color: '#ff0000' });
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), red()), new THREE.Mesh(new THREE.SphereGeometry(), red()));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: '#00ff00' })));
    const merged = mergeByMaterial(group, { shadows: true });
    expect(merged.children).toHaveLength(2);
    expect(merged.children.every((m) => m.castShadow && m.receiveShadow)).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/waterways.test.js`
Expected: FAIL — cannot find `src/island/shape.js`.

- [ ] **Step 3: Move the merge helper**

Create `src/core/merge.js`:

```js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const materialKey = (m) =>
  [m.type, m.color?.getHexString(), m.emissive?.getHexString(), m.emissiveIntensity, m.flatShading, m.transparent, m.opacity, m.side].join('|');

/**
 * Merge every mesh under `group` into one mesh per material look, so a cluster of small
 * models costs a few draw calls. Geometry is baked in the group's own space.
 */
export function mergeByMaterial(group, { shadows = false } = {}) {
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
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    merged.add(mesh);
    for (const geo of geometries) geo.dispose();
  }
  return merged;
}
```

In `src/earth/landmarks.js`, delete the local `materialKey` and `mergeByMaterial` (and the now-unused `mergeGeometries` import), and add:

```js
import { mergeByMaterial } from '../core/merge.js';
```

- [ ] **Step 4: Write the island shape**

Create `src/island/shape.js`:

```js
// Island geometry shared by the diorama, the waterways and travel. World angle θ = atan2(z, x).
import * as THREE from 'three';

export const TILE = 13.6;           // the diorama tile is TILE × TILE
export const SAND_R = 5.85;         // sand edge, before the wobble
export const GRASS_R = 5.35;        // grass edge, before the wobble
export const SEA_Y = -0.39;         // top of the sea
export const RIVER_Y = 0.012;       // the river ribbon sits just above the grass
const RING_GAP = 0.5;               // how far out from the sand the boat sails

/** Radius of the island edge at angle θ (wobbly coastline, same shape as the approved prototype). */
export function islandRadius(theta, base = SAND_R) {
  return base + 0.32 * Math.sin(-3 * theta + 0.6) + 0.18 * Math.cos(5 * theta);
}

/**
 * The island outline as a THREE.Shape for ExtrudeGeometry. Extruding and then rotating
 * by −90° about x maps a shape point (x, y) to world (x, ?, −y), so we feed (x, −z).
 */
export function islandShape(base, segments = 96) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const r = islandRadius(theta, base);
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    if (i === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  return shape;
}

/** A point on the water ring the boat follows around the island. */
export function coastRing(theta) {
  const r = Math.min(islandRadius(theta) + RING_GAP, TILE / 2 - 0.2);
  return new THREE.Vector3(Math.cos(theta) * r, SEA_Y, Math.sin(theta) * r);
}

/** Smooth river through the data points ([x, z] pairs, mouth first). */
export function riverCurve(points) {
  return new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, RIVER_Y, z)));
}
```

- [ ] **Step 5: Write the waterways**

Create `src/island/waterways.js`:

```js
// Where the leaf boat can go: a ring of sea around the island plus the river, joined at
// the river mouth. Docks sit on one of them. path() finds the shortest way by water.
import * as THREE from 'three';
import { islandRadius, coastRing, riverCurve, SEA_Y, RIVER_Y } from './shape.js';

const COAST_SAMPLES = 72;
const RIVER_SAMPLES = 40;
const TURN = Math.PI * 2;

export function buildWaterways(layout) {
  const nodes = [];
  const edges = [];
  const add = (point) => {
    nodes.push(point);
    edges.push([]);
    return nodes.length - 1;
  };
  const link = (a, b) => {
    const cost = nodes[a].distanceTo(nodes[b]);
    edges[a].push({ to: b, cost });
    edges[b].push({ to: a, cost });
  };

  for (let k = 0; k < COAST_SAMPLES; k++) add(coastRing((k / COAST_SAMPLES) * TURN));
  for (let k = 0; k < COAST_SAMPLES; k++) link(k, (k + 1) % COAST_SAMPLES);

  const river = riverCurve(layout.river);
  const riverStart = nodes.length;
  for (let i = 0; i <= RIVER_SAMPLES; i++) add(river.getPointAt(i / RIVER_SAMPLES));
  for (let i = 0; i < RIVER_SAMPLES; i++) link(riverStart + i, riverStart + i + 1);
  let mouthLink = 0;
  for (let k = 1; k < COAST_SAMPLES; k++) {
    if (nodes[k].distanceTo(nodes[riverStart]) < nodes[mouthLink].distanceTo(nodes[riverStart])) mouthLink = k;
  }
  link(riverStart, mouthLink);

  const docks = new Map();
  for (const d of layout.docks) {
    if (d.coast !== undefined) {
      const theta = THREE.MathUtils.degToRad(d.coast);
      const node = ((Math.round((((theta % TURN) + TURN) % TURN) / TURN * COAST_SAMPLES) % COAST_SAMPLES) + COAST_SAMPLES) % COAST_SAMPLES;
      const outward = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
      const start = outward.clone().multiplyScalar(islandRadius(theta) - 0.15).setY(SEA_Y + 0.09);
      docks.set(d.id, {
        id: d.id,
        home: Boolean(d.home),
        water: 'sea',
        node,
        boat: nodes[node].clone(),
        pier: { start, heading: theta, length: 0.75 },
        stand: start.clone().addScaledVector(outward, 0.6).setY(SEA_Y + 0.12),
      });
    } else {
      const index = Math.round(d.river * RIVER_SAMPLES);
      const t = index / RIVER_SAMPLES;
      const center = river.getPointAt(t);
      const tangent = river.getTangentAt(t);
      const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const start = center.clone().addScaledVector(side, 0.6).setY(RIVER_Y + 0.04);
      docks.set(d.id, {
        id: d.id,
        home: Boolean(d.home),
        water: 'river',
        node: riverStart + index,
        boat: center.clone(),
        pier: { start, heading: Math.atan2(-side.z, -side.x), length: 0.38 },
        stand: center.clone().addScaledVector(side, 0.4).setY(RIVER_Y + 0.06),
      });
    }
  }

  /** Shortest water path between two docks, as points from boat spot to boat spot. */
  function path(fromId, toId) {
    const from = docks.get(fromId).node;
    const to = docks.get(toId).node;
    const dist = nodes.map(() => Infinity);
    const prev = nodes.map(() => -1);
    const done = nodes.map(() => false);
    dist[from] = 0;
    for (;;) {
      let u = -1;
      for (let i = 0; i < nodes.length; i++) if (!done[i] && dist[i] < Infinity && (u === -1 || dist[i] < dist[u])) u = i;
      if (u === -1 || u === to) break;
      done[u] = true;
      for (const { to: v, cost } of edges[u]) {
        if (dist[u] + cost < dist[v]) {
          dist[v] = dist[u] + cost;
          prev[v] = u;
        }
      }
    }
    const points = [];
    for (let v = to; v !== -1; v = prev[v]) points.unshift(nodes[v].clone());
    return points;
  }

  return { docks, river, path, home: [...docks.values()].find((d) => d.home) };
}
```

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: PASS (including `globe.test.js`, which uses the moved merge helper through the landmarks).

- [ ] **Step 7: Commit**

```bash
git add src/core/merge.js src/earth/landmarks.js src/island/shape.js src/island/waterways.js tests/unit/waterways.test.js
git commit -m "$(cat <<'EOF'
Add island coastline, waterways and a shared merge helper

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: The travel rule

Pure planning of Ola's journey (spec §7): sail to the thing's dock (or the nearest one), then fly the last bit; short hops between nearby things are a direct flight; the boat waits at the dock it reached. Every trip fits in 2.8 s.

**Files:**
- Create: `src/island/travel.js`
- Test: `tests/unit/travel.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/travel.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { buildWaterways } from '../../src/island/waterways.js';
import { planTravel, standSpot, dockFor, pointOnPath, flyArc, MAX_TRIP_SECONDS, SHORT_HOP } from '../../src/island/travel.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

const ways = buildWaterways(SECTIONS.nature.island);
const kinds = (plan) => plan.legs.map((l) => l.type);
const total = (plan) => plan.legs.reduce((sum, l) => sum + l.seconds, 0);

describe('dockFor and standSpot', () => {
  it('uses the dock a thing names', () => {
    expect(dockFor(THINGS.river, ways).id).toBe('river-mid');
    expect(dockFor(THINGS.ocean, ways).id).toBe('east');
  });

  it('otherwise picks the nearest dock', () => {
    expect(dockFor(THINGS.volcano, ways).id).toBe('river-top');
    expect(dockFor(THINGS.tree, ways).id).toBe('west');
  });

  it('stands Ola next to a thing, on its stand spot, or on its river pier', () => {
    const volcano = standSpot(THINGS.volcano, ways);
    expect(Math.hypot(volcano.x - -1.6, volcano.z - -1.4)).toBeCloseTo(0.75);
    expect(volcano.y).toBe(0);
    expect(standSpot(THINGS.ocean, ways).toArray()).toEqual([5.2, 0, -1.9]);
    expect(standSpot(THINGS.river, ways).distanceTo(ways.docks.get('river-mid').stand)).toBeCloseTo(0);
  });
});

describe('planTravel', () => {
  it('sails from the home dock, then flies to the thing', () => {
    const plan = planTravel({ olaAt: { dock: 'home', thing: null }, target: THINGS.volcano, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['sail', 'fly']);
    expect(plan.dock).toBe('river-top');
    expect(plan.legs[1].to.distanceTo(standSpot(THINGS.volcano, ways))).toBeCloseTo(0);
  });

  it('flies straight to a nearby thing and leaves the boat where it is', () => {
    const plan = planTravel({ olaAt: { dock: 'river-mid', thing: 'mushroom' }, target: THINGS.river, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['fly']);
    expect(plan.dock).toBe('river-mid');
    expect(plan.legs[0].from.distanceTo(plan.legs[0].to)).toBeLessThanOrEqual(SHORT_HOP);
  });

  it('flies back to the boat, sails, then flies to a far thing', () => {
    const plan = planTravel({ olaAt: { dock: 'west', thing: 'tree' }, target: THINGS.ocean, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['fly', 'sail', 'fly']);
    expect(plan.dock).toBe('east');
  });

  it('skips the sail when the thing uses the dock the boat is at', () => {
    const plan = planTravel({ olaAt: { dock: 'river-mid', thing: null }, target: THINGS.rock, things: THINGS, waterways: ways });
    expect(kinds(plan)).toEqual(['fly']);
  });

  it('never takes longer than the trip limit, and the legs add up', () => {
    const plan = planTravel({ olaAt: { dock: 'west', thing: 'cloud' }, target: THINGS.ocean, things: THINGS, waterways: ways });
    expect(plan.seconds).toBeLessThanOrEqual(MAX_TRIP_SECONDS);
    expect(total(plan)).toBeCloseTo(plan.seconds);
  });

  it('has nothing to do when Ola is already there', () => {
    expect(planTravel({ olaAt: { dock: 'river-top', thing: 'volcano' }, target: THINGS.volcano, things: THINGS, waterways: ways })).toBeNull();
  });
});

describe('leg sampling', () => {
  it('walks a path by length and faces along it', () => {
    const path = ways.path('home', 'east');
    expect(pointOnPath(path, 0).position.distanceTo(path[0])).toBeCloseTo(0);
    expect(pointOnPath(path, 1).position.distanceTo(path.at(-1))).toBeCloseTo(0);
    expect(Number.isFinite(pointOnPath(path, 0.5).heading)).toBe(true);
    expect(pointOnPath([path[0]], 0.5).position.distanceTo(path[0])).toBeCloseTo(0);
  });

  it('flies in an arc above both ends', () => {
    const from = standSpot(THINGS.tree, ways);
    const to = standSpot(THINGS.mushroom, ways);
    expect(flyArc(from, to, 0).distanceTo(from)).toBeCloseTo(0);
    expect(flyArc(from, to, 1).distanceTo(to)).toBeCloseTo(0);
    expect(flyArc(from, to, 0.5).y).toBeGreaterThan(Math.max(from.y, to.y) + 0.5);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/travel.test.js`
Expected: FAIL — cannot find `src/island/travel.js`.

- [ ] **Step 3: Write the travel rule**

Create `src/island/travel.js`:

```js
// The island travel rule (spec §7): sail to a dock, then fly the last bit. Pure planning.
import * as THREE from 'three';

export const SHORT_HOP = 2.6;          // things closer than this: Ola just flies
export const MAX_TRIP_SECONDS = 2.8;
const SAIL_SPEED = 3.4;                // units per second
const FLY_SPEED = 2.8;
const MIN_LEG = 0.45;                  // seconds; very short legs still read as a move
const ON_BOAT = new THREE.Vector3(0, 0.15, 0);

const flat = (x, z) => new THREE.Vector3(x, 0, z);

/** The dock a thing is reached from: the one it names, or the nearest pier. */
export function dockFor(thing, waterways) {
  if (thing.island.dock) return waterways.docks.get(thing.island.dock);
  const at = flat(thing.island.x, thing.island.z);
  let best = null;
  for (const dock of waterways.docks.values()) {
    const d = flat(dock.stand.x, dock.stand.z).distanceTo(at);
    if (!best || d < best.d) best = { dock, d };
  }
  return best.dock;
}

/** Where Ola stands when she visits a thing. */
export function standSpot(thing, waterways) {
  const { island } = thing;
  if (island.stand) return flat(island.stand.x, island.stand.z);
  const dock = dockFor(thing, waterways);
  if (island.dock && dock.water === 'river') return dock.stand.clone();
  const at = flat(island.x, island.z);
  const toward = flat(dock.stand.x, dock.stand.z).sub(at);
  const len = toward.length();
  return len > 1e-6 ? at.addScaledVector(toward.divideScalar(len), Math.min(0.75, len)) : at;
}

const pathLength = (points) => points.reduce((sum, p, i) => (i ? sum + p.distanceTo(points[i - 1]) : 0), 0);

function timed(legs, dock) {
  const raw = legs.map((leg) => {
    const length = leg.type === 'sail' ? pathLength(leg.path) : leg.from.distanceTo(leg.to);
    return Math.max(MIN_LEG, length / (leg.type === 'sail' ? SAIL_SPEED : FLY_SPEED));
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  const scale = sum > MAX_TRIP_SECONDS ? MAX_TRIP_SECONDS / sum : 1;
  legs.forEach((leg, i) => { leg.seconds = raw[i] * scale; });
  return { legs, seconds: sum * scale, dock };
}

/**
 * @param olaAt { dock, thing } — where the boat is, and the thing Ola stands at (or null: she is at the boat)
 * @returns {{ legs: Array<{type:'sail', path} | {type:'fly', from, to}>, seconds, dock } | null}
 *   `dock` is where the boat ends up. null when Ola is already at the target.
 */
export function planTravel({ olaAt, target, things, waterways }) {
  if (olaAt.thing === target.slug) return null;
  const boatDock = waterways.docks.get(olaAt.dock) ?? waterways.home;
  const targetDock = dockFor(target, waterways);
  const to = standSpot(target, waterways);
  const from = olaAt.thing ? standSpot(things[olaAt.thing], waterways) : null;

  if (from && from.distanceTo(to) <= SHORT_HOP) return timed([{ type: 'fly', from, to }], boatDock.id);

  const legs = [];
  if (from) legs.push({ type: 'fly', from, to: boatDock.boat.clone().add(ON_BOAT) });
  if (boatDock.id !== targetDock.id) legs.push({ type: 'sail', path: waterways.path(boatDock.id, targetDock.id) });
  legs.push({ type: 'fly', from: targetDock.boat.clone().add(ON_BOAT), to });
  return timed(legs, targetDock.id);
}

/** Position and heading (radians, for rotation.y of a model facing +z) at fraction k of a path. */
export function pointOnPath(points, k) {
  if (points.length < 2) return { position: points[0].clone(), heading: 0 };
  const total = pathLength(points);
  let target = THREE.MathUtils.clamp(k, 0, 1) * total;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const seg = a.distanceTo(b);
    if (target <= seg || i === points.length - 1) {
      const f = seg > 0 ? Math.min(1, target / seg) : 0;
      return { position: a.clone().lerp(b, f), heading: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    target -= seg;
  }
  return { position: points.at(-1).clone(), heading: 0 };
}

/** Ola's flight: straight across the map, up and down in an arc. */
export function flyArc(from, to, k) {
  const height = 0.8 + 0.25 * from.distanceTo(to);
  const p = from.clone().lerp(to, k);
  p.y += height * 4 * k * (1 - k);
  return p;
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/travel.test.js`
Expected: PASS (11 tests).

- [ ] **Step 5: Commit**

```bash
git add src/island/travel.js tests/unit/travel.test.js
git commit -m "$(cat <<'EOF'
Add the island travel rule: sail to a dock, then fly

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Thing models for the island

Small, low-poly models of the 10 things at island scale (from the approved prototype, in the soft palette), plus a wooden sign for any future thing without its own model. Each model is merged per material (a few draw calls), softened and casts shadows.

**Files:**
- Create: `src/island/models.js`
- Test: `tests/unit/island-models.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/island-models.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { thingModel } from '../../src/island/models.js';
import { SECTIONS } from '../../src/content/client.js';

const box = (object) => new THREE.Box3().setFromObject(object);

describe('thingModel', () => {
  it.each(SECTIONS.nature.things)('builds %s as a few shadow-casting meshes', (slug) => {
    const model = thingModel(slug);
    expect(model.name).toBe(`Thing:${slug}`);
    expect(model.userData.slug).toBe(slug);
    const meshes = model.children.filter((c) => c.isMesh);
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.length).toBeLessThanOrEqual(8);
    expect(meshes.every((m) => m.castShadow)).toBe(true);
    expect(box(model).max.y).toBeLessThan(3.3);
  });

  it('makes the volcano the tallest thing on the ground', () => {
    expect(box(thingModel('volcano')).max.y).toBeGreaterThan(2);
  });

  it('floats the cloud and sinks the ocean into the sea', () => {
    expect(box(thingModel('cloud')).min.y).toBeGreaterThan(1.5);
    const ocean = box(thingModel('ocean'));
    expect(ocean.min.y).toBeLessThan(0);
    expect(ocean.max.y).toBeLessThan(0.4);
  });

  it('uses a wooden sign for things without a model', () => {
    const sign = thingModel('castle');
    expect(sign.name).toBe('Thing:castle');
    expect(box(sign).max.y).toBeGreaterThan(0.5);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/island-models.test.js`
Expected: FAIL — cannot find `src/island/models.js`.

- [ ] **Step 3: Write the models**

Create `src/island/models.js`:

```js
// The 10 Nature things at island scale (approved prototype shapes, soft palette). Ground is y = 0.
import * as THREE from 'three';
import { SEA_Y } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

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
  g.add(put(new THREE.Mesh(body, mat('#9c6f58')), 0, 0.81, 0));
  const lava = mat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.6 });
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.07, 9), lava), 0, 1.62, 0));
  for (const a of [0.3, 2.4, 4.4]) {
    const stream = put(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.99, 0.045), lava), Math.cos(a) * 0.74, 1.12, Math.sin(a) * 0.74);
    stream.lookAt(0, 1.12, 0);
    stream.rotateX(-0.55);
    g.add(stream);
  }
  const smoke = mat('#d9d4cf');
  for (const [x, y, z, r] of [[0, 2.02, 0, 0.29], [0.22, 2.38, 0.09, 0.23], [0.05, 2.7, -0.09, 0.18]]) {
    g.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), smoke), x, y, z));
  }
  return g;
}

function mountain() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.99, 1.8, 6), mat('#8593a3')), 0, 0.9, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.68, 6), mat('#f6f3ee')), 0, 1.48, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.17, 6), mat('#7a8899')), 0.72, 0.585, 0.27));
  return g;
}

function rainbow() {
  const g = new THREE.Group();
  ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'].forEach((color, i) => {
    g.add(put(new THREE.Mesh(new THREE.TorusGeometry(1.2 - i * 0.12, 0.06, 6, 28, Math.PI), mat(color, { roughness: 0.6 })), 0, 0.06, 0));
  });
  return g;
}

function tree() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.13, 0.65, 6), mat('#8a5a3b')), 0, 0.325, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.546, 0.91, 7), mat('#5fb874')), 0, 0.975, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.416, 0.715, 7), mat('#5fb874')), 0, 1.43, 0));
  return g;
}

function mushroom() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8), mat('#f4ead8')), 0, 0.26, 0));
  g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e0705a')), 0, 0.494, 0));
  const dot = mat('#fff6e8');
  for (const [x, y, z] of [[0.156, 0.78, 0.195], [-0.195, 0.754, 0.065], [0.026, 0.858, -0.195], [0.26, 0.676, -0.13]]) {
    g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.0585, 6, 4), dot), x, y, z));
  }
  return g;
}

function crystal() {
  const g = new THREE.Group();
  const glass = mat('#9b7bff', { roughness: 0.25, metalness: 0.1, emissive: '#3a1f99', emissiveIntensity: 0.35 });
  for (const [x, y, z, s, r] of [[0, 0.495, 0, 0.55, 0], [0.275, 0.33, 0.11, 0.352, 0.4], [-0.242, 0.308, 0.055, 0.33, -0.35]]) {
    const c = put(new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), glass), x, y, z);
    c.scale.set(0.55, 1.4, 0.55);
    c.rotation.z = r;
    g.add(c);
  }
  return g;
}

function rock() {
  const g = new THREE.Group();
  const big = put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), mat('#9a9590')), 0, 0.28, 0);
  big.scale.set(1.2, 0.8, 1);
  g.add(big, put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mat('#b1aca6')), 0.45, 0.15, 0.1));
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
  const puff = mat('#ffffff', { roughness: 1 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]]) {
    g.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), puff), x, 2.3 + y, z));
  }
  return g;
}

// Ocean: a whale surfacing among little waves.
function ocean() {
  const g = new THREE.Group();
  const whale = mat('#6f8fc4');
  const back = put(new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), whale), 0, SEA_Y, 0);
  back.scale.set(1.6, 0.6, 0.8);
  const fluke = put(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.2), whale), 0.85, SEA_Y + 0.3, 0);
  fluke.rotation.z = 0.35;
  g.add(back, fluke);
  const foam = mat('#f4fbff', { roughness: 0.6 });
  for (const [x, y] of [[-0.05, 0.3], [0.05, 0.42], [-0.02, 0.54]]) {
    g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), foam), x, SEA_Y + y, 0));
  }
  for (const [x, z] of [[-0.9, 0.5], [0.4, -0.7], [1.1, 0.6]]) {
    g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI), foam), x, SEA_Y, z));
  }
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

/** The island model for a thing (by slug), merged, softened and casting shadows. */
export function thingModel(slug) {
  const build = MODELS[slug] ?? sign;
  const model = mergeByMaterial(soften(build()), { shadows: true });
  model.name = `Thing:${slug}`;
  model.userData.slug = slug;
  return model;
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/island-models.test.js`
Expected: PASS (13 tests).

- [ ] **Step 5: Commit**

```bash
git add src/island/models.js tests/unit/island-models.test.js
git commit -m "$(cat <<'EOF'
Add island models for the 10 Nature things

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: The diorama

The isometric tile (spec §7): rock, soil and sea layers; an organic island of sand and grass; the river; a pier at every dock; trees, bushes and flowers that keep clear of the things, the river and the piers; soft clouds around the tile. Static parts are merged per material.

**Files:**
- Create: `src/island/diorama.js`
- Test: `tests/unit/diorama.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/diorama.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { buildDiorama } from '../../src/island/diorama.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { islandRadius, GRASS_R, RIVER_Y } from '../../src/island/shape.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

const layout = SECTIONS.nature.island;
const ways = buildWaterways(layout);
const things = SECTIONS.nature.things.map((s) => THINGS[s]);
const avoid = things.map((t) => ({ x: t.island.x, z: t.island.z, r: 1 }));
const diorama = buildDiorama(layout, ways, { rand: seeded(5), avoid });

const vertices = (mesh) => {
  const pos = mesh.geometry.attributes.position;
  return Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i));
};

describe('buildDiorama', () => {
  it('has every layer', () => {
    for (const name of ['Rock', 'Soil', 'Sea', 'Sand', 'Grass', 'River', 'Piers', 'Decor', 'Fluff']) {
      expect(diorama.getObjectByName(name), name).toBeTruthy();
    }
  });

  it('lays the river flat on the grass', () => {
    for (const v of vertices(diorama.getObjectByName('River'))) expect(v.y).toBeCloseTo(RIVER_Y);
  });

  it('builds one pier per dock', () => {
    expect(diorama.getObjectByName('Piers').userData.count).toBe(layout.docks.length);
  });

  it('keeps trees and bushes on the grass and clear of the things', () => {
    const decor = diorama.getObjectByName('Decor');
    for (const mesh of decor.children) {
      for (const v of vertices(mesh)) {
        expect(Math.hypot(v.x, v.z)).toBeLessThan(islandRadius(Math.atan2(v.z, v.x), GRASS_R) + 0.2);
        for (const a of avoid) expect(Math.hypot(v.x - a.x, v.z - a.z)).toBeGreaterThan(0.6);
      }
    }
  });

  it('casts and receives shadows on the island', () => {
    expect(diorama.getObjectByName('Grass').receiveShadow).toBe(true);
    expect(diorama.getObjectByName('Decor').children.every((m) => m.castShadow)).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/diorama.test.js`
Expected: FAIL — cannot find `src/island/diorama.js`.

- [ ] **Step 3: Write the diorama**

Create `src/island/diorama.js`:

```js
// The isometric island tile (spec §7), from the approved prototype (docs/prototypes/iso.html).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TILE, SAND_R, GRASS_R, SEA_Y, RIVER_Y, islandShape, islandRadius } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
const named = (object, name) => {
  object.name = name;
  return object;
};

function slab(name, w, h, r, color, y, extra) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, w, 4, r), mat(color, extra));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return named(mesh, name);
}

function layer(name, base, depth, top, side, y) {
  const geo = new THREE.ExtrudeGeometry(islandShape(base), {
    depth, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.14, bevelSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, [top, side]);
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return named(mesh, name);
}

function riverRibbon(curve) {
  const samples = 120;
  const pos = [];
  const index = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const n = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const w = 0.42 - 0.12 * t;
    pos.push(p.x + n.x * w, RIVER_Y, p.z + n.z * w, p.x - n.x * w, RIVER_Y, p.z - n.z * w);
    if (i < samples) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat('#6cc0e4', { roughness: 0.2, side: THREE.DoubleSide }));
  mesh.receiveShadow = true;
  return named(mesh, 'River');
}

function piers(docks) {
  const group = new THREE.Group();
  const wood = mat('#b08158', { flatShading: true });
  for (const dock of docks.values()) {
    const pier = new THREE.Group();
    const planks = Math.max(2, Math.round(dock.pier.length / 0.16));
    for (let i = 0; i < planks; i++) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.5), wood);
      plank.position.x = 0.08 + i * 0.16;
      pier.add(plank);
    }
    for (const z of [-0.22, 0.22]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 6), wood);
      post.position.set(dock.pier.length, -0.12, z);
      pier.add(post);
    }
    pier.position.copy(dock.pier.start);
    pier.rotation.y = -dock.pier.heading;
    group.add(pier);
  }
  const merged = named(mergeByMaterial(group, { shadows: true }), 'Piers');
  merged.userData.count = docks.size;
  return merged;
}

function smallTree(scale, color) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 6), mat('#7a4b2a', { flatShading: true }));
  trunk.position.y = 0.25;
  const low = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 7), mat(color, { flatShading: true }));
  low.position.y = 0.75;
  const high = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 7), mat(color, { flatShading: true }));
  high.position.y = 1.1;
  g.add(trunk, low, high);
  g.scale.setScalar(scale);
  return g;
}

function decor(rand, avoid) {
  const group = new THREE.Group();
  const keepOut = [...avoid];
  const onGrass = (x, z, margin) => Math.hypot(x, z) < islandRadius(Math.atan2(z, x), GRASS_R) - margin;
  const clear = (x, z, gap) => keepOut.every((a) => Math.hypot(a.x - x, a.z - z) > a.r + gap);

  for (let made = 0, tries = 0; made < 12 && tries < 500; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 1.5 + rand() * 3.8;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const scale = 0.55 + rand() * 0.35;
    if (!onGrass(x, z, 0.5 * scale + 0.1) || !clear(x, z, 0.45 * scale + 0.15)) continue;
    const tree = smallTree(scale, made % 2 ? '#6cc483' : '#56b871');
    tree.position.set(x, 0, z);
    group.add(tree);
    keepOut.push({ x, z, r: 0.45 * scale });
    made++;
  }

  const bush = mat('#7fc48d', { flatShading: true });
  for (let made = 0, tries = 0; made < 9 && tries < 300; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 4.2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!onGrass(x, z, 0.6) || !clear(x, z, 0.55)) continue;
    for (let k = 0; k < 3; k++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2 + rand() * 0.1, 1), bush);
      b.position.set(x + (rand() - 0.5) * 0.4, 0.12, z + (rand() - 0.5) * 0.4);
      group.add(b);
    }
    keepOut.push({ x, z, r: 0.45 });
    made++;
  }

  const petals = ['#f7a8b8', '#f6d36b', '#fffdf8', '#c7b2f0'].map((c) => mat(c));
  for (let made = 0, tries = 0; made < 36 && tries < 600; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 0.8 + rand() * 4.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (!onGrass(x, z, 0.2) || !clear(x, z, 0.1)) continue;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), petals[made % petals.length]);
    flower.position.set(x, 0.06, z);
    group.add(flower);
    made++;
  }

  return named(mergeByMaterial(soften(group), { shadows: true }), 'Decor');
}

function fluff() {
  const group = new THREE.Group();
  const white = mat('#ffffff', { roughness: 1, flatShading: true });
  const lumps = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]];
  for (const [cx, cy, cz, s] of [[-8.5, -0.5, 4, 1.2], [8, 0.5, -6, 1.0], [-6, 3.8, -7, 0.9], [7.5, -1.6, 5.5, 1.1]]) {
    for (const [x, y, z, r] of lumps) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), white);
      puff.position.set(cx + x * s, cy + y * s, cz + z * s);
      group.add(puff);
    }
  }
  return named(mergeByMaterial(group), 'Fluff');
}

/**
 * The island tile. `avoid` lists circles ({ x, z, r }) that trees and bushes must keep clear of
 * (things, piers); the river is added to it here.
 */
export function buildDiorama(layout, waterways, { rand, avoid = [] }) {
  const group = named(new THREE.Group(), 'Diorama');
  group.add(
    slab('Rock', TILE, 1.3, 0.35, '#9c8a78', -1.6),
    slab('Soil', TILE + 0.02, 0.55, 0.3, '#b89574', -0.95),
    slab('Sea', TILE + 0.04, 0.42, 0.2, '#7ccbe2', SEA_Y - 0.21, { roughness: 0.25, transparent: true, opacity: 0.94 }),
  );
  const sand = mat('#f1dcae');
  group.add(layer('Sand', SAND_R, 0.2, sand, sand, -0.62));
  group.add(layer('Grass', GRASS_R, 0.3, mat('#9fd486'), mat('#88b86f'), -0.44));
  group.add(riverRibbon(waterways.river));
  group.add(piers(waterways.docks));

  const riverKeepOut = Array.from({ length: 25 }, (_, i) => {
    const p = waterways.river.getPointAt(i / 24);
    return { x: p.x, z: p.z, r: 0.5 };
  });
  const pierKeepOut = [...waterways.docks.values()].map((d) => ({ x: d.stand.x, z: d.stand.z, r: 0.5 }));
  group.add(decor(rand, [...avoid, ...riverKeepOut, ...pierKeepOut]));
  group.add(fluff());
  soften(group);
  return group;
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/diorama.test.js`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/island/diorama.js tests/unit/diorama.test.js
git commit -m "$(cat <<'EOF'
Add the island diorama: layers, river, piers and decor

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: The island scene

Puts the island together: diorama, things, boat and Ola, an orthographic isometric camera, shadows, drag to turn (no tilt), ⟲ ⟳ turns of 90° with easing, picking, label anchors and the compass heading. Ola starts at the home dock, or beside the last thing visited (`at`). The section level now loads this scene.

**Files:**
- Create: `src/scenes/island.js`
- Modify: `src/earth/controls.js`, `src/scenes/index.js`
- Test: `tests/unit/island-scene.test.js`, `tests/unit/controls.test.js`, `tests/unit/scenes.test.js`

- [ ] **Step 1: Write the failing tests**

Add to `tests/unit/controls.test.js` inside `describe('dragTo', …)`:

```js
  it('can be held level (no tilt at all)', () => {
    expect(dragTo({ yaw: 0, tilt: 0 }, 50, 300, 0)).toEqual({ yaw: expect.any(Number), tilt: 0 });
  });
```

and inside `describe('createTurntable', …)`:

```js
  it('respects a tilt limit of 0', () => {
    const flat = { yaw: 0, tilt: 0 };
    const el2 = document.createElement('div');
    createTurntable(el2, flat, { tiltLimit: 0 });
    fire(el2, 'pointerdown', { clientX: 0, clientY: 0 });
    fire(el2, 'pointermove', { clientX: 30, clientY: 60 });
    fire(el2, 'pointerup', { clientX: 30, clientY: 60 });
    expect(flat.tilt).toBe(0);
    expect(flat.yaw).toBeGreaterThan(0);
  });
```

Create `tests/unit/island-scene.test.js`:

```js
import { describe, it, expect, vi, beforeAll } from 'vitest';
import * as THREE from 'three';
import { createScene, viewHeight } from '../../src/scenes/island.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { standSpot, dockFor } from '../../src/island/travel.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 1280, height: 800 };
const RECT = { left: 0, top: 0, ...SIZE };
const ways = buildWaterways(SECTIONS.nature.island);
const make = (opts = {}) => createScene({ ...SIZE, section: 'nature', base: '/curiola/', ...opts });

describe('viewHeight', () => {
  it('shows 12.2 units on wide screens and more on narrow ones', () => {
    expect(viewHeight(16 / 10)).toBe(12.2);
    expect(viewHeight(0.5)).toBe(34);
  });
});

describe('island scene', () => {
  let view;
  beforeAll(() => {
    view = make({ found: ['volcano'] });
    view.update(0);
  });

  it('has the diorama, all ten things, the boat and Ola', () => {
    expect(view.scene.getObjectByName('Diorama')).toBeTruthy();
    for (const slug of SECTIONS.nature.things) expect(view.scene.getObjectByName(`Thing:${slug}`), slug).toBeTruthy();
    expect(view.scene.getObjectByName('LeafBoat')).toBeTruthy();
    expect(view.scene.getObjectByName('Ola').userData.pose).toBe('wave');
    expect(view.camera).toBeInstanceOf(THREE.OrthographicCamera);
    expect(view.altitude).toBe('land');
  });

  it('offers a label per thing, starred when discovered', () => {
    expect(view.labelItems).toHaveLength(10);
    expect(view.labelItems[0]).toEqual({ id: 'volcano', kind: 'thing', text: '🌋 Volcano', href: '/curiola/things/volcano/', found: true });
    expect(view.labelItems[1].found).toBe(false);
  });

  it('puts every label and Ola on screen', () => {
    const points = view.anchors(SIZE);
    expect(points).toHaveLength(11);
    for (const p of points) {
      expect(p.visible, p.id).toBe(true);
      expect(p.x).toBeGreaterThan(0);
      expect(p.x).toBeLessThan(SIZE.width);
    }
  });

  it('starts with Ola at the home dock', () => {
    expect(view.olaAt).toEqual({ dock: 'home', thing: null });
    expect(view.scene.getObjectByName('Ola').position.distanceTo(ways.home.stand)).toBeLessThan(0.01);
  });

  it('picks the thing under a screen point', () => {
    const volcano = view.scene.getObjectByName('Thing:volcano');
    const p = volcano.localToWorld(new THREE.Vector3(0, 1, 0)).project(view.camera);
    expect(view.pickAt(((p.x + 1) / 2) * SIZE.width, ((1 - p.y) / 2) * SIZE.height, RECT)).toBe('volcano');
    expect(view.pickAt(5, 5, RECT)).toBeNull();
  });

  it('turns 90° with the buttons and reports the compass heading', () => {
    const turning = make();
    turning.rotateBy(90);
    for (let i = 0; i < 60; i++) turning.update(1 / 30);
    expect(turning.heading).toBeCloseTo(90, 1);
    expect(turning.scene.getObjectByName('Island').rotation.y).toBeCloseTo(-Math.PI / 2, 3);
  });

  it('fits narrow screens', () => {
    const narrow = make();
    narrow.resize(400, 800);
    expect(narrow.camera.top).toBeCloseTo(viewHeight(0.5) / 2);
  });
});

describe('starting beside a thing', () => {
  it('stands Ola at the last thing visited, with the boat at its dock', () => {
    const view = make({ at: 'crystal' });
    expect(view.olaAt).toEqual({ dock: dockFor(THINGS.crystal, ways).id, thing: 'crystal' });
    expect(view.scene.getObjectByName('Ola').position.distanceTo(standSpot(THINGS.crystal, ways))).toBeLessThan(0.01);
    expect(view.scene.getObjectByName('LeafBoat').position.distanceTo(dockFor(THINGS.crystal, ways).boat)).toBeLessThan(0.01);
  });

  it('ignores an unknown last thing', () => {
    expect(make({ at: 'castle' }).olaAt.thing).toBeNull();
  });
});
```

In `tests/unit/scenes.test.js`, change `it.each(['section', 'thing'])('loads the preview scene for %s', …)` to `it.each(['thing'])` and add:

```js
  it('loads the island for a section', async () => {
    const create = await loadScene('section');
    const view = create({ width: 800, height: 600, level: 'section', section: 'nature' });
    expect(view.scene.getObjectByName('Island')).toBeTruthy();
    view.dispose();
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/controls.test.js tests/unit/island-scene.test.js tests/unit/scenes.test.js`
Expected: FAIL — no `tiltLimit`, no island scene.

- [ ] **Step 3: Let the turntable stay level**

In `src/earth/controls.js`, change `dragTo` to take the limit:

```js
/** Globe angles after dragging by dx, dy pixels. Tilt stays within ±tiltLimit (25° by default). */
export function dragTo({ yaw, tilt }, dx, dy, tiltLimit = TILT_LIMIT) {
  return {
    yaw: yaw + dx * SPIN_PER_PX,
    tilt: THREE.MathUtils.clamp(tilt + dy * SPIN_PER_PX, -tiltLimit, tiltLimit),
  };
}
```

add `tiltLimit = TILT_LIMIT,` to `createTurntable`'s options (next to `idleSpin`), and pass it where the drag is applied:

```js
    Object.assign(state, dragTo(state, dx, e.clientY - drag.y, tiltLimit));
```

- [ ] **Step 4: Write the island scene**

Create `src/scenes/island.js`:

```js
// A section's island (spec §7): an isometric diorama you can turn, with its things,
// the leaf boat and Ola.
import * as THREE from 'three';
import { SECTIONS, THINGS } from '../content/client.js';
import { buildWaterways } from '../island/waterways.js';
import { buildDiorama } from '../island/diorama.js';
import { thingModel } from '../island/models.js';
import { standSpot, dockFor } from '../island/travel.js';
import { createTurntable } from '../earth/controls.js';
import { createLeafBoat } from '../actors/leaf-boat.js';
import { createOla } from '../actors/ola.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';

const VIEW = 12.2;                                  // world units visible vertically on wide screens
const MIN_WIDTH = 17;                               // narrow screens still show the whole tile
const LOOK = new THREE.Vector3(0.4, 0.1, 0.4);
const OLA_SCALE = 0.75;
const BOAT_SCALE = 0.42;
const HEAD = new THREE.Vector3(0, 0.95, 0);         // label point above Ola
const FACE_CAMERA = Math.PI / 4;                    // the camera looks from (+x, +y, +z)

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/** Visible height of the orthographic view for a screen aspect. */
export function viewHeight(aspect) {
  return Math.max(VIEW, MIN_WIDTH / aspect);
}

export function createScene({
  width,
  height,
  section = 'nature',
  base = '/',
  at = null,
  found = [],
  onPick = () => {},
  reduceMotion = prefersReducedMotion,
  sections = SECTIONS,
  things = THINGS,
}) {
  const data = sections[section];
  const list = data.things.map((slug) => things[slug]).filter(Boolean);
  const waterways = buildWaterways(data.island);

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 60 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const world = new THREE.Group();
  world.name = 'Island';
  scene.add(world);

  const models = new Map();
  const avoid = [];
  for (const thing of list) {
    const model = thingModel(thing.slug);
    model.position.set(thing.island.x, 0, thing.island.z);
    model.rotation.y = THREE.MathUtils.degToRad(thing.island.turn ?? 0);
    world.add(model);
    models.set(thing.slug, model);
    const box = new THREE.Box3().setFromObject(model);
    avoid.push({ x: thing.island.x, z: thing.island.z, r: Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 0.2 });
  }
  world.add(buildDiorama(data.island, waterways, { rand: seeded(5), avoid }));

  const boat = createLeafBoat();
  boat.scale.setScalar(BOAT_SCALE);
  const guide = createOla({ pose: 'wave' });
  guide.scale.setScalar(OLA_SCALE);
  const flyer = createOla({ pose: 'fly' });
  flyer.name = 'OlaFlying';
  flyer.scale.setScalar(OLA_SCALE);
  flyer.visible = false;
  for (const actor of [boat, guide, flyer]) {
    soften(actor);
    actor.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    world.add(actor);
  }

  let olaAt = { dock: waterways.home.id, thing: null };
  if (at && models.has(at)) olaAt = { dock: dockFor(things[at], waterways).id, thing: at };
  let boatY = 0;

  function parkBoat(dockId) {
    const dock = waterways.docks.get(dockId);
    boat.position.copy(dock.boat);
    boat.rotation.y = -dock.pier.heading;
    boatY = dock.boat.y;
  }

  function placeOla() {
    parkBoat(olaAt.dock);
    const spot = olaAt.thing ? standSpot(things[olaAt.thing], waterways) : waterways.docks.get(olaAt.dock).stand;
    guide.position.copy(spot);
    guide.visible = true;
    flyer.visible = false;
  }
  placeOla();

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
  camera.position.set(20, 20, 20);
  camera.lookAt(LOOK);
  function frame(w, h) {
    const aspect = w / h;
    const vh = viewHeight(aspect);
    Object.assign(camera, { left: (-vh * aspect) / 2, right: (vh * aspect) / 2, top: vh / 2, bottom: -vh / 2 });
    camera.updateProjectionMatrix();
  }
  frame(width, height);

  // Label points: just above each model, in island space (the island is not turned yet).
  world.updateMatrixWorld(true);
  const labelPoints = new Map();
  for (const [slug, model] of models) {
    const box = new THREE.Box3().setFromObject(model);
    labelPoints.set(slug, new THREE.Vector3((box.min.x + box.max.x) / 2, box.max.y + 0.25, (box.min.z + box.max.z) / 2));
  }
  const labelItems = list.map((t) => ({
    id: t.slug,
    kind: 'thing',
    text: `${t.emoji} ${t.name}`,
    href: `${base}things/${t.slug}/`,
    found: found.includes(t.slug),
  }));

  const angles = { yaw: 0, tilt: 0 };
  let turnTarget = null;
  let controls = null;
  let time = 0;

  function anchors(size) {
    world.updateMatrixWorld();
    camera.updateMatrixWorld();
    const points = [...labelPoints].map(([id, p]) => ({ id, position: p.clone().applyMatrix4(world.matrixWorld), visible: true }));
    const ola = flyer.visible ? flyer : guide;
    points.push({ id: 'ola', position: ola.position.clone().add(HEAD).applyMatrix4(world.matrixWorld), visible: true });
    return projectAnchors(points, camera, size);
  }

  const raycaster = new THREE.Raycaster();
  function pickAt(clientX, clientY, rect) {
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const [hit] = raycaster.intersectObjects([...models.values()], true);
    let object = hit?.object;
    while (object && !object.userData.slug) object = object.parent;
    return object?.userData.slug ?? null;
  }

  return {
    scene,
    camera,
    labelItems,
    anchors,
    pickAt,
    get altitude() { return 'land'; },
    /** Compass heading in degrees: how far the island has turned clockwise. */
    get heading() { return THREE.MathUtils.radToDeg(-angles.yaw); },
    get olaAt() { return { ...olaAt }; },

    /** Turn the island by `degrees` (clockwise seen from above), eased. */
    rotateBy(degrees) {
      turnTarget = (turnTarget ?? angles.yaw) - THREE.MathUtils.degToRad(degrees);
      if (reduceMotion()) {
        angles.yaw = turnTarget;
        turnTarget = null;
      }
    },

    attach(element) {
      controls = createTurntable(element, angles, {
        tiltLimit: 0,
        idleSpin: 0,
        reduceMotion,
        onTap: (x, y) => {
          const slug = pickAt(x, y, element.getBoundingClientRect());
          if (slug) onPick(slug);
        },
      });
      return () => {
        controls?.detach();
        controls = null;
      };
    },

    resize(w, h) {
      frame(w, h);
    },

    update(dt) {
      time += dt;
      controls?.update(dt);
      if (turnTarget !== null) {
        angles.yaw += (turnTarget - angles.yaw) * (1 - Math.exp(-8 * dt));
        if (Math.abs(turnTarget - angles.yaw) < 1e-3) {
          angles.yaw = turnTarget;
          turnTarget = null;
        }
      }
      world.rotation.y = angles.yaw;
      guide.rotation.y = FACE_CAMERA - angles.yaw;
      if (!reduceMotion()) boat.position.y = boatY + Math.sin(time * 1.6) * 0.02;
    },

    dispose() {
      controls?.detach();
      disposeObject(scene);
    },
  };
}
```

- [ ] **Step 5: Load the island for sections**

In `src/scenes/index.js`, change the section loader and the comment:

```js
// One lazy chunk per level. Part 4 points thing at its real scene.
const LOADERS = {
  earth: () => import('./earth.js'),
  section: () => import('./island.js'),
  thing: () => import('./preview.js'),
};
```

- [ ] **Step 6: Run all unit tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Look at it**

Run `npm run build`, start `npm run preview` in the background, and take a 1280 × 800 screenshot of `http://127.0.0.1:4173/curiola/nature/` with Playwright (launch args `['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']`) after 3 s. Expected: the isometric island with the river, piers, trees, all ten things, the leaf boat and Ola at the home dock (toward the viewer). Stop the server; do not commit the screenshot.

- [ ] **Step 8: Commit**

```bash
git add src/scenes/island.js src/scenes/index.js src/earth/controls.js tests/unit/island-scene.test.js tests/unit/controls.test.js tests/unit/scenes.test.js
git commit -m "$(cat <<'EOF'
Add the Nature island scene: diorama, things, boat, Ola, turning

- Orthographic isometric camera with shadows
- Drag turns the island (never tilts); 90° turns ease
- Ola starts at the home dock or beside the last thing visited

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Travel on the island

`travelTo(slug)` plays the travel plan from Task 4 as one trip: Ola flies back to the boat if she is away from it, the leaf boat sails along the waterway with Ola riding it, and Ola flies the last bit in an arc. The boat stays at the dock it reached.

**Files:**
- Modify: `src/scenes/island.js`
- Test: `tests/unit/island-scene.test.js`

- [ ] **Step 1: Write the failing tests**

Add to `tests/unit/island-scene.test.js` (and import `planTravel` from `travel.js`):

```js
describe('travel', () => {
  const run = (view, seconds) => { for (let t = 0; t < seconds; t += 0.05) view.update(0.05); };

  it('sails and flies to a thing, then waits there', async () => {
    const view = make();
    const trip = view.travelTo('volcano');
    expect(trip).not.toBeNull();
    run(view, 3);
    await trip.done;
    expect(view.olaAt).toEqual({ dock: 'river-top', thing: 'volcano' });
    expect(view.scene.getObjectByName('Ola').position.distanceTo(standSpot(THINGS.volcano, ways))).toBeLessThan(0.01);
    expect(view.scene.getObjectByName('Ola').visible).toBe(true);
    expect(view.scene.getObjectByName('OlaFlying').visible).toBe(false);
    expect(view.scene.getObjectByName('LeafBoat').position.distanceTo(ways.docks.get('river-top').boat)).toBeLessThan(0.05);
  });

  it('carries Ola on the boat while sailing', () => {
    const view = make();
    const plan = planTravel({ olaAt: view.olaAt, target: THINGS.volcano, things: THINGS, waterways: ways });
    view.travelTo('volcano');
    view.update(plan.legs[0].seconds / 2);
    const ola = view.scene.getObjectByName('Ola');
    expect(ola.visible).toBe(true);
    expect(ola.position.distanceTo(view.scene.getObjectByName('LeafBoat').position)).toBeLessThan(0.3);
  });

  it('flies in the air on the last leg', () => {
    const view = make();
    const plan = planTravel({ olaAt: view.olaAt, target: THINGS.volcano, things: THINGS, waterways: ways });
    view.travelTo('volcano');
    view.update(plan.legs[0].seconds + plan.legs[1].seconds / 2);
    const flyer = view.scene.getObjectByName('OlaFlying');
    expect(flyer.visible).toBe(true);
    expect(flyer.position.y).toBeGreaterThan(0.5);
  });

  it('has nowhere to go for the thing Ola is at, or an unknown thing', () => {
    const view = make({ at: 'volcano' });
    expect(view.travelTo('volcano')).toBeNull();
    expect(view.travelTo('castle')).toBeNull();
  });

  it('finishes at the destination when skipped', async () => {
    const view = make();
    const trip = view.travelTo('ocean');
    trip.skip();
    await trip.done;
    expect(view.olaAt.thing).toBe('ocean');
    expect(view.scene.getObjectByName('Ola').position.distanceTo(standSpot(THINGS.ocean, ways))).toBeLessThan(0.01);
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/island-scene.test.js`
Expected: FAIL — `view.travelTo is not a function`.

- [ ] **Step 3: Add travel to the island scene**

In `src/scenes/island.js`, extend the imports:

```js
import { standSpot, dockFor, planTravel, pointOnPath, flyArc } from '../island/travel.js';
import { createTrip, easeInOut } from '../core/trip.js';
```

add after `let time = 0;`:

```js
  let trip = null;
  const ON_BOAT = new THREE.Vector3(0, 0.15, 0);

  /** Pose the boat and Ola at time t (0..1) of a travel plan that started at `startDock`. */
  function applyTravel(plan, startDock, t) {
    let left = t * plan.seconds;
    let index = plan.legs.length - 1;
    let k = 1;
    for (let i = 0; i < plan.legs.length; i++) {
      const legSeconds = plan.legs[i].seconds;
      if (left <= legSeconds || i === plan.legs.length - 1) {
        index = i;
        k = legSeconds > 0 ? Math.min(1, left / legSeconds) : 1;
        break;
      }
      left -= legSeconds;
    }
    const leg = plan.legs[index];
    const sailIndex = plan.legs.findIndex((l) => l.type === 'sail');

    if (leg.type === 'sail') {
      const { position, heading } = pointOnPath(leg.path, easeInOut(k));
      boat.position.copy(position);
      boat.rotation.y = heading;
      boatY = position.y;
    } else {
      parkBoat(sailIndex !== -1 && index > sailIndex ? plan.dock : startDock);
    }

    if (t >= 1) {
      guide.position.copy(plan.legs.at(-1).to);
      guide.visible = true;
      flyer.visible = false;
    } else if (leg.type === 'fly') {
      flyer.position.copy(flyArc(leg.from, leg.to, easeInOut(k)));
      flyer.rotation.y = Math.atan2(leg.to.x - leg.from.x, leg.to.z - leg.from.z);
      flyer.visible = true;
      guide.visible = false;
    } else {
      guide.position.copy(boat.position).add(ON_BOAT);
      guide.visible = true;
      flyer.visible = false;
    }
  }
```

add this method to the returned object (after `rotateBy`):

```js
    /** Travel to a thing by the island rule. Returns the trip, or null when there is nowhere to go. */
    travelTo(slug) {
      const target = things[slug];
      if (!target || !models.has(slug)) return null;
      const plan = planTravel({ olaAt, target, things, waterways });
      if (!plan) return null;
      trip?.skip();
      const startDock = olaAt.dock;
      if (controls) controls.enabled = false;
      const next = createTrip({ duration: plan.seconds, onUpdate: (t) => applyTravel(plan, startDock, t) });
      trip = next;
      next.done.then(() => {
        if (trip !== next) return;
        trip = null;
        olaAt = { dock: plan.dock, thing: slug };
        placeOla();
        if (controls) controls.enabled = true;
      });
      return next;
    },
```

In `update(dt)`, replace `controls?.update(dt);` with:

```js
      if (trip) trip.advance(dt);
      else controls?.update(dt);
```

and change the boat bob line so it does not fight the sail:

```js
      if (!reduceMotion() && !trip) boat.position.y = boatY + Math.sin(time * 1.6) * 0.02;
```

In `attach`, after creating the controls add `controls.enabled = !trip;`, and in `dispose` add `trip?.skip();` before `controls?.detach();`.

- [ ] **Step 4: Run the tests**

Run: `npx vitest run tests/unit/island-scene.test.js`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/scenes/island.js tests/unit/island-scene.test.js
git commit -m "$(cat <<'EOF'
Add island travel: Ola sails the leaf boat and flies to things

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: Thing labels, the rotate control and the island layout

Island labels are links with a ★ and a soft yellow background once a thing is discovered. A small ⟲ compass ⟳ control turns the island. Section pages get the same full-screen layout as Earth (sky background instead of space), and the panel shrinks to a title card because the labels are the links.

**Files:**
- Create: `src/ui/rotate-control.js`
- Modify: `src/ui/labels.js`, `src/styles/base.css`, `tests/e2e/smoke.spec.js`
- Test: `tests/unit/labels.test.js`, `tests/unit/rotate-control.test.js`

- [ ] **Step 1: Write the failing tests**

Add to `describe('createLabels', …)` in `tests/unit/labels.test.js`:

```js
  it('makes thing labels into links, with a star once discovered', () => {
    labels.set([
      { id: 'volcano', kind: 'thing', text: '🌋 Volcano', href: '/curiola/things/volcano/', found: true },
      { id: 'rock', kind: 'thing', text: '🪨 Rock', href: '/curiola/things/rock/', found: false },
    ]);
    const volcano = tag('volcano');
    expect(volcano.tagName).toBe('A');
    expect(volcano.getAttribute('href')).toBe('/curiola/things/volcano/');
    expect(volcano.classList.contains('found')).toBe(true);
    expect(volcano.textContent).toBe('★ 🌋 Volcano');
    expect(tag('rock').classList.contains('found')).toBe(false);
    expect(tag('rock').textContent).toBe('🪨 Rock');
  });
```

Create `tests/unit/rotate-control.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { createRotateControl } from '../../src/ui/rotate-control.js';

describe('createRotateControl', () => {
  it('starts hidden and turns left or right', () => {
    const container = document.createElement('div');
    const onTurn = vi.fn();
    const control = createRotateControl(container, { onTurn });
    expect(control.element.hidden).toBe(true);
    control.show(true);
    expect(control.element.hidden).toBe(false);
    container.querySelector('[aria-label="Turn the island left"]').click();
    container.querySelector('[aria-label="Turn the island right"]').click();
    expect(onTurn.mock.calls).toEqual([[-90], [90]]);
  });

  it('points the compass needle', () => {
    const control = createRotateControl(document.createElement('div'), { onTurn: () => {} });
    control.setHeading(89.6);
    expect(control.element.querySelector('.compass i').style.transform).toBe('rotate(90deg)');
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/labels.test.js tests/unit/rotate-control.test.js`
Expected: FAIL — `thing` labels are plain spans; no rotate control.

- [ ] **Step 3: Thing labels**

In `src/ui/labels.js` `makeTag`, change the first branch to cover things:

```js
  if (item.kind === 'open' || item.kind === 'thing') {
    el = document.createElement('a');
    el.href = item.href;
  } else if (item.kind === 'soon') {
```

and right after `el.textContent = item.text;` add:

```js
  if (item.found) {
    el.classList.add('found');
    el.textContent = `★ ${item.text}`;
  }
```

Update the JSDoc of `createLabels` to say kinds are `open | thing | soon | fog` and that items may carry `found`.

- [ ] **Step 4: The rotate control**

Create `src/ui/rotate-control.js`:

```js
/** ⟲ compass ⟳ — turns the island 90° at a time (spec §7). Hidden until a scene can turn. */
export function createRotateControl(container, { onTurn }) {
  const box = document.createElement('div');
  box.className = 'rot';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="rot-btn" data-turn="-90" aria-label="Turn the island left">⟲</button>
<span class="compass" aria-hidden="true"><i></i><b>N</b></span>
<button type="button" class="rot-btn" data-turn="90" aria-label="Turn the island right">⟳</button>`;
  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-turn]');
    if (button) onTurn(Number(button.dataset.turn));
  });
  container.append(box);
  const needle = box.querySelector('.compass i');

  return {
    element: box,
    show(on) {
      box.hidden = !on;
    },
    setHeading(degrees) {
      needle.style.transform = `rotate(${Math.round(degrees)}deg)`;
    },
  };
}
```

- [ ] **Step 5: The island layout**

In `src/styles/base.css`, replace everything from the comment `/* Earth: the globe fills the screen and the panel floats on it */` down to and including the rule after `/* with WebGL the globe labels are the links; the panel is just a small title card */` with:

```css
/* Earth and section pages: the 3D world fills the screen and the panel floats on it */
.webgl body:is([data-level="earth"], [data-level="section"]) {
  display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr);
  height: 100vh; height: 100dvh; overflow: hidden; color: var(--ink);
}
.webgl body[data-level="earth"] {
  background:
    radial-gradient(circle at 18% 28%, rgba(186, 150, 255, 0.22), transparent 38%),
    radial-gradient(circle at 85% 75%, rgba(110, 205, 230, 0.16), transparent 42%),
    linear-gradient(var(--space-top), var(--space-bottom));
}
.webgl body[data-level="section"] { background: linear-gradient(var(--sky-top), var(--sky-bottom)); }
.webgl body:is([data-level="earth"], [data-level="section"]) .bar { background: transparent; position: relative; z-index: 3; }
.webgl body[data-level="earth"] .bar { border-color: rgba(255, 253, 248, 0.12); color: var(--cream); }
.webgl body[data-level="section"] .bar { border-color: rgba(43, 58, 85, 0.08); }
.webgl body[data-level="earth"] .crumbs, .webgl body[data-level="earth"] .crumbs [aria-current] { color: var(--cream); }
.webgl body:is([data-level="earth"], [data-level="section"]) .world { grid-row: 2; grid-column: 1; height: auto; min-height: 0; background: transparent; }
.webgl body:is([data-level="earth"], [data-level="section"]) #panel {
  grid-row: 2; grid-column: 1; align-self: end; justify-self: start; position: relative; z-index: 2;
  width: min(360px, calc(100% - 48px)); max-height: calc(100% - 48px); overflow: auto;
  margin: 0 0 24px 24px; padding: 18px 20px; background: var(--cream);
  border-radius: var(--radius-lg); box-shadow: 0 10px 30px rgba(20, 24, 52, 0.25);
}
.webgl body:is([data-level="earth"], [data-level="section"]) #panel h1 { font-size: 30px; letter-spacing: -0.5px; }
.webgl body:is([data-level="earth"], [data-level="section"]) #panel .lead { font-size: 17px; margin: 6px 0 4px; }
body:is([data-level="earth"], [data-level="section"]) #stage canvas { touch-action: none; cursor: grab; }
@media (max-width: 899px) {
  .webgl body:is([data-level="earth"], [data-level="section"]) #panel { justify-self: stretch; width: auto; max-height: 40%; margin: 0; border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
}

/* with WebGL the labels are the links; the panel is just a small title card */
.webgl body[data-level="earth"] #panel :is(.places-title, .places),
.webgl body[data-level="section"] #panel .things { display: none; }
```

After the `.tag.fog` rule add:

```css
.tag.thing { --tag-bg: var(--cream); color: var(--ink); font-size: 15px; }
.tag.found { --tag-bg: var(--sun-bg); }
```

and append at the end of the file:

```css
/* island turn control: ⟲ compass ⟳ */
.rot {
  position: absolute; right: 16px; bottom: 16px; z-index: 2; pointer-events: auto;
  display: flex; align-items: center; gap: 8px; padding: 8px;
  background: var(--cream); border-radius: 999px; box-shadow: 0 8px 24px rgba(43, 58, 85, 0.16);
}
.rot-btn { width: 44px; height: 44px; border: 0; border-radius: 50%; background: #f1ede4; color: var(--ink); font: inherit; font-size: 22px; font-weight: 900; cursor: pointer; }
.compass { position: relative; width: 44px; height: 44px; border-radius: 50%; border: 3px solid #e6dfd2; display: grid; place-items: center; }
.compass i { position: absolute; top: 3px; left: 50%; margin-left: -6px; border: 6px solid transparent; border-top: 0; border-bottom: 14px solid var(--coral-strong); transform-origin: 50% 16px; }
.compass b { font-size: 11px; font-weight: 800; color: var(--ink2); margin-top: 14px; }
@media (max-width: 899px) {
  .rot { right: 12px; bottom: auto; top: 60px; }
  .rot .compass { display: none; }
}
```

- [ ] **Step 6: Click island labels in the browser tests**

The Nature page's thing list is hidden with WebGL now, so `tests/e2e/smoke.spec.js` must click the island label instead. In the test `'links travel inside the app and Back returns'`, replace

```js
  await page.locator('#panel').getByRole('link', { name: /Volcano/ }).click();
```

with

```js
  await page.locator('.tags a.tag', { hasText: 'Volcano' }).click();
```

and make the same change in the reduced-motion test `'navigation still works'`.

- [ ] **Step 7: Run unit and browser tests**

Run: `npm test && npm run test:e2e`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/ui/labels.js src/ui/rotate-control.js src/styles/base.css tests/unit/labels.test.js tests/unit/rotate-control.test.js tests/e2e/smoke.spec.js
git commit -m "$(cat <<'EOF'
Add thing labels, the island turn control and the island layout

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 10: Travel trips, island greeting and wiring

The director learns the **travel** trip (section → thing: play Ola's journey, then fade to the page). Ola greets on the island. `main.js` passes the last thing and discovered things to the island, shows the turn control, records visits, and has Ola say "Wheee! To the …!" while travelling. The Earth dive now ends at the island's camera angle.

**Files:**
- Modify: `src/app/director.js`, `src/app/greeting.js`, `src/main.js`, `src/transitions/dive.js`
- Test: `tests/unit/director.test.js`, `tests/unit/greeting.test.js`, `tests/unit/dive.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/director.test.js` add:

```js
  it('travels on the island before opening a thing', async () => {
    const swap = vi.fn();
    const d = make();
    await d.show(NATURE);
    built[0].travelTo = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
    await d.travel(NATURE, VOLCANO, swap);
    expect(built[0].travelTo).toHaveBeenCalledWith('volcano');
    expect(swap).toHaveBeenCalledOnce();
    expect(root().dataset.lastTrip).toBe('travel');
    expect(root().dataset.scene).toBe('thing');
  });
```

and in the `tripKind` test add:

```js
    expect(tripKind(NATURE, VOLCANO, { reduce: false, canTravel: true })).toBe('travel');
    expect(tripKind(NATURE, VOLCANO, { reduce: true, canTravel: true })).toBe('fade');
```

(Only this test gives the fake island view a `travelTo`, so the older tests that go from Nature to Volcano still fade.)

Add to `tests/unit/greeting.test.js` (and import `islandGreeting`, `travelText`, `ISLAND_GREETINGS`):

```js
describe('islandGreeting', () => {
  const nature = { id: 'nature', things: ['volcano', 'mountain'] };

  it('asks you to tap something and points at the first thing on the first landing', () => {
    const progress = createProgress({ storage: null });
    expect(islandGreeting(progress, nature)).toEqual({ text: ISLAND_GREETINGS.first, glow: 'volcano' });
    expect(islandGreeting(progress, nature)).toEqual({ text: ISLAND_GREETINGS.back, glow: null });
  });

  it('uses Ola’s words', () => {
    expect(ISLAND_GREETINGS.first).toBe('Tap anything you want to explore.');
    expect(ISLAND_GREETINGS.back).toBe('Where to next?');
    expect(travelText({ name: 'Crystal' })).toBe('Wheee! To the Crystal!');
  });
});
```

In `tests/unit/dive.test.js`, change the look-down expectation to the island's angle:

```js
    expect(THREE.MathUtils.radToDeg(Math.asin(view.z / view.length()))).toBeCloseTo(35.26, 0);
```

(and rename that test to `'ends on the flat land, looking down at the island’s angle'`).

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/director.test.js tests/unit/greeting.test.js tests/unit/dive.test.js`
Expected: FAIL.

- [ ] **Step 3: The travel trip**

In `src/app/director.js`, replace `tripKind` with:

```js
/** Which trip a page change gets. */
export function tripKind(from, to, { reduce, canDive = false, canTravel = false }) {
  if (reduce) return 'fade';
  if (from.level === 'earth' && to.level === 'section' && canDive) return 'dive';
  if (from.level === 'section' && to.level === 'earth') return 'rise';
  if (from.level === 'section' && to.level === 'thing' && canTravel) return 'travel';
  return 'fade';
}
```

add next to `dive`/`rise`/`fade`:

```js
  async function travelOnIsland(to, swap, stale) {
    await play(current.view.travelTo(to.slug), 'travel');
    if (stale()) return;
    await fade(to, swap, stale);
  }
```

and in `travel()` replace the `kind` line and the branch with:

```js
      const kind = tripKind(from, to, {
        reduce: reduceMotion(),
        canDive: Boolean(current.view?.dive),
        canTravel: Boolean(current.view?.travelTo),
      });
      if (kind === 'dive') await dive(to, swap, stale);
      else if (kind === 'rise') await rise(from, to, swap, stale);
      else if (kind === 'travel') await travelOnIsland(to, swap, stale);
      else await fade(to, swap, stale);
```

- [ ] **Step 4: The island greeting**

Append to `src/app/greeting.js`:

```js
export const ISLAND_GREETINGS = Object.freeze({
  first: 'Tap anything you want to explore.',
  back: 'Where to next?',
});

/** Landing on a section's island: the first time points at its first thing (spec §11). */
export function islandGreeting(progress, section) {
  if (!progress.firstTime(`greet:${section.id}`)) return { text: ISLAND_GREETINGS.back, glow: null };
  return { text: ISLAND_GREETINGS.first, glow: section.things[0] ?? null };
}

/** What Ola says while she travels to a thing. */
export const travelText = (thing) => `Wheee! To the ${thing.name}!`;
```

- [ ] **Step 5: End the dive at the island's angle**

In `src/transitions/dive.js`, change:

```js
const END_ELEVATION = degToRad(40);       // final look-down angle, like the island view
```

to:

```js
const END_ELEVATION = degToRad(35.26);    // the island's isometric camera looks down at this angle
```

- [ ] **Step 6: Wire it up in `main.js`**

In `src/main.js`:

1. Change the imports:

```js
import { SECTIONS, THINGS } from './content/client.js';
import { earthGreeting, islandGreeting, soonText, travelText } from './app/greeting.js';
import { createRotateControl } from './ui/rotate-control.js';
```

2. After `const labels = createLabels(…);` add:

```js
  const rotate = createRotateControl(overlay, { onTurn: (degrees) => director?.view?.rotateBy?.(degrees) });
```

3. Replace the `pick` function with:

```js
  // Tapping something in 3D: a thing opens its page; open places start the dive; soon places explain.
  const pick = (id) => {
    if (THINGS[id]) {
      router.navigate(`${base}things/${id}/`);
      return;
    }
    const section = SECTIONS[id];
    if (!section) return;
    if (section.status === 'open') router.navigate(`${base}${id}/`);
    else bubble.say(soonText(section));
  };
```

4. In `createDirector({ … })`, replace `sceneOptions` and `onScene` with:

```js
      sceneOptions: (route) => ({
        base,
        onPick: pick,
        reduceMotion,
        at: route.level === 'section' ? progress.lastThingIn(route.section) : null,
        found: progress.get().things,
      }),
      onScene: (route, view) => {
        labels.set(view?.labelItems ?? []);
        bubble.place(null);
        altitude.set(altitudeFor(route.level));
        rotate.show(Boolean(view?.rotateBy));
      },
```

5. In `stage.onFrame(…)`, after the altitude line add:

```js
      if (view.heading !== undefined) rotate.setHeading(view.heading);
```

6. Replace `arrive` with:

```js
  async function arrive(route, { firstLoad = false } = {}) {
    sayIt.reveal();
    if (route.level === 'thing') progress.visit(route.slug, route.section);
    if (route.level === 'section') {
      progress.stamp(route.section);
      progress.setLast(route.section);
      const hello = islandGreeting(progress, SECTIONS[route.section]);
      if (hello.glow) labels.glow(hello.glow);
      bubble.say(hello.text);
      return;
    }
    if (route.level !== 'earth') {
      bubble.hide();
      return;
    }
    const hello = earthGreeting(progress, sections);
    if (hello.intro && firstLoad) await director?.intro();
    if (hello.glow) labels.glow(hello.glow);
    bubble.say(hello.text);
  }
```

7. Replace the router `transition` with:

```js
    transition: (swap, trip) => {
      bubble.hide();
      const thing = trip.to.level === 'thing' ? THINGS[trip.to.slug] : null;
      if (director && thing && trip.from.level === 'section' && !reduceMotion()) bubble.say(travelText(thing), { seconds: 3 });
      return director ? director.travel(trip.from, trip.to, swap) : fadeSwap(document, swap);
    },
```

- [ ] **Step 7: Run unit and browser tests**

Run: `npm test && npm run test:e2e`
Expected: PASS. (Island → Volcano now plays the travel trip, about 2–3 s, before the page fades in.)

- [ ] **Step 8: Commit**

```bash
git add src/app/director.js src/app/greeting.js src/main.js src/transitions/dive.js tests/unit/director.test.js tests/unit/greeting.test.js tests/unit/dive.test.js
git commit -m "$(cat <<'EOF'
Play island travel before thing pages; greet on the island

- Director: section → thing is a travel trip, then the fade
- Ola greets on the first landing and says where to next later
- The island remembers discovered things and the last thing visited
- The Earth dive ends at the island's camera angle

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 11: Browser tests, budget and review

**Files:**
- Create: `tests/e2e/island.spec.js`
- Modify: `README.md`

- [ ] **Step 1: Write the browser tests**

Create `tests/e2e/island.spec.js`:

```js
import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const thingTag = (page, name) => page.locator('.tags a.tag', { hasText: name });
const SLUGS = ['volcano', 'mountain', 'rainbow', 'tree', 'mushroom', 'crystal', 'rock', 'river', 'cloud', 'ocean'];
// Skip the greetings so labels and the bubble are predictable.
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
}));

test('the island shows all ten things and turns', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(page.locator('.tags a.tag')).toHaveCount(10);
  await page.getByRole('button', { name: 'Turn the island right' }).click();
  await expect(page.locator('.compass i')).toHaveAttribute('style', /rotate\(90deg\)/);
});

test('tapping a thing travels there, then opens its page; it is starred afterwards', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await thingTag(page, 'Volcano').click();
  await expect(html(page)).toHaveAttribute('data-trip', 'travel');
  await expect(page.locator('.bubble')).toHaveText('Wheee! To the Volcano!');
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');

  await page.goBack();
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(thingTag(page, 'Volcano')).toHaveClass(/found/);
  await expect(thingTag(page, 'Volcano')).toHaveText('★ 🌋 Volcano');
});

test('Ola greets on the first landing and asks where to next later', async ({ page }) => {
  await page.goto('nature/');
  await expect(page.locator('.bubble')).toHaveText('Tap anything you want to explore.');
  await expect(thingTag(page, 'Volcano')).toHaveClass(/glow/);
  await page.reload();
  await expect(page.locator('.bubble')).toHaveText('Where to next?');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('island to thing is a short fade', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('nature/');
    await thingTag(page, 'Crystal').click();
    await expect(html(page)).toHaveAttribute('data-last-trip', 'fade');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Crystal');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every Nature thing has a page with its facts', async ({ page }) => {
    for (const slug of SLUGS) {
      const response = await page.goto(`things/${slug}/`);
      expect(response.status(), slug).toBe(200);
      await expect(page.getByText('Did you know?')).toBeVisible();
    }
  });

  test('the Nature page lists every thing', async ({ page }) => {
    await page.goto('nature/');
    await expect(page.locator('#panel .things a')).toHaveCount(10);
  });
});
```

- [ ] **Step 2: Run the browser tests**

Run: `npm run test:e2e`
Expected: PASS (all smoke, Earth and island tests).

- [ ] **Step 3: Check the budget**

Run: `npm run check:budget`
Expected: under 300 KB gzipped.

- [ ] **Step 4: Update the README**

In `README.md`, after the paragraph about section places, add:

```markdown
Open sections also have an `island`: `river` is a list of `[x, z]` points from the mouth to the spring, and `docks` are either `{ "coast": <angle in degrees> }` (0 = east, 90 = south toward the viewer) or `{ "river": <0..1 along the river> }`, with exactly one `"home": true`. A thing's `island` is `{ x, z }` on that island (the tile runs from −6.8 to 6.8), plus optional `dock` (sail to this dock), `stand` (`{ x, z }` where Ola stands, for things in the sea or the air) and `turn` (model rotation in degrees).
```

- [ ] **Step 5: Screenshots for Murphy**

With `npm run preview` running, capture (Playwright, software WebGL flags as in `playwright.config.js`; "returning" = the localStorage value used in `island.spec.js`):
1. `/tmp/curiola-shots/part3a-1-island.png` — Nature island, desktop 1280 × 800, returning visitor
2. `/tmp/curiola-shots/part3a-2-phone.png` — the island at 390 × 844
3. `/tmp/curiola-shots/part3a-3-sailing.png` — about 0.8 s after clicking Volcano (the boat on the river)
4. `/tmp/curiola-shots/part3a-4-flying.png` — about 2.2 s after clicking Volcano (Ola in the air)
5. `/tmp/curiola-shots/part3a-5-back.png` — back on the island after the Volcano page (Ola beside the volcano, ★ Volcano)
6. `/tmp/curiola-shots/part3a-6-turned.png` — after one ⟳ turn
7. `/tmp/curiola-shots/part3a-7-thing.png` — the Rainbow page (new content)

Look at each: labels readable and not overlapping, the boat on water (never on land), Ola never inside a model, nothing cut off on the phone.

- [ ] **Step 6: Commit**

```bash
git add tests/e2e/island.spec.js README.md
git commit -m "$(cat <<'EOF'
Add island browser tests and document island data in the README

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

- [ ] **Step 7: Report**

Do not push or merge without asking. Report to Murphy: test results, budget, screenshots, the spec refinements at the top of this plan, and ask him to read the nine new things' text. Ask whether to push `task/nature-island` and open a PR to `main` (merging deploys the site).
