# Part 5a: The Animals Island Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open the Animals section: an island of 14 blended habitats with 47 animals, emoji pins, a glide into each habitat, hidden and night animals, a Field guide, quests and golden feathers (spec `docs/superpowers/specs/2027-01-01-animals-section-design.md`, Part 5a).

**Architecture:** A section's island now has a `kind`. Nature stays `river` (unchanged code). Animals is `habitats`, built by a new scene `src/scenes/habitats.js` that shares the tile, sky, weather, night, feathers, labels and Ola with Nature, and adds: pure land rules (`src/habitats/land.js`: weights, land shapes, heights), one smooth vertex-coloured ground mesh, merged props, layout rules, and the animals (`src/animals/`: body plans → one painted geometry each, all drawn in one `BatchedMesh` with per-animal poses). A habitat is a new page level (`/animals/<habitat>/`); moving between the whole island and a habitat is a new director trip, the **glide**, on the same scene. Animal island data lives in `content/animals/<slug>.json`; Part 5b adds their pages.

**Tech Stack:** Three.js 0.188 (vanilla, `BatchedMesh`), Vite 8, Vitest (+ jsdom where noted), Playwright.

**Working code:** every step's code below was built and checked before this plan was written: 1,015 unit tests and 69 browser tests passed, the island is 13–19 draw calls in every sky, and first-load JS is 243.6 KB gzipped (limit 300). Copy it as written; if a step's test fails, fix the code, not the test, unless the test is wrong.

---

## Scope

| Plan | What |
|---|---|
| **5a (this plan)** | The Animals island: habitats, ground, props, pins, glide, all 47 animal models, hidden and night/rain animals, Field guide, quests and island feathers, habitat pages; Earth opens Animals |
| 5b | Animal pages (`/things/<slug>/`): template, Look inside by group, quiz, Feed it and Hide it toys, facts for all 47 |
| 5c | Make it move and Grow up toys, fallback pictures, habitats in search |

## What changes for a child

| Where | Now | After 5a |
|---|---|---|
| Earth | Animals is under the clouds ("soon") | Animals is open: tap it and Ola dives in |
| Animals island | — | 14 habitats laid out like a tiny Earth, melting into each other: icy plateaus, a snowy peak, a pond, dunes, wet mangrove, two seas. Each has an emoji pin; hovering shows its name |
| A habitat | — | Tap a pin or its ground: the camera glides in and Ola flies there. Animals get name tags; tapping one tells its fact. A bobbing 👀 hides an animal: tap it and Ola says how it hides |
| Night, rain | — | The Wolf, Owl, Jaguar and Fennec fox come out at night; the Frog in the rain. Ola names who came out |
| 📖 Field guide | — | Counts animals met (n/47); its panel shows them per habitat, with clues for the rest |
| Quests, feathers | Nature only | Four Animals quests (find 3 hidden animals, meet 2 night animals, visit the Pond in the rain, meet 3 cold-climate animals) and three feathers (the summit in snow, the acacias at sunset, the cacti at night) |

## Design choices (and where this plan refines the spec)

- **Island data for animals lives in `content/animals/<slug>.json`** (name, emoji, group, eats, a one-line fact, body plan, `hidden`, `when`, `moves`). Part 5b adds the page text as `content/things/<slug>.json` with the same slug. The spec put everything in the thing file; splitting keeps the island small (it only needs these few fields) and lets 5a ship without pages. Each habitat lists its animals in the section file; an animal belongs to exactly one habitat.
- **All island animals are one `BatchedMesh`** (one draw call), each with its own matrix every frame: breathing and looking around, hops, fliers circling, swimmers looping at the surface. This replaces the spec's "merged per habitat + vertex-shader motion": simpler, and it picks the tapped animal through `batchId`.
- **Animals are built from 13 body plans** (quad, bird, primate, hopper, seal, whale, fish, seahorse, reptile, turtle, frog, hedgehog, insect), each with parameters, faces with highlighted eyes, softened colours, then painted into one geometry.
- **The Animals island is a little smaller than Nature's** (`COAST_R` 5.25 against 5.85) so the two sea habitats have water around them, and the whole-island camera comes 10% closer on wide screens.
- **The ground is one smooth heightfield.** Each land habitat has a weight that is 1 deep inside it and fades over about a unit past its border (with a wobble). Colour and height blend by weight; each habitat's land shape is a named relief (`plateau`, `hills`, `gentle`, `rounded`, `peak`, `bowl`, `bumps`, `plain`, `wet`, `dunes`). The pond bowl and the wet mangrove dip below the sea top, so the sea slab shows through as water. Snow whitens the vertex-coloured ground and props through a small shader patch (`paintSnow`).
- **The glide stays on one scene.** Whole island ↔ habitat and habitat ↔ habitat swap the page text and the URL, keep the 3D scene, and play a 1.2 s camera glide with Ola flying. With reduced motion it is a fade (which rebuilds the scene at the habitat).
- **Meeting an animal** (tapping its tag or finding it) is saved in `progress.met` and counts for quests. Quests on a habitats island may list habitats (visited) and animals (met).
- **Part 5a has no animal pages yet**, so tapping an animal shows its fact in Ola's bubble.

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/content/schemas/animal.schema.json` | new | An animal's island data |
| `src/content/schemas/section.schema.json` | edit | Island `kind`; `habitats` and `home` for habitats islands |
| `src/content/load.js` | edit | Loads `content/animals/`, checks habitats and animals |
| `src/content/client.js` | edit | `ANIMALS` for the browser |
| `content/animals/*.json`, `content/sections/animals.json` | new / edit | 47 animals, 14 habitats, quests, feathers |
| `src/island/looks.js` | edit | `paintSnow` for vertex-coloured materials |
| `src/island/diorama.js` | edit | `buildTile()` shared by both islands |
| `src/island/weather.js` | edit | Rain without a river; puddles follow the ground |
| `src/habitats/land.js` | new | Habitat centres, weights, land shapes, heights |
| `src/habitats/ground.js` | new | The ground mesh |
| `src/habitats/layout.js` | new | Animal spots, Ola's spot |
| `src/habitats/props.js` | new | Habitat props, merged |
| `src/animals/plans.js` | new | 13 body plans → one painted geometry |
| `src/animals/motion.js` | new | Idle poses: stand, hop, fly, swim |
| `src/animals/herd.js` | new | The `BatchedMesh` herd: poses, when, hidden, picking |
| `src/scenes/habitats.js` | new | The Animals island scene |
| `src/pages/routes.js`, `render.js`, `views/section.js`, `views/habitat.js` | edit / new | Habitat pages |
| `src/ui/labels.js` | edit | `pin`, `animal` and `peek` labels |
| `src/scenes/index.js`, `src/app/director.js`, `src/ui/altitude-bar.js`, `src/app/search.js` | edit | The habitat level and the glide |
| `src/state/progress.js`, `src/app/greeting.js`, `src/app/animals.js`, `src/ui/field-guide.js`, `src/ui/passport.js` | edit / new | Met animals, Ola's lines, Field guide |
| `src/main.js` | edit | Wiring |
| `src/styles/base.css` | edit | Habitat pages, pins, 👀 tags, Field guide |

Run unit tests with `npx vitest run <files>`; browser tests need a build first: `npm run build && npx playwright test <files>`.

---
## Task 1: Content: animals and the habitats island

**Files:**
- Create: `src/content/schemas/animal.schema.json`, `content/animals/*.json` (47, generated)
- Modify: `src/content/schemas/section.schema.json`, `src/content/load.js`, `src/content/client.js`, `content/sections/animals.json` (generated)
- Test: `tests/unit/content.test.js`

- [ ] **Step 1: Write the failing tests.** Append to `tests/unit/content.test.js`:

```js
describe('habitats islands', () => {
  const zoo = (habitats, extra = {}) => ({
    ...nature(), id: 'zoo', order: 9, things: [],
    island: { kind: 'habitats', home: { habitat: habitats[0].id }, habitats },
    quests: [], feathers: [], ...extra,
  });
  const pond = (animals = ['duck']) => ({ id: 'pond', name: 'Pond', emoji: '🪷', at: [0, 0], about: 'Still water.', ground: '#82c06c', relief: 'bowl', animals });
  const duck = (slug = 'duck') => ({ slug, name: 'Duck', emoji: '🦆', group: 'bird', eats: 'plants', line: 'Quack.', body: { plan: 'bird', color: '#c9a878', size: 0.8 } });
  function writeZoo(section, animals = [duck()]) {
    write({ sections: [nature(), section] });
    mkdirSync(join(dir, 'animals'));
    for (const a of animals) writeJson(`animals/${a.slug}.json`, a);
  }

  it('loads a habitats island and its animals', () => {
    writeZoo(zoo([pond()]));
    const content = loadContent(dir);
    expect(content.animals.duck.name).toBe('Duck');
    expect(content.sections.zoo.island.habitats[0].id).toBe('pond');
  });

  it('loads the real Animals island: 14 habitats, every animal in one', () => {
    const { sections, animals } = loadContent(REAL);
    expect(sections.animals.island.habitats).toHaveLength(14);
    expect(sections.animals.island.habitats.flatMap((h) => h.animals).sort()).toEqual(Object.keys(animals).sort());
  });

  it('refuses unknown, doubled and homeless animals', () => {
    writeZoo(zoo([pond(['duck', 'swan'])]));
    expect(() => loadContent(dir)).toThrow('habitat "pond" lists unknown animal "swan"');
    rmSync(join(dir, 'animals'), { recursive: true });
    writeZoo(zoo([pond(), { ...pond(), id: 'lake' }]));
    expect(() => loadContent(dir)).toThrow('animal "duck" is in "pond" and "lake"');
    rmSync(join(dir, 'animals'), { recursive: true });
    writeZoo(zoo([pond()]), [duck(), duck('goose')]);
    expect(() => loadContent(dir)).toThrow('animals/goose.json: no habitat lists this animal');
  });

  it('needs its home habitat on the island, and land habitats need ground and a shape', () => {
    writeZoo({ ...zoo([pond()]), island: { kind: 'habitats', home: { habitat: 'reef' }, habitats: [pond()] } });
    expect(() => loadContent(dir)).toThrow('home habitat "reef" is not on the island');
    rmSync(join(dir, 'animals'), { recursive: true });
    const { relief, ...flat } = pond();
    writeZoo(zoo([flat]));
    expect(() => loadContent(dir)).toThrow(/relief/);
  });

  it('lets quests count habitats and animals', () => {
    writeZoo(zoo([pond()], { quests: [{ id: 'visit', text: 'Visit the pond and meet the duck.', things: ['pond', 'duck'] }] }));
    expect(() => loadContent(dir)).not.toThrow();
  });
});
```

The real-content test needs the Animals data; it fails until Step 5.

- [ ] **Step 2: Run them to see them fail**

```bash
npx vitest run tests/unit/content.test.js
```
Expected: the new `habitats islands` tests FAIL (unknown island properties, no `animals` in the result).

- [ ] **Step 3: Add the animal schema.** Create `src/content/schemas/animal.schema.json`:

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["slug", "name", "emoji", "group", "eats", "line", "body"],
  "definitions": {
    "text": { "type": "string", "minLength": 1 },
    "color": { "type": "string", "pattern": "^#[0-9a-f]{6}$" }
  },
  "properties": {
    "slug": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" },
    "name": { "$ref": "#/definitions/text" },
    "emoji": { "$ref": "#/definitions/text" },
    "group": { "enum": ["mammal", "bird", "fish", "reptile", "amphibian", "insect"] },
    "eats": { "enum": ["meat", "plants", "both", "fish", "insects", "krill"] },
    "line": { "type": "string", "minLength": 1, "maxLength": 120 },
    "body": {
      "type": "object",
      "required": ["plan", "color", "size"],
      "properties": {
        "plan": { "enum": ["quad", "bird", "primate", "hopper", "seal", "whale", "fish", "seahorse", "reptile", "turtle", "frog", "hedgehog", "insect"] },
        "color": { "$ref": "#/definitions/color" },
        "size": { "type": "number", "minimum": 0.3, "maximum": 2 }
      }
    },
    "moves": { "enum": ["stand", "hop", "fly", "swim"] },
    "hidden": {
      "type": "object",
      "additionalProperties": false,
      "required": ["hint"],
      "properties": { "hint": { "type": "string", "minLength": 1, "maxLength": 100 } }
    },
    "when": {
      "type": "object",
      "additionalProperties": false,
      "minProperties": 1,
      "properties": {
        "weather": { "enum": ["sun", "rain", "snow"] },
        "time": { "enum": ["morning", "day", "sunset", "night"] }
      }
    }
  }
}
```

- [ ] **Step 4: Teach the section schema and the loader about habitats islands.**

Apply to `src/content/schemas/section.schema.json` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/schemas/section.schema.json b/src/content/schemas/section.schema.json
index 27ba486..94fbc2c 100644
--- a/src/content/schemas/section.schema.json
+++ b/src/content/schemas/section.schema.json
@@ -11,6 +11,26 @@
         "time": { "enum": ["morning", "day", "sunset", "night"] }
       }
     },
+    "habitat": {
+      "type": "object",
+      "additionalProperties": false,
+      "required": ["id", "name", "emoji", "at", "about", "animals"],
+      "properties": {
+        "id": { "$ref": "#/definitions/slug" },
+        "name": { "type": "string", "minLength": 1 },
+        "emoji": { "type": "string", "minLength": 1 },
+        "at": { "type": "array", "minItems": 2, "maxItems": 2, "items": { "type": "number", "minimum": -6, "maximum": 6 } },
+        "about": { "type": "string", "minLength": 1, "maxLength": 100 },
+        "sea": { "type": "boolean" },
+        "ground": { "type": "string", "pattern": "^#[0-9a-f]{6}$" },
+        "relief": { "enum": ["plateau", "hills", "gentle", "rounded", "peak", "bowl", "bumps", "plain", "wet", "dunes"] },
+        "props": { "enum": ["ice", "snowpine", "rock", "oak", "bamboo", "reeds", "jungle", "acacia", "mangrove", "cactus", "gum", "coral", "floe"] },
+        "animals": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "$ref": "#/definitions/slug" } }
+      },
+      "if": { "required": ["sea"], "properties": { "sea": { "const": true } } },
+      "then": { "properties": { "ground": false, "relief": false } },
+      "else": { "required": ["ground", "relief"] }
+    },
     "spot": {
       "type": "object",
       "additionalProperties": false,
@@ -52,8 +72,19 @@
     "island": {
       "type": "object",
       "additionalProperties": false,
-      "required": ["river", "docks"],
       "properties": {
+        "kind": { "enum": ["river", "habitats"] },
+        "home": {
+          "type": "object",
+          "additionalProperties": false,
+          "required": ["habitat"],
+          "properties": { "habitat": { "$ref": "#/definitions/slug" } }
+        },
+        "habitats": {
+          "type": "array",
+          "minItems": 1,
+          "items": { "$ref": "#/definitions/habitat" }
+        },
         "river": {
           "type": "array",
           "minItems": 2,
@@ -89,7 +120,10 @@
             "lantern": { "$ref": "#/definitions/spot" }
           }
         }
-      }
+      },
+      "if": { "required": ["kind"], "properties": { "kind": { "const": "habitats" } } },
+      "then": { "required": ["habitats", "home"], "properties": { "river": false, "docks": false, "props": false } },
+      "else": { "required": ["river", "docks"], "properties": { "habitats": false, "home": false } }
     },
     "quests": {
       "type": "array",
```

Apply to `src/content/load.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/load.js b/src/content/load.js
index 7ec5e0e..93f22a2 100644
--- a/src/content/load.js
+++ b/src/content/load.js
@@ -10,6 +10,7 @@ const readSchema = (name) =>
 const ajv = new Ajv({ allErrors: true });
 const validateSection = ajv.compile(readSchema('section'));
 const validateThing = ajv.compile(readSchema('thing'));
+const validateAnimal = ajv.compile(readSchema('animal'));
 
 // Section ids that would collide with fixed routes (/things/..., /list/).
 const RESERVED_IDS = ['things', 'list'];
@@ -21,11 +22,11 @@ function describeError(e) {
   return text;
 }
 
-function readFolder(root, folder, validate, key, errors) {
+function readFolder(root, folder, validate, key, errors, { optional = false } = {}) {
   const out = {};
   const dir = join(root, folder);
   if (!existsSync(dir)) {
-    errors.push(`${folder}/: missing folder`);
+    if (!optional) errors.push(`${folder}/: missing folder`);
     return out;
   }
   for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
@@ -52,21 +53,36 @@ function readFolder(root, folder, validate, key, errors) {
 
 /**
  * Load and validate all content under `root`.
- * @returns {{ sections: Record<string, object>, things: Record<string, object> }}
+ * @returns {{ sections: Record<string, object>, things: Record<string, object>, animals: Record<string, object> }}
  * @throws {Error} listing every problem found.
  */
 export function loadContent(root) {
   const errors = [];
   const sections = readFolder(root, 'sections', validateSection, 'id', errors);
   const things = readFolder(root, 'things', validateThing, 'slug', errors);
+  const animals = readFolder(root, 'animals', validateAnimal, 'slug', errors, { optional: true });
+  const homeOf = new Map();   // animal slug → the habitat that lists it
 
   const bodies = new Map();
   for (const s of Object.values(sections)) {
     const file = `sections/${s.id}.json`;
     if (RESERVED_IDS.includes(s.id)) errors.push(`${file}: id "${s.id}" is reserved`);
-    if (s.status === 'open' && s.things.length === 0) errors.push(`${file}: open section "${s.id}" has no things`);
+    const habitats = s.island?.kind === 'habitats' ? s.island.habitats : [];
+    if (s.status === 'open' && s.things.length === 0 && habitats.length === 0) errors.push(`${file}: open section "${s.id}" has no things`);
     if (s.status === 'open' && !s.island) errors.push(`${file}: open section "${s.id}" needs an island`);
-    if (s.island) {
+    if (habitats.length) {
+      const ids = habitats.map((h) => h.id);
+      const again = ids.find((id, i) => ids.indexOf(id) !== i);
+      if (again) errors.push(`${file}: habitat "${again}" is listed twice`);
+      if (!ids.includes(s.island.home.habitat)) errors.push(`${file}: home habitat "${s.island.home.habitat}" is not on the island`);
+      for (const h of habitats) {
+        for (const slug of h.animals) {
+          if (!animals[slug]) errors.push(`${file}: habitat "${h.id}" lists unknown animal "${slug}"`);
+          else if (homeOf.has(slug)) errors.push(`${file}: animal "${slug}" is in "${homeOf.get(slug)}" and "${h.id}"`);
+          else homeOf.set(slug, h.id);
+        }
+      }
+    } else if (s.island) {
       const ids = s.island.docks.map((d) => d.id);
       const twice = ids.find((id, i) => ids.indexOf(id) !== i);
       if (twice) errors.push(`${file}: dock "${twice}" is listed twice`);
@@ -80,9 +96,11 @@ export function loadContent(root) {
     };
     twice(s.quests, 'quest');
     twice(s.feathers, 'feather');
+    // A quest counts things; on a habitats island also habitats (visited) and animals (met).
+    const countable = new Set([...s.things, ...habitats.flatMap((h) => [h.id, ...h.animals])]);
     for (const quest of s.quests ?? []) {
       for (const slug of quest.things) {
-        if (!s.things.includes(slug)) errors.push(`${file}: quest "${quest.id}" lists "${slug}", which is not in this section`);
+        if (!countable.has(slug)) errors.push(`${file}: quest "${quest.id}" lists "${slug}", which is not in this section`);
       }
       const need = quest.count ?? quest.things.length;
       if (need > quest.things.length) {
@@ -109,7 +127,7 @@ export function loadContent(root) {
     if (!s) errors.push(`${file}: unknown section "${t.section}"`);
     else if (s.status !== 'open') errors.push(`${file}: section "${s.id}" is not open yet`);
     else if (!s.things.includes(t.slug)) errors.push(`${file}: section "${s.id}" does not list this thing`);
-    if (s?.island && t.island.dock && !s.island.docks.some((d) => d.id === t.island.dock)) {
+    if (s?.island?.docks && t.island.dock && !s.island.docks.some((d) => d.id === t.island.dock)) {
       errors.push(`${file}: dock "${t.island.dock}" is not on the ${s.id} island`);
     }
     for (const n of t.next) {
@@ -118,6 +136,10 @@ export function loadContent(root) {
     }
   }
 
+  for (const slug of Object.keys(animals)) {
+    if (!homeOf.has(slug)) errors.push(`animals/${slug}.json: no habitat lists this animal`);
+  }
+
   if (errors.length) throw new Error(`Content is invalid:\n- ${errors.join('\n- ')}`);
-  return { sections, things };
+  return { sections, things, animals };
 }
```

Apply to `src/content/client.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/client.js b/src/content/client.js
index 25614ab..fe0f3ea 100644
--- a/src/content/client.js
+++ b/src/content/client.js
@@ -9,6 +9,11 @@ const sections = import.meta.glob('../../content/things/*.json', { eager: true,
 const islands = import.meta.glob('../../content/things/*.json', { eager: true, import: 'island' });
 const keywords = import.meta.glob('../../content/things/*.json', { eager: true, import: 'keywords' });
 
+const animalFiles = import.meta.glob('../../content/animals/*.json', { eager: true, import: 'default' });
+
+/** Every animal on a habitats island (island data only; small files), keyed by slug. */
+export const ANIMALS = Object.freeze(Object.fromEntries(Object.values(animalFiles).map((a) => [a.slug, a])));
+
 /** Every section, keyed by id. */
 export const SECTIONS = Object.freeze(Object.fromEntries(Object.values(sectionFiles).map((s) => [s.id, s])));
 
```

- [ ] **Step 5: Write the Animals content.** Create `tmp-make-animals.mjs` in the repo root with the script below, run it, then delete it. It writes the 47 animal files and replaces `content/sections/animals.json` (status stays `"soon"` until Task 12).

```js
// One-off (Part 5a, Task 1): writes content/animals/*.json and content/sections/animals.json. Run once, then delete.
import { writeFileSync, mkdirSync } from 'node:fs';

// [slug, name, emoji, habitat, group, eats, line, body, extras: { moves?, hidden (the hint)?, when? }]
const ANIMALS = [
  ['polar-bear', 'Polar bear', '🐻‍❄️', 'arctic', 'mammal', 'meat', 'Polar bears swim between sheets of sea ice.', { plan: 'quad', color: '#f3efe3', size: 1.15, len: 0.62, h: 0.34, leg: 0.16, head: 0.15, ear: 'round', tail: 'short', snout: 0.6 }],
  ['arctic-fox', 'Arctic fox', '🦊', 'arctic', 'mammal', 'meat', 'Its thick white coat keeps it warm in the snow.', { plan: 'quad', color: '#f6f5f1', size: 0.8, len: 0.42, h: 0.2, leg: 0.14, head: 0.11, tail: 'bushy', snout: 0.7 }, { hidden: 'Its white coat hides it in the snow.' }],
  ['walrus', 'Walrus', '🦭', 'arctic', 'mammal', 'fish', 'Walruses use their long tusks to pull themselves onto the ice.', { plan: 'seal', color: '#a9826a', size: 1.0, len: 0.66, h: 0.26, muzzle: '#c8a68c', tusks: true }],
  ['moose', 'Moose', '🫎', 'taiga', 'mammal', 'plants', 'A moose can wade into lakes to munch water plants.', { plan: 'quad', color: '#6f4f38', size: 1.2, len: 0.5, h: 0.28, leg: 0.32, head: 0.12, neck: 0.06, snout: 0.9, antlers: 'big', legs: '#8a6a52', tail: 'short' }],
  ['wolf', 'Wolf', '🐺', 'taiga', 'mammal', 'meat', 'Wolves live and hunt together in a family called a pack.', { plan: 'quad', color: '#9a9ca4', size: 1.0, len: 0.48, h: 0.24, leg: 0.2, head: 0.12, belly: '#d6d6da', tail: 'bushy', snout: 0.75 }, { when: { time: 'night' } }],
  ['lynx', 'Lynx', '🐈', 'taiga', 'mammal', 'meat', 'A lynx has big furry paws that work like snowshoes.', { plan: 'quad', color: '#c8a77d', size: 0.85, len: 0.46, h: 0.24, leg: 0.2, head: 0.12, ear: 'tall', earColor: '#8a6a4a', tail: 'short', tip: '#5a4636', snout: 0.35, spots: '#9a7a58' }, { hidden: 'Its spotty fur blends into the forest.' }],
  ['mountain-goat', 'Mountain goat', '🐐', 'mountains', 'mammal', 'plants', 'Mountain goats climb steep cliffs with grippy hooves.', { plan: 'quad', color: '#f2eee5', size: 0.9, len: 0.42, h: 0.26, leg: 0.2, head: 0.1, horns: '#4a4a4a', tail: 'short', snout: 0.7 }],
  ['snow-leopard', 'Snow leopard', '🐆', 'mountains', 'mammal', 'meat', 'Its long fluffy tail keeps its nose warm when it sleeps.', { plan: 'quad', color: '#dedcd4', size: 0.9, len: 0.5, h: 0.24, leg: 0.17, head: 0.12, ear: 'round', spots: '#8a8a88', tail: 'bushy', snout: 0.35 }, { hidden: 'Grey spots look just like rocks and snow.' }],
  ['golden-eagle', 'Golden eagle', '🦅', 'mountains', 'bird', 'meat', 'Eagles can spot a rabbit from far up in the sky.', { plan: 'bird', color: '#7a5a3e', size: 1.0, h: 0.3, w: 0.12, headColor: '#c99a5a', beak: '#f0c05a', beakLen: 0.08, spread: 0.5, tail: true }, { moves: 'fly' }],
  ['deer', 'Deer', '🦌', 'woodland', 'mammal', 'plants', 'Baby deer have white spots to hide among the leaves.', { plan: 'quad', color: '#b98050', size: 1.0, len: 0.46, h: 0.25, leg: 0.28, head: 0.1, neck: 0.1, belly: '#ecd6b8', antlers: 'small', tail: 'short', tip: '#f6eee0', snout: 0.6 }],
  ['red-fox', 'Red fox', '🦊', 'woodland', 'mammal', 'both', 'Foxes hear mice moving under the ground.', { plan: 'quad', color: '#e0833e', size: 0.85, len: 0.42, h: 0.2, leg: 0.14, head: 0.11, belly: '#f6eee0', muzzle: '#f6eee0', legs: '#4a3a32', tail: 'bushy', tip: '#f6eee0', snout: 0.75 }],
  ['hedgehog', 'Hedgehog', '🦔', 'woodland', 'mammal', 'insects', 'A hedgehog rolls into a prickly ball when it is scared.', { plan: 'hedgehog', color: '#a88a6c', size: 0.75, spikes: '#6e5640', face: '#e6d2b6' }, { hidden: 'It curls up under the leaves.' }],
  ['owl', 'Owl', '🦉', 'woodland', 'bird', 'meat', 'Owls fly without a sound on soft, fluffy feathers.', { plan: 'bird', color: '#a0805c', size: 0.85, h: 0.32, w: 0.13, belly: '#ecdcc0', face: '#f0e2c8', tufts: true, beak: '#e8b45a', beakLen: 0.05 }, { when: { time: 'night' } }],
  ['giant-panda', 'Giant panda', '🐼', 'bamboo', 'mammal', 'plants', 'Pandas spend most of the day eating bamboo.', { plan: 'quad', color: '#f5f3ee', size: 1.1, len: 0.52, h: 0.34, leg: 0.15, head: 0.16, ear: 'round', earColor: '#3a3d48', legs: '#3a3d48', patches: '#3a3d48', band: '#3a3d48', tail: 'short', snout: 0.35 }],
  ['red-panda', 'Red panda', '🦝', 'bamboo', 'mammal', 'plants', 'Red pandas wrap their stripy tails around them like a blanket.', { plan: 'quad', color: '#c8603a', size: 0.75, len: 0.4, h: 0.2, leg: 0.13, head: 0.11, muzzle: '#f4ece0', legs: '#3f3230', earColor: '#f4ece0', tail: 'ringed', tip: '#f0c8a0', snout: 0.4 }, { hidden: 'It naps high up in the trees.' }],
  ['duck', 'Duck', '🦆', 'pond', 'bird', 'plants', 'Ducks have oily feathers, so water rolls right off.', { plan: 'bird', color: '#c9a878', size: 0.8, h: 0.22, w: 0.14, headColor: '#5f9a5a', beak: '#f0b24a', beakLen: 0.07, beakR: 0.035, tail: true }],
  ['frog', 'Frog', '🐸', 'pond', 'amphibian', 'insects', 'Frogs catch flies with a long, sticky tongue.', { plan: 'frog', color: '#6cb84e', size: 0.8, belly: '#d8ecb0' }, { when: { weather: 'rain' } }],
  ['turtle', 'Turtle', '🐢', 'pond', 'reptile', 'both', 'A turtle carries its home on its back.', { plan: 'turtle', color: '#6a8a4c', size: 0.8, plates: '#56743e', skin: '#9bbf7a' }],
  ['dragonfly', 'Dragonfly', '🪰', 'pond', 'insect', 'insects', 'Dragonflies can fly forwards, backwards and sideways.', { plan: 'insect', color: '#3fb0c4', size: 1.0, wings: '#e4f2f6' }, { moves: 'fly' }],
  ['monkey', 'Monkey', '🐒', 'rainforest', 'mammal', 'both', 'Monkeys swing through the trees with their long arms.', { plan: 'primate', color: '#8a5a38', size: 0.95, face: '#e8caa2', tail: true, arms: 'long' }],
  ['toucan', 'Toucan', '🐦', 'rainforest', 'bird', 'plants', 'A toucan’s huge beak is light, like a sponge inside.', { plan: 'bird', color: '#2f333d', size: 0.85, h: 0.26, w: 0.11, belly: '#fff0b8', beak: '#f7a84a', beakLen: 0.2, beakR: 0.055, tipColor: '#3a3d48', tail: true }],
  ['sloth', 'Sloth', '🦥', 'rainforest', 'mammal', 'plants', 'Sloths hang upside down and move very, very slowly.', { plan: 'primate', color: '#a89478', size: 0.95, face: '#e8dcc4', mask: '#5a4a3a', arms: 'long', ear: 'none' }, { hidden: 'It moves so slowly that plants grow on its fur!' }],
  ['jaguar', 'Jaguar', '🐆', 'rainforest', 'mammal', 'meat', 'Unlike most cats, jaguars love to swim.', { plan: 'quad', color: '#e0a648', size: 1.0, len: 0.52, h: 0.25, leg: 0.17, head: 0.13, ear: 'round', spots: '#6a4a30', belly: '#f4e4c4', tail: 'thin', snout: 0.35 }, { when: { time: 'night' } }],
  ['butterfly', 'Butterfly', '🦋', 'rainforest', 'insect', 'plants', 'Butterflies taste flowers with their feet.', { plan: 'insect', kind: 'butterfly', color: '#3a3d48', size: 1.3, wings: '#4a8ee0', wings2: '#3a6cc0', dots: '#f4f0e0' }, { moves: 'fly' }],
  ['lion', 'Lion', '🦁', 'savanna', 'mammal', 'meat', 'Lions live in family groups called prides.', { plan: 'quad', color: '#daa85a', size: 1.15, len: 0.52, h: 0.26, leg: 0.18, head: 0.13, mane: '#a0603a', ear: 'round', tail: 'tuft', tip: '#7a4a2a', snout: 0.4 }],
  ['giraffe', 'Giraffe', '🦒', 'savanna', 'mammal', 'plants', 'A giraffe’s tongue is as long as your arm.', { plan: 'quad', color: '#eabb60', size: 1.2, len: 0.44, h: 0.28, leg: 0.5, head: 0.09, neck: 0.62, spots: '#a0603a', horns: '#a0603a', ear: 'point', tail: 'tuft', tip: '#5a3a2a', snout: 0.7 }],
  ['elephant', 'Elephant', '🐘', 'savanna', 'mammal', 'plants', 'Elephants use their trunks to drink, smell and hug.', { plan: 'quad', color: '#a2a2a8', size: 1.3, len: 0.66, h: 0.46, leg: 0.28, head: 0.19, trunk: true, tusks: true, ear: 'flap', tail: 'thin', snout: 0.2 }],
  ['zebra', 'Zebra', '🦓', 'savanna', 'mammal', 'plants', 'No two zebras have the same stripes.', { plan: 'quad', color: '#f4f4f2', size: 1.0, len: 0.48, h: 0.26, leg: 0.28, head: 0.1, neck: 0.1, stripes: '#3a3d48', mane: '#3a3d48', tail: 'tuft', tip: '#3a3d48', snout: 0.8 }],
  ['meerkat', 'Meerkat', '🐾', 'savanna', 'mammal', 'insects', 'Meerkats take turns standing guard for their family.', { plan: 'hopper', color: '#cfae7a', size: 0.65, h: 0.34, w: 0.07, belly: '#ecdcbc', mask: '#5a4a3a', ears: 0.4, feet: 0.06, tail: 0.2 }, { hidden: 'It pops out of its burrow to look around.' }],
  ['crocodile', 'Crocodile', '🐊', 'mangrove', 'reptile', 'meat', 'Crocodiles can hold their breath under water for an hour.', { plan: 'reptile', color: '#5f7f44', size: 1.0, len: 0.8, h: 0.1, w: 0.2, snout: 0.9, ridges: '#4a6634', belly: '#c8cf96' }, { hidden: 'Only its eyes peek out of the water.' }],
  ['mudskipper', 'Mudskipper', '🐟', 'mangrove', 'fish', 'insects', 'A mudskipper is a fish that walks on mud.', { plan: 'fish', color: '#8a8a6a', size: 0.9, len: 0.26, bulgy: true, walker: true, fins: '#6a7a9a' }],
  ['kingfisher', 'Kingfisher', '🐦', 'mangrove', 'bird', 'fish', 'Kingfishers dive head-first to catch fish.', { plan: 'bird', color: '#2f8fd0', size: 0.65, h: 0.24, w: 0.1, belly: '#f29a4a', beak: '#3a3d48', beakLen: 0.11, tail: true }],
  ['camel', 'Camel', '🐪', 'desert', 'mammal', 'plants', 'A camel can walk for days in the hot desert.', { plan: 'quad', color: '#d6aa6a', size: 1.2, len: 0.56, h: 0.28, leg: 0.42, head: 0.1, neck: 0.24, hump: true, ear: 'round', tail: 'tuft', snout: 0.8 }],
  ['fennec-fox', 'Fennec fox', '🦊', 'desert', 'mammal', 'insects', 'Its giant ears help it stay cool and hear bugs underground.', { plan: 'quad', color: '#f0d09a', size: 0.75, len: 0.36, h: 0.18, leg: 0.13, head: 0.1, ear: 'tall', earColor: '#f6e0bc', tail: 'bushy', tip: '#6a5040', snout: 0.6 }, { when: { time: 'night' } }],
  ['lizard', 'Lizard', '🦎', 'desert', 'reptile', 'insects', 'Lizards warm up by lying in the sun.', { plan: 'reptile', color: '#caa05c', size: 0.6, len: 0.5, h: 0.08, w: 0.14, snout: 0.2 }, { hidden: 'It is the colour of the sand.' }],
  ['kangaroo', 'Kangaroo', '🦘', 'outback', 'mammal', 'plants', 'A baby kangaroo rides in its mum’s pouch.', { plan: 'hopper', color: '#c48a58', size: 1.1, h: 0.55, w: 0.15, belly: '#e8cca4', ears: 1.3, feet: 0.2, tail: 0.45 }, { moves: 'hop' }],
  ['koala', 'Koala', '🐨', 'outback', 'mammal', 'plants', 'Koalas sleep up to twenty hours a day.', { plan: 'primate', color: '#a2a2aa', size: 0.75, face: '#d8d8dc', ear: 'fluffy', bigNose: true }, { hidden: 'It sleeps in gum trees most of the day.' }],
  ['emu', 'Emu', '🐦', 'outback', 'bird', 'both', 'Emus cannot fly, but they run really fast.', { plan: 'bird', color: '#6a5a4a', size: 1.0, h: 0.32, w: 0.15, legs: 0.3, neck: 0.18, headColor: '#5a6a7a', beak: '#4a4a4a', beakLen: 0.06, feet: '#7a6a5a' }],
  ['emperor-penguin', 'Emperor penguin', '🐧', 'antarctica', 'bird', 'fish', 'Penguin dads keep the egg warm on their feet.', { plan: 'bird', color: '#2f333d', size: 0.95, h: 0.44, w: 0.13, belly: '#f8f6f0', face: '#f6c45a', beak: '#3a3d48', beakLen: 0.07, flippers: true, feet: '#3a3d48' }],
  ['seal', 'Seal', '🦭', 'antarctica', 'mammal', 'fish', 'Seals are clumsy on land but speedy swimmers.', { plan: 'seal', color: '#808a98', size: 0.95, len: 0.6, h: 0.22, muzzle: '#a8b0bc' }],
  ['snow-petrel', 'Snow petrel', '🕊️', 'antarctica', 'bird', 'fish', 'Snow petrels are pure white birds that nest on icy cliffs.', { plan: 'bird', color: '#f6f6f2', size: 0.6, h: 0.22, w: 0.1, beak: '#3a3d48', beakLen: 0.05, feet: '#4a4a52' }, { hidden: 'White feathers hide it on the snow.' }],
  ['blue-whale', 'Blue whale', '🐋', 'polarsea', 'mammal', 'krill', 'The blue whale is the biggest animal that ever lived.', { plan: 'whale', color: '#5a7898', size: 1.5, len: 1.2, belly: '#a8bccc' }, { moves: 'swim' }],
  ['narwhal', 'Narwhal', '🐳', 'polarsea', 'mammal', 'fish', 'A narwhal’s long tusk is really a tooth.', { plan: 'whale', color: '#a8b4c0', size: 1.0, len: 0.7, tusk: true, spots: '#6a7888' }, { moves: 'swim', hidden: 'It swims deep under the ice.' }],
  ['clownfish', 'Clownfish', '🐠', 'reef', 'fish', 'both', 'Clownfish live safely among stinging sea anemones.', { plan: 'fish', color: '#f4873e', size: 0.9, len: 0.24, stripes: '#f8f6f0', fins: '#f4873e' }, { moves: 'swim' }],
  ['sea-turtle', 'Sea turtle', '🐢', 'reef', 'reptile', 'plants', 'Sea turtles swim across whole oceans.', { plan: 'turtle', color: '#5a8a6a', size: 1.1, plates: '#4a7456', skin: '#a8c49a', flippers: true }, { moves: 'swim' }],
  ['seahorse', 'Seahorse', '🐴', 'reef', 'fish', 'krill', 'Seahorse dads carry the babies in a pouch.', { plan: 'seahorse', color: '#f2b65a', size: 1.1, fins: '#f6d08a' }, { moves: 'swim' }],
  ['shark', 'Shark', '🦈', 'reef', 'fish', 'fish', 'Sharks grow new teeth all their lives.', { plan: 'fish', color: '#8a98a6', size: 1.3, len: 0.6, h: 0.2, w: 0.14, belly: '#eef0f2', tall: true }, { moves: 'swim' }],
];

const HABITATS = [
  ['arctic', 'Arctic', '🧊', [-3.6, -0.82], 'Frozen sea and snow, cold all year.', { ground: '#f4f8fb', relief: 'plateau', props: 'ice' }],
  ['taiga', 'Snowy forest', '🌲', [-2.72, 1.9], 'Tall pine trees and long, snowy winters.', { ground: '#d3e0d3', relief: 'hills', props: 'snowpine' }],
  ['mountains', 'Mountains', '🏔️', [-1.56, -2.99], 'Steep, rocky and windy, with snow on top.', { ground: '#aaa59c', relief: 'peak', props: 'rock' }],
  ['woodland', 'Woodland', '🍂', [-1.36, -0.54], 'Leafy trees that change colour in autumn.', { ground: '#93c771', relief: 'gentle', props: 'oak' }],
  ['bamboo', 'Bamboo forest', '🎋', [-0.95, 2.58], 'Misty hills covered in tall bamboo.', { ground: '#a9d077', relief: 'rounded', props: 'bamboo' }],
  ['pond', 'Pond', '🪷', [0.54, -3.33], 'Still, fresh water with reeds all around.', { ground: '#82c06c', relief: 'bowl', props: 'reeds' }],
  ['rainforest', 'Rainforest', '🌴', [0.68, -1.16], 'Hot and rainy, with giant trees.', { ground: '#4f9d50', relief: 'bumps', props: 'jungle' }],
  ['savanna', 'Savanna', '🌾', [0.61, 1.29], 'Hot and grassy, with a few tall trees.', { ground: '#dcc66c', relief: 'plain', props: 'acacia' }],
  ['mangrove', 'Mangrove', '🌿', [0.95, 3.67], 'Trees on stilts where the river meets the sea.', { ground: '#74ae7c', relief: 'wet', props: 'mangrove' }],
  ['desert', 'Desert', '🏜️', [2.24, -2.04], 'Hot and dry, with sand and rocks.', { ground: '#eed59c', relief: 'dunes', props: 'cactus' }],
  ['outback', 'Outback', '🪨', [2.52, 0.75], 'Wide red land with gum trees.', { ground: '#d98c52', relief: 'plain', props: 'gum' }],
  ['antarctica', 'Antarctica', '🐧', [3.74, -0.34], 'The coldest place on Earth, all ice.', { ground: '#eef4f8', relief: 'plateau', props: 'ice' }],
  ['polarsea', 'Cold sea', '🐋', [-5.6, 2.2], 'Icy water where whales swim.', { sea: true, props: 'floe' }],
  ['reef', 'Coral reef', '🐠', [3.4, 5.25], 'Warm, clear water full of colourful coral.', { sea: true, props: 'coral' }],
];

mkdirSync('content/animals', { recursive: true });
const byHabitat = new Map(HABITATS.map(([id]) => [id, []]));
for (const [slug, name, emoji, habitat, group, eats, line, body, extra = {}] of ANIMALS) {
  byHabitat.get(habitat).push(slug);
  const data = { slug, name, emoji, group, eats, line, body };
  if (extra.moves) data.moves = extra.moves;
  if (extra.hidden) data.hidden = { hint: extra.hidden };
  if (extra.when) data.when = extra.when;
  writeFileSync(`content/animals/${slug}.json`, `${JSON.stringify(data, null, 2)}\n`);
}
const habitats = HABITATS.map(([id, name, emoji, at, about, rest]) => ({ id, name, emoji, at, about, ...rest, animals: byHabitat.get(id) }));
const section = {
  id: 'animals',
  name: 'Animals',
  emoji: '🐾',
  status: 'soon',                 // opens in the last task, once the island works
  intro: 'Polar bears, pandas, penguins and more. Visit their homes all over the world!',
  order: 2,
  realm: 'earth',
  globe: { lat: -14, lon: 30, radius: 0.44, color: '#e3cf8c' },
  landmarks: ['giraffe', 'acacia'],
  island: { kind: 'habitats', portraitTurn: 90, home: { habitat: 'savanna' }, habitats },
  quests: [
    { id: 'hidden', text: 'Find 3 hidden animals.', things: ANIMALS.filter((a) => a[8]?.hidden).map((a) => a[0]), count: 3 },
    { id: 'night', text: 'At night, meet 2 animals that only come out in the dark.', things: ['wolf', 'owl', 'jaguar', 'fennec-fox'], count: 2, when: { time: 'night' } },
    { id: 'rain-pond', text: 'Make it rain, then visit the Pond.', things: ['pond'], when: { weather: 'rain' } },
    { id: 'cold', text: 'Meet 3 animals that live where it is cold.', things: ['polar-bear', 'arctic-fox', 'walrus', 'moose', 'wolf', 'lynx', 'mountain-goat', 'snow-leopard', 'emperor-penguin', 'seal', 'snow-petrel', 'blue-whale', 'narwhal'], count: 3 },
  ],
  // Half a unit over the ground: on the mountain's summit, by the Savanna acacias, among the Desert cacti.
  feathers: [
    { id: 'peak', x: -3.22, y: 1.84, z: 1.01, when: { weather: 'snow' } },
    { id: 'acacia', x: 0.59, y: 0.55, z: -0.83, when: { time: 'sunset' } },
    { id: 'cactus', x: -0.61, y: 0.71, z: 3.38, when: { time: 'night' } },
  ],
  things: [],
};
writeFileSync('content/sections/animals.json', `${JSON.stringify(section, null, 2)}\n`);
console.log(`wrote ${ANIMALS.length} animals and the Animals section`);
```
```bash
node tmp-make-animals.mjs && rm tmp-make-animals.mjs && ls content/animals | wc -l
```
Expected: `wrote 47 animals and the Animals section`, then `47`.

- [ ] **Step 6: Run the tests**

```bash
npx vitest run
```
Expected: all PASS (the content tests, and nothing else changes: Animals is still `soon`).

- [ ] **Commit**

```bash
git add src/content content tests/unit/content.test.js
git commit -m "Animals content: 47 animals in 14 habitats, and habitats islands in the content model

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 2: Shared island pieces: snow for painted meshes, the tile, rain without a river

**Files:**
- Modify: `src/island/looks.js`, `src/island/diorama.js`, `src/island/weather.js`
- Test: `tests/unit/looks.test.js`, `tests/unit/diorama.test.js`, `tests/unit/weather.test.js`

- [ ] **Step 1: Write the failing tests.** In `tests/unit/looks.test.js` import `paintSnow` too (`import { tag, setSnow, setRainGrey, setNightGlow, amount, paintSnow } from '../../src/island/looks.js';`) and append:

```js
describe('paintSnow', () => {
  it('whitens a vertex-coloured material through its shader, by strength × snow', () => {
    const m = paintSnow(new THREE.MeshStandardMaterial({ vertexColors: true }), 0.5);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setSnow(mesh, 0.6);
    expect(m.userData.paintSnow.uniform.value).toBeCloseTo(0.3);
    const shader = { uniforms: {}, fragmentShader: '#include <common>\n#include <color_fragment>' };
    m.onBeforeCompile(shader);
    expect(shader.uniforms.uPaintSnow).toBe(m.userData.paintSnow.uniform);
    expect(shader.fragmentShader).toContain('mix(diffuseColor.rgb');
    expect(m.customProgramCacheKey()).toBe('paint-snow');
  });
});
```

In `tests/unit/diorama.test.js` import `buildTile` too (`import { buildDiorama, buildTile } from '../../src/island/diorama.js';`) and append:

```js
describe('buildTile', () => {
  it('is the rock and soil slabs and the sea, shared by every island', () => {
    const tile = buildTile();
    expect(tile.name).toBe('Tile');
    expect(tile.getObjectByName('Ground')).toBeTruthy();
    expect(tile.getObjectByName('Sea').material.transparent).toBe(true);
    expect(diorama.getObjectByName('Tile')).toBeTruthy();
  });
});
```

Append to `tests/unit/weather.test.js`:

```js
describe('rain on an island without a river', () => {
  it('ripples the sea and lays puddles only where the island says, at its ground height', () => {
    const onLand = (x, z) => x > 0 && Math.hypot(x, z) < 4;
    const rain = createRain({ rand: seeded(9), onLand, heightAt: () => 0.3 });
    const puddles = rain.group.getObjectByName('Puddles');
    expect(puddles.count).toBe(3);
    for (let i = 0; i < puddles.count; i++) {
      const m = new THREE.Matrix4();
      puddles.getMatrixAt(i, m);
      const p = new THREE.Vector3().setFromMatrixPosition(m);
      expect(onLand(p.x, p.z)).toBe(true);
      expect(p.y).toBeCloseTo(0.312);
    }
    expect(rain.group.getObjectByName('Ripples')).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run them to see them fail**

```bash
npx vitest run tests/unit/looks.test.js tests/unit/diorama.test.js tests/unit/weather.test.js
```
Expected: the three new tests FAIL (`paintSnow` and `buildTile` are not exported; rain needs `waterways`).

- [ ] **Step 3: Implement.**

Apply to `src/island/looks.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/island/looks.js b/src/island/looks.js
index 784a6cd..c95ba25 100644
--- a/src/island/looks.js
+++ b/src/island/looks.js
@@ -37,9 +37,28 @@ const mix = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : a + (b - a) * k);
 /** A look's amount: 0..1, or true / false. */
 export const amount = (on) => (typeof on === 'number' ? clamp01(on) : on ? 1 : 0);
 
+/**
+ * Snow for a vertex-coloured material (its colour is white, so the snow tag cannot whiten it):
+ * its shader mixes the surface toward snow by `strength` × the snow amount. Returns the material.
+ */
+export function paintSnow(material, strength) {
+  const uniform = { value: 0 };
+  material.userData.paintSnow = { strength, uniform };
+  material.onBeforeCompile = (shader) => {
+    shader.uniforms.uPaintSnow = uniform;
+    shader.fragmentShader = shader.fragmentShader
+      .replace('#include <common>', '#include <common>\nuniform float uPaintSnow;')
+      .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(${SNOW.r.toFixed(3)}, ${SNOW.g.toFixed(3)}, ${SNOW.b.toFixed(3)}), uPaintSnow);`);
+  };
+  material.customProgramCacheKey = () => 'paint-snow';
+  return material;
+}
+
 export function setSnow(root, on) {
   const k = amount(on);
   eachMaterial(root, (m) => {
+    const painted = m.userData.paintSnow;
+    if (painted) painted.uniform.value = painted.strength * k;
     if (m.userData.snow === undefined) return;
     m.color.copy(baseColor(m)).lerp(SNOW, m.userData.snow * k);
   });
```

Apply to `src/island/diorama.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/island/diorama.js b/src/island/diorama.js
index 0b9f74d..fc0b98d 100644
--- a/src/island/diorama.js
+++ b/src/island/diorama.js
@@ -159,22 +159,29 @@ function fluff() {
   return named(mergeByMaterial(group), 'Fluff');
 }
 
-/**
- * The island tile. `avoid` lists circles ({ x, z, r }) that trees and bushes must keep clear of
- * (things, piers); the river is added to it here.
- */
-export function buildDiorama(layout, waterways, { rand, avoid = [] }) {
-  const group = named(new THREE.Group(), 'Diorama');
+/** The tile under any island: rock and soil slabs (one mesh) and the glassy sea over them. */
+export function buildTile() {
+  const tile = named(new THREE.Group(), 'Tile');
   // the rock and soil slabs differ only in colour: one mesh (they take shadows but cast none)
   const ground = named(mergeByMaterial(soften(new THREE.Group().add(
     slab('Rock', TILE, 1.3, 0.35, '#9c8a78', -1.6),
     slab('Soil', TILE + 0.02, 0.55, 0.3, '#b89574', -0.95),
   )), { paint: true }), 'Ground');
   ground.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
-  group.add(
+  tile.add(
     ground,
     slab('Sea', TILE + 0.04, 0.42, 0.2, '#7ccbe2', SEA_Y - 0.21, { roughness: 0.25, transparent: true, opacity: 0.94 }),
   );
+  return tile;
+}
+
+/**
+ * The island tile. `avoid` lists circles ({ x, z, r }) that trees and bushes must keep clear of
+ * (things, piers); the river is added to it here.
+ */
+export function buildDiorama(layout, waterways, { rand, avoid = [] }) {
+  const group = named(new THREE.Group(), 'Diorama');
+  group.add(buildTile());
   const sand = tag(mat('#f1dcae'), { snow: 0.5 });
   group.add(layer('Sand', SAND_R, 0.2, sand, sand, -0.62));
   group.add(layer('Grass', GRASS_R, 0.3, tag(mat('#9fd486'), { snow: 0.82 }), tag(mat('#88b86f'), { snow: 0.82 }), -0.44));
```

Apply to `src/island/weather.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/island/weather.js b/src/island/weather.js
index 67a10a0..f57c51f 100644
--- a/src/island/weather.js
+++ b/src/island/weather.js
@@ -49,10 +49,14 @@ function cloudCluster(material, spots) {
   return mergeByMaterial(group, { shadows: false });
 }
 
+const onNatureGrass = (x, z) => Math.hypot(x, z) <= islandRadius(Math.atan2(z, x), GRASS_R) - 0.7;
+
 /**
+ * @param waterways the island's river (some ripples land on it), or null for an island without one
  * @param keepOut circles ({ x, z, r }) puddles must avoid (things, the river, piers)
+ * @param onLand (x, z) → true where a puddle may lie; heightAt (x, z) → the ground height there
  */
-export function createRain({ rand, waterways, keepOut = [] }) {
+export function createRain({ rand, waterways = null, keepOut = [], onLand = onNatureGrass, heightAt = () => 0 }) {
   const group = new THREE.Group();
   group.name = 'Rain';
 
@@ -87,7 +91,7 @@ export function createRain({ rand, waterways, keepOut = [] }) {
   ripples.frustumCulled = false;
   const rings = [];
   for (let i = 0; i < RIPPLES; i++) {
-    const p = i < 6 ? waterways.river.getPointAt(rand()) : coastRing(rand() * Math.PI * 2);
+    const p = i < 6 && waterways ? waterways.river.getPointAt(rand()) : coastRing(rand() * Math.PI * 2);
     rings.push({ at: new THREE.Vector3(p.x, p.y + 0.02, p.z), phase: rand() });
   }
   group.add(ripples);
@@ -98,9 +102,9 @@ export function createRain({ rand, waterways, keepOut = [] }) {
     const r = 1 + rand() * 3.5;
     const x = Math.cos(a) * r;
     const z = Math.sin(a) * r;
-    if (Math.hypot(x, z) > islandRadius(a, GRASS_R) - 0.7) continue;
+    if (!onLand(x, z)) continue;
     if (keepOut.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 0.5)) continue;
-    spots.push(new THREE.Vector3(x, 0.012, z));
+    spots.push(new THREE.Vector3(x, heightAt(x, z) + 0.012, z));
     made++;
   }
   const water = new THREE.MeshStandardMaterial({ color: '#8fc8de', roughness: 0.1 });
```

- [ ] **Step 4: Run the tests**

```bash
npx vitest run
```
Expected: all PASS (Nature's island is unchanged: its diorama now builds the same slabs through `buildTile()`).

- [ ] **Commit**

```bash
git add src/island tests/unit/looks.test.js tests/unit/diorama.test.js tests/unit/weather.test.js
git commit -m "Snow for vertex-coloured meshes, a shared island tile, and rain without a river

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 3: The land and the ground

**Files:**
- Create: `src/habitats/land.js`, `src/habitats/ground.js`
- Test: `tests/unit/habitats-land.test.js`

- [ ] **Step 1: Write the failing test.** Create `tests/unit/habitats-land.test.js`:

```js
// The Animals island land (spec Animals §4.1): habitat weights, land shapes and the ground mesh.
import { describe, it, expect } from 'vitest';
import { SECTIONS } from '../../src/content/client.js';
import { SEA_Y } from '../../src/island/shape.js';
import { createLand, habitatCentre } from '../../src/habitats/land.js';
import { buildGround } from '../../src/habitats/ground.js';
import { setSnow } from '../../src/island/looks.js';

const land = createLand(SECTIONS.animals.island.habitats);
const samples = [];
for (let x = -5; x <= 5; x += 0.5) for (let z = -5; z <= 5; z += 0.5) if (land.inland(x, z) > 0) samples.push([x, z]);

describe('habitatCentre', () => {
  it('maps north–south / west–east to the island: north is away from the camera, east is to its right', () => {
    expect(habitatCentre([-1, 0]).x).toBeLessThan(0);                 // north: toward -x, -z
    expect(habitatCentre([-1, 0]).z).toBeLessThan(0);
    const east = habitatCentre([0, 1]);
    expect(east.x).toBeGreaterThan(0);                                // east: toward +x, -z (screen right)
    expect(east.z).toBeLessThan(0);
  });
});

describe('createLand', () => {
  it('puts every land habitat on land, and it owns its centre', () => {
    for (const h of land.land) {
      expect(land.inland(h.x, h.z), h.id).toBeGreaterThan(1);
      expect(land.weightOf(h.id, h.x, h.z), h.id).toBeGreaterThan(0.9);
      expect(land.habitatAt(h.x, h.z).id, h.id).toBe(h.id);
    }
  });

  it('puts every sea habitat out in the water, and it owns its centre', () => {
    for (const h of land.sea) {
      expect(land.inland(h.x, h.z), h.id).toBeLessThan(-0.3);
      expect(land.habitatAt(h.x, h.z).id, h.id).toBe(h.id);
      expect(land.weightOf(h.id, h.x, h.z), h.id).toBe(0);
    }
  });

  it('gives weights that sum to 1, so colours and hills blend', () => {
    for (const [x, z] of samples) {
      const sum = land.weights(x, z).reduce((a, b) => a + b, 0);
      expect(sum).toBeCloseTo(1, 6);
    }
  });

  it('blends borders: somewhere between two habitats both count', () => {
    const mixed = samples.filter(([x, z]) => {
      const ws = land.weights(x, z).sort((a, b) => b - a);
      return ws[1] > 0.25;
    });
    expect(mixed.length).toBeGreaterThan(10);
  });

  it('shapes the land: a snowy peak, a pond holding water, wet mangrove, a seabed under the sea', () => {
    const at = (id) => land.byId.get(id);
    const height = (id) => land.heightAt(at(id).x, at(id).z);
    expect(height('mountains')).toBeGreaterThan(1);
    expect(height('pond')).toBeLessThan(SEA_Y);                        // the sea slab shows through as pond water
    expect(Math.abs(height('mangrove') - SEA_Y)).toBeLessThan(0.15);
    expect(height('savanna')).toBeGreaterThan(SEA_Y);
    expect(land.heightAt(6.5, 6.5)).toBeGreaterThanOrEqual(-0.66);     // never through the soil slab
    expect(land.heightAt(6.5, 6.5)).toBeLessThan(SEA_Y);
  });
});

describe('buildGround', () => {
  const ground = buildGround(land);

  it('is one smooth, vertex-coloured mesh that takes shadows', () => {
    expect(ground.name).toBe('HabitatGround');
    expect(ground.geometry.getAttribute('color')).toBeTruthy();
    expect(ground.material.vertexColors).toBe(true);
    expect(ground.material.flatShading).toBe(false);
    expect(ground.receiveShadow).toBe(true);
  });

  it('follows the land heights', () => {
    const pos = ground.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i += 997) expect(pos.getY(i)).toBeCloseTo(land.heightAt(pos.getX(i), pos.getZ(i)), 5);
  });

  it('whitens in snow through its shader', () => {
    setSnow(ground, 1);
    expect(ground.material.userData.paintSnow.uniform.value).toBeCloseTo(0.82);
    setSnow(ground, 0);
    expect(ground.material.userData.paintSnow.uniform.value).toBe(0);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

```bash
npx vitest run tests/unit/habitats-land.test.js
```
Expected: FAIL: cannot find `src/habitats/land.js`.

- [ ] **Step 3: Write the land rules.** Create `src/habitats/land.js`:

```js
// The Animals island land (spec Animals §4.1): habitats melt into each other in one smooth heightfield.
// Pure functions of the section data, shared by the ground mesh, props, layout, taps and tests.
import { SEA_Y, islandRadius } from '../island/shape.js';

const R2 = Math.SQRT1_2;
const BLEND = 5.6;        // how fast a habitat's weight fades past its border (per unit)
const FLOOR = -0.66;      // the seabed, just above the soil slab
export const COAST_R = 5.25;   // a smaller island than Nature's, so the sea habitats have room

/** A habitat centre from its data `at`: [north–south, west–east]. North is up on screen (the camera looks from +x, +z). */
export const habitatCentre = ([u, v]) => ({ x: (u + v) * R2, z: (u - v) * R2 });

/** A gentle wobble, different per habitat, so borders curve. */
const wobble = (x, z, i) => 0.26 * Math.sin(x * 2.27 + z * 1.2 + i) + 0.19 * Math.sin(z * 3.07 - x * 1.47 + i * 2);

export const smooth = (a, b, t) => {
  const k = Math.min(Math.max((t - a) / (b - a), 0), 1);
  return k * k * (3 - 2 * k);
};

/** Each habitat's own land shape: height at (x, z), d = distance from its centre. */
export const RELIEF = {
  plateau: (x, z) => 0.28 + 0.03 * Math.sin(x * 4 + z * 2.7),
  hills: (x, z) => 0.3 + 0.15 * Math.sin(x * 1.9) * Math.cos(z * 1.6),
  gentle: (x, z) => 0.16 + 0.12 * Math.sin(x * 1.7 + 1) * Math.cos(z * 1.5),
  rounded: (x, z) => 0.42 + 0.2 * Math.sin(x * 2.1) * Math.sin(z * 1.9 + 0.5),
  peak: (x, z, d) => 0.25 + 1.15 * Math.exp(-(d * d) / 1.0) * (0.85 + 0.15 * Math.sin(x * 4 + z * 2.7)),
  bowl: (x, z, d) => 0.06 - 0.75 * Math.exp(-(d * d) / 0.55),
  bumps: (x, z) => 0.1 + 0.08 * Math.sin(x * 3.5) * Math.sin(z * 2.9),
  plain: (x, z) => 0.04 + 0.02 * Math.sin(x * 1.5 + z * 1.3),
  wet: (x, z) => SEA_Y + 0.05 + 0.06 * Math.sin(x * 4.1) * Math.sin(z * 3.6),
  dunes: (x, z) => 0.06 + 0.15 * Math.sin(x * 2.1 + z * 0.8) ** 2,
};

/**
 * @param habitats the section's island.habitats
 * @returns land rules: which habitat is where, how much each counts, how high the ground is
 */
export function createLand(habitats) {
  const all = habitats.map((h) => ({ ...h, ...habitatCentre(h.at) }));
  const land = all.filter((h) => !h.sea);
  const sea = all.filter((h) => h.sea);

  /** How far inside the coast a point is (negative in the sea). */
  const inland = (x, z) => islandRadius(Math.atan2(z, x), COAST_R) - Math.hypot(x, z);

  const distances = (x, z) => land.map((h, i) => Math.hypot(x - h.x, z - h.z) + wobble(x, z, i));

  /** Each land habitat's weight at a point (same order as `land`), summing to 1. */
  function weights(x, z) {
    const ds = distances(x, z);
    const min = Math.min(...ds);
    const ws = ds.map((d) => Math.exp(-(d - min) * BLEND));
    const sum = ws.reduce((a, b) => a + b, 0);
    return ws.map((w) => w / sum);
  }

  /** The habitat at a point: the heaviest land habitat, or in the sea the nearest sea habitat. */
  function habitatAt(x, z) {
    if (inland(x, z) < 0 && sea.length) {
      return sea.reduce((best, h) => (Math.hypot(x - h.x, z - h.z) < Math.hypot(x - best.x, z - best.z) ? h : best));
    }
    const ds = distances(x, z);
    return land[ds.indexOf(Math.min(...ds))];
  }

  /** How much habitat `id` counts at a point (0 for sea habitats). */
  function weightOf(id, x, z) {
    const i = land.findIndex((h) => h.id === id);
    return i === -1 ? 0 : weights(x, z)[i];
  }

  function landHeight(x, z, ws) {
    let h = 0;
    land.forEach((hab, i) => {
      if (ws[i] > 0.002) h += ws[i] * RELIEF[hab.relief](x, z, Math.hypot(x - hab.x, z - hab.z));
    });
    return h;
  }

  /** Ground height: the beach runs on under the sea to the seabed; inland it rises into the habitats' shapes. */
  function heightAt(x, z, ws = null) {
    const e = inland(x, z);
    const beach = SEA_Y + 0.02 + e * 0.3;
    if (e < 0) return Math.max(beach, FLOOR);
    const k = smooth(0.25, 1.2, e);
    return k === 0 ? beach : beach + (landHeight(x, z, ws ?? weights(x, z)) - beach) * k;
  }

  return { habitats: all, land, sea, byId: new Map(all.map((h) => [h.id, h])), inland, weights, weightOf, habitatAt, heightAt };
}
```

- [ ] **Step 4: Write the ground mesh.** Create `src/habitats/ground.js`:

```js
// The Animals island ground mesh: one smooth heightfield over the tile, coloured by the blended habitats.
import * as THREE from 'three';
import { TILE } from '../island/shape.js';
import { softenColor } from '../core/soften.js';
import { paintSnow } from '../island/looks.js';
import { smooth } from './land.js';

const SEGMENTS = 160;
const SAND = new THREE.Color('#f1dcae');
const SEABED = new THREE.Color('#d8c99c');
const SNOW = new THREE.Color('#f7f9fb');

/** The ground for `land` (see createLand): vertex colours, smooth shading, whitens in snow. */
export function buildGround(land) {
  const geo = new THREE.PlaneGeometry(TILE, TILE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const tints = land.land.map((h) => softenColor(new THREE.Color(h.ground)));
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const e = land.inland(x, z);
    const ws = e > 0 ? land.weights(x, z) : null;
    const y = land.heightAt(x, z, ws);
    pos.setY(i, y);
    if (e <= 0) {
      c.copy(SAND).lerp(SEABED, smooth(0, -1.2, e));
    } else {
      c.setRGB(0, 0, 0);
      ws.forEach((w, k) => { if (w > 0.002) c.r += tints[k].r * w, c.g += tints[k].g * w, c.b += tints[k].b * w; });
      c.lerp(SNOW, smooth(0.85, 1.1, y));                                          // the peak's snowy top
      c.multiplyScalar(1 + 0.04 * Math.sin(x * 7 + z * 4.1) * Math.sin(z * 6.3 - x * 3.1));   // a little mottling
      c.lerp(SAND, 1 - smooth(0.15, 0.55, e));                                     // the beach
    }
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, paintSnow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.82));
  mesh.name = 'HabitatGround';
  mesh.receiveShadow = true;
  return mesh;
}
```

- [ ] **Step 5: Run the test**

```bash
npx vitest run tests/unit/habitats-land.test.js
```
Expected: all PASS.

- [ ] **Commit**

```bash
git add src/habitats tests/unit/habitats-land.test.js
git commit -m "The Animals island land: habitats blend in colour and height, one smooth ground

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 4: Layout and props

**Files:**
- Create: `src/habitats/layout.js`, `src/habitats/props.js`
- Test: `tests/unit/habitats-layout.test.js`

- [ ] **Step 1: Write the failing test** (island rules, like `tests/unit/island-layout.test.js` for Nature). Create `tests/unit/habitats-layout.test.js`:

```js
// The Animals island layout rules (spec Animals §4): animals in their habitats, Ola beside them, props out of the way.
import { describe, it, expect } from 'vitest';
import { SECTIONS, ANIMALS } from '../../src/content/client.js';
import { createLand } from '../../src/habitats/land.js';
import { animalSpots, olaSpot } from '../../src/habitats/layout.js';
import { buildProps } from '../../src/habitats/props.js';
import { seeded } from '../../src/core/random.js';

const section = SECTIONS.animals;
const land = createLand(section.island.habitats);
const spots = new Map(land.habitats.map((h) => [h.id, animalSpots(land, h, h.animals.length)]));
const olas = new Map(land.habitats.map((h) => [h.id, olaSpot(land, h, spots.get(h.id))]));

describe('animal spots', () => {
  it('give every animal a spot', () => {
    for (const h of land.habitats) expect(spots.get(h.id), h.id).toHaveLength(h.animals.length);
    expect([...spots.values()].flat()).toHaveLength(Object.keys(ANIMALS).length);
  });

  it('keep land animals well inside their habitat, and sea animals in their water', () => {
    for (const h of land.habitats) {
      for (const s of spots.get(h.id)) {
        if (h.sea) {
          expect(land.inland(s.x, s.z), h.id).toBeLessThan(-0.3);
        } else {
          expect(land.inland(s.x, s.z), h.id).toBeGreaterThan(0.5);
          expect(land.weightOf(h.id, s.x, s.z), h.id).toBeGreaterThanOrEqual(0.7);
        }
      }
    }
  });

  it('keep a habitat’s animals apart', () => {
    for (const [id, list] of spots) {
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) expect(Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z), id).toBeGreaterThan(0.3);
      }
    }
  });
});

describe('Ola’s spot', () => {
  it('is on land, beside the animals and not on top of them', () => {
    for (const h of land.habitats) {
      const o = olas.get(h.id);
      expect(land.inland(o.x, o.z), h.id).toBeGreaterThanOrEqual(0.35);
      for (const s of spots.get(h.id)) expect(Math.hypot(o.x - s.x, o.z - s.z), h.id).toBeGreaterThanOrEqual(0.4);
    }
  });

  it('is in or next to its habitat', () => {
    for (const h of land.land) expect(Math.hypot(olas.get(h.id).x - h.x, olas.get(h.id).z - h.z), h.id).toBeLessThanOrEqual(1.3);
  });
});

describe('props', () => {
  const keepOut = [...spots.values()].flat().map((s) => ({ ...s, r: 0.45 }));
  const props = buildProps(land, { rand: seeded(5), keepOut });

  it('merge into at most three meshes that whiten in snow', () => {
    const meshes = props.group.children;
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes.length).toBeLessThanOrEqual(3);
    for (const m of meshes) expect(m.material.userData.paintSnow).toBeTruthy();
  });

  it('give every habitat some props', () => {
    for (const h of land.habitats) expect(props.spots.some((p) => p.habitat === h.id), h.id).toBe(true);
  });

  it('stand well inside their habitat, in its back half, clear of the animals', () => {
    for (const p of props.spots) {
      const h = land.byId.get(p.habitat);
      if (h.sea) {
        expect(land.inland(p.x, p.z)).toBeLessThan(-0.3);
        continue;
      }
      expect(land.weightOf(h.id, p.x, p.z), h.id).toBeGreaterThanOrEqual(0.8);
      expect((p.x - h.x) + (p.z - h.z), h.id).toBeLessThanOrEqual(0.15);
      for (const k of keepOut) expect(Math.hypot(k.x - p.x, k.z - p.z)).toBeGreaterThan(k.r);
    }
  });
});

describe('golden feathers', () => {
  it('float half a unit over the ground, clear of the animals', () => {
    for (const f of section.feathers) {
      const lift = f.y - land.heightAt(f.x, f.z);
      expect(lift, f.id).toBeGreaterThanOrEqual(0.3);
      expect(lift, f.id).toBeLessThanOrEqual(1);
      for (const s of [...spots.values()].flat()) expect(Math.hypot(s.x - f.x, s.z - f.z), f.id).toBeGreaterThan(0.3);
    }
  });
});
```

- [ ] **Step 2: Run it to see it fail**

```bash
npx vitest run tests/unit/habitats-layout.test.js
```
Expected: FAIL: cannot find `src/habitats/layout.js`.

- [ ] **Step 3: Write the layout rules.** Create `src/habitats/layout.js`:

```js
// Where things stand on the Animals island (spec Animals §4): animals around each habitat centre, Ola nearby.

const RING = { many: 0.62, few: 0.48 };   // ring radius for 4+ animals, and for 2–3
const FRONT = Math.PI / 4;                // atan2(z, x) toward the camera (+x, +z)

/** On land well inside the habitat, or out in its water for a sea habitat. */
function fits(land, habitat, x, z, need = 0.7) {
  if (habitat.sea) return land.inland(x, z) < -0.3 && land.habitatAt(x, z) === habitat;
  return land.inland(x, z) > 0.5 && land.weightOf(habitat.id, x, z) >= need;
}

/** Spots ({ x, z }) for `count` animals of a habitat: a ring round its centre, pulled in where the ring leaves the habitat. */
export function animalSpots(land, habitat, count) {
  const spots = [];
  const ring = count > 3 ? RING.many : count > 1 ? RING.few : 0;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + 0.6;
    let spot = { x: habitat.x, z: habitat.z };
    for (let r = ring; r > 0; r -= 0.05) {
      const x = habitat.x + Math.cos(a) * r;
      const z = habitat.z + Math.sin(a) * r;
      if (fits(land, habitat, x, z)) {
        spot = { x, z };
        break;
      }
    }
    spots.push(spot);
  }
  return spots;
}

/**
 * Where Ola stands for a habitat: to its front left as the camera first sees it (beside the animals, not in front
 * of them), on land and clear of its animals.
 * For a sea habitat: on the nearest shore, toward the island's middle.
 */
export function olaSpot(land, habitat, taken = []) {
  if (habitat.sea) {
    const d = Math.hypot(habitat.x, habitat.z);
    for (let k = 0; k <= 1; k += 0.02) {
      const x = habitat.x * (1 - k);
      const z = habitat.z * (1 - k);
      if (land.inland(x, z) >= 0.35) return { x, z };
    }
    return { x: (habitat.x / d) * 2, z: (habitat.z / d) * 2 };
  }
  for (const r of [1.05, 0.9, 1.2]) {
    for (const turn of [0.9, 1.3, 0.5, 1.7, -0.9, -0.5, 0, 2.2, -1.4, Math.PI]) {
      const a = FRONT + turn;
      const x = habitat.x + Math.cos(a) * r;
      const z = habitat.z + Math.sin(a) * r;
      if (!fits(land, habitat, x, z, 0.45)) continue;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < 0.4)) continue;
      return { x, z };
    }
  }
  return { x: habitat.x, z: habitat.z };
}
```

- [ ] **Step 4: Write the props.** Create `src/habitats/props.js`:

```js
// Habitat props (spec Animals §4.1): trees, ice, rocks and coral, merged into a few meshes.
import * as THREE from 'three';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';
import { paintSnow } from '../island/looks.js';
import { SEA_Y } from '../island/shape.js';

const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true });
const S = (r, w = 8, h = 6) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, n = 7) => new THREE.CylinderGeometry(rt, rb, h, n);
const K = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
function add(group, geo, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.rotation.set(rx, ry, rz);
  group.add(m);
  return m;
}

/** One prop of a kind, built around (0, 0, 0) on the ground. `rand` varies it. Sizes are for the Animals tile. */
export const PROP_KINDS = {
  ice: (g, rand) => add(g, B(0.38, 0.24, 0.3), '#f4f8fb', [0, 0.1, 0], [1, 1, 1], [0, rand() * 3, 0]),
  snowpine: (g) => {
    add(g, C(0.035, 0.04, 0.16), '#6b4a33', [0, 0.08, 0]);
    add(g, K(0.24, 0.5), '#3f7a55', [0, 0.38, 0]);
    add(g, K(0.17, 0.36), '#3f7a55', [0, 0.6, 0]);
    add(g, K(0.1, 0.16), '#f7f9fb', [0, 0.75, 0]);
  },
  rock: (g, rand) => add(g, new THREE.IcosahedronGeometry(0.2, 0), '#9a948a', [0, 0.08, 0], [1, 0.7, 0.9], [0, rand() * 3, 0]),
  oak: (g, rand) => {
    const leaf = ['#7fb85a', '#e39a4a', '#dcb64a'][Math.floor(rand() * 3)];
    add(g, C(0.04, 0.055, 0.34), '#7a5236', [0, 0.17, 0]);
    add(g, new THREE.IcosahedronGeometry(0.26, 1), leaf, [0, 0.5, 0]);
    add(g, new THREE.IcosahedronGeometry(0.17, 1), leaf, [0.14, 0.42, 0.06]);
  },
  bamboo: (g, rand) => {
    for (let i = 0; i < 4; i++) add(g, C(0.026, 0.026, 0.8 + rand() * 0.3, 6), '#86b85a', [(rand() - 0.5) * 0.22, 0.45, (rand() - 0.5) * 0.22]);
    add(g, S(0.18), '#9acb66', [0, 0.92, 0], [1.3, 0.45, 1.3]);
  },
  reeds: (g, rand) => {
    for (let i = 0; i < 3; i++) add(g, C(0.015, 0.02, 0.3 + rand() * 0.15, 4), '#6f9a46', [(rand() - 0.5) * 0.16, 0.17, (rand() - 0.5) * 0.16]);
    add(g, C(0.03, 0.03, 0.08, 6), '#8a5a3a', [0.03, 0.38, 0]);
  },
  jungle: (g, rand) => {
    add(g, C(0.05, 0.07, 0.75), '#5f4330', [0, 0.37, 0]);
    add(g, S(0.34), '#3d8a48', [0, 0.82, 0], [1.2, 0.6, 1.2]);
    add(g, S(0.22), '#4d9d52', [0.18 * (rand() > 0.5 ? 1 : -1), 0.64, 0.08]);
  },
  acacia: (g) => {
    add(g, C(0.03, 0.045, 0.5), '#7a5236', [0, 0.25, 0]);
    add(g, C(0.42, 0.34, 0.1, 9), '#7aa54a', [0, 0.54, 0]);
  },
  mangrove: (g) => {
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + 0.4;
      add(g, C(0.015, 0.02, 0.3, 4), '#6b4a33', [Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1], [1, 1, 1], [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4]);
    }
    add(g, S(0.25), '#4a9060', [0, 0.38, 0], [1.2, 0.7, 1.2]);
  },
  cactus: (g) => {
    add(g, C(0.06, 0.07, 0.42), '#6aa34f', [0, 0.21, 0]);
    add(g, C(0.035, 0.035, 0.16), '#6aa34f', [0.09, 0.24, 0]);
    add(g, C(0.035, 0.035, 0.13), '#6aa34f', [-0.085, 0.3, 0]);
  },
  gum: (g, rand) => {
    if (rand() < 0.3) {
      add(g, B(0.5, 0.26, 0.34), '#c0673d', [0, 0.12, 0], [1, 1, 1], [0, rand() * 3, 0]);
      return;
    }
    add(g, C(0.03, 0.045, 0.46), '#ece5d8', [0, 0.23, 0]);
    add(g, S(0.22), '#93b38c', [0, 0.55, 0], [1, 0.8, 1]);
  },
  coral: (g, rand) => add(g, S(0.13, 6, 5), ['#f7a3b4', '#f6bd6a', '#c7a6f0', '#f28b7e'][Math.floor(rand() * 4)], [0, 0.05, 0], [1, 0.7 + rand() * 0.8, 1]),
  floe: (g, rand) => add(g, C(0.34, 0.38, 0.08, 7), '#f4f8fb', [0, 0, 0], [1, 1, 0.8 + rand() * 0.3], [0, rand() * 3, 0]),
};

// How many of each kind a habitat gets, and how far from its centre they may stand.
const COUNTS = { coral: 14, floe: 5, reeds: 9, peaks: 0 };
const RING = { reeds: [0.75, 1.15], coral: [0.2, 1.0], floe: [0.2, 1.1] };

/**
 * Props for every habitat that has a `props` kind, placed by these rules:
 * land props stand well inside their habitat (weight ≥ 0.8), on land, in its back half as the camera first sees it
 * (so they never hide the animals), and clear of `keepOut` circles; sea props float in their habitat's water.
 * @returns {{ group: THREE.Group, spots: { habitat, x, z, r }[] }} the merged props and where they stand
 */
export function buildProps(land, { rand, keepOut = [] }) {
  const loose = new THREE.Group();
  const spots = [];
  const clear = (x, z, r) => [...keepOut, ...spots].every((k) => Math.hypot(k.x - x, k.z - z) > k.r + r);
  for (const h of land.habitats) {
    const build = PROP_KINDS[h.props];
    if (!build) continue;
    const count = COUNTS[h.props] ?? 8;
    const [near, far] = RING[h.props] ?? [0.8, 1.7];
    for (let made = 0, tries = 0; made < count && tries < 600; tries++) {
      const a = rand() * Math.PI * 2;
      const d = near + rand() * (far - near);
      const x = h.x + Math.cos(a) * d;
      const z = h.z + Math.sin(a) * d;
      if (h.sea) {
        if (land.inland(x, z) > -0.35 || land.habitatAt(x, z) !== h) continue;
      } else {
        if (land.inland(x, z) < 0.5 || land.weightOf(h.id, x, z) < 0.8) continue;
        if ((x - h.x) + (z - h.z) > 0.15) continue;     // back half: the camera looks from +x, +z
      }
      if (!clear(x, z, 0.25)) continue;
      const prop = new THREE.Group();
      build(prop, rand);
      const y = h.sea ? SEA_Y + (h.props === 'floe' ? 0.02 : -0.05) : land.heightAt(x, z);   // coral pokes out of the water
      prop.position.set(x, y, z);
      prop.rotation.y = rand() * Math.PI * 2;
      loose.add(prop);
      spots.push({ habitat: h.id, x, z, r: 0.25 });
      made++;
    }
  }
  const group = mergeByMaterial(soften(loose), { shadows: true, paint: true });
  group.name = 'HabitatProps';
  group.traverse((o) => { if (o.isMesh) paintSnow(o.material, 0.55); });
  return { group, spots };
}
```

- [ ] **Step 5: Run the test**

```bash
npx vitest run tests/unit/habitats-layout.test.js
```
Expected: all PASS.

- [ ] **Commit**

```bash
git add src/habitats tests/unit/habitats-layout.test.js
git commit -m "Animals island layout: animals in their habitats, Ola beside them, props out of the way

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 5: Animal body plans

**Files:**
- Create: `src/animals/plans.js`
- Test: `tests/unit/animal-plans.test.js`

- [ ] **Step 1: Write the failing test.** Create `tests/unit/animal-plans.test.js`:

```js
// Animal bodies (spec Animals §5.1): every animal in the content builds from its body plan.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ANIMALS } from '../../src/content/client.js';
import { PLANS, buildAnimal, animalGeometry } from '../../src/animals/plans.js';

const FLOATING = new Set(['whale', 'fish', 'insect']);   // built round their middle: they swim or fly

describe('body plans', () => {
  it('cover every plan the animals use', () => {
    for (const a of Object.values(ANIMALS)) expect(PLANS[a.body.plan], a.slug).toBeTypeOf('function');
  });

  it('refuse an unknown plan', () => {
    expect(() => buildAnimal({ plan: 'dragon', color: '#ffffff', size: 1 })).toThrow('Unknown body plan "dragon"');
  });
});

describe.each(Object.values(ANIMALS).map((a) => [a.slug, a]))('%s', (slug, animal) => {
  const geometry = animalGeometry(animal.body);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = box.getSize(new THREE.Vector3());

  it('is one painted geometry: position, normal and colour', () => {
    expect(Object.keys(geometry.attributes).sort()).toEqual(['color', 'normal', 'position']);
    expect(geometry.index).toBeNull();
    expect(geometry.getAttribute('position').count).toBeLessThan(8000);
  });

  it('is animal-sized: about half a unit, never huge', () => {
    const longest = Math.max(size.x, size.y, size.z);
    expect(longest).toBeGreaterThan(0.12);
    expect(longest).toBeLessThan(1.7);
  });

  it('stands on the ground (swimmers and fliers are built round their middle)', () => {
    if (FLOATING.has(animal.body.plan) || animal.body.spread) expect(box.min.y).toBeLessThan(0);
    else expect(box.min.y).toBeGreaterThan(-0.03);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

```bash
npx vitest run tests/unit/animal-plans.test.js
```
Expected: FAIL: cannot find `src/animals/plans.js`.

- [ ] **Step 3: Write the body plans.** Create `src/animals/plans.js`:

```js
// Animal bodies (spec Animals §5.1): a few shared body plans; each animal is a plan + parameters + colours.
// Every animal faces +x, stands on y = 0 and is about half a unit long at size 1. Low-poly, flat-shaded,
// soft colours; a friendly face with dark eyes that catch a small highlight.
import * as THREE from 'three';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

const INK = '#2f3340';      // eyes and noses: soft dark, never pure black
const SHINE = '#fdfbf6';    // the highlight in each eye
const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });
const S = (r, w = 10, h = 8) => new THREE.SphereGeometry(r, w, h);
const C = (rt, rb, h, n = 7) => new THREE.CylinderGeometry(rt, rb, h, n);
const K = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
const B = (x, y, z) => new THREE.BoxGeometry(x, y, z);

function add(g, geo, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) {
  const mesh = new THREE.Mesh(geo, mat(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(rx, ry, rz);
  g.add(mesh);
  return mesh;
}

const UP = new THREE.Vector3(0, 1, 0);
/** A limb from point `a` to point `b` (necks, tails, trunks): radius r1 at a, r2 at b. */
function stick(g, r1, r2, a, b, color, segments = 6) {
  const from = new THREE.Vector3(...a);
  const dir = new THREE.Vector3(...b).sub(from);
  const length = dir.length();
  const mesh = new THREE.Mesh(C(r2, r1, length, segments), mat(color));
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
  g.add(mesh);
  return mesh;
}

/** A thin ring around an ellipsoid body (radii rx, ry, rz, centred at cx, cy) at x: a stripe or band. */
function ring(g, color, [cx, cy], [rx, ry, rz], x, width) {
  const f = Math.sqrt(Math.max(0.05, 1 - ((x - cx) / rx) ** 2));
  add(g, S(1, 12, 8), color, [x, cy, 0], [width, ry * f * 1.05, rz * f * 1.05]);
}

/** Both sides: fn(+1) and fn(-1). */
const sides = (fn) => [1, -1].forEach(fn);

/** Two eyes on a round head (centre hx, hy; radius hr) looking along +x, each with a small highlight. */
function eyes(g, hx, hy, hr, { size = 0.2, spread = 0.5, up = 0.25, color = INK } = {}) {
  const r = hr * size;
  const forward = Math.sqrt(Math.max(0, 1 - spread * spread - up * up)) * hr * 0.96;
  sides((s) => {
    add(g, S(r, 8, 6), color, [hx + forward, hy + up * hr, s * spread * hr]);
    add(g, S(r * 0.38, 6, 4), SHINE, [hx + forward + r * 0.75, hy + up * hr + r * 0.45, s * spread * hr + s * r * 0.2]);
  });
}

/** A small dark nose at a point. */
const nose = (g, x, y, r) => add(g, S(r, 7, 5), INK, [x, y, 0], [0.8, 0.7, 1.2]);

// ---------- four-legged mammals ----------
function quad(g, o) {
  const { color } = o;
  const len = o.len ?? 0.5;
  const h = o.h ?? 0.26;
  const leg = o.leg ?? 0.2;
  const neck = o.neck ?? 0;
  const hr = o.head ?? 0.12;
  const t = h / 0.26;                                  // limb thickness follows the body
  const y = leg + h / 2;
  add(g, S(1, 12, 9), color, [0, y, 0], [len / 2, h / 2, h / 2.1]);
  if (o.belly) add(g, S(1, 10, 8), o.belly, [len * 0.05, leg + h * 0.36, 0], [len * 0.4, h * 0.3, h * 0.4]);
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    add(g, C(0.036 * t, 0.03 * t, leg + 0.04, 6), o.legs ?? color, [sx * len * 0.3, leg / 2, sz * h * 0.24]);
  }
  const hx = len / 2 + hr * 0.35 + neck * 0.35;
  const hy = leg + h * 0.72 + neck;
  if (neck) stick(g, 0.065 * t, 0.045 * t, [len * 0.32, leg + h * 0.55, 0], [hx - hr * 0.3, hy - hr * 0.2, 0], color);
  if (o.mane) add(g, S(hr * 1.5, 10, 8), o.mane, [hx - hr * 0.35, hy - hr * 0.1, 0], [0.75, 1, 1]);
  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
  const snout = o.snout ?? 0.55;
  const sx = hx + hr * (0.55 + snout * 0.45);
  add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [sx, hy - hr * 0.3, 0], [0.9 + snout, 0.8, 0.9]);
  if (!o.trunk) nose(g, sx + hr * 0.5 * (0.9 + snout) * 0.55, hy - hr * 0.2, hr * 0.16);
  eyes(g, hx, hy, hr, { spread: 0.52, up: 0.3 });
  if (o.patches) sides((s) => add(g, S(hr * 0.26, 8, 6), o.patches, [hx + hr * 0.6, hy + hr * 0.26, s * hr * 0.52], [0.9, 1.2, 0.6]));
  const ear = o.ear ?? 'point';
  const earColor = o.earColor ?? color;
  sides((s) => {
    if (ear === 'point') add(g, K(hr * 0.34, hr * 0.75, 5), earColor, [hx - hr * 0.2, hy + hr * 0.88, s * hr * 0.55], [1, 1, 0.6], [s * 0.3, 0, 0]);
    if (ear === 'tall') add(g, K(hr * 0.42, hr * 1.5, 5), earColor, [hx - hr * 0.25, hy + hr * 1.2, s * hr * 0.6], [1, 1, 0.5], [s * 0.35, 0, 0]);
    if (ear === 'round') add(g, S(hr * 0.32, 8, 6), earColor, [hx - hr * 0.2, hy + hr * 0.85, s * hr * 0.62], [0.6, 1, 1]);
    if (ear === 'flap') add(g, S(hr * 0.8, 10, 8), earColor, [hx - hr * 0.45, hy, s * hr * 0.95], [0.25, 1, 1]);
  });
  if (o.antlers) {
    const k = o.antlers === 'big' ? 1.6 : 1;
    sides((s) => {
      const base = [hx - hr * 0.2, hy + hr * 0.75, s * hr * 0.45];
      const big = o.antlers === 'big';
      const top = [hx - hr * 0.35, hy + hr + (big ? 0.09 : 0.16), s * (hr * 0.6 + (big ? 0.2 : 0.09))];
      stick(g, 0.016, 0.011, base, top, '#d8c39a', 5);
      stick(g, 0.011, 0.008, [(base[0] + top[0]) / 2, (base[1] + top[1]) / 2, (base[2] + top[2]) / 2], [hx + 0.04 * k, hy + hr + 0.12 * k, s * (hr * 0.55 + 0.04 * k)], '#d8c39a', 5);
      if (big) add(g, S(1, 8, 6), '#d8c39a', top, [0.08, 0.035, 0.13], [s * 0.35, 0, 0]);
    });
  }
  if (o.horns) sides((s) => add(g, K(0.024, 0.16, 5), o.horns, [hx - hr * 0.3, hy + hr * 0.95, s * hr * 0.32], [1, 1, 1], [0, 0, 0.7]));
  if (o.trunk) {
    stick(g, 0.055 * t, 0.032 * t, [hx + hr * 0.75, hy - hr * 0.35, 0], [hx + hr * 1.25, leg * 0.35, 0], color);
    if (o.tusks) sides((s) => stick(g, 0.018, 0.004, [hx + hr * 0.7, hy - hr * 0.6, s * hr * 0.32], [hx + hr * 1.25, hy - hr * 0.75, s * hr * 0.4], '#f4efe2', 5));
  }
  if (o.hump) add(g, S(h * 0.55, 10, 8), color, [-len * 0.05, leg + h * 0.98, 0], [1, 0.9, 0.9]);
  const bodyR = [len / 2, h / 2, h / 2.1];
  if (o.stripes) for (let i = 0; i < 6; i++) ring(g, o.stripes, [0, y], bodyR, -len * 0.34 + i * len * 0.135, 0.016);
  if (o.spots) {
    for (let i = 0; i < 6; i++) {
      sides((s) => add(g, S(0.035, 6, 4), o.spots, [-len * 0.32 + i * len * 0.12, leg + h * (0.4 + 0.25 * (i % 2)), s * h * 0.44], [1.2, 1, 0.35]));
    }
  }
  if (o.band) ring(g, o.band, [0, y], bodyR, len * 0.2, len * 0.13);
  const tail = o.tail ?? 'thin';
  const tx = -len / 2;
  const ty = leg + h * 0.62;
  if (tail === 'thin') stick(g, 0.022, 0.012, [tx + 0.02, ty, 0], [tx - 0.14, ty - 0.18, 0], color, 5);
  if (tail === 'tuft') {
    stick(g, 0.02, 0.012, [tx + 0.02, ty, 0], [tx - 0.12, ty - 0.2, 0], color, 5);
    add(g, S(0.035, 7, 5), o.tip ?? color, [tx - 0.12, ty - 0.22, 0], [1, 1.3, 1]);
  }
  if (tail === 'bushy') {
    add(g, S(0.075, 9, 7), color, [tx - 0.1, ty - 0.02, 0], [2.2, 0.9, 0.9], [0, 0, 0.45]);
    if (o.tip) add(g, S(0.05, 8, 6), o.tip, [tx - 0.24, ty - 0.08, 0]);
  }
  if (tail === 'ringed') for (let i = 0; i < 4; i++) add(g, S(0.055, 8, 6), i % 2 ? o.tip : color, [tx - 0.05 - i * 0.055, ty - i * 0.03, 0]);
  if (tail === 'short') add(g, S(0.04, 7, 5), o.tip ?? color, [tx - 0.01, ty + 0.02, 0]);
}

// ---------- birds (standing, flying, penguins) ----------
/** A bird in flight: level body, wings spread wide (the island flies it in circles). */
function flyingBird(g, o) {
  const { color } = o;
  const w = o.w ?? 0.12;
  add(g, S(1, 12, 9), color, [0, 0, 0], [w * 1.7, w * 0.75, w * 0.85]);
  const hr = w * 0.62;
  const hx = w * 1.55;
  add(g, S(hr, 10, 8), o.headColor ?? color, [hx, w * 0.2, 0]);
  eyes(g, hx, w * 0.2, hr, { spread: 0.5, up: 0.22, size: 0.22 });
  add(g, K(o.beakR ?? 0.025, o.beakLen ?? 0.08, 6), o.beak ?? '#f2a65a', [hx + hr * 0.95 + (o.beakLen ?? 0.08) * 0.35, w * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2 - 0.3]);
  sides((s) => {
    add(g, S(1, 10, 6), o.wings ?? color, [-w * 0.1, w * 0.15, s * (w * 0.6 + o.spread * 0.45)], [w * 1.1, 0.018, o.spread * 0.5], [0, s * 0.12, s * 0.08]);
    add(g, S(1, 8, 5), o.wings ?? color, [-w * 0.45, w * 0.15, s * (w * 0.6 + o.spread * 0.85)], [w * 0.7, 0.015, o.spread * 0.2], [0, s * 0.35, 0]);
  });
  add(g, S(1, 8, 5), o.wings ?? color, [-w * 1.9, 0.01, 0], [w * 0.7, 0.015, w * 0.7]);
  sides((s) => add(g, B(0.05, 0.02, 0.03), o.feet ?? '#f2a65a', [-w * 1.2, -w * 0.55, s * w * 0.3]));
}

function bird(g, o) {
  if (o.spread) return flyingBird(g, o);
  const { color } = o;
  const h = o.h ?? 0.4;
  const w = o.w ?? 0.14;
  const legs = o.legs ?? 0;
  const neck = o.neck ?? 0;
  const base = legs;
  add(g, S(1, 12, 9), color, [0, base + h * 0.42, 0], [w * 1.05, h * 0.42, w * 0.95]);
  if (o.belly) add(g, S(1, 10, 8), o.belly, [w * 0.38, base + h * 0.38, 0], [w * 0.72, h * 0.34, w * 0.75]);
  if (neck) add(g, C(w * 0.22, w * 0.3, neck + 0.06), color, [w * 0.3, base + h * 0.8 + neck / 2, 0]);
  const hr = o.head ?? w * 0.72;
  const hx = w * 0.15 + (neck ? w * 0.2 : 0);
  const hy = base + h * 0.86 + hr * 0.4 + neck;
  add(g, S(hr, 10, 8), o.headColor ?? color, [hx, hy, 0]);
  if (o.face) add(g, S(hr * 0.7, 10, 8), o.face, [hx + hr * 0.45, hy, 0], [0.5, 0.9, 1.15]);
  eyes(g, hx, hy, hr, { spread: o.face ? 0.42 : 0.5, up: 0.22, size: o.face ? 0.28 : 0.22 });
  const beakLen = o.beakLen ?? 0.1;
  const beakR = o.beakR ?? 0.03;
  add(g, K(beakR, beakLen, 6), o.beak ?? '#f2a65a', [hx + hr * 0.92 + beakLen * 0.4, hy - hr * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2]);
  if (o.tipColor) add(g, K(beakR * 0.5, beakLen * 0.35, 6), o.tipColor, [hx + hr * 0.92 + beakLen * 0.82, hy - hr * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2]);
  if (o.tufts) sides((s) => add(g, K(hr * 0.25, hr * 0.6, 4), color, [hx - hr * 0.2, hy + hr * 0.9, s * hr * 0.55], [1, 1, 0.6], [s * 0.35, 0, 0]));
  if (o.crest) add(g, K(hr * 0.3, hr * 0.8, 4), o.crest, [hx - hr * 0.5, hy + hr * 0.6, 0], [1, 1, 0.5], [0, 0, 0.9]);
  const wing = o.wings ?? color;
  if (o.flippers) {
    sides((s) => add(g, S(1, 8, 6), wing, [0, base + h * 0.42, s * w * 0.95], [w * 0.38, h * 0.32, 0.025], [s * -0.2, 0, 0.25]));
  } else {
    sides((s) => add(g, S(1, 10, 6), wing, [-w * 0.2, base + h * 0.5, s * w * 0.82], [w * 0.85, h * 0.3, 0.035], [s * -0.12, 0, 0.18]));
  }
  if (o.tail) add(g, K(w * 0.4, h * 0.35, 4), wing, [-w * 1.05, base + h * 0.3, 0], [1, 1, 0.5], [0, 0, 2.2]);
  const foot = o.feet ?? '#f2a65a';
  if (legs) sides((s) => add(g, C(0.016, 0.016, legs + 0.04, 5), foot, [0, legs / 2, s * w * 0.4]));
  sides((s) => add(g, B(0.07, 0.02, 0.045), foot, [w * 0.35, 0.01, s * w * 0.4]));
}

// ---------- sitting climbers: monkey, sloth, koala ----------
function primate(g, o) {
  const { color } = o;
  const r = o.r ?? 0.13;
  add(g, S(r, 10, 8), color, [0, r * 1.2, 0], [1, 1.2, 1]);
  add(g, S(r * 0.7, 10, 8), o.face ?? color, [r * 0.45, r * 1.1, 0], [0.45, 0.9, 0.85]);
  const hr = r * 0.78;
  const hx = r * 0.15;
  const hy = r * 2.55;
  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
  add(g, S(hr * 0.72, 10, 8), o.face ?? color, [hx + hr * 0.5, hy - hr * 0.05, 0], [0.5, 0.85, 1.05]);
  if (o.mask) sides((s) => add(g, S(hr * 0.3, 8, 6), o.mask, [hx + hr * 0.72, hy + hr * 0.18, s * hr * 0.38], [0.5, 0.7, 1.2]));
  eyes(g, hx, hy, hr, { spread: 0.38, up: 0.2, size: 0.2 });
  if (o.bigNose) add(g, S(hr * 0.24, 8, 6), INK, [hx + hr * 1.0, hy - hr * 0.2, 0], [0.9, 1.3, 1]);
  else nose(g, hx + hr * 1.0, hy - hr * 0.25, hr * 0.12);
  const ear = o.ear ?? 'round';
  sides((s) => {
    if (ear === 'round') add(g, S(hr * 0.32, 8, 6), o.face ?? color, [hx - hr * 0.1, hy + hr * 0.35, s * hr * 0.95], [0.5, 1, 1]);
    if (ear === 'fluffy') add(g, S(hr * 0.5, 8, 6), color, [hx - hr * 0.15, hy + hr * 0.6, s * hr * 0.95], [0.6, 1, 1]);
  });
  const arm = o.arms === 'long' ? 0.32 : 0.2;
  sides((s) => {
    add(g, C(0.025, 0.028, arm, 6), color, [r * 0.55, r * 1.3, s * r * 0.85], [1, 1, 1], [s * 0.2, 0, -0.9]);
    add(g, C(0.03, 0.032, 0.14, 6), color, [r * 0.55, r * 0.35, s * r * 0.5], [1, 1, 1], [0, 0, -1.3]);
  });
  if (o.tail) add(g, new THREE.TorusGeometry(r * 0.75, 0.018, 5, 12, Math.PI * 1.3), color, [-r * 1.2, r * 1.1, 0], [1, 1, 1], [0, 0, 0.9]);
}

// ---------- upright on big feet: kangaroo, meerkat ----------
function hopper(g, o) {
  const { color } = o;
  const h = o.h ?? 0.55;
  const w = o.w ?? 0.15;
  add(g, S(1, 12, 9), color, [0, h * 0.45, 0], [w, h * 0.42, w * 0.85], [0, 0, -0.18]);
  if (o.belly) add(g, S(1, 10, 8), o.belly, [w * 0.4, h * 0.42, 0], [w * 0.65, h * 0.32, w * 0.7], [0, 0, -0.18]);
  const hr = o.head ?? w * 0.62;
  const hx = w * 0.45;
  const hy = h * 0.9 + hr * 0.3;
  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
  add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [hx + hr * 0.75, hy - hr * 0.25, 0], [1.2, 0.8, 0.9]);
  nose(g, hx + hr * 1.35, hy - hr * 0.15, hr * 0.14);
  if (o.mask) sides((s) => add(g, S(hr * 0.28, 8, 6), o.mask, [hx + hr * 0.62, hy + hr * 0.24, s * hr * 0.48], [0.8, 1.1, 0.6]));
  eyes(g, hx, hy, hr, { spread: 0.5, up: 0.3 });
  const earLen = o.ears ?? 1.2;
  sides((s) => add(g, K(hr * 0.3, hr * earLen, 5), color, [hx - hr * 0.2, hy + hr * (0.6 + earLen * 0.4), s * hr * 0.45], [1, 1, 0.55], [s * 0.2, 0, 0]));
  sides((s) => add(g, C(0.018, 0.02, h * 0.28, 5), color, [w * 0.75, h * 0.62, s * w * 0.55], [1, 1, 1], [0, 0, -0.6]));
  const foot = o.feet ?? 0.18;
  sides((s) => add(g, B(foot, 0.04, 0.06), color, [w * 0.2, 0.02, s * w * 0.45]));
  const tail = o.tail ?? 0.4;
  stick(g, tail * 0.13, 0.02, [-w * 0.5, h * 0.3, 0], [-w - tail * 0.8, 0.02, 0], color);
}

// ---------- lying on flippers: walrus, seal ----------
function seal(g, o) {
  const { color } = o;
  const len = o.len ?? 0.6;
  const h = o.h ?? 0.22;
  add(g, S(1, 12, 9), color, [0, h * 0.5, 0], [len / 2, h / 2, h * 0.6]);
  const hr = o.head ?? h * 0.55;
  const hx = len * 0.48;
  const hy = h * 0.85;
  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
  add(g, S(hr * 0.6, 8, 6), o.muzzle ?? color, [hx + hr * 0.7, hy - hr * 0.3, 0], [1, 0.8, 1.2]);
  nose(g, hx + hr * 1.2, hy - hr * 0.15, hr * 0.14);
  eyes(g, hx, hy, hr, { spread: 0.5, up: 0.3 });
  if (o.tusks) sides((s) => add(g, K(0.02, 0.16, 5), '#f4efe2', [hx + hr * 0.75, hy - hr * 0.95, s * hr * 0.28], [1, 1, 1], [Math.PI, 0, 0]));
  sides((s) => add(g, S(1, 8, 6), color, [len * 0.2, 0.04, s * h * 0.6], [0.1, 0.025, 0.07], [0, s * 0.6, 0]));
  sides((s) => add(g, S(1, 8, 6), color, [-len * 0.52, 0.04, s * 0.05], [0.09, 0.025, 0.06], [0, s * -0.5, 0]));
}

// ---------- whales ----------
function whale(g, o) {
  const { color } = o;
  const len = o.len ?? 1.2;
  const h = len * 0.26;
  add(g, S(1, 14, 10), color, [0, 0, 0], [len / 2, h / 2, h * 0.62]);
  if (o.belly) add(g, S(1, 12, 8), o.belly, [len * 0.06, -h * 0.18, 0], [len * 0.4, h * 0.34, h * 0.5]);
  sides((s) => add(g, S(1, 8, 6), color, [-len * 0.56, h * 0.08, s * h * 0.35], [0.06, 0.02, h * 0.42], [0, s * 0.4, 0]));
  add(g, K(h * 0.14, h * 0.3, 4), color, [-len * 0.22, h * 0.52, 0], [1, 1, 0.35], [0, 0, 0.5]);
  eyes(g, len * 0.34, -h * 0.02, h * 0.42, { spread: 0.9, up: 0.05, size: 0.14 });
  if (o.tusk) add(g, K(0.018, len * 0.5, 6), '#f4efe2', [len * 0.72, h * 0.05, 0], [1, 1, 1], [0, 0, -Math.PI / 2]);
  if (o.spots) for (let i = 0; i < 6; i++) add(g, S(0.025, 6, 4), o.spots, [-len * 0.3 + i * len * 0.1, h * 0.42 - (i % 2) * 0.02, (i % 3 - 1) * h * 0.2], [1.3, 0.35, 1]);
}

// ---------- fish and seahorses ----------
function fish(g, o) {
  const { color } = o;
  const len = o.len ?? 0.3;
  const h = o.h ?? len * 0.55;
  const w = o.w ?? h * 0.5;
  add(g, S(1, 12, 9), color, [0, 0, 0], [len / 2, h / 2, w / 2]);
  if (o.belly) add(g, S(1, 10, 8), o.belly, [len * 0.05, -h * 0.2, 0], [len * 0.4, h * 0.3, w * 0.45]);
  if (o.stripes) for (const x of [0.2, -0.12]) ring(g, o.stripes, [0, 0], [len / 2, h / 2, w / 2], x * len, len * 0.045);
  add(g, K(h * 0.42, len * 0.32, 4), o.fins ?? color, [-len * 0.6, 0, 0], [1, 1, 0.3], [0, 0, Math.PI / 2]);
  add(g, K(h * 0.2, h * (o.tall ? 0.75 : 0.45), 4), o.fins ?? color, [len * 0.02, h * (o.tall ? 0.72 : 0.55), 0], [1, 1, 0.3], [0, 0, 0.4]);
  sides((s) => add(g, S(1, 6, 4), o.fins ?? color, [len * 0.12, -h * 0.2, s * w * 0.5], [len * 0.12, 0.012, h * 0.2], [0, s * 0.5, 0]));
  const eyeR = o.bulgy ? 0.5 : 0.36;
  eyes(g, len * 0.3, o.bulgy ? h * 0.35 : h * 0.05, h * 0.5, { spread: o.bulgy ? 0.55 : 0.82, up: o.bulgy ? 0.6 : 0.15, size: eyeR });
  if (o.walker) sides((s) => add(g, C(0.02, 0.025, h * 0.6, 5), o.fins ?? color, [len * 0.2, -h * 0.5, s * w * 0.55], [1, 1, 1], [s * 0.4, 0, 0.3]));
}

function seahorse(g, o) {
  const { color } = o;
  const r = o.r ?? 0.06;
  const spine = [[0, 0.1], [0.03, 0.18], [0.04, 0.26], [0.02, 0.34], [-0.01, 0.41]];
  spine.forEach(([x, y], i) => add(g, S(r * (1 - Math.abs(i - 2) * 0.12), 9, 7), color, [x, y, 0]));
  add(g, new THREE.TorusGeometry(0.045, 0.02, 5, 10, Math.PI * 1.5), color, [-0.03, 0.05, 0], [1, 1, 1], [0, 0, 1.2]);
  const hx = 0.02;
  const hy = 0.47;
  add(g, S(r * 0.9, 9, 7), color, [hx, hy, 0]);
  add(g, C(0.016, 0.022, 0.1, 6), color, [hx + 0.08, hy - 0.02, 0], [1, 1, 1], [0, 0, Math.PI / 2 - 0.2]);
  add(g, K(r * 0.35, r * 0.9, 4), o.fins ?? color, [hx - 0.02, hy + r * 0.9, 0], [1, 1, 0.5]);
  add(g, K(r * 0.5, r * 1.1, 4), o.fins ?? color, [-0.05, 0.28, 0], [1, 1, 0.3], [0, 0, 1.6]);
  eyes(g, hx, hy, r * 0.9, { spread: 0.6, up: 0.2, size: 0.3 });
}

// ---------- reptiles and frogs ----------
function reptile(g, o) {
  const { color } = o;
  const len = o.len ?? 0.6;
  const h = o.h ?? 0.1;
  const w = o.w ?? 0.18;
  const leg = h * 0.6;
  add(g, S(1, 12, 8), color, [0, leg + h * 0.4, 0], [len * 0.32, h * 0.5, w * 0.5]);
  if (o.belly) add(g, S(1, 10, 6), o.belly, [0, leg + h * 0.2, 0], [len * 0.28, h * 0.3, w * 0.42]);
  add(g, K(w * 0.35, len * 0.55, 6), color, [-len * 0.55, leg + h * 0.3, 0], [1, 1, 0.6], [0, 0, Math.PI / 2]);
  const snout = o.snout ?? 0.3;
  const hx = len * 0.38;
  const hy = leg + h * 0.5;
  add(g, S(1, 10, 7), color, [hx, hy, 0], [h * 0.9 + snout * 0.25, h * 0.55, w * 0.38]);
  sides((s) => {
    add(g, S(h * 0.2, 7, 5), color, [hx - h * 0.1, hy + h * 0.4, s * w * 0.18]);
    add(g, S(h * 0.13, 7, 5), INK, [hx - h * 0.02, hy + h * 0.5, s * w * 0.2]);
    add(g, S(h * 0.05, 5, 4), SHINE, [hx + h * 0.06, hy + h * 0.56, s * w * 0.21]);
  });
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    add(g, C(0.022, 0.018, w * 0.5, 5), color, [sx * len * 0.18, leg * 0.6, sz * w * 0.55], [1, 1, 1], [sz * 1.1, 0, 0]);
  }
  if (o.ridges) for (let i = 0; i < 7; i++) add(g, K(0.018, 0.04, 4), o.ridges, [len * 0.2 - i * len * 0.1, leg + h * 0.88 - Math.max(0, i - 3) * 0.012, 0]);
}

function turtle(g, o) {
  const { color } = o;
  const r = o.r ?? 0.18;
  const shell = new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2);
  add(g, shell, color, [0, r * 0.2, 0], [1.2, 0.75, 1]);
  add(g, C(r * 1.2, r * 1.2, 0.03, 12), o.belly ?? color, [0, r * 0.2, 0], [1, 1, 0.85]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    add(g, S(r * 0.28, 6, 4), o.plates ?? color, [Math.cos(a) * r * 0.55, r * 0.66, Math.sin(a) * r * 0.45], [1, 0.35, 1]);
  }
  add(g, S(r * 0.3, 6, 4), o.plates ?? color, [0, r * 0.93, 0], [1, 0.3, 1]);
  const skin = o.skin ?? '#9bbf7a';
  const hr = r * 0.32;
  add(g, S(hr, 9, 7), skin, [r * 1.3, r * 0.32, 0], [1.2, 1, 1]);
  eyes(g, r * 1.3, r * 0.32, hr, { spread: 0.55, up: 0.3, size: 0.24 });
  const limb = o.flippers ? [r * 0.55, 0.02, r * 0.22] : [r * 0.22, r * 0.16, r * 0.22];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    add(g, S(1, 7, 5), skin, [sx * r * 0.7, r * 0.12, sz * r * 0.85], limb, [0, sz * sx * (o.flippers ? -0.6 : 0), 0]);
  }
}

function frog(g, o) {
  const { color } = o;
  const r = o.r ?? 0.11;
  add(g, S(r, 10, 8), color, [0, r * 0.65, 0], [1.2, 0.75, 1]);
  if (o.belly) add(g, S(r * 0.8, 10, 8), o.belly, [r * 0.3, r * 0.5, 0], [1, 0.6, 0.9]);
  sides((s) => {
    add(g, S(r * 0.38, 8, 6), color, [r * 0.55, r * 1.15, s * r * 0.45]);
    add(g, S(r * 0.24, 8, 6), INK, [r * 0.72, r * 1.22, s * r * 0.5]);
    add(g, S(r * 0.09, 5, 4), SHINE, [r * 0.86, r * 1.3, s * r * 0.52]);
    add(g, S(1, 8, 6), color, [-r * 0.55, r * 0.3, s * r * 0.75], [r * 0.6, r * 0.3, r * 0.35]);
    add(g, C(0.016, 0.016, r * 0.6, 5), color, [r * 0.75, r * 0.25, s * r * 0.55], [1, 1, 1], [0, 0, 0.3]);
  });
  add(g, B(r * 0.05, r * 0.03, r * 0.9), INK, [r * 1.17, r * 0.6, 0]);
}

// ---------- small creatures ----------
function hedgehog(g, o) {
  const { color } = o;
  const r = o.r ?? 0.13;
  add(g, S(r, 10, 8), color, [0, r * 0.75, 0], [1.2, 0.85, 1]);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const up = 0.3 + (i % 3) * 0.25;
    const dir = new THREE.Vector3(-Math.abs(Math.cos(a)) * 0.6 - 0.2, up, Math.sin(a)).normalize();
    const spike = add(g, K(0.03, 0.09, 4), o.spikes ?? color, [dir.x * r * 1.05, r * 0.75 + dir.y * r * 0.8, dir.z * r * 0.9]);
    spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  }
  add(g, K(r * 0.42, r * 0.8, 7), o.face ?? color, [r * 1.15, r * 0.6, 0], [1, 1, 1], [0, 0, -Math.PI / 2]);
  nose(g, r * 1.55, r * 0.6, r * 0.12);
  eyes(g, r * 0.95, r * 0.75, r * 0.4, { spread: 0.6, up: 0.35, size: 0.28 });
}

function insect(g, o) {
  const { color } = o;
  const wings = o.wings ?? '#e8f3f7';
  if (o.kind === 'butterfly') {
    add(g, C(0.014, 0.014, 0.16, 5), INK, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
    sides((s) => {
      add(g, S(1, 10, 6), wings, [0.03, 0.005, s * 0.1], [0.08, 0.01, 0.1], [0, s * 0.3, 0]);
      add(g, S(1, 10, 6), o.wings2 ?? wings, [-0.05, 0.004, s * 0.07], [0.055, 0.01, 0.065], [0, s * -0.4, 0]);
      add(g, S(0.018, 6, 4), o.dots ?? SHINE, [0.05, 0.015, s * 0.14]);
      add(g, C(0.004, 0.004, 0.08, 4), INK, [0.1, 0.03, s * 0.025], [1, 1, 1], [s * 0.4, 0, -1.1]);
    });
    eyes(g, 0.08, 0, 0.02, { spread: 0.7, up: 0.1, size: 0.5 });
    return;
  }
  add(g, C(0.014, 0.01, 0.22, 5), color, [-0.1, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  add(g, S(0.03, 8, 6), color, [0.02, 0, 0], [1.3, 1, 1]);
  add(g, S(0.025, 8, 6), color, [0.07, 0.005, 0]);
  eyes(g, 0.07, 0.005, 0.025, { spread: 0.6, up: 0.2, size: 0.55 });
  sides((s) => {
    add(g, S(1, 8, 4), wings, [0.03, 0.02, s * 0.1], [0.025, 0.004, 0.1], [0, s * 0.25, 0]);
    add(g, S(1, 8, 4), wings, [-0.01, 0.02, s * 0.09], [0.022, 0.004, 0.09], [0, s * -0.25, 0]);
  });
}

/** Body plans by name. Each builds into a group from its parameters. */
export const PLANS = { quad, bird, primate, hopper, seal, whale, fish, seahorse, reptile, turtle, frog, hedgehog, insect };

/** The animal as a group of plain meshes (for the animal page, where parts may move on their own later). */
export function buildAnimal(body) {
  const plan = PLANS[body.plan];
  if (!plan) throw new Error(`Unknown body plan "${body.plan}"`);
  const group = new THREE.Group();
  plan(group, body);
  return group;
}

/**
 * The animal as one geometry (position, normal, colour; not indexed), its colours softened and baked
 * into the vertices. The island draws all of them in one BatchedMesh.
 */
export function animalGeometry(body) {
  const merged = mergeByMaterial(soften(buildAnimal(body)), { paint: true });
  if (merged.children.length !== 1) throw new Error(`${body.plan}: expected one painted mesh, got ${merged.children.length}`);
  const { geometry } = merged.children[0];
  merged.children[0].material.dispose();
  return geometry;
}
```

- [ ] **Step 4: Run the test**

```bash
npx vitest run tests/unit/animal-plans.test.js
```
Expected: all PASS (3 tests for each of the 47 animals).

- [ ] **Step 5: Look at them.** Quality matters here (spec §5.1: as close to Ola as the size allows). Render a line-up and check every animal is recognisable: necks and tails join the body, faces have two eyes with highlights, colours are soft. A quick way: a throwaway `zz-lineup.html` + module under the Vite dev server that builds `animalGeometry(a.body)` for every `ANIMALS` entry in a grid with the island's lights, screenshot it with Playwright, then delete the files. Fix shapes in `plans.js` if needed; keep the tests passing.

- [ ] **Commit**

```bash
git add src/animals/plans.js tests/unit/animal-plans.test.js
git commit -m "Animal body plans: 13 shared plans build all 47 animals as one painted geometry each

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 6: Animal motion and the herd

**Files:**
- Create: `src/animals/motion.js`, `src/animals/herd.js`
- Test: `tests/unit/animal-motion.test.js`, `tests/unit/herd.test.js`

- [ ] **Step 1: Write the failing tests.** Create `tests/unit/animal-motion.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { idlePose, FLY_HEIGHT, swimY } from '../../src/animals/motion.js';
import { SEA_Y } from '../../src/island/shape.js';

describe('idlePose', () => {
  it('lets standing animals breathe and look around, in place', () => {
    const poses = [0, 1, 2, 3, 4, 5, 6, 7].map((t) => idlePose('stand', t, 0.5));
    for (const p of poses) expect([p.dx, p.dy, p.dz]).toEqual([0, 0, 0]);
    expect(new Set(poses.map((p) => p.sy.toFixed(3))).size).toBeGreaterThan(1);
    for (const p of poses) expect(Math.abs(p.yaw)).toBeLessThanOrEqual(0.25);
  });

  it('flies fliers in a circle high over their spot, facing along it', () => {
    for (const t of [0, 1.3, 4]) {
      const p = idlePose('fly', t, 1);
      expect(Math.hypot(p.dx, p.dz)).toBeCloseTo(0.5, 5);
      expect(p.dy).toBeGreaterThan(FLY_HEIGHT - 0.06);
    }
  });

  it('swims swimmers in a loop at the surface', () => {
    const p = idlePose('swim', 2, 0);
    expect(Math.hypot(p.dx, p.dz)).toBeCloseTo(0.4, 5);
    expect(Math.abs(p.dy)).toBeLessThan(0.02);
  });

  it('hops hoppers now and then', () => {
    const heights = Array.from({ length: 50 }, (_, i) => idlePose('hop', i * 0.05, 0).dy);
    expect(Math.max(...heights)).toBeGreaterThan(0.05);
    expect(heights.filter((h) => h === 0).length).toBeGreaterThan(20);
  });

  it('rests with reduced motion: the same pose at every time', () => {
    for (const moves of ['stand', 'hop', 'fly', 'swim']) {
      expect(idlePose(moves, 3, 1, { still: true }), moves).toEqual(idlePose(moves, 9, 1, { still: true }));
    }
  });
});

describe('swimY', () => {
  it('keeps a swimmer’s back just above the water', () => {
    expect(swimY(0.2)).toBeCloseTo(SEA_Y - 0.06);
  });
});
```

Create `tests/unit/herd.test.js`:

```js
// All the island's animals in one BatchedMesh (spec Animals §4.4–4.6).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ANIMALS } from '../../src/content/client.js';
import { createHerd, ISLAND_SCALE } from '../../src/animals/herd.js';
import { drawCalls } from '../../src/core/draw-calls.js';
import { seeded } from '../../src/core/random.js';

const DAY = { weather: 'sun', time: 'day' };
const NIGHT = { weather: 'sun', time: 'night' };
const list = Object.values(ANIMALS).map((a, i) => ({ ...a, hidden: Boolean(a.hidden), x: (i % 7) * 1.5, z: Math.floor(i / 7) * 1.5, ground: 0 }));
const make = (opts = {}) => createHerd(list, { sky: DAY, rand: seeded(3), ...opts });
const down = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0));

describe('createHerd', () => {
  it('draws every animal in one call', () => {
    const herd = make();
    expect(herd.mesh).toBeInstanceOf(THREE.BatchedMesh);
    expect(herd.animals).toHaveLength(list.length);
    expect(drawCalls(herd.mesh)).toBe(1);
  });

  it('keeps night animals away by day, and brings them out at night over a moment', () => {
    const herd = make();
    expect(herd.isOut('owl')).toBe(false);
    expect(herd.isOut('lion')).toBe(true);
    herd.setSky(NIGHT);
    expect(herd.isOut('owl')).toBe(true);
    herd.update(0.3);
    const owl = herd.animals.find((a) => a.slug === 'owl');
    expect(owl.out).toBeGreaterThan(0);
    expect(owl.out).toBeLessThan(1);
    herd.update(1);
    expect(owl.out).toBe(1);
  });

  it('brings the frog out in the rain', () => {
    const herd = make();
    expect(herd.isOut('frog')).toBe(false);
    herd.setSky({ weather: 'rain', time: 'day' }, { instant: true });
    expect(herd.isOut('frog')).toBe(true);
  });

  it('tucks hidden animals down until found, and remembers met ones', () => {
    const herd = make({ met: ['lynx'] });
    expect(herd.isHiding('arctic-fox')).toBe(true);
    expect(herd.isHiding('lynx')).toBe(false);
    expect(herd.isHiding('lion')).toBe(false);
    const before = herd.top('arctic-fox').y;
    expect(herd.find('arctic-fox', { instant: true })).toBe(true);
    expect(herd.find('arctic-fox')).toBe(false);
    expect(herd.isHiding('arctic-fox')).toBe(false);
    expect(herd.top('arctic-fox').y).toBeGreaterThan(before);
  });

  it('picks the animal under a ray, but not one that is away', () => {
    const herd = make();
    herd.update(0);
    const lion = herd.animals.find((a) => a.slug === 'lion');
    expect(herd.pick(down(lion.x, lion.z))).toBe('lion');
    const owl = herd.animals.find((a) => a.slug === 'owl');
    expect(herd.pick(down(owl.x, owl.z))).toBeNull();
  });

  it('gives a label point just above each animal', () => {
    const herd = make();
    const lion = herd.animals.find((a) => a.slug === 'lion');
    const top = herd.top('lion');
    expect(top.y).toBeGreaterThan(lion.height * lion.scale * 0.9);
    expect(lion.scale).toBeCloseTo(lion.body.size * ISLAND_SCALE);
  });

  it('rests every animal with reduced motion', () => {
    const herd = make();
    herd.setStill(true);
    const a = herd.top('golden-eagle');
    herd.update(3);
    expect(herd.top('golden-eagle')).toEqual(a);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

```bash
npx vitest run tests/unit/animal-motion.test.js tests/unit/herd.test.js
```
Expected: FAIL: cannot find the modules.

- [ ] **Step 3: Write the idle poses.** Create `src/animals/motion.js`:

```js
// How animals move on the island when left alone (spec Animals §5.1): pure poses over time, no state.
import { SEA_Y } from '../island/shape.js';

export const FLY_HEIGHT = 0.9;   // fliers circle this high over their spot
const FLY_RADIUS = 0.5;
const SWIM_RADIUS = 0.4;

/**
 * Offset and turn for an animal at time t (seconds): { dx, dy, dz, yaw, sy }.
 * `moves` is 'stand' (breathes, looks around), 'hop', 'fly' (circles in the air) or 'swim' (loops at the surface).
 * `phase` (0..2π) keeps animals out of step. With `still` (reduced motion) every pose is its resting one.
 */
export function idlePose(moves, t, phase, { still = false } = {}) {
  const time = still ? 0 : t;
  if (moves === 'fly' || moves === 'swim') {
    const speed = moves === 'fly' ? 0.6 : 0.35;
    const r = moves === 'fly' ? FLY_RADIUS : SWIM_RADIUS;
    const a = time * speed + phase;
    return {
      dx: Math.cos(a) * r,
      dy: moves === 'fly' ? FLY_HEIGHT + Math.sin(time * 2 + phase) * 0.05 : Math.sin(time * 1.4 + phase) * 0.015,
      dz: Math.sin(a) * r,
      yaw: -a - Math.PI,                      // faces along the circle (it turns anticlockwise seen from above)
      sy: 1,
    };
  }
  if (moves === 'hop') {
    const k = ((time * 0.4 + phase / (2 * Math.PI)) % 1) * 4;   // one hop in every 2.5 s
    return { dx: 0, dy: k < 1 ? Math.sin(k * Math.PI) * 0.09 : 0, dz: 0, yaw: 0, sy: 1 };
  }
  return {
    dx: 0,
    dy: 0,
    dz: 0,
    yaw: Math.sin(time * 0.45 + phase) * 0.25 * Math.max(0, Math.sin(time * 0.2 + phase * 2)),   // looks around now and then
    sy: 1 + Math.sin(time * 2 + phase) * 0.025,                                                // breathes
  };
}

/** Resting height of a swimmer: its back just above the water. */
export const swimY = (height) => SEA_Y - height * 0.3;
```

- [ ] **Step 4: Write the herd.** Create `src/animals/herd.js`:

```js
// The island's animals (spec Animals §4.4–4.6): every one in a single BatchedMesh (one draw call),
// each with its own pose. Hidden animals sit tucked down until found; `when` animals come and go with the sky.
import * as THREE from 'three';
import { animalGeometry } from './plans.js';
import { idlePose, swimY } from './motion.js';
import { matchesWhen } from '../app/quests.js';

export const ISLAND_SCALE = 0.8;
const TUCK = 0.35;            // a hidden animal sinks by this share of its height
const COME_SECONDS = 0.6;     // scaling in or out when the sky changes
const POP_SECONDS = 0.45;     // popping up when found

/**
 * @param animals [{ slug, body, moves?, hidden?, when?, x, z, ground }] (ground = height of the land under it)
 * @param options.met slugs already met (hidden ones among them start found)
 * @param options.sky the starting sky
 */
export function createHerd(animals, { met = [], sky, rand = Math.random } = {}) {
  const geometries = animals.map((a) => animalGeometry(a.body));
  const vertices = geometries.reduce((n, g) => n + g.getAttribute('position').count, 0);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
  const mesh = new THREE.BatchedMesh(animals.length, vertices, vertices, material);
  mesh.name = 'Herd';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.perObjectFrustumCulled = false;   // poses move every frame; the herd is small

  const found = new Set(met);
  const list = animals.map((a, i) => {
    const geometry = geometries[i];
    geometry.computeBoundingBox();
    const height = geometry.boundingBox.max.y - geometry.boundingBox.min.y;
    const id = mesh.addInstance(mesh.addGeometry(geometry));
    const moves = a.moves ?? 'stand';
    const out = matchesWhen(a.when, sky) ? 1 : 0;
    return {
      ...a,
      id,
      moves,
      height,
      scale: (a.body.size ?? 1) * ISLAND_SCALE,
      baseY: moves === 'swim' ? swimY(height * (a.body.size ?? 1) * ISLAND_SCALE) : a.ground,
      yaw: -Math.PI / 4 + (rand() - 0.5) * 1.1,      // roughly toward the camera, each a little different
      phase: rand() * Math.PI * 2,
      out,
      goal: out,
      tuck: a.hidden && !found.has(a.slug) ? 1 : 0,
      pop: 1,
    };
  });
  for (const g of geometries) g.dispose();
  const bySlug = new Map(list.map((a) => [a.slug, a]));
  const byId = new Map(list.map((a) => [a.id, a]));

  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  let time = 0;
  let still = false;

  /** Where an animal is now (island space), and how big. */
  function pose(a) {
    const p = idlePose(a.moves, time, a.phase, { still });
    const bounce = a.pop < 1 ? Math.sin(a.pop * Math.PI) * 0.12 : 0;
    const size = a.scale * Math.max(a.out, 1e-4);
    position.set(a.x + p.dx, a.baseY + p.dy - a.tuck * TUCK * a.height * a.scale + bounce, a.z + p.dz);
    rotation.setFromAxisAngle(up, (a.moves === 'fly' || a.moves === 'swim' ? 0 : a.yaw) + p.yaw);
    scale.set(size, size * p.sy, size);
    return matrix.compose(position, rotation, scale);
  }

  function write() {
    for (const a of list) {
      mesh.setMatrixAt(a.id, pose(a));
      mesh.setVisibleAt(a.id, a.out > 1e-3);
    }
  }
  write();

  return {
    mesh,
    animals: list,
    /** True when the animal shows now (its `when` matches the sky). */
    isOut: (slug) => (bySlug.get(slug)?.goal ?? 0) === 1,
    /** True when the animal is hidden and not found yet. */
    isHiding: (slug) => {
      const a = bySlug.get(slug);
      return Boolean(a?.hidden) && !found.has(slug);
    },
    /** Find a hidden animal: it pops up. True the first time. */
    find(slug, { instant = false } = {}) {
      const a = bySlug.get(slug);
      if (!a?.hidden || found.has(slug)) return false;
      found.add(slug);
      a.tuck = 0;
      a.pop = instant ? 1 : 0;
      if (instant) write();
      return true;
    },
    /** The sky changed: animals with a `when` come or go (at once with `instant`). */
    setSky(next, { instant = false } = {}) {
      for (const a of list) {
        a.goal = matchesWhen(a.when, next) ? 1 : 0;
        if (instant) a.out = a.goal;
      }
      if (instant) write();
    },
    /** The animal hit by a ray, or null (only animals that are out). */
    pick(raycaster) {
      const hit = raycaster.intersectObject(mesh, false).find((h) => byId.get(h.batchId)?.out > 0.5);
      return hit ? byId.get(hit.batchId).slug : null;
    },
    /** Label point above an animal, in island space. */
    top(slug) {
      const a = bySlug.get(slug);
      pose(a);
      return position.clone().add(new THREE.Vector3(0, a.height * a.scale + 0.06, 0));
    },
    /** Motion on or off (reduced motion): off puts every animal in its resting pose. */
    setStill(on) {
      still = on;
      write();
    },
    update(dt) {
      time += dt;
      for (const a of list) {
        if (a.out !== a.goal) a.out = a.goal > a.out ? Math.min(1, a.out + dt / COME_SECONDS) : Math.max(0, a.out - dt / COME_SECONDS);
        if (a.pop < 1) a.pop = Math.min(1, a.pop + dt / POP_SECONDS);
      }
      write();
    },
    dispose() {
      mesh.dispose();
      material.dispose();
    },
  };
}
```

- [ ] **Step 5: Run the tests**

```bash
npx vitest run tests/unit/animal-motion.test.js tests/unit/herd.test.js
```
Expected: all PASS.

- [ ] **Commit**

```bash
git add src/animals tests/unit/animal-motion.test.js tests/unit/herd.test.js
git commit -m "The herd: every island animal in one BatchedMesh, breathing, hopping, flying and swimming

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 7: The Animals island scene

**Files:**
- Create: `src/scenes/habitats.js`
- Test: `tests/unit/habitats-scene.test.js`

The scene has the same view interface as `src/scenes/island.js` (labels, anchors, taps, sky, feathers, turning, resize, update, dispose), minus the boat trip, plus `goTo(habitat | null)`, `habitat`, `find(slug)` and `meet(slug)`.

- [ ] **Step 1: Write the failing test.** Create `tests/unit/habitats-scene.test.js`:

```js
// The Animals island scene (spec Animals §4).
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createScene, HABITAT_ZOOM, GLIDE_SECONDS, wholeZoom } from '../../src/scenes/habitats.js';
import { drawCalls } from '../../src/core/draw-calls.js';
import { SECTIONS } from '../../src/content/client.js';
import { createLand } from '../../src/habitats/land.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 1280, height: 800 };
const RECT = { left: 0, top: 0, ...SIZE };
const land = createLand(SECTIONS.animals.island.habitats);
const make = (opts = {}) => createScene({ ...SIZE, section: 'animals', base: '/curiola/', ...opts });
const ids = (view) => view.labelItems.map((i) => i.id);

/** Screen point of an island point in the view's camera (client coordinates for pickAt). */
function screenOf(view, x, y, z) {
  view.scene.updateMatrixWorld(true);
  view.camera.updateMatrixWorld();
  const p = new THREE.Vector3(x, y, z).applyMatrix4(view.scene.getObjectByName('AnimalsIsland').matrixWorld).project(view.camera);
  return [((p.x + 1) / 2) * SIZE.width, ((1 - p.y) / 2) * SIZE.height];
}

describe('the whole island', () => {
  const view = make();
  view.update(0);

  it('has the tile, the ground, props, the herd and Ola', () => {
    for (const name of ['Tile', 'HabitatGround', 'HabitatProps', 'Herd', 'Ola']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    expect(view.altitude).toBe('land');
    expect(view.habitat).toBeNull();
    expect(view.camera.zoom).toBe(wholeZoom(SIZE.width / SIZE.height));
  });

  it('labels every habitat with an emoji pin that links to its page', () => {
    const pins = view.labelItems.filter((i) => i.kind === 'pin');
    expect(pins).toHaveLength(14);
    expect(pins.find((p) => p.id === 'habitat:savanna')).toEqual({ id: 'habitat:savanna', kind: 'pin', text: '🌾', label: 'Savanna', href: '/curiola/animals/savanna/' });
  });

  it('anchors a point for every pin and for Ola', () => {
    const points = view.anchors(SIZE);
    for (const id of ids(view)) expect(points.find((p) => p.id === id), id).toBeTruthy();
    expect(points.find((p) => p.id === 'ola').visible).toBe(true);
  });

  it('knows which habitat a tap on the ground is', () => {
    const h = land.byId.get('desert');
    expect(view.pickAt(...screenOf(view, h.x, land.heightAt(h.x, h.z), h.z), RECT)).toBe('habitat:desert');
  });
});

describe('gliding into a habitat', () => {
  it('zooms in over the glide, names the animals that are out, and 👀 marks the hidden one', () => {
    const view = make();
    view.update(0);
    const trip = view.goTo('savanna');
    expect(trip).toBeTruthy();
    expect(view.habitat).toBe('savanna');
    view.update(GLIDE_SECONDS / 2);
    expect(view.camera.zoom).toBeGreaterThan(1.1);
    expect(view.camera.zoom).toBeLessThan(HABITAT_ZOOM);
    view.update(GLIDE_SECONDS);
    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
    expect(ids(view)).toEqual(['animal:lion', 'animal:giraffe', 'animal:elephant', 'animal:zebra', 'peek:meerkat']);
    expect(view.goTo('savanna')).toBeNull();                 // already there
  });

  it('starts in a habitat on its page, and glides back out', () => {
    const view = make({ level: 'habitat', slug: 'woodland' });
    view.update(0);
    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
    expect(ids(view)).not.toContain('animal:owl');            // the owl sleeps by day
    view.goTo(null);
    view.update(GLIDE_SECONDS + 0.1);
    expect(view.habitat).toBeNull();
    expect(ids(view)).toContain('habitat:woodland');
  });

  it('brings night animals out when the sky turns to night', () => {
    const view = make({ level: 'habitat', slug: 'woodland', sky: { weather: 'sun', time: 'night' } });
    view.update(0);
    expect(ids(view)).toContain('animal:owl');
  });

  it('finds a hidden animal: its 👀 becomes its name', () => {
    const view = make({ level: 'habitat', slug: 'savanna' });
    view.update(0);
    expect(view.find('meerkat')).toBe(true);
    expect(view.find('meerkat')).toBe(false);
    expect(ids(view)).toContain('animal:meerkat');
    expect(view.labelItems.find((i) => i.id === 'animal:meerkat').found).toBe(true);
  });

  it('remembers met animals: found hidden ones start found, tapped ones get a star', () => {
    const view = make({ level: 'habitat', slug: 'savanna', met: ['meerkat', 'lion'] });
    view.update(0);
    expect(ids(view)).toContain('animal:meerkat');
    expect(view.labelItems.find((i) => i.id === 'animal:lion').found).toBe(true);
  });

  it('puts Ola in the last habitat visited, or an animal’s habitat', () => {
    const at = (view) => view.anchors(SIZE).find((p) => p.id === 'ola');
    const home = make();
    const desert = make({ at: 'desert' });
    const camel = make({ at: 'camel' });
    for (const v of [home, desert, camel]) v.update(0);
    expect(at(desert)).toEqual(at(camel));
    expect(at(desert)).not.toEqual(at(home));
  });
});

describe('feathers and sky', () => {
  it('shows a feather only in its sky, and collects it once', () => {
    const view = make({ sky: { weather: 'snow', time: 'day' } });
    view.update(0);
    expect(ids(view)).toContain('feather:peak');
    expect(ids(view)).not.toContain('feather:cactus');
    expect(view.collectFeather('peak')).toBe(true);
    expect(view.collectFeather('peak')).toBe(false);
    expect(ids(view)).not.toContain('feather:peak');
  });

  it('paints the page sky', () => {
    const view = make({ sky: { weather: 'sun', time: 'night' } });
    expect(view.sky).toEqual({ weather: 'sun', time: 'night' });
    expect(view.skyColors.top).toMatch(/^#/);
  });
});

const SKIES = ['morning', 'day', 'sunset', 'night'].flatMap((time) => ['sun', 'rain', 'snow'].map((weather) => [time, weather]));

describe('the Animals island (spec §14: at most 60 draw calls)', () => {
  it.each(SKIES)('stays within budget at %s in %s, whole and in a habitat', (time, weather) => {
    for (const opts of [{}, { level: 'habitat', slug: 'rainforest' }]) {
      const view = make({ sky: { time, weather }, ...opts });
      view.update(0);
      view.update(2);
      expect(drawCalls(view.scene)).toBeLessThanOrEqual(60);
      view.dispose();
    }
  });
});
```

- [ ] **Step 2: Run it to see it fail**

```bash
npx vitest run tests/unit/habitats-scene.test.js
```
Expected: FAIL: cannot find `src/scenes/habitats.js`.

- [ ] **Step 3: Write the scene.** Create `src/scenes/habitats.js`:

```js
// The Animals island (spec Animals §4): habitats that melt into each other, their animals, and Ola.
// Tap a habitat to glide in; inside, animals have name tags and hidden ones a 👀.
import * as THREE from 'three';
import { SECTIONS, ANIMALS } from '../content/client.js';
import { buildTile } from '../island/diorama.js';
import { createLand } from '../habitats/land.js';
import { buildGround } from '../habitats/ground.js';
import { buildProps } from '../habitats/props.js';
import { animalSpots, olaSpot } from '../habitats/layout.js';
import { createHerd } from '../animals/herd.js';
import { flyArc } from '../island/travel.js';
import { createTrip, easeInOut, easeOut } from '../core/trip.js';
import { createTurntable } from '../earth/controls.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';
import { DEFAULT_SKY, skyLook } from '../island/sky.js';
import { setSnow, setRainGrey } from '../island/looks.js';
import { createRain, createSnow } from '../island/weather.js';
import { createNight } from '../island/night.js';
import { createSkyBlend } from '../island/sky-blend.js';
import { createFeather } from '../island/feather.js';
import { visibleFeathers, islandFeather } from '../app/quests.js';
import { viewHeight, startTurn } from './island.js';

const LOOK = new THREE.Vector3(0.4, 0.1, 0.4);
const CAMERA_OFFSET = new THREE.Vector3(20, 20, 20).sub(LOOK);
/** Zoom for the whole island: it is smaller than Nature's, so come a little closer on wide screens (narrow ones need the sea habitats in view). */
export const wholeZoom = (aspect) => (aspect < 1.2 ? 1 : 1.1);
export const HABITAT_ZOOM = 2.8;                      // orthographic zoom inside a habitat
export const GLIDE_SECONDS = 1.2;
const OLA_SCALE = 0.45;
const HEAD = new THREE.Vector3(0, 0.6, 0);
const FACE_CAMERA = Math.PI / 4;

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/**
 * @param habitat the habitat to start in (a habitat page), or null for the whole island
 * @param at where Ola last was: a habitat id (or an animal slug, then its habitat)
 * @param met animal slugs already met (found hidden animals stay found)
 */
export function createScene({
  width,
  height,
  section = 'animals',
  level = 'section',
  slug = null,
  base = '/',
  at = null,
  start = null,
  met = [],
  sky: startSky = DEFAULT_SKY,
  feathersFound = [],
  onPick = () => {},
  reduceMotion = prefersReducedMotion,
  sections = SECTIONS,
  animals = ANIMALS,
}) {
  const data = sections[section];
  const land = createLand(data.island.habitats);
  const habitatOf = new Map(data.island.habitats.flatMap((h) => h.animals.map((a) => [a, h.id])));

  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3);
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.position.set(6, 10, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.5, far: 60 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(hemi, sun);

  const world = new THREE.Group();
  world.name = 'AnimalsIsland';
  scene.add(world);
  world.add(soften(buildTile()));
  const ground = buildGround(land);
  world.add(ground);

  // Animals first, so props keep clear of them.
  const placed = [];
  for (const h of land.habitats) {
    const spots = animalSpots(land, h, h.animals.length);
    h.animals.forEach((s, i) => {
      const a = animals[s];
      placed.push({ ...a, slug: s, habitat: h.id, x: spots[i].x, z: spots[i].z, ground: land.heightAt(spots[i].x, spots[i].z), hidden: Boolean(a.hidden) });
    });
  }
  const olaSpots = new Map(land.habitats.map((h) => [h.id, olaSpot(land, h, placed.filter((a) => a.habitat === h.id))]));
  const keepOut = [
    ...placed.map((a) => ({ x: a.x, z: a.z, r: 0.45 })),
    ...[...olaSpots.values()].map((p) => ({ x: p.x, z: p.z, r: 0.55 })),
    ...(data.feathers ?? []).map((f) => ({ x: f.x, z: f.z, r: 0.3 })),
  ];
  world.add(buildProps(land, { rand: seeded(5), keepOut }).group);
  const herd = createHerd(placed, { met, sky: startSky, rand: seeded(17) });
  world.add(herd.mesh);

  const night = createNight({ rand: seeded(11) });
  world.add(night.group);

  const featherModels = new Map();
  for (const f of data.feathers ?? []) {
    const model = createFeather();
    model.position.set(f.x, f.y, f.z);
    model.userData.featherId = f.id;
    model.userData.baseY = f.y;
    model.visible = false;
    world.add(model);
    featherModels.set(f.id, model);
  }
  const collected = new Set(feathersFound);
  const sizeFeather = (model) => model.scale.setScalar(Math.max(easeOut(model.userData.grow ?? 1), 1e-3));

  // Ola: standing (awake or resting at night) or flying between habitats.
  const guide = createOla({ pose: 'wave' });
  const flyer = createOla({ pose: 'fly' });
  flyer.name = 'OlaFlying';
  flyer.visible = false;
  const resting = createOla({ pose: 'rest' });
  resting.name = 'OlaResting';
  resting.visible = false;
  for (const ola of [guide, flyer, resting]) {
    ola.scale.setScalar(OLA_SCALE);
    soften(ola);
    ola.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    world.add(ola);
  }
  const olas = [guide, flyer, resting];
  const olaMotions = olas.map((ola, i) => createOlaMotion(ola, { rand: seeded(21 + i) }));

  const habitatIds = new Set(land.habitats.map((h) => h.id));
  const startHabitat = level === 'habitat' && habitatIds.has(slug) ? slug : null;
  const lastHabitat = habitatIds.has(at) ? at : habitatOf.get(at) ?? null;
  let current = startHabitat;                              // the habitat in view, or null for the whole island
  let olaHabitat = current ?? lastHabitat ?? data.island.home.habitat;
  const standAt = (id) => {
    const p = olaSpots.get(id);
    return new THREE.Vector3(p.x, Math.max(land.heightAt(p.x, p.z), land.inland(p.x, p.z) > 0 ? 0 : -0.3), p.z);
  };

  let sky = { ...DEFAULT_SKY };
  function showStanding(position) {
    const sleepy = sky.time === 'night';
    guide.position.copy(position);
    resting.position.copy(position);
    guide.visible = !sleepy;
    resting.visible = sleepy;
    flyer.visible = false;
  }
  showStanding(standAt(olaHabitat));

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
  const lookNow = LOOK.clone();
  function aim({ zoom, look }) {
    lookNow.copy(look);
    camera.position.copy(look).add(CAMERA_OFFSET);
    camera.lookAt(look);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  let whole = wholeZoom(width / height);
  function frame(w, h) {
    const aspect = w / h;
    whole = wholeZoom(aspect);
    const vh = viewHeight(aspect);
    Object.assign(camera, { left: (-vh * aspect) / 2, right: (vh * aspect) / 2, top: vh / 2, bottom: -vh / 2 });
    camera.updateProjectionMatrix();
  }
  frame(width, height);
  const angles = { yaw: 0, tilt: 0 };

  /** Where the camera looks for a habitat (world space: the island may have turned), or the whole island. */
  function goalFor(id) {
    if (!id) return { zoom: whole, look: LOOK.clone() };
    const h = land.byId.get(id);
    world.rotation.y = angles.yaw;
    world.updateMatrixWorld(true);
    const y = h.sea ? 0 : Math.max(0, land.heightAt(h.x, h.z)) * 0.6;
    return { zoom: HABITAT_ZOOM, look: new THREE.Vector3(h.x, y, h.z).applyMatrix4(world.matrixWorld) };
  }

  const turn = startTurn(width / height, data.island);
  let turnOnLanding = start?.dive ? turn : 0;
  if (!start?.dive) {
    angles.yaw = -THREE.MathUtils.degToRad(turn);
    world.rotation.y = angles.yaw;
  }
  aim(goalFor(current));

  let turnTarget = null;
  let easedYaw = angles.yaw;
  let controls = null;
  let time = 0;
  let trip = null;
  let wasStill = false;

  // ---------- sky ----------
  let weather = null;
  let weatherKind = 'sun';
  let leaving = null;
  const blend = createSkyBlend(startSky);
  const onLand = (x, z) => land.inland(x, z) > 0.6 && land.heightAt(x, z) > -0.3;
  function makeWeather(kind) {
    if (kind === 'rain') return createRain({ rand: seeded(9), onLand, heightAt: land.heightAt, keepOut });
    if (kind === 'snow') return createSnow({ rand: seeded(9) });
    return null;
  }
  function dropWeather(effect) {
    world.remove(effect.group);
    disposeObject(effect.group);
  }
  function paintLook(state) {
    hemi.color.set(state.hemi.sky);
    hemi.groundColor.set(state.hemi.ground);
    hemi.intensity = state.hemi.intensity;
    sun.color.set(state.sun.color);
    sun.intensity = state.sun.intensity;
    sun.position.set(...state.sun.position);
    setSnow(world, state.snow);
    setRainGrey(world, state.rain);
    night.setAmount(state.night, state.night * (1 - state.rain - state.snow));
    weather?.setAmount(state[weatherKind]);
    leaving?.effect.setAmount(state[leaving.kind]);
  }
  function applySky(next, { instant = false } = {}) {
    sky = { weather: next.weather, time: next.time };
    if (sky.weather !== weatherKind) {
      const back = leaving?.kind === sky.weather ? leaving.effect : null;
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
    herd.setSky(sky, { instant });
    const showing = new Set(visibleFeathers(data, sky, [...collected]).map((f) => f.id));
    for (const [id, model] of featherModels) {
      if (showing.has(id) && !model.visible) {
        model.userData.grow = instant ? 1 : 0;
        sizeFeather(model);
      }
      model.visible = showing.has(id);
    }
    if (!trip) showStanding((guide.visible ? guide : resting).position.clone());
  }
  applySky(startSky, { instant: true });

  function turnBy(degrees) {
    turnTarget = (turnTarget ?? angles.yaw) - THREE.MathUtils.degToRad(degrees);
    if (reduceMotion()) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  // ---------- labels ----------
  const habitatName = (h) => `${h.name}`;
  function labelItems() {
    const items = [];
    if (!current) {
      for (const h of land.habitats) {
        items.push({ id: `habitat:${h.id}`, kind: 'pin', text: h.emoji, label: habitatName(h), href: `${base}${section}/${h.id}/` });
      }
    } else {
      for (const a of placed) {
        if (a.habitat !== current || !herd.isOut(a.slug)) continue;
        if (herd.isHiding(a.slug)) items.push({ id: `peek:${a.slug}`, kind: 'peek', text: '👀', label: 'Someone is hiding here' });
        else items.push({ id: `animal:${a.slug}`, kind: 'animal', text: a.name, found: met.includes(a.slug) });
      }
    }
    for (const [id, model] of featherModels) {
      if (model.visible) items.push({ id: `feather:${id}`, kind: 'feather', text: '🪶', label: 'Golden feather' });
    }
    return items;
  }
  const pinPoints = new Map(land.habitats.map((h) => [h.id, new THREE.Vector3(h.x, h.sea ? 0.35 : Math.max(0, land.heightAt(h.x, h.z)) + 0.6, h.z)]));

  function anchors(size) {
    world.updateMatrixWorld();
    camera.updateMatrixWorld();
    const points = [];
    if (!current) {
      for (const [id, p] of pinPoints) points.push({ id: `habitat:${id}`, position: p.clone().applyMatrix4(world.matrixWorld), visible: true });
    } else {
      for (const a of placed) {
        if (a.habitat !== current) continue;
        const position = herd.top(a.slug).applyMatrix4(world.matrixWorld);
        points.push({ id: `${herd.isHiding(a.slug) ? 'peek' : 'animal'}:${a.slug}`, position, visible: herd.isOut(a.slug) });
      }
    }
    const ola = flyer.visible ? flyer : resting.visible ? resting : guide;
    points.push({ id: 'ola', position: ola.position.clone().add(HEAD).applyMatrix4(world.matrixWorld), visible: true });
    for (const [id, model] of featherModels) {
      if (!model.visible) continue;
      points.push({ id: `feather:${id}`, position: model.position.clone().add(new THREE.Vector3(0, 0.45, 0)).applyMatrix4(world.matrixWorld), visible: true });
    }
    return projectAnchors(points, camera, size);
  }

  // ---------- taps ----------
  const raycaster = new THREE.Raycaster();
  /** What is under a tap: a feather, an animal (in the open habitat), or a habitat's ground. */
  function pickAt(clientX, clientY, rect) {
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    raycaster.setFromCamera(ndc, camera);
    const [feather] = raycaster.intersectObjects([...featherModels.values()].filter((m) => m.visible), true);
    if (feather) {
      let o = feather.object;
      while (o && !o.userData.featherId) o = o.parent;
      if (o) return `feather:${o.userData.featherId}`;
    }
    const animal = herd.pick(raycaster);
    if (animal && habitatOf.get(animal) === current) return `${herd.isHiding(animal) ? 'peek' : 'animal'}:${animal}`;
    const [hit] = raycaster.intersectObject(ground, false);
    if (!hit) return null;
    const p = world.worldToLocal(hit.point.clone());
    const h = land.habitatAt(p.x, p.z);
    return h && h.id !== current ? `habitat:${h.id}` : null;
  }

  // ---------- gliding between the whole island and habitats ----------
  function landTrips() {
    trip?.skip();
    if (turnTarget !== null) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  /** Glide to a habitat (id) or out to the whole island (null). Ola flies there too. Returns the trip, or null when already there. */
  function goTo(id) {
    landTrips();
    if (id === current && trip === null && camera.zoom === (id ? HABITAT_ZOOM : whole)) return null;
    current = id;
    const fromZoom = camera.zoom;
    const fromLook = lookNow.clone();
    const flight = id && id !== olaHabitat ? { from: (guide.visible ? guide : resting).position.clone(), to: standAt(id) } : null;
    if (flight) olaHabitat = id;
    if (controls) controls.enabled = false;
    const next = createTrip({
      duration: GLIDE_SECONDS,
      onUpdate: (t) => {
        const e = easeInOut(t);
        const goal = goalFor(current);
        aim({ zoom: THREE.MathUtils.lerp(fromZoom, goal.zoom, e), look: fromLook.clone().lerp(goal.look, e) });
        if (flight && t < 1) {
          flyer.position.copy(flyArc(flight.from, flight.to, e));
          flyer.rotation.y = Math.atan2(flight.to.x - flight.from.x, flight.to.z - flight.from.z);
          flyer.visible = true;
          guide.visible = false;
          resting.visible = false;
        }
        if (t < 1) return;
        trip = null;
        if (flight) {
          showStanding(flight.to);
          if (!reduceMotion()) (resting.visible ? olaMotions[2] : olaMotions[0]).squash();
        }
        if (controls) controls.enabled = true;
      },
    });
    trip = next;
    return next;
  }

  return {
    scene,
    camera,
    get labelItems() { return labelItems(); },
    get section() { return section; },
    /** The habitat in view, or null on the whole island. */
    get habitat() { return current; },
    get sky() { return { ...sky }; },
    get skyColors() {
      const { top, bottom } = skyLook(sky);
      return { top, bottom };
    },
    setSky(next) { applySky(next, { instant: reduceMotion() }); },
    collectFeather(id) {
      const model = featherModels.get(id);
      const key = islandFeather(data, { id });
      if (!model || collected.has(key)) return false;
      collected.add(key);
      model.visible = false;
      return true;
    },
    /** Find a hidden animal (its 👀 was tapped). True the first time. */
    find(slugToFind) {
      const done = herd.find(slugToFind, { instant: reduceMotion() });
      if (done) met.push(slugToFind);
      return done;
    },
    /** An animal was met (tapped): its tag gets the found look. */
    meet(slugMet) {
      if (!met.includes(slugMet)) met.push(slugMet);
    },
    anchors,
    pickAt,
    goTo,
    get altitude() { return 'land'; },
    get heading() { return THREE.MathUtils.radToDeg(-angles.yaw); },
    get turning() { return turnTarget !== null; },
    rotateBy(degrees) { turnBy(degrees); },
    /** Land any glide and show the current view (a page change was cut short). */
    reset() {
      landTrips();
      trip = null;
      aim(goalFor(current));
      if (controls) controls.enabled = true;
    },
    attach(element) {
      controls = createTurntable(element, angles, {
        tiltLimit: 0,
        idleSpin: 0,
        reduceMotion,
        onTap: (x, y) => {
          const id = pickAt(x, y, element.getBoundingClientRect());
          if (id) onPick(id);
        },
      });
      controls.enabled = !trip;
      return () => {
        controls?.detach();
        controls = null;
      };
    },
    resize(w, h) { frame(w, h); },
    update(dt) {
      time += dt;
      if (turnOnLanding) {
        turnBy(((turnOnLanding + 180) % 360) - 180);
        turnOnLanding = 0;
      }
      if (turnTarget !== null && angles.yaw !== easedYaw) turnTarget = null;
      if (trip) trip.advance(dt);
      else controls?.update(dt);
      if (turnTarget !== null) {
        angles.yaw += (turnTarget - angles.yaw) * (1 - Math.exp(-8 * dt));
        if (Math.abs(turnTarget - angles.yaw) < 1e-3) {
          angles.yaw = turnTarget;
          turnTarget = null;
        }
      }
      easedYaw = angles.yaw;
      world.rotation.y = angles.yaw;
      if (!trip && current) aim(goalFor(current));            // inside a habitat the camera follows it round as the island turns
      guide.rotation.y = FACE_CAMERA - angles.yaw;
      resting.rotation.y = FACE_CAMERA - angles.yaw;
      const still = reduceMotion();
      const landNow = still && blend.blending;
      if (landNow) blend.set(sky, { instant: true });
      if (landNow || blend.step(dt)) {
        paintLook(blend.state);
        if (!blend.blending && leaving) {
          dropWeather(leaving.effect);
          leaving = null;
        }
      }
      if (still !== wasStill) herd.setStill(still);
      if (still && !wasStill) {
        for (const m of olaMotions) m.rest();
        night.rest();
        for (const model of featherModels.values()) {
          model.userData.grow = 1;
          model.scale.setScalar(1);
        }
      }
      wasStill = still;
      if (!still) {
        herd.update(dt);
        for (let i = 0; i < olas.length; i++) if (olas[i].visible) olaMotions[i].update(dt);
        weather?.update(dt, time);
        leaving?.effect.update(dt, time);
        if (night.group.visible) night.update(dt, time);
        for (const model of featherModels.values()) {
          if (!model.visible) continue;
          model.rotation.y += dt * 1.2;
          model.position.y = model.userData.baseY + Math.sin(time * 2) * 0.05;
        }
      } else herd.update(0);
      for (const model of featherModels.values()) {
        if (!model.visible) continue;
        model.userData.grow = Math.min(1, (model.userData.grow ?? 1) + dt / 0.4);
        sizeFeather(model);
      }
    },
    dispose() {
      trip?.skip();
      controls?.detach();
      herd.dispose();
      disposeObject(scene);
    },
  };
}
```

- [ ] **Step 4: Run the tests**

```bash
npx vitest run
```
Expected: all PASS, including 12 skies × 2 views within 60 draw calls (the scene measures 13–19).

- [ ] **Commit**

```bash
git add src/scenes/habitats.js tests/unit/habitats-scene.test.js
git commit -m "The Animals island scene: pins, a glide into each habitat, hidden and night animals, feathers

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 8: Habitat pages

**Files:**
- Create: `src/pages/views/habitat.js`
- Modify: `src/pages/routes.js`, `src/pages/render.js`, `src/pages/views/section.js`, `src/styles/base.css`
- Test: `tests/unit/routes.test.js` (the rendered pages are checked in Task 12, once Animals is open)

- [ ] **Step 1: Write the failing test.** In `tests/unit/routes.test.js`, add before `describe('routeFromPath'`:

```js
describe('listRoutes with a habitats island', () => {
  it('adds a page per habitat after its section', () => {
    const habitats = {
      sections: {
        zoo: { id: 'zoo', status: 'open', things: [], island: { kind: 'habitats', habitats: [{ id: 'pond' }, { id: 'reef' }] } },
      },
      things: {},
    };
    expect(listRoutes(habitats)).toEqual([
      { kind: 'earth', path: '/' },
      { kind: 'section', path: '/zoo/', section: 'zoo' },
      { kind: 'habitat', path: '/zoo/pond/', section: 'zoo', slug: 'pond' },
      { kind: 'habitat', path: '/zoo/reef/', section: 'zoo', slug: 'reef' },
      { kind: 'list', path: '/list/' },
    ]);
  });
});
```

- [ ] **Step 2: Run it to see it fail**

```bash
npx vitest run tests/unit/routes.test.js
```
Expected: FAIL: no `habitat` routes.

- [ ] **Step 3: Add the routes and the page.**

Apply to `src/pages/routes.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/routes.js b/src/pages/routes.js
index dbc2bf4..63d1a97 100644
--- a/src/pages/routes.js
+++ b/src/pages/routes.js
@@ -6,7 +6,10 @@ export const NOT_FOUND = Object.freeze({ kind: 'not-found', path: '/404.html' })
 export function listRoutes(content) {
   const routes = [{ kind: 'earth', path: '/' }];
   for (const s of sectionsInOrder(content.sections)) {
-    if (s.status === 'open') routes.push({ kind: 'section', path: `/${s.id}/`, section: s.id });
+    if (s.status !== 'open') continue;
+    routes.push({ kind: 'section', path: `/${s.id}/`, section: s.id });
+    if (s.island?.kind !== 'habitats') continue;
+    for (const h of s.island.habitats) routes.push({ kind: 'habitat', path: `/${s.id}/${h.id}/`, section: s.id, slug: h.id });
   }
   for (const t of Object.values(content.things)) {
     routes.push({ kind: 'thing', path: `/things/${t.slug}/`, section: t.section, slug: t.slug });
```

Apply to `src/pages/render.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/render.js b/src/pages/render.js
index dfef4a6..edb864a 100644
--- a/src/pages/render.js
+++ b/src/pages/render.js
@@ -1,6 +1,7 @@
 import { layout } from './layout.js';
 import { earthView } from './views/earth.js';
 import { sectionView } from './views/section.js';
+import { habitatView } from './views/habitat.js';
 import { thingView } from './views/thing.js';
 import { listView } from './views/list.js';
 import { notFoundView } from './views/not-found.js';
@@ -8,6 +9,7 @@ import { notFoundView } from './views/not-found.js';
 const VIEWS = {
   earth: earthView,
   section: sectionView,
+  habitat: habitatView,
   thing: thingView,
   list: listView,
   'not-found': notFoundView,
```

Apply to `src/pages/views/section.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/views/section.js b/src/pages/views/section.js
index f848103..3f47000 100644
--- a/src/pages/views/section.js
+++ b/src/pages/views/section.js
@@ -2,13 +2,18 @@ import { esc, crumbTrail } from '../html.js';
 
 export function sectionView(route, content, base) {
   const s = content.sections[route.section];
-  const things = s.things
-    .map((slug) => content.things[slug])
-    .map(
-      (t) =>
-        `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
-    )
-    .join('');
+  // A habitats island lists its habitats; other islands list their things.
+  const things = s.island?.kind === 'habitats'
+    ? s.island.habitats
+      .map((h) => `<li><a class="thing-link" href="${esc(base)}${esc(s.id)}/${esc(h.id)}/"><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</a></li>`)
+      .join('')
+    : s.things
+      .map((slug) => content.things[slug])
+      .map(
+        (t) =>
+          `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
+      )
+      .join('');
   return {
     title: `${s.name} · Curiola`,
     description: s.intro,
```

Create `src/pages/views/habitat.js`:

```js
import { esc, crumbTrail } from '../html.js';

/** A habitat on a habitats island (spec Animals §3): what it is like, and who lives there. */
export function habitatView(route, content, base) {
  const s = content.sections[route.section];
  const h = s.island.habitats.find((item) => item.id === route.slug);
  const sectionHref = `${base}${s.id}/`;
  const animals = h.animals
    .map((slug) => content.animals[slug])
    .map((a) => `<li class="thing-link"><span aria-hidden="true">${esc(a.emoji)}</span> ${esc(a.name)}</li>`)
    .join('');
  return {
    title: `${h.name} · ${s.name} · Curiola`,
    description: `${h.about} Meet the animals that live in the ${h.name}.`,
    crumbs: crumbTrail([
      { icon: '🌍', label: 'Earth', href: base },
      { icon: s.emoji, label: s.name, href: sectionHref },
      { icon: h.emoji, label: h.name },
    ]),
    actions: `<a class="pill back" href="${esc(sectionHref)}">↩ Whole island</a>`,
    body: `<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</h1>
<p class="lead">${esc(h.about)}</p>
<h2 class="things-title">Who lives here</h2>
<ul class="things">${animals}</ul>`,
  };
}
```

- [ ] **Step 4: Give habitat pages the island layout.** Every CSS rule for island pages (`data-level="section"`) must also cover habitat pages. Run this once from the repo root (it rewrites those selectors in `src/styles/base.css`; 15 + 8 replacements), then hide the "Who lives here" title with the list when the 3D stage shows:

```bash
python3 - <<'EOF'
p = 'src/styles/base.css'
s = open(p).read()
s = s.replace('body[data-level="section"]', 'body:is([data-level="section"], [data-level="habitat"])')
s = s.replace('[data-level="earth"], [data-level="section"])', '[data-level="earth"], [data-level="section"], [data-level="habitat"])')
s = s.replace('body[data-level="earth"] .world, body:is([data-level="section"], [data-level="habitat"]) .world', 'body:is([data-level="earth"], [data-level="section"], [data-level="habitat"]) .world')
s = s.replace('body:is([data-level="section"], [data-level="habitat"]) #panel .things { display: none; }', 'body:is([data-level="section"], [data-level="habitat"]) #panel :is(.things, .things-title) { display: none; }')
open(p, 'w').write(s)
EOF
grep -c 'data-level="habitat"' src/styles/base.css
```
Expected: `23`.

- [ ] **Step 5: Run the tests**

```bash
npx vitest run
```
Expected: all PASS.

- [ ] **Commit**

```bash
git add src/pages src/styles/base.css tests/unit/routes.test.js
git commit -m "Habitat pages: /animals/<habitat>/ with what it is like and who lives there

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 9: Pins, animal tags and 👀 tags

**Files:**
- Modify: `src/ui/labels.js`, `src/styles/base.css`
- Test: `tests/unit/labels.test.js`

- [ ] **Step 1: Write the failing test.** Append to `tests/unit/labels.test.js`:

```js
describe('Animals island labels', () => {
  let container, labels, onAnimal;
  beforeEach(() => {
    container = document.createElement('div');
    document.body.replaceChildren(container);
    onAnimal = vi.fn();
    labels = createLabels(container, { onAnimal });
    labels.set([
      { id: 'habitat:savanna', kind: 'pin', text: '🌾', label: 'Savanna', href: '/curiola/animals/savanna/' },
      { id: 'animal:lion', kind: 'animal', text: 'Lion', found: true },
      { id: 'peek:meerkat', kind: 'peek', text: '👀', label: 'Someone is hiding here' },
    ]);
  });
  const tag = (id) => container.querySelector(`[data-id="${id}"]`);

  it('makes a habitat pin a link: the emoji shows, the name slides out, and readers hear the name', () => {
    const pin = tag('habitat:savanna');
    expect(pin.tagName).toBe('A');
    expect(pin.getAttribute('href')).toBe('/curiola/animals/savanna/');
    expect(pin.getAttribute('aria-label')).toBe('Savanna');
    expect(pin.className).toContain('tag pin');
    expect(pin.querySelector('.pin-name').textContent).toBe('Savanna');
    expect(pin.textContent).toBe('🌾Savanna');
  });

  it('makes animals and 👀 tags buttons that call onAnimal', () => {
    tag('animal:lion').click();
    tag('peek:meerkat').click();
    expect(onAnimal.mock.calls).toEqual([['animal:lion'], ['peek:meerkat']]);
    expect(tag('animal:lion').tagName).toBe('BUTTON');
    expect(tag('animal:lion').textContent).toBe('★ Lion');
    expect(tag('peek:meerkat').getAttribute('aria-label')).toBe('Someone is hiding here');
  });
});
```

- [ ] **Step 2: Run it to see it fail**

```bash
npx vitest run tests/unit/labels.test.js
```
Expected: FAIL: pins are plain spans; no `onAnimal`.

- [ ] **Step 3: Add the label kinds.**

Apply to `src/ui/labels.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/ui/labels.js b/src/ui/labels.js
index d593443..bf07095 100644
--- a/src/ui/labels.js
+++ b/src/ui/labels.js
@@ -54,11 +54,15 @@ export function deoverlap(boxes, gap = 4, fixed = [], bounds = { width: Infinity
   return offsets;
 }
 
-function makeTag(item, onSoon, onFocus, onFeather) {
+function makeTag(item, onSoon, onFocus, onFeather, onAnimal) {
   let el;
-  if (item.kind === 'open' || item.kind === 'thing') {
+  if (item.kind === 'open' || item.kind === 'thing' || item.kind === 'pin') {
     el = document.createElement('a');
     el.href = item.href;
+  } else if (item.kind === 'animal' || item.kind === 'peek') {
+    el = document.createElement('button');
+    el.type = 'button';
+    el.addEventListener('click', () => onAnimal(item.id));
   } else if (item.kind === 'soon') {
     el = document.createElement('button');
     el.type = 'button';
@@ -77,6 +81,17 @@ function makeTag(item, onSoon, onFocus, onFeather) {
   el.className = `tag ${item.kind}`;
   el.dataset.id = item.id;
   el.textContent = item.text;
+  if (item.label && (item.kind === 'pin' || item.kind === 'peek')) el.setAttribute('aria-label', item.label);
+  if (item.kind === 'pin') {               // the emoji, with the name sliding out on hover and focus
+    const icon = document.createElement('span');
+    icon.setAttribute('aria-hidden', 'true');
+    icon.textContent = item.text;
+    const name = document.createElement('span');
+    name.className = 'pin-name';
+    name.setAttribute('aria-hidden', 'true');
+    name.textContent = item.label;
+    el.replaceChildren(icon, name);
+  }
   if (item.kind === 'step') {
     const number = document.createElement('i');
     number.textContent = String(item.n);
@@ -105,14 +120,15 @@ function makeTag(item, onSoon, onFocus, onFeather) {
 }
 
 /**
- * Labels inside `container`. set(items) builds them ({ id, kind: open|thing|soon|fog|feather|step, text, href?, found? });
- * things and open places are links; a found thing gets a ★ and the `found` class.
+ * Labels inside `container`. set(items) builds them ({ id, kind: open|thing|pin|soon|fog|feather|animal|peek|step, text, href?, label?, found? });
+ * things, open places and habitat pins are links; a found thing or animal gets a ★ and the `found` class.
+ * Animals and 👀 tags are buttons: onAnimal(id) fires on a press.
  * place(points) moves them each frame (points: { id, x, y, visible } in stage pixels).
  * `place(points, { avoid })` keeps labels out of the `avoid` boxes (the bubble and the buttons over the stage).
  * Labels that are not visible from here get the `away` class (faded, but still reachable by Tab);
  * the focused label is never away. onFocus(id) fires when a label gets focus, onFocus(null) when it loses it.
  */
-export function createLabels(container, { onSoon = () => {}, onFocus = () => {}, onFeather = () => {} } = {}) {
+export function createLabels(container, { onSoon = () => {}, onFocus = () => {}, onFeather = () => {}, onAnimal = () => {} } = {}) {
   const root = document.createElement('div');
   root.className = 'tags';
   container.append(root);
@@ -127,7 +143,7 @@ export function createLabels(container, { onSoon = () => {}, onFocus = () => {},
       root.replaceChildren();
       entries = new Map();
       for (const item of items) {
-        const el = makeTag(item, onSoon, onFocus, onFeather);
+        const el = makeTag(item, onSoon, onFocus, onFeather, onAnimal);
         root.append(el);
         entries.set(item.id, { el, w: 0, h: 0, away: true });
       }
```

- [ ] **Step 4: Style them.** In `src/styles/base.css`, add after `.tag.found { --tag-bg: var(--sun-bg); }`:

```css
.tag.pin { justify-content: center; min-width: 44px; padding: 8px 10px; font-size: 20px; gap: 0; }
.tag.pin .pin-name { max-width: 0; overflow: hidden; font-size: 15px; opacity: 0; transition: max-width 200ms ease, opacity 200ms ease, margin 200ms ease; }
.tag.pin:hover, .tag.pin:focus-visible { z-index: 1; }
.tag.pin:hover .pin-name, .tag.pin:focus-visible .pin-name { max-width: 12em; opacity: 1; margin-left: 6px; }
.tag.animal { font-size: 15px; }
.tag.peek { --tag-bg: var(--ink); color: #fff; font-size: 18px; animation: peek-bob 1.2s ease-in-out infinite; }
@keyframes peek-bob { 50% { translate: 0 -4px; } }
```

In the phone block (`@media (max-width: 899px)`, after `.tag.open { font-size: 14px; }`):

```css
  .tag.pin { font-size: 18px; padding: 6px 8px; min-width: 40px; }
```

In the `@media (prefers-reduced-motion: reduce)` block that has `.tag.glow { animation: none; … }`, add:

```css
  .tag.peek { animation: none; }
  .tag.pin .pin-name { transition: none; }
```

- [ ] **Step 5: Run the tests**

```bash
npx vitest run tests/unit/labels.test.js
```
Expected: all PASS.

- [ ] **Commit**

```bash
git add src/ui/labels.js src/styles/base.css tests/unit/labels.test.js
git commit -m "Labels for the Animals island: emoji pins, animal tags and bobbing 👀 tags

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 10: The habitat level and the glide

**Files:**
- Modify: `src/scenes/index.js`, `src/app/director.js`, `src/ui/altitude-bar.js`, `src/app/search.js`
- Test: `tests/unit/director.test.js`, `tests/unit/search.test.js`

- [ ] **Step 1: Write the failing tests.** In `tests/unit/director.test.js`, add inside `describe('tripKind'`, before `it('keys scenes by level, section and slug'`:

```js
  it('glides between the whole island and its habitats when the scene can', () => {
    const ANIMALS = { level: 'section', section: 'animals' };
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const DESERT = { level: 'habitat', section: 'animals', slug: 'desert' };
    expect(tripKind(ANIMALS, SAVANNA, { reduce: false, canGlide: true })).toBe('glide');
    expect(tripKind(SAVANNA, ANIMALS, { reduce: false, canGlide: true })).toBe('glide');
    expect(tripKind(SAVANNA, DESERT, { reduce: false, canGlide: true })).toBe('glide');
    expect(tripKind(ANIMALS, SAVANNA, { reduce: true, canGlide: true })).toBe('fade');
    expect(tripKind(ANIMALS, SAVANNA, { reduce: false })).toBe('fade');
    expect(tripKind(NATURE, SAVANNA, { reduce: false, canGlide: true })).toBe('fade');
    expect(tripKind(SAVANNA, EARTH, { reduce: false })).toBe('rise');
  });
```

and inside `describe('createDirector'`, before `it('rises from a section back to Earth'`:

```js
  it('glides into a habitat on the same scene: no rebuild, one swap, the new level', async () => {
    const ANIMALS = { level: 'section', section: 'animals' };
    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
    const swap = vi.fn();
    const onScene = vi.fn();
    const d = make({ onScene });
    await d.show(ANIMALS);
    const trip = fakeTrip();
    built[0].goTo = vi.fn(() => trip);
    const going = d.travel(ANIMALS, SAVANNA, swap);
    await Promise.resolve();
    expect(built[0].goTo).toHaveBeenCalledWith('savanna');
    expect(swap).toHaveBeenCalledTimes(1);
    expect(root().dataset.trip).toBe('glide');
    trip.finish();
    await going;
    expect(loadScene).toHaveBeenCalledTimes(1);
    expect(root().dataset.scene).toBe('habitat');
    expect(root().dataset.lastTrip).toBe('glide');
    expect(onScene).toHaveBeenLastCalledWith(SAVANNA, built[0]);
    built[0].goTo.mockClear();
    const out = d.travel(SAVANNA, ANIMALS, vi.fn());
    await out;
    expect(built[0].goTo).toHaveBeenCalledWith(null);
  });
```

In `tests/unit/search.test.js`, add before `describe('hrefFor'`:

```js
describe('habitats', () => {
  const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
  it('gives a habitat its page', () => {
    expect(hrefFor(SAVANNA, '/curiola/')).toBe('/curiola/animals/savanna/');
  });

  it('leaves a habitat for its whole island, or climbs to Earth for another section', () => {
    expect(tripHops(SAVANNA, ANIMALS)).toEqual([ANIMALS]);
    expect(tripHops(SAVANNA, NATURE)).toEqual([EARTH, NATURE]);
    expect(tripHops(SAVANNA, EARTH)).toEqual([EARTH]);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

```bash
npx vitest run tests/unit/director.test.js tests/unit/search.test.js
```
Expected: the new tests FAIL (no `glide`, no habitat pages in search).

- [ ] **Step 3: Implement.**

Apply to `src/scenes/index.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/scenes/index.js b/src/scenes/index.js
index 1a80425..de28531 100644
--- a/src/scenes/index.js
+++ b/src/scenes/index.js
@@ -1,9 +1,16 @@
 // One lazy chunk per level; a thing page also loads its thing's own module, when it has one.
 import { loadThing } from '../things/index.js';
+import { SECTIONS } from '../content/client.js';
+
+/** The island scene for a section: the habitats island (Animals) or the river island (Nature). */
+const island = (route) => (SECTIONS[route.section]?.island?.kind === 'habitats'
+  ? import('./habitats.js')
+  : import('./island.js')).then((m) => m.createScene);
 
 const LOADERS = {
   earth: () => import('./earth.js').then((m) => m.createScene),
-  section: () => import('./island.js').then((m) => m.createScene),
+  section: (route) => island(route),
+  habitat: (route) => island(route),
   thing: async (route, { toys }) => {
     const [{ createScene }, thing] = await Promise.all([import('./thing.js'), toys ? loadThing(route.slug) : null]);
     return (options) => createScene({ ...options, thing });
```

Apply to `src/app/director.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/app/director.js b/src/app/director.js
index 8989aed..6936f37 100644
--- a/src/app/director.js
+++ b/src/app/director.js
@@ -6,11 +6,14 @@ const REDUCED_COVER_MS = 150;
 
 export const sceneKey = (route) => `${route.level}|${route.section ?? ''}|${route.slug ?? ''}`;
 
+const onIsland = (route) => route.level === 'section' || route.level === 'habitat';
+
 /** Which trip a page change gets. */
-export function tripKind(from, to, { reduce, canDive = false, canTravel = false }) {
+export function tripKind(from, to, { reduce, canDive = false, canTravel = false, canGlide = false }) {
   if (reduce) return 'fade';
+  if (onIsland(from) && onIsland(to) && from.section === to.section && canGlide) return 'glide';
   if (from.level === 'earth' && to.level === 'section' && canDive) return 'dive';
-  if (from.level === 'section' && to.level === 'earth') return 'rise';
+  if (onIsland(from) && to.level === 'earth') return 'rise';
   if (from.level === 'section' && to.level === 'thing' && canTravel) return 'travel';
   if (from.level === 'thing' && to.level === 'section' && to.section === from.section) return 'back';
   return 'fade';
@@ -137,6 +140,16 @@ export function createDirector({
     await fade(to, swap, stale, loading);
   }
 
+  /** Whole island ↔ habitat on the same island: the scene stays; the camera glides and Ola flies. */
+  async function glide(to, swap) {
+    const trip = current.view.goTo(to.level === 'habitat' ? to.slug : null);
+    swap();
+    current = { key: sceneKey(to), view: current.view };
+    root.dataset.scene = to.level;
+    onScene(to, current.view);
+    await play(trip, 'glide');
+  }
+
   /** Thing → its island: the island starts zoomed on the thing, then zooms out. */
   async function back(from, to, swap, stale) {
     await setCover(true);
@@ -185,12 +198,14 @@ export function createDirector({
         reduce: reduceMotion(),
         canDive: Boolean(current.view?.dive),
         canTravel: Boolean(current.view?.travelTo),
+        canGlide: Boolean(current.view?.goTo),
       });
       root.dataset.arrive = kind;   // CSS slides the new layout in after a travel
       if (kind === 'dive') await dive(to, swap, stale);
       else if (kind === 'rise') await rise(from, to, swap, stale);
       else if (kind === 'back') await back(from, to, swap, stale);
       else if (kind === 'travel') await travelOnIsland(to, swap, stale);
+      else if (kind === 'glide') await glide(to, swap);
       else await fade(to, swap, stale);
       if (stale()) return;
       await setCover(false);
```

Apply to `src/ui/altitude-bar.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/ui/altitude-bar.js b/src/ui/altitude-bar.js
index f04089a..952998f 100644
--- a/src/ui/altitude-bar.js
+++ b/src/ui/altitude-bar.js
@@ -5,7 +5,7 @@ export const ALTITUDES = Object.freeze([
   { id: 'land', icon: '🌳', label: 'Land' },
 ]);
 
-const BY_LEVEL = { earth: 'earth', section: 'land', thing: 'land' };
+const BY_LEVEL = { earth: 'earth', section: 'land', habitat: 'land', thing: 'land' };
 
 /** Altitude for a page level; null for pages without a world (list, 404). */
 export const altitudeFor = (level) => BY_LEVEL[level] ?? null;
```

Apply to `src/app/search.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/app/search.js b/src/app/search.js
index 23e567b..72d7707 100644
--- a/src/app/search.js
+++ b/src/app/search.js
@@ -7,6 +7,7 @@ const words = (text) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
 export function hrefFor(route, base) {
   if (route.level === 'thing') return `${base}things/${route.slug}/`;
   if (route.level === 'section') return `${base}${route.section}/`;
+  if (route.level === 'habitat') return `${base}${route.section}/${route.slug}/`;
   return base;
 }
 
@@ -67,7 +68,7 @@ const same = (a, b) => a.level === b.level && a.section === b.section && a.slug
  */
 export function tripHops(from, target) {
   if (same(from, target)) return [];
-  if (!['earth', 'section', 'thing'].includes(from.level)) return [target];
+  if (!['earth', 'section', 'habitat', 'thing'].includes(from.level)) return [target];
   const hops = [];
   let here = from;
   const go = (route) => {
@@ -75,7 +76,8 @@ export function tripHops(from, target) {
     here = route;
   };
   if (here.level === 'thing') go({ level: 'section', section: here.section });
-  if (here.level === 'section' && (target.level === 'earth' || here.section !== target.section)) go({ level: 'earth' });
+  if (here.level === 'habitat' && target.level !== 'earth' && here.section === target.section) go({ level: 'section', section: here.section });
+  if ((here.level === 'section' || here.level === 'habitat') && (target.level === 'earth' || here.section !== target.section)) go({ level: 'earth' });
   if (here.level === 'earth' && target.level !== 'earth') go({ level: 'section', section: target.section });
   if (target.level === 'thing') go(target);
   return hops;
```

- [ ] **Step 4: Run the tests**

```bash
npx vitest run
```
Expected: all PASS.

- [ ] **Commit**

```bash
git add src/scenes/index.js src/app/director.js src/ui/altitude-bar.js src/app/search.js tests/unit/director.test.js tests/unit/search.test.js
git commit -m "The habitat level: the director glides between the whole island and its habitats

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 11: Met animals, Ola's lines and the Field guide

**Files:**
- Create: `src/app/animals.js`, `src/ui/field-guide.js`
- Modify: `src/state/progress.js`, `src/app/greeting.js`, `src/ui/passport.js`, `src/styles/base.css`
- Test: `tests/unit/progress.test.js`, `tests/unit/animals-talk.test.js`, `tests/unit/field-guide-ui.test.js`

- [ ] **Step 1: Write the failing tests.** In `tests/unit/progress.test.js`, add `met: [],` to the expected object in `it('starts empty'` (after `stickers: [],`), and add after that test:

```js
  it('keeps met animals, once each, and reads old saves without them', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.meet('lion')).toBe(true);
    expect(progress.meet('lion')).toBe(false);
    expect(progress.hasMet('lion')).toBe(true);
    expect(createProgress({ storage }).get().met).toEqual(['lion']);
    const old = fakeStorage();
    old.setItem('curiola:progress', JSON.stringify({ v: 1, stamps: ['nature'], seen: [], things: [] }));
    expect(createProgress({ storage: old }).get()).toMatchObject({ stamps: ['nature'], met: [] });
  });

  it('remembers the last habitat on an island without visiting a thing', () => {
    const progress = createProgress({ storage: fakeStorage() });
    progress.setLastIn('animals', 'savanna');
    expect(progress.lastThingIn('animals')).toBe('savanna');
    expect(progress.get().things).toEqual([]);
  });
```

Create `tests/unit/animals-talk.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { SECTIONS, ANIMALS } from '../../src/content/client.js';
import { habitatState, habitatGreeting, meetText, foundText, cameOutText, clueFor, fieldGuide } from '../../src/app/animals.js';

const habitat = (id) => SECTIONS.animals.island.habitats.find((h) => h.id === id);
const DAY = { weather: 'sun', time: 'day' };
const NIGHT = { weather: 'sun', time: 'night' };

describe('habitatState', () => {
  it('counts hidden animals not met yet, and who waits for night or rain', () => {
    expect(habitatState(habitat('woodland'), ANIMALS, { met: [], sky: DAY })).toEqual({ hiding: 1, waiting: [{ time: 'night' }], out: [] });
    expect(habitatState(habitat('woodland'), ANIMALS, { met: ['hedgehog'], sky: NIGHT })).toEqual({ hiding: 0, waiting: [], out: ['owl'] });
    expect(habitatState(habitat('pond'), ANIMALS, { met: [], sky: DAY }).waiting).toEqual([{ weather: 'rain' }]);
  });
});

describe('what Ola says', () => {
  it('greets a habitat with what it is like, who hides and who waits', () => {
    expect(habitatGreeting(habitat('woodland'), { hiding: 1, waiting: [{ time: 'night' }] }))
      .toBe('Welcome to the Woodland! Leafy trees that change colour in autumn. 1 animal is hiding. Can you find it? 🌙 Someone only comes out at night.');
    expect(habitatGreeting(habitat('pond'), { hiding: 0, waiting: [{ weather: 'rain' }] }))
      .toBe('Welcome to the Pond! Still, fresh water with reeds all around. 🌧️ Someone only comes out in the rain.');
    expect(habitatGreeting(habitat('savanna'), { hiding: 2, waiting: [] })).toContain('2 animals are hiding. Can you find them?');
  });

  it('says an animal’s fact when it is tapped, and how it hides when it is found', () => {
    expect(meetText(ANIMALS.lion)).toBe('🦁 Lions live in family groups called prides.');
    expect(foundText(ANIMALS.meerkat)).toBe('You found the Meerkat! It pops out of its burrow to look around.');
  });

  it('names the animals that came out', () => {
    expect(cameOutText([ANIMALS.owl], NIGHT)).toBe('🌙 Look who came out: the Owl!');
    expect(cameOutText([ANIMALS.frog], { weather: 'rain', time: 'day' })).toBe('🌧️ Look who came out: the Frog!');
  });
});

describe('fieldGuide', () => {
  it('has a row per habitat and counts met animals', () => {
    const guide = fieldGuide(SECTIONS.animals, ANIMALS, { met: ['lion', 'owl'], stickers: ['lion'] });
    expect(guide.rows).toHaveLength(14);
    expect(guide.total).toBe(Object.keys(ANIMALS).length);
    expect(guide.met).toBe(2);
    const savanna = guide.rows.find((r) => r.id === 'savanna');
    expect(savanna.animals[0]).toEqual({ slug: 'lion', name: 'Lion', emoji: '🦁', met: true, sticker: true, clue: 'Lives in the Savanna' });
  });

  it('is empty for a section without habitats', () => {
    expect(fieldGuide(SECTIONS.nature, ANIMALS, { met: [], stickers: [] })).toEqual({ rows: [], met: 0, total: 0 });
  });

  it('gives a clue for animals not met yet', () => {
    expect(clueFor(ANIMALS.owl, habitat('woodland'))).toBe('Comes out at night');
    expect(clueFor(ANIMALS.frog, habitat('pond'))).toBe('Comes out in the rain');
    expect(clueFor(ANIMALS['arctic-fox'], habitat('arctic'))).toBe('Hiding in the Arctic');
    expect(clueFor(ANIMALS.walrus, habitat('arctic'))).toBe('Lives in the Arctic');
  });
});
```

Create `tests/unit/field-guide-ui.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { createFieldGuide } from '../../src/ui/field-guide.js';

const guide = {
  met: 1,
  total: 2,
  rows: [{ id: 'savanna', name: 'Savanna', emoji: '🌾', animals: [
    { slug: 'lion', name: 'Lion', emoji: '🦁', met: true, sticker: true, clue: 'Lives in the Savanna' },
    { slug: 'meerkat', name: 'Meerkat', emoji: '🐾', met: false, sticker: false, clue: 'Hiding in the Savanna' },
  ] }],
};

describe('createFieldGuide', () => {
  it('shows a pill with the count that opens a panel of met animals and clues', () => {
    const container = document.createElement('div');
    const ui = createFieldGuide(container);
    expect(ui.element.hidden).toBe(true);
    ui.show(true);
    ui.set(guide);
    const button = container.querySelector('.guide-btn');
    const panel = container.querySelector('.guide-panel');
    expect(button.textContent).toBe('📖 Field guide 1/2');
    expect(panel.hidden).toBe(true);
    button.click();
    expect(panel.hidden).toBe(false);
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect([...panel.querySelectorAll('li')].map((li) => li.textContent)).toEqual(['🦁 Lion 🌟', '❔ Hiding in the Savanna']);
    ui.show(false);
    expect(panel.hidden).toBe(true);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

```bash
npx vitest run tests/unit/progress.test.js tests/unit/animals-talk.test.js tests/unit/field-guide-ui.test.js
```
Expected: FAIL (no `met`, missing modules).

- [ ] **Step 3: Progress, greetings and the passport.**

Apply to `src/state/progress.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/state/progress.js b/src/state/progress.js
index c49b0a6..9154e1b 100644
--- a/src/state/progress.js
+++ b/src/state/progress.js
@@ -5,7 +5,7 @@ export const PROGRESS_KEY = 'curiola:progress';
 const VERSION = 1;
 
 const empty = () => ({
-  v: VERSION, stamps: [], seen: [], things: [], lastThing: {}, quests: {}, feathers: [], stickers: [], sky: { ...DEFAULT_SKY }, last: null,
+  v: VERSION, stamps: [], seen: [], things: [], lastThing: {}, quests: {}, feathers: [], stickers: [], met: [], sky: { ...DEFAULT_SKY }, last: null,
 });
 
 const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
@@ -18,7 +18,8 @@ function valid(data) {
     && (data.lastThing === undefined || isPlainObject(data.lastThing))
     && (data.quests === undefined || (isPlainObject(data.quests) && Object.values(data.quests).every(Array.isArray)))
     && (data.feathers === undefined || Array.isArray(data.feathers))
-    && (data.stickers === undefined || Array.isArray(data.stickers));
+    && (data.stickers === undefined || Array.isArray(data.stickers))
+    && (data.met === undefined || Array.isArray(data.met));
 }
 
 /** localStorage if it works (it can throw in private modes), else null. */
@@ -86,6 +87,14 @@ export function createProgress({ storage = browserStorage() } = {}) {
     },
     hasThing: (slug) => state.things.includes(slug),
     lastThingIn: (section) => (Object.hasOwn(state.lastThing, section) ? state.lastThing[section] : null),
+    /** Remember where Ola was on a section's island (a habitat), without visiting a thing. */
+    setLastIn(section, id) {
+      state.lastThing[section] = id;
+      save();
+    },
+    /** An animal was met (found or tapped on the island). True the first time (it joins the Field guide). */
+    meet: (slug) => addOnce(state.met, slug),
+    hasMet: (slug) => state.met.includes(slug),
     sky: () => ({ ...state.sky }),
     setSky(next) {
       if (!isSky(next)) return;
```

Apply to `src/app/greeting.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/app/greeting.js b/src/app/greeting.js
index bb671cb..4a628af 100644
--- a/src/app/greeting.js
+++ b/src/app/greeting.js
@@ -18,8 +18,16 @@ export const ISLAND_GREETINGS = Object.freeze({
   back: 'Where to next?',
 });
 
-/** Landing on a section's island: the first time points at its first thing (spec §11). */
+export const ANIMAL_GREETINGS = Object.freeze({
+  first: 'Animals live all over the world. Tap a place to see who lives there!',
+  back: 'Welcome back! Who will you meet today?',
+});
+
+/** Landing on a section's island: the first time points at its first thing (spec §11). A habitats island has its own hello. */
 export function islandGreeting(progress, section) {
+  if (section.island?.kind === 'habitats') {
+    return { text: progress.firstTime(`greet:${section.id}`) ? ANIMAL_GREETINGS.first : ANIMAL_GREETINGS.back, glow: null };
+  }
   if (!progress.firstTime(`greet:${section.id}`)) return { text: ISLAND_GREETINGS.back, glow: null };
   return { text: ISLAND_GREETINGS.first, glow: section.things[0] ?? null };
 }
```

Apply to `src/ui/passport.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/ui/passport.js b/src/ui/passport.js
index b283657..d635384 100644
--- a/src/ui/passport.js
+++ b/src/ui/passport.js
@@ -15,8 +15,8 @@ export function createPassport({ button, panel, sections, progress, doc = docume
     const stamps = items
       .map((i) => `<li class="stamp${i.done ? ' done' : ''}" title="${esc(i.name)}"><span aria-hidden="true">${esc(i.emoji)}</span><span class="sr-only">${esc(i.name)}: ${i.done ? 'visited' : 'not yet'}</span></li>`)
       .join('');
-    const { feathers, stickers } = progress.get();
-    panel.innerHTML = `<h2><span aria-hidden="true">🛂</span> Explorer passport</h2><ul class="stamps">${stamps}</ul><p>${visited} of ${total} places visited</p><p class="feathers"><span aria-hidden="true">🪶</span> ${feathers.length} golden feather${feathers.length === 1 ? '' : 's'}</p><p class="stickers"><span aria-hidden="true">🌟</span> ${stickers.length} sticker${stickers.length === 1 ? '' : 's'}</p>`;
+    const { feathers, stickers, met } = progress.get();
+    panel.innerHTML = `<h2><span aria-hidden="true">🛂</span> Explorer passport</h2><ul class="stamps">${stamps}</ul><p>${visited} of ${total} places visited</p><p class="feathers"><span aria-hidden="true">🪶</span> ${feathers.length} golden feather${feathers.length === 1 ? '' : 's'}</p><p class="stickers"><span aria-hidden="true">🌟</span> ${stickers.length} sticker${stickers.length === 1 ? '' : 's'}</p><p class="met"><span aria-hidden="true">📖</span> ${met.length} animal${met.length === 1 ? '' : 's'} met</p>`;
   }
 
   function open(on) {
```

- [ ] **Step 4: Ola's lines and the Field guide.** Create `src/app/animals.js`:

```js
// What Ola says on the Animals island (spec Animals §4.3–4.6). Pure: section data + progress + sky.
import { matchesWhen } from './quests.js';

/** Who is in a habitat right now: how many are hiding, who waits for night or rain, who came out because of the sky. */
export function habitatState(habitat, animals, { met, sky }) {
  const here = habitat.animals.map((slug) => ({ slug, ...animals[slug] }));
  const out = (a) => matchesWhen(a.when, sky);
  return {
    hiding: here.filter((a) => out(a) && a.hidden && !met.includes(a.slug)).length,
    waiting: here.filter((a) => !out(a)).map((a) => a.when),
    out: here.filter((a) => out(a) && a.when).map((a) => a.slug),
  };
}

/** Ola's hello on arriving in a habitat. */
export function habitatGreeting(habitat, { hiding, waiting }) {
  const parts = [`Welcome to the ${habitat.name}! ${habitat.about}`];
  if (hiding === 1) parts.push('1 animal is hiding. Can you find it?');
  if (hiding > 1) parts.push(`${hiding} animals are hiding. Can you find them?`);
  if (waiting.some((w) => w?.time === 'night')) parts.push('🌙 Someone only comes out at night.');
  if (waiting.some((w) => w?.weather === 'rain')) parts.push('🌧️ Someone only comes out in the rain.');
  return parts.join(' ');
}

/** Tapping an animal: its one-line fact. */
export const meetText = (animal) => `${animal.emoji} ${animal.line}`;

/** Finding a hidden animal: how it hides. */
export const foundText = (animal) => `You found the ${animal.name}! ${animal.hidden.hint}`;

/** The sky changed and animals came out. */
export const cameOutText = (animals, sky) =>
  `${sky.time === 'night' ? '🌙' : sky.weather === 'rain' ? '🌧️' : '👀'} Look who came out: the ${animals.map((a) => a.name).join(' and the ')}!`;

/** A clue for an animal not met yet (the Field guide). */
export function clueFor(animal, habitat) {
  if (animal.when?.time === 'night') return 'Comes out at night';
  if (animal.when?.weather === 'rain') return 'Comes out in the rain';
  if (animal.hidden) return `Hiding in the ${habitat.name}`;
  return `Lives in the ${habitat.name}`;
}

/** The Field guide (spec Animals §4.7): a row per habitat, a tile per animal, and the count. */
export function fieldGuide(section, animals, { met, stickers }) {
  const habitats = section?.island?.kind === 'habitats' ? section.island.habitats : [];
  const rows = habitats.map((h) => ({
    id: h.id,
    name: h.name,
    emoji: h.emoji,
    animals: h.animals.map((slug) => {
      const a = animals[slug];
      return { slug, name: a.name, emoji: a.emoji, met: met.includes(slug), sticker: stickers.includes(slug), clue: clueFor(a, h) };
    }),
  }));
  const all = rows.flatMap((r) => r.animals);
  return { rows, met: all.filter((a) => a.met).length, total: all.length };
}
```

Create `src/ui/field-guide.js`:

```js
import { esc } from '../pages/html.js';

/** The 📖 Field guide (spec Animals §4.7): a pill with the count, and a panel with every habitat's animals. */
export function createFieldGuide(container) {
  const box = document.createElement('div');
  box.className = 'field-guide';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="pill guide-btn" aria-expanded="false" aria-controls="field-guide-panel"><span aria-hidden="true">📖</span> <span class="guide-count"></span></button>
<section id="field-guide-panel" class="guide-panel" aria-label="Field guide" hidden></section>`;
  const button = box.querySelector('.guide-btn');
  const count = box.querySelector('.guide-count');
  const panel = box.querySelector('.guide-panel');
  const open = (on) => {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(on));
  };
  button.addEventListener('click', () => open(panel.hidden));
  container.append(box);

  const tile = (a) => (a.met
    ? `<li class="met"><span aria-hidden="true">${esc(a.emoji)}</span> ${esc(a.name)}${a.sticker ? ' <span aria-label="sticker">🌟</span>' : ''}</li>`
    : `<li class="unknown"><span aria-hidden="true">❔</span> ${esc(a.clue)}</li>`);

  return {
    element: box,
    show(on) {
      box.hidden = !on;
      if (!on) open(false);
    },
    /** guide: { rows, met, total } from fieldGuide() in app/animals.js */
    set(guide) {
      count.textContent = `Field guide ${guide.met}/${guide.total}`;
      panel.innerHTML = `<h2><span aria-hidden="true">📖</span> Field guide</h2><p>${guide.met} of ${guide.total} animals met</p>${guide.rows
        .map((r) => `<h3><span aria-hidden="true">${esc(r.emoji)}</span> ${esc(r.name)}</h3><ul class="guide-animals">${r.animals.map(tile).join('')}</ul>`)
        .join('')}`;
    },
  };
}
```

- [ ] **Step 5: Style the Field guide.** In `src/styles/base.css`, add before `/* island turn control: ⟲ compass ⟳ */`:

```css
/* Field guide (Animals island): a pill above the turn control, and its panel (over the altitude bar while open) */
.field-guide { position: absolute; right: 16px; bottom: 92px; z-index: 4; pointer-events: auto; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.field-guide[hidden] { display: none; }
.guide-panel { order: -1; width: 280px; max-height: min(60vh, 460px); overflow: auto; padding: 14px 16px; background: var(--cream); color: var(--ink); border-radius: var(--radius); box-shadow: 0 8px 24px rgba(20, 24, 52, 0.25); }
.guide-panel h2 { font-size: 16px; margin: 0; }
.guide-panel h3 { font-size: 14px; margin: 12px 0 4px; }
.guide-animals { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.guide-animals li { padding: 4px 10px; border-radius: 999px; background: #f1ede4; font-size: 13px; font-weight: 800; }
.guide-animals li.met { background: var(--sun-bg); }
.guide-animals li.unknown { color: var(--ink2); font-weight: 700; }
@media (max-width: 899px) {
  .field-guide { right: 12px; bottom: auto; top: 172px; }
  .guide-panel { order: 1; width: min(300px, calc(100vw - 24px)); }
}
```

- [ ] **Step 6: Run the tests**

```bash
npx vitest run
```
Expected: all PASS.

- [ ] **Commit**

```bash
git add src/app/animals.js src/ui/field-guide.js src/state/progress.js src/app/greeting.js src/ui/passport.js src/styles/base.css tests/unit/progress.test.js tests/unit/animals-talk.test.js tests/unit/field-guide-ui.test.js
git commit -m "Met animals, Ola's habitat lines and the Field guide

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 12: Wire it into the app and open Animals

**Files:**
- Modify: `src/main.js`, `content/sections/animals.json`
- Modify tests that expected Animals to be "soon": `tests/unit/search.test.js`, `tests/unit/render.test.js`, `tests/unit/earth-scene.test.js`, `tests/unit/sky.test.js`, `tests/unit/emit.test.js`, `tests/e2e/earth.spec.js`, `tests/e2e/search.spec.js`
- Create: `tests/e2e/animals.spec.js`

- [ ] **Step 1: Wire the Animals island into `main.js`:** the `onAnimal` label callback, taps on habitats, animals and 👀, meeting animals (progress, quest, Field guide, Ola), habitat arrivals (stamp, last habitat, quest visit, Ola's greeting), the Field guide pill, and Ola naming animals that come out when the sky changes.

Apply to `src/main.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/main.js b/src/main.js
index 4ffefa8..6e29aea 100644
--- a/src/main.js
+++ b/src/main.js
@@ -4,7 +4,7 @@ import { hasWebGL } from './core/webgl.js';
 import { createRouter, fadeSwap, routeOf } from './router.js';
 import { wireSayIt } from './ui/say-it.js';
 import { loadScene } from './scenes/index.js';
-import { SECTIONS, THINGS } from './content/client.js';
+import { SECTIONS, THINGS, ANIMALS } from './content/client.js';
 import { sectionsInOrder } from './content/order.js';
 import { createProgress } from './state/progress.js';
 import { createDirector, sceneKey } from './app/director.js';
@@ -22,6 +22,8 @@ import { createThingPage } from './app/thing-page.js';
 import { createThingControls } from './ui/thing-controls.js';
 import { searchItems, tripHops, hrefFor } from './app/search.js';
 import { createSearch } from './ui/search.js';
+import { createFieldGuide } from './ui/field-guide.js';
+import { habitatState, habitatGreeting, meetText, foundText, cameOutText, fieldGuide } from './app/animals.js';
 
 const root = document.documentElement;
 const base = import.meta.env.BASE_URL;
@@ -49,10 +51,12 @@ async function boot() {
     onSoon: (id) => bubble.say(soonText(SECTIONS[id])),
     onFocus: (id) => director?.view?.focusPlace?.(id),
     onFeather: (id) => collect(id),
+    onAnimal: (id) => pick(id),
   });
   const rotate = createRotateControl(overlay, { onTurn: (degrees) => director?.view?.rotateBy?.(degrees) });
   const skyControl = createSkyControl(overlay, { onChange: (sky) => changeSky(sky) });
   const questCard = createQuestCard(overlay);
+  const guide = createFieldGuide(overlay);
   let thingPage = null;
   const thingControls = createThingControls(overlay, {
     onSpin: () => thingPage.spin(),
@@ -182,7 +186,39 @@ async function boot() {
       labels.set(view.labelItems);
       paintSky(view, { ease: true });
     }
-    bubble.say(skyLine(before, sky));
+    bubble.say(cameOut(before, sky) ?? skyLine(before, sky));
+  }
+
+  /** In a habitat, a sky change can bring animals out: Ola names them. */
+  function cameOut(before, sky) {
+    const route = routeOf(document.body);
+    if (route.level !== 'habitat') return null;
+    const habitat = SECTIONS[route.section].island.habitats.find((h) => h.id === route.slug);
+    const { met } = progress.get();
+    const was = habitatState(habitat, ANIMALS, { met, sky: before }).out;
+    const fresh = habitatState(habitat, ANIMALS, { met, sky }).out.filter((slug) => !was.includes(slug));
+    return fresh.length ? cameOutText(fresh.map((slug) => ANIMALS[slug]), sky) : null;
+  }
+
+  /** The Field guide pill: on a habitats island only. */
+  function showGuide(route) {
+    const section = SECTIONS[route.section];
+    const on = (route.level === 'section' || route.level === 'habitat') && section?.island?.kind === 'habitats';
+    guide.show(on);
+    if (on) guide.set(fieldGuide(section, ANIMALS, progress.get()));
+  }
+
+  /** An animal was met on the island (tapped, or found): the Field guide and the quest count it. */
+  function meetAnimal(slug, text) {
+    const view = director?.view;
+    const route = routeOf(document.body);
+    progress.meet(slug);
+    view?.meet?.(slug);
+    const visit = recordVisit({ section: SECTIONS[route.section], slug, sky: progress.sky(), progress });
+    if (view) labels.set(view.labelItems);
+    showGuide(route);
+    showQuest(route.section);
+    bubble.say(visit.completed ? `${text} ${QUEST_DONE}` : text);
   }
 
   function collect(labelId) {
@@ -210,6 +246,19 @@ async function boot() {
       collect(id);
       return;
     }
+    const [kind, key] = id.split(':');
+    if (kind === 'habitat') {
+      router.navigate(`${base}${director.view.section}/${key}/`);
+      return;
+    }
+    if (kind === 'animal') {
+      meetAnimal(key, meetText(ANIMALS[key]));
+      return;
+    }
+    if (kind === 'peek') {
+      if (director?.view?.find?.(key)) meetAnimal(key, foundText(ANIMALS[key]));
+      return;
+    }
     if (THINGS[id]) {
       router.navigate(`${base}things/${id}/`);
       return;
@@ -232,8 +281,9 @@ async function boot() {
         onToyDone: (slug) => thingPage.toyDone(slug),
         onToyHint: (slug) => thingPage.toyHint(slug),
         reduceMotion,
-        at: route.level === 'section' ? progress.lastThingIn(route.section) : null,
+        at: route.level === 'section' || route.level === 'habitat' ? progress.lastThingIn(route.section) : null,
         found: progress.get().things,
+        met: progress.get().met,
         sky: progress.sky(),
         feathersFound: progress.get().feathers,
       }),
@@ -246,8 +296,9 @@ async function boot() {
         skyControl.show(Boolean(view?.setSky));
         skyControl.set(progress.sky());
         paintSky(view);
-        if (route.level === 'section') showQuest(route.section);
+        if (route.level === 'section' || route.level === 'habitat') showQuest(route.section);
         else questCard.show(null);
+        showGuide(route);
       },
       onFail: fallBack,
     });
@@ -268,7 +319,7 @@ async function boot() {
     const bubbleBox = bubble.rect();
     if (bubbleBox) boxes.push(bubbleBox);
     const origin = overlay.getBoundingClientRect();
-    for (const ui of [questCard, rotate, altitude, skyControl, thingControls]) {
+    for (const ui of [questCard, rotate, altitude, skyControl, thingControls, guide]) {
       if (ui.element.hidden) continue;
       const r = ui.element.getBoundingClientRect();
       if (!r.width) continue;
@@ -283,10 +334,14 @@ async function boot() {
       progress.visit(route.slug, route.section);
       return recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky: progress.sky(), progress });
     }
-    if (route.level === 'section') {
+    if (route.level === 'section' || route.level === 'habitat') {
       progress.stamp(route.section);
       progress.setLast(route.section);
     }
+    if (route.level === 'habitat') {
+      progress.setLastIn(route.section, route.slug);
+      return recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky: progress.sky(), progress });
+    }
     return null;
   }
 
@@ -303,6 +358,12 @@ async function boot() {
       bubble.hide();
       return;
     }
+    if (route.level === 'habitat') {
+      const habitat = SECTIONS[route.section].island.habitats.find((h) => h.id === route.slug);
+      const hello = habitatGreeting(habitat, habitatState(habitat, ANIMALS, { met: progress.get().met, sky: progress.sky() }));
+      bubble.say(visit?.completed ? `${hello} ${QUEST_DONE}` : hello);
+      return;
+    }
     if (route.level === 'section') {
       const hello = islandGreeting(progress, SECTIONS[route.section]);
       if (hello.glow) labels.glow(hello.glow);
```

- [ ] **Step 2: Open the section.** In `content/sections/animals.json` change `"status": "soon",` to `"status": "open",`.

- [ ] **Step 3: Move the "soon place" tests to City and the Moon.** City is still under the clouds; on Earth the City label is on the far side at start, so the Earth browser test taps the Moon.

In `tests/unit/search.test.js`, in `it('lists the open sections’ things in order, then every place'`, replace the Animals line:

```js
    expect(items.find((i) => i.id === 'animals')).toMatchObject({ kind: 'place', open: false, note: 'Soon', href: null });
```
with:

```js
    expect(items.find((i) => i.id === 'animals')).toMatchObject({ kind: 'place', open: true, note: 'Place', href: '/curiola/animals/' });
    expect(items.find((i) => i.id === 'city')).toMatchObject({ kind: 'place', open: false, note: 'Soon', href: null });
```

Apply to `tests/unit/earth-scene.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/earth-scene.test.js b/tests/unit/earth-scene.test.js
index e3419d0..b3ae05e 100644
--- a/tests/unit/earth-scene.test.js
+++ b/tests/unit/earth-scene.test.js
@@ -47,7 +47,8 @@ describe('Earth scene', () => {
 
   it('offers a label for every place and for unexplored land', () => {
     expect(view.labelItems).toContainEqual({ id: 'nature', kind: 'open', text: '🌿 Nature', href: '/curiola/nature/' });
-    expect(view.labelItems).toContainEqual({ id: 'animals', kind: 'soon', text: '🐾 Animals' });
+    expect(view.labelItems).toContainEqual({ id: 'animals', kind: 'open', text: '🐾 Animals', href: '/curiola/animals/' });
+    expect(view.labelItems).toContainEqual({ id: 'city', kind: 'soon', text: '🏙️ City' });
     expect(view.labelItems).toContainEqual({ id: 'moon', kind: 'soon', text: '🌙 Moon' });
     expect(view.labelItems).toContainEqual({ id: 'wild-east', kind: 'fog', text: '❓ Not explored yet' });
   });
```

Apply to `tests/unit/sky.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/sky.test.js b/tests/unit/sky.test.js
index e84ecc8..e81f2e4 100644
--- a/tests/unit/sky.test.js
+++ b/tests/unit/sky.test.js
@@ -25,8 +25,9 @@ describe('createClouds', () => {
       for (let i = 0; i < pos.count; i++) if (dir.fromBufferAttribute(pos, i).normalize().angleTo(center) < radius) return true;
       return false;
     };
-    expect(near('animals')).toBe(true);
+    expect(near('city')).toBe(true);
     expect(near('nature')).toBe(false);
+    expect(near('animals')).toBe(false);
   });
 
   it('floats above the ground and drifts', () => {
```

Apply to `tests/unit/emit.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/emit.test.js b/tests/unit/emit.test.js
index 0693245..722e89c 100644
--- a/tests/unit/emit.test.js
+++ b/tests/unit/emit.test.js
@@ -9,6 +9,9 @@ describe('buildPageFiles', () => {
     expect(files.map((f) => f.fileName)).toEqual([
       'index.html',
       'nature/index.html',
+      'animals/index.html',
+      ...['arctic', 'taiga', 'mountains', 'woodland', 'bamboo', 'pond', 'rainforest', 'savanna', 'mangrove', 'desert', 'outback', 'antarctica', 'polarsea', 'reef']
+        .map((id) => `animals/${id}/index.html`),
       'things/cloud/index.html',
       'things/crystal/index.html',
       'things/mountain/index.html',
```

Apply to `tests/e2e/earth.spec.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/e2e/earth.spec.js b/tests/e2e/earth.spec.js
index 7593a0d..fe9247f 100644
--- a/tests/e2e/earth.spec.js
+++ b/tests/e2e/earth.spec.js
@@ -2,7 +2,7 @@ import { test, expect } from '@playwright/test';
 
 const html = (page) => page.locator('html');
 const natureTag = (page) => page.locator('.tags a.tag', { hasText: 'Nature' });
-const animalsTag = (page) => page.locator('.tags button.tag', { hasText: 'Animals' });
+const moonTag = (page) => page.locator('.tags button.tag', { hasText: 'Moon' });
 // Skip the first-visit intro so labels hold still.
 const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({ v: 1, stamps: [], seen: ['greet:earth'], last: null }));
 
@@ -11,7 +11,7 @@ test('Earth shows the globe with places to tap', async ({ page }) => {
   await page.goto('');
   await expect(html(page)).toHaveAttribute('data-scene', 'earth');
   await expect(natureTag(page)).toBeVisible();
-  await expect(animalsTag(page)).toBeVisible();
+  await expect(page.locator('.tags a.tag', { hasText: 'Animals' })).toBeVisible();
   await expect(page.locator('.alt [aria-current]')).toContainText('Earth');
   const box = await page.locator('#stage canvas').boundingBox();
   expect(box.height).toBeGreaterThan(400);
@@ -64,8 +64,8 @@ test('places can be reached with the keyboard', async ({ page }) => {
 test('a soon place says it is still under the clouds', async ({ page }) => {
   await page.addInitScript(returning);
   await page.goto('');
-  await animalsTag(page).click();
-  await expect(page.locator('.bubble')).toHaveText('Animals is still under the clouds. Coming soon!');
+  await moonTag(page).click();
+  await expect(page.locator('.bubble')).toHaveText('Moon is still under the clouds. Coming soon!');
 });
 
 test('Ola greets first-time visitors and welcomes them back', async ({ page }) => {
```

Apply to `tests/e2e/search.spec.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/e2e/search.spec.js b/tests/e2e/search.spec.js
index 181bee7..81a8ef7 100644
--- a/tests/e2e/search.spec.js
+++ b/tests/e2e/search.spec.js
@@ -54,17 +54,17 @@ test('picking a soon place during a search trip only gets an answer: the trip ca
   await expect(html(page)).toHaveAttribute('data-scene', 'earth');
   await search(page, 'lava');
   await page.keyboard.press('Enter');
-  await search(page, 'anim');                                // while the first hop (the dive) plays
-  await page.locator('.search-result', { hasText: 'Animals' }).click();
+  await search(page, 'city');                                // while the first hop (the dive) plays
+  await page.locator('.search-result', { hasText: 'City' }).click();
   await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/, { timeout: 10_000 });
 });
 
 test('a place under the clouds: Ola says it is coming soon', async ({ page }) => {
   await page.addInitScript(returning);
   await page.goto('');
-  await search(page, 'anim');
-  await page.locator('.search-result', { hasText: 'Animals' }).click();
-  await expect(page.locator('.bubble')).toHaveText('Animals is still under the clouds. Coming soon!');
+  await search(page, 'city');
+  await page.locator('.search-result', { hasText: 'City' }).click();
+  await expect(page.locator('.bubble')).toHaveText('City is still under the clouds. Coming soon!');
   await expect(page).toHaveURL(/\/curiola\/$/);
 });
 
@@ -81,9 +81,9 @@ test.describe('without a 3D world', () => {
   test('a soon place is told in the panel, where Ola cannot be seen', async ({ page }) => {
     await page.addInitScript(returning);
     await page.goto('?nowebgl');
-    await search(page, 'anim');
-    await page.locator('.search-result', { hasText: 'Animals' }).click();
-    await expect(page.locator('.search-note')).toHaveText('Animals is still under the clouds. Coming soon!');
+    await search(page, 'city');
+    await page.locator('.search-result', { hasText: 'City' }).click();
+    await expect(page.locator('.search-note')).toHaveText('City is still under the clouds. Coming soon!');
     await expect(page.locator('#search')).toBeVisible();
     await page.getByRole('searchbox', { name: 'Search Curiola' }).fill('earth');
     await expect(page.locator('.search-note')).toHaveText('');
```

In `tests/unit/render.test.js`, in `it('renders Earth with places on Earth and in space, in order'`, replace the two Animals lines:

```js
    expect(html).toContain('Animals<small>soon</small>');
    expect(html).not.toContain('href="/curiola/animals/"');
```
with:

```js
    expect(html).toContain('href="/curiola/animals/"');
    expect(html).toContain('City<small>soon</small>');
    expect(html).not.toContain('href="/curiola/city/"');
```

and append the habitat page tests:

```js
describe('habitat pages', () => {
  const savanna = routes.find((r) => r.kind === 'habitat' && r.slug === 'savanna');

  it('describe the habitat and who lives there, with the trail and a way back', () => {
    const html = render(savanna);
    const doc = new JSDOM(html).window.document;
    expect(doc.title).toBe('Savanna · Animals · Curiola');
    expect(doc.body.dataset).toMatchObject({ level: 'habitat', section: 'animals', slug: 'savanna' });
    expect(doc.querySelector('h1').textContent).toBe('🌾 Savanna');
    expect(doc.querySelector('.lead').textContent).toBe('Hot and grassy, with a few tall trees.');
    expect([...doc.querySelectorAll('.things li')].map((li) => li.textContent.trim())).toEqual(['🦁 Lion', '🦒 Giraffe', '🐘 Elephant', '🦓 Zebra', '🐾 Meerkat']);
    expect(doc.querySelector('.crumbs').textContent).toContain('Animals');
    expect(doc.querySelector('.bar-actions a.back').getAttribute('href')).toBe('/curiola/animals/');
  });

  it('list the habitats on the Animals island page', () => {
    const html = render(routes.find((r) => r.kind === 'section' && r.section === 'animals'));
    expect(html).toContain('href="/curiola/animals/savanna/"');
    expect(html).toContain('href="/curiola/animals/reef/"');
  });
});
```

- [ ] **Step 4: Write the browser tests.** Create `tests/e2e/animals.spec.js`:

```js
import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const pin = (page, name) => page.locator('.tags a.tag.pin', { has: page.locator('.pin-name', { hasText: name }) });
// Skip the greetings so the bubble is predictable.
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature', 'greet:animals'], things: [], lastThing: {}, last: 'nature',
}));

test('the Animals island shows a pin for every habitat and the Field guide', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(page.locator('.tags a.tag.pin')).toHaveCount(14);
  await expect(page.locator('.guide-btn')).toHaveText(/Field guide 0\/47/);
  await expect(page.locator('.bubble')).toHaveText('Welcome back! Who will you meet today?');
});

test('tapping a pin glides into the habitat; Whole island glides back out', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/');
  await pin(page, 'Savanna').click();
  await expect(page).toHaveURL(/\/curiola\/animals\/savanna\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'glide');
  await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('🌾 Savanna');
  await expect(page.locator('.bubble')).toContainText('Welcome to the Savanna!');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Lion' })).toBeVisible();
  await page.getByRole('link', { name: '↩ Whole island' }).click();
  await expect(page).toHaveURL(/\/curiola\/animals\/$/);
  await expect(page.locator('.tags a.tag.pin')).toHaveCount(14);
});

test('finding a hidden animal: Ola says how it hides, and the Field guide counts it', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/savanna/');
  await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
  await page.locator('.tags button.tag.peek').click({ force: true });   // it bobs
  await expect(page.locator('.bubble')).toHaveText('You found the Meerkat! It pops out of its burrow to look around.');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Meerkat' })).toBeVisible();
  await expect(page.locator('.guide-btn')).toHaveText(/Field guide 1\/47/);
  await expect(page.locator('.quest-count')).toHaveText('1 of 3');
});

test('tapping an animal tells its fact', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/savanna/');
  await page.locator('.tags button.tag.animal', { hasText: 'Lion' }).click();
  await expect(page.locator('.bubble')).toHaveText('🦁 Lions live in family groups called prides.');
  await expect(page.locator('.tags button.tag.animal', { hasText: '★ Lion' })).toBeVisible();
});

test('night brings the Owl out in the Woodland', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/woodland/');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Owl' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(page.locator('.bubble')).toHaveText('🌙 Look who came out: the Owl!');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Owl' })).toBeVisible();
});

test('Earth dives into the Animals island', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await page.locator('.tags a.tag', { hasText: 'Animals' }).click();
  await expect(page).toHaveURL(/\/curiola\/animals\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'dive');
  await expect(page.locator('.tags a.tag.pin')).toHaveCount(14);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('every habitat pin is in view', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('animals/');
    await expect(html(page)).toHaveAttribute('data-scene', 'section');
    await expect(page.locator('.tags a.tag.pin:not(.away)')).toHaveCount(14);
  });
});

test.describe('without a 3D world', () => {
  test('habitat pages list who lives there', async ({ page }) => {
    await page.goto('animals/reef/?nowebgl');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('🐠 Coral reef');
    await expect(page.locator('.things li')).toHaveText(['🐠 Clownfish', '🐢 Sea turtle', '🐴 Seahorse', '🦈 Shark']);
  });
});
```

- [ ] **Step 5: Run everything**

```bash
npx vitest run && npm run build && npx playwright test && npm run check:budget
```
Expected: all unit tests PASS (1,015), all browser tests PASS (69), and the budget check prints about `243.6 KB total gzipped (limit 300 KB)`.

- [ ] **Step 6: Try it by hand** (`npm run dev`, open `http://localhost:5173/curiola/animals/`): tap a pin and watch the glide and Ola's flight; tap 👀 in the Savanna; switch to night in the Woodland; open the Field guide; turn the island; try a phone-sized window; try with reduced motion (the glide becomes a fade).

- [ ] **Commit**

```bash
git add src/main.js content/sections/animals.json tests
git commit -m "Open the Animals section: Earth dives into the Animals island

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---
## Task 13: Spec notes and the visual review

**Files:**
- Modify: `docs/superpowers/specs/2027-01-01-animals-section-design.md`, `docs/superpowers/specs/2026-12-28-curiola-v1-design.md`

- [ ] **Step 1: Record what 5a changed in the spec.** The Animals spec was updated with the plan (island data in `content/animals/`, the `BatchedMesh` herd, the smaller coast, clues in the Field guide). Check it still matches the code. In the v1 spec §5 table, add a row for the habitat level (`/animals/<habitat>/`, "A habitat on a habitats island", Part 5a).

- [ ] **Step 2: Screenshots for Murphy.** With `npm run preview`, take desktop (1280 × 800) and phone (390 × 844) shots of: the Animals island in 4 times × 3 weathers, three habitats up close (Savanna, Woodland at night, Coral reef), the Field guide open, and a habitat page without WebGL (`?nowebgl`). Look for: pins covering each other or Ola's bubble, animals hidden behind props, Ola standing in front of animals, z-fighting at the coast or in the pond, props floating or sunk, snow not whitening the ground. Fix what you find (keep the tests passing).

- [ ] **Commit**

```bash
git add docs/superpowers/specs
git commit -m "Part 5a spec notes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Self-review (done while writing this plan)

- **Spec coverage (Part 5a list in spec §11):** section kind `habitats` (Task 1, 10), blended ground, relief and props (3, 4), icon pins (9), habitat zoom, routes and pages (7, 8, 10), Ola's flights (7), all 47 models with idle motion (5, 6), hidden and `when` animals (6, 7), fact line on tap (11, 12), `met` + Field guide (11), quests and island feathers (1, 7, 12), Earth opens Animals (12), draw-call budget (7). Passport count (11).
- **Placeholders:** none; every code step has the full code or an exact diff.
- **Names used across tasks:** `createLand` / `habitatCentre` / `COAST_R` (3) → layout, props, scene; `animalSpots` / `olaSpot` (4) → scene; `animalGeometry` (5) → herd; `createHerd` / `ISLAND_SCALE` (6) → scene; `goTo` / `habitat` / `find` / `meet` (7) → director (10) and `main.js` (12); `paintSnow` / `buildTile` (2) → ground, props, scene; `habitatState` / `habitatGreeting` / `meetText` / `foundText` / `cameOutText` / `fieldGuide` (11) → `main.js` (12).
