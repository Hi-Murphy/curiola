# Part 5b: Animal Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give all 47 animals their own page: the animal in 3D on a piece of its habitat, facts, Look inside by animal group, a quiz, and the Feed it and Hide it toys; tapping an animal on the island opens its page (spec `docs/superpowers/specs/2027-01-01-animals-section-design.md`, Part 5b).

**Architecture:** An animal's page is a thing page (`/things/<slug>/`) built from `content/things/animals/<slug>.json` plus its 5a island data. The HTML view adds the habitat trail, a Lives in · Eats · Group line and Look inside steps from the animal's group. In 3D, `scenes/thing.js` runs a shared animal stage (`src/animals/stage.js`, loaded as the animal's thing module) that fits the animal, builds its habitat plinth, a glass Look inside (`inside.js`) and, when the page hands it the toy from its HTML, Feed it or Hide it (`toys/`). The Animals island gains a zoom to an animal (and back), so a tap there travels to the page the way Nature's things do.

**Tech Stack:** Three.js 0.188 (vanilla), Vite 8, Vitest (+ jsdom where noted), Playwright.

**Working code:** every step's code below was built and checked before this plan was written: 1,162 unit tests and 78 browser tests pass, and the JS a visit can load is 255.4 KB gzipped (limit 300). The tasks were then replayed in order on a clean branch: each task's new tests failed first and passed after its code. Copy the code as written; if a step's test fails, fix the code, not the test, unless the test is wrong.

**Branch:** `task/animal-pages`, from `main` once `task/animals-cleanup` (the shared sky and the dive fix) is merged; the diffs below assume that code.

---

## Scope

| Plan | What |
|---|---|
| 5a (done) | The Animals island: habitats, pins, glide, 47 animal models, hidden and night/rain animals, Field guide, quests, feathers |
| **5b (this plan)** | Animal pages: template, habitat plinth, Look inside by group, quiz, Feed it and Hide it, facts for all 47; tapping an animal opens its page |
| 5c | Make it move and Grow up toys, fallback pictures for animals, habitats in search |

## What changes for a child

| Where | Now | After 5b |
|---|---|---|
| A habitat | Tapping an animal tells its fact | Tapping an animal zooms in on it (Ola tells its fact) and opens its page; Back zooms out to the habitat |
| Animal page | — | The animal on a piece of its habitat with Ola; its facts, say it, Did you know, three cards, "🏠 Lives in · 🍽️ Eats · 🐾 Group", Next to explore, sources |
| 🍽️ Feed it (12 animals) | — | Three food buttons; the right food arcs into its mouth and fills the tummy; a wrong one is sniffed and refused, with Ola's hint; three meals earn the sticker |
| 🫥 Hide it (11 animals) | — | Three ground buttons; the plinth changes to snow, rocks, leaves, sand, water…; on the right one the animal blends in, with a 👀; the sticker |
| 🔍 Look inside | — | The animal turns to glass on its plinth: backbone and lungs, gills or shell; three numbered dots (two from its group, one its own special thing); then the quiz and a golden feather |
| Move and Grow animals (24) | — | Their page, Look inside and quiz; their toy comes in 5c |
| 📖 Field guide, search, `/list/` | Animals listed, no pages | Met animals link to their pages; search finds animals; `/list/` lists every animal under its habitat |

## Design choices (and where this plan refines the spec)

- **Animal pages live in `content/things/animals/<slug>.json`.** The browser bundle reads each Nature thing's `island` with named JSON imports from every file in `content/things/`, which fails for a file without it. The content check keeps animals in their folder and Nature things out of it.
- **The page hands the 3D stage its toy and its own Look inside spot from its HTML** (`data-toy-kind`, `data-toy-choices`, `data-at`), as it already does for the quiz answer and toy labels. The size budget counts every chunk, so no page text is bundled; the stage only needs the 5a island data.
- **Look inside points at named spots, not coordinates:** `"at": "neck"`. Every body plan names its parts, and `spotOf` finds them (20 spots: head, eyes, ears, nose, beak, neck, back, belly, legs, feet, tail, wings, fins, shell, hump, trunk, tusks, antlers, mane, spikes). A test checks each animal's spot is on its body.
- **The glass animal stays on its plinth and shows 1.5 times bigger,** and on the stage its three steps are numbered dots: the steps sit close together on an animal, and full labels covered it. The words are in the numbered list beside the stage.
- **The bird steps no longer say hollow bones help it fly** (penguins and emus cannot fly): "It has light bones, a backbone and a beak with no teeth." / "Feathers keep it warm, and it lays eggs."
- **The plinth takes the habitat's ground colour and three of its props, with a flat top** (no relief), so the animal stands level. Sea animals get the sea plinth with Ola's sand bank.
- **Every animal is scaled to the stage** (about 1.8 tall or 2.7 long), three-quarters on and looking left, away from Ola; fliers hover, swimmers float at the water line.
- **Feed it** shuffles the foods after each meal; a new tap during a sniff is taken at once. **Hide it** knows eight grounds (snow, rocks, grass, leaves, forest, sand, water, anemone).
- **Move and Grow animals get their content now** (`gait`, `stages`) but no toy button and no sticker line until 5c.
- **Tapping an animal goes to its page,** and the visit meets it (the Field guide, quests). Finding a hidden animal (👀) still happens in place.
- **Without WebGL an animal page shows its emoji** until 5c makes its picture.
- **The Animals section's `things` stays empty;** `thingsOf(section)` lists its habitats' animals (search, Earth's count, the content check).

## File map

| File | Status | Responsibility |
|---|---|---|
| `content/animal-groups.json`, `src/content/schemas/animal-groups.schema.json` | new | The six animal groups: name, emoji, inner parts, two shared Look inside steps |
| `content/things/animals/*.json` | new (47, generated) | Each animal's page |
| `src/content/schemas/thing.schema.json`, `src/content/load.js`, `src/content/order.js`, `src/content/client.js` | edit | Toy kinds, choices, spots; folders; `thingsOf`; animal pages in `THINGS` |
| `src/app/search.js` | edit | Animals in search |
| `src/pages/views/thing.js`, `section.js`, `list.js`, `habitat.js`, `earth.js` | edit | The animal page HTML, habitat links, the list by habitat, the count |
| `src/animals/plans.js` | edit | Named parts, `spotOf` |
| `src/things/plinth.js`, `src/habitats/props.js` | edit | A habitat's plinth; the anemone prop |
| `src/animals/inside.js` | new | Look inside: glass, inner parts, steps |
| `src/animals/toys/emoji.js`, `feed.js`, `hide.js` | new | Feed it, Hide it |
| `src/animals/stage.js` | new | The animal stage (a thing module) |
| `src/things/index.js`, `src/scenes/index.js`, `src/scenes/thing.js` | edit | Load the stage; the scene's hooks for it |
| `src/ui/thing-controls.js`, `src/app/thing-page.js`, `src/ui/labels.js` | edit | Choice buttons; configure the stage; number-only step labels; animal tags as links |
| `src/scenes/habitats.js`, `src/app/director.js`, `src/main.js`, `src/ui/field-guide.js` | edit | Zoom to an animal and back; tap → page; meet on visit; guide links |
| `src/styles/base.css` | edit | Facts line, list, choice buttons, step numbers, guide links |

Run unit tests with `npx vitest run <files>`; browser tests need a build first: `npm run build && npx playwright test <files>`.

---

## Task 1: Content rules for animal pages

An animal's page is a thing of the Animals section, in its own folder (`content/things/animals/`), with a toy `kind` and one Look inside step that names a spot on the body. The six animal groups and their shared Look inside steps go in `content/animal-groups.json`. `thingsOf(section)` lists a section's things: its `things`, or on a habitats island every habitat's animals. The browser's `THINGS` gets the animal pages too (without `island`).

**Files:**
- Create: `content/animal-groups.json`, `src/content/schemas/animal-groups.schema.json`
- Modify: `src/content/client.js`, `src/content/load.js`, `src/content/order.js`, `src/content/schemas/thing.schema.json`
- Test: `tests/unit/content.test.js`

- [ ] **Step 1: Write the failing tests.**

Apply to `tests/unit/content.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/content.test.js b/tests/unit/content.test.js
index 493c254..b8265ff 100644
--- a/tests/unit/content.test.js
+++ b/tests/unit/content.test.js
@@ -276,10 +276,20 @@ describe('habitats islands', () => {
   });
   const pond = (animals = ['duck']) => ({ id: 'pond', name: 'Pond', emoji: '🪷', at: [0, 0], about: 'Still water.', ground: '#82c06c', relief: 'bowl', animals });
   const duck = (slug = 'duck') => ({ slug, name: 'Duck', emoji: '🦆', group: 'bird', eats: 'plants', line: 'Quack.', body: { plan: 'bird', color: '#c9a878', size: 0.8 } });
-  function writeZoo(section, animals = [duck()]) {
+  // An animal's page: a thing of the zoo section, with a toy kind and one Look inside step.
+  const duckPage = (slug = 'duck', extra = {}) => ({
+    ...volcano(), slug, name: 'Duck', emoji: '🦆', section: 'zoo', island: undefined, next: [],
+    toy: { kind: 'feed', label: 'Feed it', icon: '🍽️', choices: [{ icon: '🌿', label: 'Weed', right: true }, { icon: '🍖', label: 'Meat' }, { icon: '🐟', label: 'Fish' }], cheer: 'Yum!', done: 'You fed the duck!' },
+    inside: [{ title: 'Webbed feet', text: 'Paddles.', at: 'feet' }],
+    ...extra,
+  });
+  function writeZoo(section, animals = [duck()], pages = animals.map((a) => duckPage(a.slug))) {
     write({ sections: [nature(), section] });
+    mkdirSync(join(dir, 'things', 'animals'), { recursive: true });
+    for (const p of pages) writeJson(`things/animals/${p.slug}.json`, p);
     mkdirSync(join(dir, 'animals'));
     for (const a of animals) writeJson(`animals/${a.slug}.json`, a);
+    writeFileSync(join(dir, 'animal-groups.json'), readFileSync(join(REAL, 'animal-groups.json')));
   }
 
   it('loads a habitats island and its animals', () => {
@@ -334,3 +344,81 @@ describe('habitats islands', () => {
     expect(() => loadContent(dir)).not.toThrow();
   });
 });
+
+describe('animal pages', () => {
+  const zoo = (animals = ['duck']) => ({
+    ...nature(), id: 'zoo', order: 9, things: [], quests: [], feathers: [],
+    island: { kind: 'habitats', home: { habitat: 'pond' }, habitats: [{ id: 'pond', name: 'Pond', emoji: '🪷', at: [0, 0], about: 'Still water.', ground: '#82c06c', relief: 'bowl', animals }] },
+  });
+  const duck = { slug: 'duck', name: 'Duck', emoji: '🦆', group: 'bird', eats: 'plants', line: 'Quack.', body: { plan: 'bird', color: '#c9a878', size: 0.8 } };
+  const page = (extra = {}) => ({
+    ...volcano(), slug: 'duck', name: 'Duck', emoji: '🦆', section: 'zoo', island: undefined, next: [],
+    toy: { kind: 'feed', label: 'Feed it', icon: '🍽️', choices: [{ icon: '🌿', label: 'Weed', right: true }, { icon: '🍖', label: 'Meat' }, { icon: '🐟', label: 'Fish' }], cheer: 'Yum!', done: 'You fed the duck!' },
+    inside: [{ title: 'Webbed feet', text: 'Paddles.', at: 'feet' }],
+    ...extra,
+  });
+  function writeDuck(duckPage, { groups = true, folder = 'things/animals' } = {}) {
+    write({ sections: [nature(), zoo()] });
+    mkdirSync(join(dir, 'things', 'animals'), { recursive: true });
+    if (duckPage) writeJson(`${folder}/duck.json`, duckPage);
+    mkdirSync(join(dir, 'animals'));
+    writeJson('animals/duck.json', duck);
+    if (groups) writeFileSync(join(dir, 'animal-groups.json'), readFileSync(join(REAL, 'animal-groups.json')));
+  }
+
+  it('loads an animal page without an island', () => {
+    writeDuck(page());
+    expect(loadContent(dir).things.duck.toy.kind).toBe('feed');
+  });
+
+  it('needs the animal groups', () => {
+    writeDuck(page(), { groups: false });
+    expect(() => loadContent(dir)).toThrow('animal-groups.json: missing');
+  });
+
+  it('keeps animals and Nature things apart: island, toy kind and Look inside steps', () => {
+    writeDuck(page({ island: { x: 0, z: 0 } }));
+    expect(() => loadContent(dir)).toThrow('things/animals/duck.json: an animal has no "island"');
+    rmSync(join(dir, 'animals'), { recursive: true });
+    writeDuck(page({ inside: [{ title: 'Feet', text: 'Paddles.' }] }));
+    expect(() => loadContent(dir)).toThrow('an animal\'s Look inside has 1 step, with "at"');
+    rmSync(join(dir, 'animals'), { recursive: true });
+    write({ things: [{ ...volcano(), toy: { ...volcano().toy, kind: 'feed' } }] });
+    expect(() => loadContent(dir)).toThrow('things/volcano.json: toy "kind" is only for animals');
+    write({ things: [{ ...volcano(), inside: volcano().inside.slice(0, 1) }] });
+    expect(() => loadContent(dir)).toThrow('things/volcano.json: Look inside needs 3 steps');
+  });
+
+  it('needs one right choice for feed and hide, a ground for every hide choice, a gait and stages', () => {
+    const choices = (rights) => [0, 1, 2].map((i) => ({ icon: '🌿', label: `C${i}`, ...(i < rights ? { right: true } : {}) }));
+    const cases = [
+      [{ kind: 'feed', choices: choices(0) }, 'a feed toy needs exactly one right choice'],
+      [{ kind: 'feed', choices: choices(2) }, 'a feed toy needs exactly one right choice'],
+      [{ kind: 'hide', choices: choices(1) }, 'every choice of a hide toy needs a "ground"'],
+      [{ kind: 'move' }, 'a move toy needs a "gait"'],
+      [{ kind: 'grow' }, 'a grow toy needs "stages"'],
+      [{ kind: undefined }, 'an animal\'s toy needs a "kind"'],
+    ];
+    for (const [toy, message] of cases) {
+      rmSync(join(dir, 'animals'), { recursive: true, force: true });
+      writeDuck(page({ toy: { label: 'Play', icon: '🎲', cheer: 'Yay!', done: 'You did it!', ...toy } }));
+      expect(() => loadContent(dir), message).toThrow(message);
+    }
+  });
+
+  it('keeps animal pages in things/animals/, and Nature things out of it', () => {
+    writeDuck(page(), { folder: 'things' });
+    expect(() => loadContent(dir)).toThrow('things/duck.json: animal pages go in things/animals/');
+    rmSync(join(dir, 'animals'), { recursive: true });
+    rmSync(join(dir, 'things', 'duck.json'));
+    writeDuck(page());
+    writeJson('things/animals/volcano.json', volcano());
+    rmSync(join(dir, 'things', 'volcano.json'));
+    expect(() => loadContent(dir)).toThrow('things/animals/volcano.json: only animal pages go in things/animals/');
+  });
+
+  it('rejects an unknown Look inside spot or hide ground', () => {
+    writeDuck(page({ inside: [{ title: 'Feet', text: 'Paddles.', at: 'wheels' }] }));
+    expect(() => loadContent(dir)).toThrow(/\/inside\/0\/at must be equal to one of the allowed values/);
+  });
+});
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/content.test.js`
Expected: FAIL. Twelve tests fail: `content/animal-groups.json` does not exist yet, and the new rules are not checked.

- [ ] **Step 3: Write the code.**

Create `content/animal-groups.json`:

```json
{
  "mammal": {
    "name": "mammal",
    "emoji": "🐾",
    "parts": ["backbone", "lungs"],
    "steps": [
      { "title": "Backbone", "text": "A backbone holds it up inside.", "part": "backbone" },
      { "title": "Lungs and milk", "text": "It has warm blood and breathes with lungs. Babies drink milk.", "part": "lungs" }
    ]
  },
  "bird": {
    "name": "bird",
    "emoji": "🪶",
    "parts": ["backbone", "lungs"],
    "steps": [
      { "title": "Backbone and beak", "text": "It has light bones, a backbone and a beak with no teeth.", "part": "backbone" },
      { "title": "Feathers and eggs", "text": "Feathers keep it warm, and it lays eggs.", "part": "skin" }
    ]
  },
  "fish": {
    "name": "fish",
    "emoji": "🐟",
    "parts": ["backbone", "gills"],
    "steps": [
      { "title": "Gills", "text": "Gills take air from the water.", "part": "gills" },
      { "title": "Fins and backbone", "text": "Fins and a backbone help it swim.", "part": "backbone" }
    ]
  },
  "reptile": {
    "name": "reptile",
    "emoji": "🦎",
    "parts": ["backbone", "lungs"],
    "steps": [
      { "title": "Scaly skin", "text": "Dry, scaly skin keeps water in.", "part": "skin" },
      { "title": "Sun and lungs", "text": "It warms up in the sun, and lungs breathe air.", "part": "lungs" }
    ]
  },
  "amphibian": {
    "name": "amphibian",
    "emoji": "🐸",
    "parts": ["backbone", "lungs"],
    "steps": [
      { "title": "Water baby", "text": "It starts life in water.", "part": "body" },
      { "title": "Wet skin", "text": "It can breathe through its wet skin.", "part": "skin" }
    ]
  },
  "insect": {
    "name": "insect",
    "emoji": "🐞",
    "parts": ["shell"],
    "steps": [
      { "title": "Six legs", "text": "Six legs and three body parts.", "part": "body" },
      { "title": "Outside shell", "text": "A hard shell outside, no bones inside.", "part": "shell" }
    ]
  }
}
```

Apply to `src/content/client.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/client.js b/src/content/client.js
index fe0f3ea..5233909 100644
--- a/src/content/client.js
+++ b/src/content/client.js
@@ -2,12 +2,17 @@
 const sectionFiles = import.meta.glob('../../content/sections/*.json', { eager: true, import: 'default' });
 
 // A thing needs only six fields here. Named JSON exports let Vite drop the cards, quiz and sources.
+// Animal pages (things/animals/) have no `island`, so they are read without it.
 const slugs = import.meta.glob('../../content/things/*.json', { eager: true, import: 'slug' });
 const names = import.meta.glob('../../content/things/*.json', { eager: true, import: 'name' });
 const emojis = import.meta.glob('../../content/things/*.json', { eager: true, import: 'emoji' });
 const sections = import.meta.glob('../../content/things/*.json', { eager: true, import: 'section' });
 const islands = import.meta.glob('../../content/things/*.json', { eager: true, import: 'island' });
 const keywords = import.meta.glob('../../content/things/*.json', { eager: true, import: 'keywords' });
+const animalSlugs = import.meta.glob('../../content/things/animals/*.json', { eager: true, import: 'slug' });
+const animalNames = import.meta.glob('../../content/things/animals/*.json', { eager: true, import: 'name' });
+const animalEmojis = import.meta.glob('../../content/things/animals/*.json', { eager: true, import: 'emoji' });
+const animalKeywords = import.meta.glob('../../content/things/animals/*.json', { eager: true, import: 'keywords' });
 
 const animalFiles = import.meta.glob('../../content/animals/*.json', { eager: true, import: 'default' });
 
@@ -17,8 +22,14 @@ export const ANIMALS = Object.freeze(Object.fromEntries(Object.values(animalFile
 /** Every section, keyed by id. */
 export const SECTIONS = Object.freeze(Object.fromEntries(Object.values(sectionFiles).map((s) => [s.id, s])));
 
-/** Every thing (slug, name, emoji, section, island, keywords), keyed by slug. */
-export const THINGS = Object.freeze(Object.fromEntries(Object.keys(slugs).map((file) => [
-  slugs[file],
-  { slug: slugs[file], name: names[file], emoji: emojis[file], section: sections[file], island: islands[file], keywords: keywords[file] ?? [] },
-])));
+/** Every thing (slug, name, emoji, section, island, keywords), keyed by slug; an animal has section 'animals' and no island. */
+export const THINGS = Object.freeze(Object.fromEntries([
+  ...Object.keys(slugs).map((file) => [
+    slugs[file],
+    { slug: slugs[file], name: names[file], emoji: emojis[file], section: sections[file], island: islands[file], keywords: keywords[file] ?? [] },
+  ]),
+  ...Object.keys(animalSlugs).map((file) => [
+    animalSlugs[file],
+    { slug: animalSlugs[file], name: animalNames[file], emoji: animalEmojis[file], section: 'animals', keywords: animalKeywords[file] },
+  ]),
+]));
```

Apply to `src/content/load.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/load.js b/src/content/load.js
index 6b58fc6..ea0c20c 100644
--- a/src/content/load.js
+++ b/src/content/load.js
@@ -3,6 +3,7 @@ import { readFileSync, readdirSync, existsSync } from 'node:fs';
 import { join, basename } from 'node:path';
 import Ajv from 'ajv';
 import { LANDMARK_KINDS } from '../earth/landmark-kinds.js';
+import { thingsOf } from './order.js';
 
 const readSchema = (name) =>
   JSON.parse(readFileSync(new URL(`./schemas/${name}.schema.json`, import.meta.url), 'utf8'));
@@ -11,6 +12,7 @@ const ajv = new Ajv({ allErrors: true });
 const validateSection = ajv.compile(readSchema('section'));
 const validateThing = ajv.compile(readSchema('thing'));
 const validateAnimal = ajv.compile(readSchema('animal'));
+const validateGroups = ajv.compile(readSchema('animal-groups'));
 
 // Section ids that would collide with fixed routes (/things/..., /list/).
 const RESERVED_IDS = ['things', 'list'];
@@ -51,15 +53,68 @@ function readFolder(root, folder, validate, key, errors, { optional = false } =
   return out;
 }
 
+/** content/animal-groups.json: the six animal groups and their shared Look inside steps. */
+function readGroups(root, errors) {
+  const file = 'animal-groups.json';
+  if (!existsSync(join(root, file))) {
+    errors.push(`${file}: missing`);
+    return {};
+  }
+  let data;
+  try {
+    data = JSON.parse(readFileSync(join(root, file), 'utf8'));
+  } catch (err) {
+    errors.push(`${file}: invalid JSON (${err.message})`);
+    return {};
+  }
+  if (validateGroups(data)) return data;
+  for (const e of validateGroups.errors) errors.push(`${file}: ${describeError(e)}`);
+  return {};
+}
+
+/**
+ * Rules for a thing that depend on its section: a Nature thing stands on the river island; an animal has a habitat.
+ * Animal pages live in things/animals/, as the browser bundle reads Nature's `island` from every file in things/.
+ */
+function checkThingKind(t, s, errors, file) {
+  const animal = s.island?.kind === 'habitats';
+  if (animal !== file.startsWith('things/animals/')) errors.push(`${file}: ${animal ? 'animal pages go in things/animals/' : 'only animal pages go in things/animals/'}`);
+  if (!animal) {
+    if (!t.island) errors.push(`${file}: a thing on the ${s.id} island needs "island"`);
+    if (t.inside.length !== 3) errors.push(`${file}: Look inside needs 3 steps`);
+    if (t.toy.kind) errors.push(`${file}: toy "kind" is only for animals`);
+    return;
+  }
+  if (t.island) errors.push(`${file}: an animal has no "island" (its habitat places it)`);
+  if (t.inside.length !== 1 || !t.inside[0].at) errors.push(`${file}: an animal's Look inside has 1 step, with "at"`);
+  const { kind, choices, gait, stages } = t.toy;
+  if (!kind) errors.push(`${file}: an animal's toy needs a "kind"`);
+  if (kind === 'feed' || kind === 'hide') {
+    if (!choices) errors.push(`${file}: a ${kind} toy needs 3 choices`);
+    else if (choices.filter((c) => c.right).length !== 1) errors.push(`${file}: a ${kind} toy needs exactly one right choice`);
+    if (kind === 'hide' && choices?.some((c) => !c.ground)) errors.push(`${file}: every choice of a hide toy needs a "ground"`);
+  }
+  if (kind === 'move' && !gait) errors.push(`${file}: a move toy needs a "gait"`);
+  if (kind === 'grow' && !stages) errors.push(`${file}: a grow toy needs "stages"`);
+}
+
 /**
  * Load and validate all content under `root`.
- * @returns {{ sections: Record<string, object>, things: Record<string, object>, animals: Record<string, object> }}
+ * @returns {{ sections: Record<string, object>, things: Record<string, object>, animals: Record<string, object>, groups: Record<string, object> }}
  * @throws {Error} listing every problem found.
  */
 export function loadContent(root) {
   const errors = [];
   const sections = readFolder(root, 'sections', validateSection, 'id', errors);
-  const things = readFolder(root, 'things', validateThing, 'slug', errors);
+  const files = new Map();                                    // thing slug → its file, for messages
+  const nature = readFolder(root, 'things', validateThing, 'slug', errors);
+  const animalPages = readFolder(root, 'things/animals', validateThing, 'slug', errors, { optional: true });
+  for (const slug of Object.keys(nature)) files.set(slug, `things/${slug}.json`);
+  for (const slug of Object.keys(animalPages)) {
+    if (files.has(slug)) errors.push(`things/animals/${slug}.json: "${slug}" is also things/${slug}.json`);
+    files.set(slug, `things/animals/${slug}.json`);
+  }
+  const things = { ...nature, ...animalPages };
   const animals = readFolder(root, 'animals', validateAnimal, 'slug', errors, { optional: true });
   const homeOf = new Map();   // animal slug → the habitat that lists it
 
@@ -123,12 +178,13 @@ export function loadContent(root) {
   }
 
   for (const t of Object.values(things)) {
-    const file = `things/${t.slug}.json`;
+    const file = files.get(t.slug);
     const s = sections[t.section];
     if (!s) errors.push(`${file}: unknown section "${t.section}"`);
     else if (s.status !== 'open') errors.push(`${file}: section "${s.id}" is not open yet`);
-    else if (!s.things.includes(t.slug)) errors.push(`${file}: section "${s.id}" does not list this thing`);
-    if (s?.island?.docks && t.island.dock && !s.island.docks.some((d) => d.id === t.island.dock)) {
+    else if (!thingsOf(s).includes(t.slug)) errors.push(`${file}: section "${s.id}" does not list this thing`);
+    else checkThingKind(t, s, errors, file);
+    if (s?.island?.docks && t.island?.dock && !s.island.docks.some((d) => d.id === t.island.dock)) {
       errors.push(`${file}: dock "${t.island.dock}" is not on the ${s.id} island`);
     }
     for (const n of t.next) {
@@ -142,7 +198,8 @@ export function loadContent(root) {
   for (const slug of anyIsland ? Object.keys(animals) : []) {
     if (!homeOf.has(slug)) errors.push(`animals/${slug}.json: no habitat lists this animal`);
   }
+  const groups = anyIsland ? readGroups(root, errors) : {};
 
   if (errors.length) throw new Error(`Content is invalid:\n- ${errors.join('\n- ')}`);
-  return { sections, things, animals };
+  return { sections, things, animals, groups };
 }
```

Apply to `src/content/order.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/order.js b/src/content/order.js
index df0d8ea..72b8c2e 100644
--- a/src/content/order.js
+++ b/src/content/order.js
@@ -1,3 +1,8 @@
 /** Sections sorted for display: by `order`, then by id. Works on plain JSON objects. */
 export const sectionsInOrder = (sections) =>
   Object.values(sections).sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
+
+/** A section's things: its `things`, or on a habitats island every habitat's animals, in habitat order. */
+export const thingsOf = (section) => (section.island?.kind === 'habitats'
+  ? section.island.habitats.flatMap((h) => h.animals)
+  : section.things);
```

Create `src/content/schemas/animal-groups.schema.json`:

```json
{
  "type": "object",
  "additionalProperties": false,
  "required": ["mammal", "bird", "fish", "reptile", "amphibian", "insect"],
  "definitions": {
    "text": { "type": "string", "minLength": 1 },
    "group": {
      "type": "object",
      "additionalProperties": false,
      "required": ["name", "emoji", "parts", "steps"],
      "properties": {
        "name": { "$ref": "#/definitions/text" },
        "emoji": { "$ref": "#/definitions/text" },
        "parts": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "enum": ["backbone", "lungs", "gills", "shell"] } },
        "steps": {
          "type": "array",
          "minItems": 2,
          "maxItems": 2,
          "items": {
            "type": "object",
            "additionalProperties": false,
            "required": ["title", "text", "part"],
            "properties": {
              "title": { "$ref": "#/definitions/text" },
              "text": { "$ref": "#/definitions/text" },
              "part": { "enum": ["backbone", "lungs", "gills", "shell", "skin", "body"] }
            }
          }
        }
      }
    }
  },
  "properties": {
    "mammal": { "$ref": "#/definitions/group" },
    "bird": { "$ref": "#/definitions/group" },
    "fish": { "$ref": "#/definitions/group" },
    "reptile": { "$ref": "#/definitions/group" },
    "amphibian": { "$ref": "#/definitions/group" },
    "insect": { "$ref": "#/definitions/group" }
  }
}
```

Apply to `src/content/schemas/thing.schema.json` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/schemas/thing.schema.json b/src/content/schemas/thing.schema.json
index 7456b42..e293e27 100644
--- a/src/content/schemas/thing.schema.json
+++ b/src/content/schemas/thing.schema.json
@@ -3,11 +3,15 @@
   "additionalProperties": false,
   "required": [
     "slug", "name", "emoji", "keywords", "section", "sayIt", "description", "lead", "didYouKnow",
-    "cards", "toy", "inside", "quiz", "grownUps", "next", "island", "sources"
+    "cards", "toy", "inside", "quiz", "grownUps", "next", "sources"
   ],
   "definitions": {
     "slug": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" },
-    "text": { "type": "string", "minLength": 1 }
+    "text": { "type": "string", "minLength": 1 },
+    "spot": {
+      "enum": ["head", "eyes", "ears", "nose", "beak", "neck", "back", "belly", "legs", "feet", "tail", "wings", "fins",
+        "shell", "hump", "trunk", "tusks", "antlers", "mane", "spikes"]
+    }
   },
   "properties": {
     "slug": { "$ref": "#/definitions/slug" },
@@ -39,6 +43,7 @@
       "additionalProperties": false,
       "required": ["label", "icon", "cheer", "done"],
       "properties": {
+        "kind": { "enum": ["feed", "move", "hide", "grow"] },
         "label": { "$ref": "#/definitions/text" },
         "icon": { "$ref": "#/definitions/text" },
         "meter": { "$ref": "#/definitions/text" },
@@ -73,13 +78,30 @@
             }
           }
         },
+        "choices": {
+          "type": "array",
+          "minItems": 3,
+          "maxItems": 3,
+          "items": {
+            "type": "object",
+            "additionalProperties": false,
+            "required": ["icon", "label"],
+            "properties": {
+              "icon": { "$ref": "#/definitions/text" },
+              "label": { "$ref": "#/definitions/text" },
+              "right": { "const": true },
+              "ground": { "enum": ["snow", "rocks", "grass", "leaves", "forest", "sand", "water", "anemone"] }
+            }
+          }
+        },
+        "gait": { "enum": ["hop", "run", "walk", "climb", "swing", "fly", "swim", "skip", "flop"] },
         "cheer": { "$ref": "#/definitions/text" },
         "done": { "type": "string", "pattern": "^You " }
       }
     },
     "inside": {
       "type": "array",
-      "minItems": 3,
+      "minItems": 1,
       "maxItems": 3,
       "items": {
         "type": "object",
@@ -87,7 +109,8 @@
         "required": ["title", "text"],
         "properties": {
           "title": { "$ref": "#/definitions/text" },
-          "text": { "$ref": "#/definitions/text" }
+          "text": { "$ref": "#/definitions/text" },
+          "at": { "$ref": "#/definitions/spot" }
         }
       }
     },
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/content.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1055 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests content
git commit -m "Animal pages: content rules (animal groups, toy kinds, Look inside spots, things/animals/)"
```

---

## Task 2: The 47 animal pages

Facts, three picture cards, a toy, one Look inside step, a quiz, a tip for grown-ups, three animals to visit next and checked sources for every animal (spec Animals §5). The pages are written by a one-off script. Every animal of an open Animals island must have its page; search finds animals by name and search words.

**Files:**
- Create: `content/things/animals/*.json` (47, written by a one-off script)
- Modify: `src/app/search.js`, `src/content/load.js`
- Test: `tests/unit/content.test.js`, `tests/unit/emit.test.js`, `tests/unit/fallback.test.js`, `tests/unit/search.test.js`

- [ ] **Step 1: Write the failing tests.**

Apply to `tests/unit/content.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/content.test.js b/tests/unit/content.test.js
index b8265ff..bec2465 100644
--- a/tests/unit/content.test.js
+++ b/tests/unit/content.test.js
@@ -29,7 +29,7 @@ describe('loadContent', () => {
     const content = loadContent(REAL);
     expect(Object.keys(content.sections)).toEqual(['animals', 'city', 'home', 'moon', 'nature', 'station']);
     expect(content.things.volcano.name).toBe('Volcano');
-    expect(Object.keys(content.things)).toHaveLength(10);
+    expect(Object.keys(content.things)).toHaveLength(57);   // 10 Nature things, 47 animals
     expect(content.sections.nature.things).toHaveLength(10);
   });
 
@@ -366,12 +366,30 @@ describe('animal pages', () => {
     if (groups) writeFileSync(join(dir, 'animal-groups.json'), readFileSync(join(REAL, 'animal-groups.json')));
   }
 
+  it('loads the real animal pages: every animal has one, with a toy kind and its own Look inside step', () => {
+    const { things, animals, groups } = loadContent(REAL);
+    for (const slug of Object.keys(animals)) {
+      const t = things[slug];
+      expect(t?.section, slug).toBe('animals');
+      expect(t.inside, slug).toHaveLength(1);
+      expect(['feed', 'move', 'hide', 'grow'], slug).toContain(t.toy.kind);
+    }
+    const kinds = Object.keys(animals).map((slug) => things[slug].toy.kind);
+    expect(['feed', 'move', 'hide', 'grow'].map((k) => kinds.filter((x) => x === k).length)).toEqual([12, 15, 11, 9]);
+    expect(Object.keys(groups)).toEqual(['mammal', 'bird', 'fish', 'reptile', 'amphibian', 'insect']);
+  });
+
   it('loads an animal page without an island', () => {
     writeDuck(page());
     expect(loadContent(dir).things.duck.toy.kind).toBe('feed');
   });
 
-  it('needs the animal groups', () => {
+  it('needs a page for every animal, and the animal groups', () => {
+    writeDuck(null);
+    expect(() => loadContent(dir)).toThrow('animals/duck.json: no page (things/animals/duck.json)');
+    rmSync(dir, { recursive: true });
+    mkdirSync(join(dir, 'sections'), { recursive: true });
+    mkdirSync(join(dir, 'things'));
     writeDuck(page(), { groups: false });
     expect(() => loadContent(dir)).toThrow('animal-groups.json: missing');
   });
```

Apply to `tests/unit/emit.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/emit.test.js b/tests/unit/emit.test.js
index 722e89c..e3e6c22 100644
--- a/tests/unit/emit.test.js
+++ b/tests/unit/emit.test.js
@@ -5,27 +5,21 @@ import { buildPageFiles, entryAssets } from '../../src/pages/emit.js';
 
 describe('buildPageFiles', () => {
   it('builds one HTML file per route plus 404.html', () => {
-    const files = buildPageFiles(loadContent(resolve('content')), { base: '/curiola/', scripts: [], styles: [] });
+    const content = loadContent(resolve('content'));
+    const files = buildPageFiles(content, { base: '/curiola/', scripts: [], styles: [] });
     expect(files.map((f) => f.fileName)).toEqual([
       'index.html',
       'nature/index.html',
       'animals/index.html',
       ...['arctic', 'taiga', 'mountains', 'woodland', 'bamboo', 'pond', 'rainforest', 'savanna', 'mangrove', 'desert', 'outback', 'antarctica', 'polarsea', 'reef']
         .map((id) => `animals/${id}/index.html`),
-      'things/cloud/index.html',
-      'things/crystal/index.html',
-      'things/mountain/index.html',
-      'things/mushroom/index.html',
-      'things/ocean/index.html',
-      'things/rainbow/index.html',
-      'things/river/index.html',
-      'things/rock/index.html',
-      'things/tree/index.html',
-      'things/volcano/index.html',
+      ...Object.keys(content.things).map((slug) => `things/${slug}/index.html`),   // 10 Nature things and 47 animals
       'list/index.html',
       '404.html',
     ]);
     expect(files.find((f) => f.fileName === 'things/volcano/index.html').source).toContain('<h1>Volcano</h1>');
+    expect(files.find((f) => f.fileName === 'things/lion/index.html').source).toContain('<h1>Lion</h1>');
+    expect(files.filter((f) => f.fileName.startsWith('things/'))).toHaveLength(57);
   });
 });
```

Apply to `tests/unit/fallback.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/fallback.test.js b/tests/unit/fallback.test.js
index 2175246..f32876c 100644
--- a/tests/unit/fallback.test.js
+++ b/tests/unit/fallback.test.js
@@ -17,8 +17,10 @@ function webpSize(bytes) {
 
 describe('fallback pictures', () => {
   const { things } = loadContent(resolve('content'));
+  // Animal pictures come with Part 5c; until then an animal page without WebGL shows its emoji.
+  const pictured = Object.values(things).filter((t) => t.section !== 'animals').map((t) => t.slug);
 
-  it.each(Object.keys(things))('%s has its picture: WebP, 800 × 800, and small', (slug) => {
+  it.each(pictured)('%s has its picture: WebP, 800 × 800, and small', (slug) => {
     const file = resolve(`public/fallback/${slug}.webp`);
     expect(existsSync(file), `${file} (run npm run pictures)`).toBe(true);
     const bytes = readFileSync(file);
```

Apply to `tests/unit/search.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/search.test.js b/tests/unit/search.test.js
index 1a0fb54..ebb55d1 100644
--- a/tests/unit/search.test.js
+++ b/tests/unit/search.test.js
@@ -12,12 +12,18 @@ const thing = (slug, section = 'nature') => ({ level: 'thing', section, slug });
 
 describe('searchItems', () => {
   it('lists the open sections’ things in order, then every place', () => {
-    expect(items.filter((i) => i.kind === 'thing')).toHaveLength(10);
+    expect(items.filter((i) => i.kind === 'thing')).toHaveLength(57);   // 10 Nature things, then the 47 animals in habitat order
     expect(items[0]).toMatchObject({ kind: 'thing', id: 'volcano', section: 'nature', name: 'Volcano', note: 'Nature', href: '/curiola/things/volcano/' });
     expect(items.find((i) => i.id === 'nature')).toMatchObject({ kind: 'place', open: true, note: 'Place', href: '/curiola/nature/' });
     expect(items.find((i) => i.id === 'animals')).toMatchObject({ kind: 'place', open: true, note: 'Place', href: '/curiola/animals/' });
     expect(items.find((i) => i.id === 'city')).toMatchObject({ kind: 'place', open: false, note: 'Soon', href: null });
   });
+
+  it('finds animals by name and by their search words', () => {
+    expect(items.find((i) => i.id === 'polar-bear')).toMatchObject({ kind: 'thing', section: 'animals', note: 'Animals', href: '/curiola/things/polar-bear/' });
+    expect(names(findMatches(items, 'giraffe'))[0]).toBe('Giraffe');
+    expect(names(findMatches(items, 'pouch'))).toContain('Seahorse');
+  });
 });
 
 describe('matchScore and findMatches', () => {
@@ -30,14 +36,14 @@ describe('matchScore and findMatches', () => {
   });
 
   it('finds things by name or search word, best first, ignoring case and accents', () => {
-    expect(names(findMatches(items, 'rain'))).toEqual(['Rainbow', 'Cloud']);
-    expect(names(findMatches(items, 'WHALE'))).toEqual(['Ocean']);
+    expect(names(findMatches(items, 'rain'))).toEqual(['Rainbow', 'Cloud', 'Monkey', 'Toucan', 'Sloth', 'Jaguar']);   // then the rainforest animals
+    expect(names(findMatches(items, 'WHALE'))).toEqual(['Blue whale', 'Ocean', 'Narwhal']);
     expect(names(findMatches(items, 'ánim'))).toEqual(['Animals']);
     expect(findMatches(items, 'zzz')).toEqual([]);
   });
 
   it('lists every thing for an empty query', () => {
-    expect(findMatches(items, '  ')).toHaveLength(10);
+    expect(findMatches(items, '  ')).toHaveLength(57);
   });
 });
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/content.test.js tests/unit/emit.test.js tests/unit/fallback.test.js tests/unit/search.test.js`
Expected: FAIL. Eight tests fail: there are 10 things, not 57, and no animal has a page.

- [ ] **Step 3: Write the code.**

Create `tmp-make-pages.mjs` in the repo root with the script below, run it (`node tmp-make-pages.mjs`, it prints `wrote 47 animal pages`), then delete it. Every source link in it was checked to load.

```js
// One-off (Part 5b): writes content/things/<animal>.json for the 47 animals. Run once, then delete.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const island = (slug) => JSON.parse(readFileSync(`content/animals/${slug}.json`, 'utf8'));

// Sources (every link was checked to load).
const ngk = (kind, page, name) => ({ name: `National Geographic Kids: ${name}`, url: `https://kids.nationalgeographic.com/animals/${kind}/facts/${page}` });
const ng = (kind, page, name) => ({ name: `National Geographic: ${name}`, url: `https://www.nationalgeographic.com/animals/${kind}/facts/${page}` });
const sdz = (page, name) => ({ name: `San Diego Zoo Wildlife Alliance: ${name}`, url: `https://animals.sandiegozoo.org/animals/${page}` });
const nzoo = (page, name) => ({ name: `Smithsonian’s National Zoo: ${name}`, url: `https://nationalzoo.si.edu/animals/${page}` });
const nwf = (path, name) => ({ name: `National Wildlife Federation: ${name}`, url: `https://www.nwf.org/Educational-Resources/Wildlife-Guide/${path}` });
const audubon = (page, name) => ({ name: `Audubon: ${name}`, url: `https://www.audubon.org/field-guide/bird/${page}` });
const amuseum = (path, name) => ({ name: `Australian Museum: ${name}`, url: `https://australian.museum/learn/animals/${path}/` });
const aad = (path, name) => ({ name: `Australian Antarctic Program: ${name}`, url: `https://www.antarctica.gov.au/about-antarctica/animals/${path}/` });
const noaa = (page, name) => ({ name: `NOAA Fisheries: ${name}`, url: `https://www.fisheries.noaa.gov/species/${page}` });
const wiki = (page, name) => ({ name: `Wikipedia: ${name}`, url: `https://en.wikipedia.org/wiki/${page}` });

// Toys. `done` names the animal in lower case ("You fed the polar bear!").
const right = (icon, label) => ({ icon, label, right: true });
const wrong = (icon, label) => ({ icon, label });
const spot = (icon, label, ground, ok = false) => ({ icon, label, ...(ok ? { right: true } : {}), ground });
const feed = (name, choices, hint, cheer) => ({ kind: 'feed', label: 'Feed it', icon: '🍽️', meter: 'Tummy', choices, hint, cheer, done: `You fed the ${name}!` });
const hide = (name, choices, hint, cheer) => ({ kind: 'hide', label: 'Hide it', icon: '🫥', choices, hint, cheer, done: `You hid the ${name}!` });
const move = (name, gait, label, icon, cheer, how) => ({ kind: 'move', label, icon, gait, meter: 'Distance', cheer, done: `You helped the ${name} ${how} to the flag!` });
const grow = (name, stages, cheer) => ({ kind: 'grow', label: 'Grow!', icon: '🐣', stages: stages.map(([icon, label]) => ({ label, icon })), cheer, done: `You helped the ${name} grow up!` });
const card = (icon, title, text) => ({ icon, title, text });
const quiz = (question, options, answer, hint) => ({ question, options, answer, hint });

const PAGES = [
  // ---------- Arctic ----------
  {
    slug: 'polar-bear', keywords: ['bear', 'arctic', 'ice', 'white bear'], sayIt: 'POH·lur bair',
    description: 'What do polar bears eat? Feed one, look inside and find out how it lives on the sea ice. A 3D encyclopedia page for kids.',
    lead: 'Polar bears live in the far north, where the sea freezes into ice. They walk and swim between the ice sheets to hunt for seals.',
    didYouKnow: 'Under its white fur, a polar bear has black skin. Dark skin soaks up the sun’s warmth.',
    cards: [card('🏊', 'Strong swimmer', 'It paddles with its big front paws'), card('🧊', 'Sea ice home', 'It hunts from the floating ice'), card('👃', 'Super nose', 'It can smell a seal under the snow')],
    toy: feed('polar bear', [right('🦭', 'Seals'), wrong('🌿', 'Grass'), wrong('🍌', 'Bananas')], 'Polar bears hunt seals on the sea ice.', 'Yum! A big meal! 🐻‍❄️'),
    inside: [{ title: 'Giant paws', text: 'Its paws are as wide as a dinner plate, with little bumps that grip the ice.', at: 'feet' }],
    quiz: quiz('What colour is a polar bear’s skin, under its fur?', ['White', 'Black', 'Pink'], 1, 'It is dark, to soak up the sun.'),
    grownUps: 'Ask “Why is it good for a polar bear to be white?” Then talk about the sea ice it needs to hunt.',
    next: ['arctic-fox', 'walrus', 'seal'],
    sources: [ngk('mammals', 'polar-bear', 'Polar bear'), sdz('polar-bear', 'Polar bear')],
  },
  {
    slug: 'arctic-fox', keywords: ['fox', 'arctic', 'snow', 'white fox'], sayIt: 'ARK·tik fox',
    description: 'How does an arctic fox hide in the snow? Help it hide, look inside and meet the fox of the frozen north. A 3D encyclopedia page for kids.',
    lead: 'The arctic fox lives in the coldest places in the north. Its thick, fluffy coat keeps it warm, even when it is far below freezing.',
    didYouKnow: 'Its coat changes colour! It is white in winter and brown or grey in summer, when the snow melts.',
    cards: [card('❄️', 'Winter white', 'Its coat matches the snow'), card('🦊', 'Small fox', 'About as big as a house cat'), card('🧣', 'Tail scarf', 'It curls its tail over its nose to sleep')],
    toy: hide('arctic fox', [spot('❄️', 'Snow', 'snow', true), spot('🌿', 'Grass', 'grass'), spot('🏜️', 'Sand', 'sand')], 'Look at its white coat. Where would white be hard to see?', 'Where did it go? 👀'),
    inside: [{ title: 'Furry feet', text: 'Thick fur on the bottom of its paws keeps its feet warm on the ice.', at: 'feet' }],
    quiz: quiz('What colour is an arctic fox in winter?', ['White', 'Orange', 'Black'], 0, 'Think of the colour of snow.'),
    grownUps: 'Ask “What colour would it be in summer, and why?” Look for other animals that change colour with the seasons.',
    next: ['polar-bear', 'walrus', 'snow-petrel'],
    sources: [ngk('mammals', 'arctic-fox', 'Arctic fox'), ng('mammals', 'arctic-fox', 'Arctic fox')],
  },
  {
    slug: 'walrus', keywords: ['tusks', 'arctic', 'ice', 'whiskers'], sayIt: 'WALL·russ',
    description: 'Why does a walrus have tusks? Watch it flop across the ice and look inside. A 3D encyclopedia page for kids.',
    lead: 'Walruses are big, whiskery animals of the Arctic sea. They rest in huge groups on the ice and dive to the sea floor to find clams.',
    didYouKnow: 'A walrus feels for food on the dark sea floor with hundreds of stiff whiskers.',
    cards: [card('🦷', 'Long tusks', 'Both mums and dads have them'), card('🐚', 'Clam feast', 'It sucks clams right out of their shells'), card('🛌', 'Big groups', 'Hundreds rest together on the ice')],
    toy: move('walrus', 'flop', 'Flop!', '🦭', 'Flop, flop, made it! 🚩', 'flop'),
    inside: [{ title: 'Ice hooks', text: 'It digs its long tusks into the ice to pull itself out of the water.', at: 'tusks' }],
    quiz: quiz('What does a walrus use its tusks for?', ['Pulling itself onto the ice', 'Eating grass', 'Flying'], 0, 'It has to climb out of the sea somehow.'),
    grownUps: 'Ask “How would you climb onto slippery ice with no hands?” Then look at how the walrus does it.',
    next: ['polar-bear', 'seal', 'narwhal'],
    sources: [ngk('mammals', 'walrus', 'Walrus'), ng('mammals', 'walrus', 'Walrus')],
  },
  // ---------- Snowy forest ----------
  {
    slug: 'moose', keywords: ['antlers', 'forest', 'deer', 'elk'], sayIt: 'MOOSS',
    description: 'What does a moose eat? Feed one, look inside and meet the biggest deer of the snowy forest. A 3D encyclopedia page for kids.',
    lead: 'The moose is the biggest deer in the world. It lives in snowy forests and wades into lakes and rivers to eat water plants.',
    didYouKnow: 'A moose is a great swimmer. It can even dip its head under water to reach plants.',
    cards: [card('📏', 'Very tall', 'Taller than a grown-up at the shoulder'), card('🌿', 'Plant eater', 'Leaves, twigs and water plants'), card('🏊', 'Swimmer', 'It can swim across wide lakes')],
    toy: feed('moose', [right('🌿', 'Water plants'), wrong('🍖', 'Meat'), wrong('🐟', 'Fish')], 'Moose only eat plants, like leaves, twigs and water plants.', 'Munch munch! 🫎'),
    inside: [{ title: 'New antlers', text: 'Dad moose grow huge antlers, drop them in winter and grow new ones each year.', at: 'antlers' }],
    quiz: quiz('What happens to a moose’s antlers every winter?', ['They turn blue', 'They fall off', 'They get longer'], 1, 'It grows new ones in spring.'),
    grownUps: 'Ask “Why might a moose stand in a lake?” (Food, and in summer, to stay cool and away from flies.)',
    next: ['wolf', 'lynx', 'deer'],
    sources: [ngk('mammals', 'moose', 'Moose'), nwf('Mammals/Moose', 'Moose')],
  },
  {
    slug: 'wolf', keywords: ['pack', 'howl', 'forest', 'grey wolf'], sayIt: 'WULF',
    description: 'Why do wolves howl? Help a wolf run, look inside and meet the night hunter of the snowy forest. A 3D encyclopedia page for kids.',
    lead: 'Wolves live in family groups called packs. They hunt together, look after the pups together, and howl to call each other.',
    didYouKnow: 'A wolf’s howl can be heard many kilometres away, across the forest.',
    cards: [card('👨‍👩‍👧', 'Family pack', 'Mum, dad and their pups'), card('🌙', 'Howling', 'Howls tell the pack where everyone is'), card('🏃', 'Long runner', 'It can trot for hours without stopping')],
    toy: move('wolf', 'run', 'Run!', '🐺', 'Zoom! Made it! 🚩', 'run'),
    inside: [{ title: 'Super smeller', text: 'Its nose can smell other animals from very far away.', at: 'nose' }],
    quiz: quiz('What is a wolf family called?', ['A pack', 'A herd', 'A flock'], 0, 'It rhymes with “back”.'),
    grownUps: 'Ask “Why is it easier to do things as a team?” Wolves share hunting and looking after pups.',
    next: ['moose', 'lynx', 'red-fox'],
    sources: [ngk('mammals', 'gray-wolf', 'Gray wolf'), sdz('wolf', 'Wolf')],
  },
  {
    slug: 'lynx', keywords: ['wild cat', 'forest', 'snow', 'ear tufts'], sayIt: 'LINKS',
    description: 'How does a lynx hide in the forest? Help it hide, look inside and meet the wild cat with snowshoe paws. A 3D encyclopedia page for kids.',
    lead: 'The lynx is a wild cat of the snowy forest. Its spotty fur blends in with the trees, and its huge paws keep it from sinking in deep snow.',
    didYouKnow: 'A lynx can see a mouse from the length of a football pitch away.',
    cards: [card('🐾', 'Snowshoe paws', 'Big, furry paws walk on top of snow'), card('🐈', 'Wild cat', 'A bit bigger than a pet cat'), card('🐇', 'Hare hunter', 'Its favourite food is the snowshoe hare')],
    toy: hide('lynx', [spot('🌲', 'Forest', 'forest', true), spot('🏜️', 'Sand', 'sand'), spot('🌊', 'Water', 'water')], 'Its spotty brown fur looks like tree trunks and shadows.', 'Now you don’t see me! 👀'),
    inside: [{ title: 'Ear tufts', text: 'Tufts of black fur stick up from the tips of its ears.', at: 'ears' }],
    quiz: quiz('Why does a lynx have such big paws?', ['To swim', 'To walk on snow', 'To dig holes'], 1, 'They work like snowshoes.'),
    grownUps: 'Ask “Why do snowshoes stop you sinking?” Spread-out weight is the same trick the lynx uses.',
    next: ['moose', 'wolf', 'snow-leopard'],
    sources: [ng('mammals', 'lynx', 'Lynx'), nwf('Mammals/Canada-Lynx', 'Canada lynx')],
  },
  // ---------- Mountains ----------
  {
    slug: 'mountain-goat', keywords: ['goat', 'climb', 'mountain', 'cliff'], sayIt: 'MOWN·tun goat',
    description: 'How do mountain goats climb cliffs? Help one climb, look inside and find out. A 3D encyclopedia page for kids.',
    lead: 'Mountain goats live high in the mountains, on steep and rocky cliffs. They leap from ledge to ledge where other animals can’t follow.',
    didYouKnow: 'A baby mountain goat can climb steep rocks just hours after it is born.',
    cards: [card('🧗', 'Cliff climber', 'It walks on ledges as thin as a book'), card('🧥', 'Two coats', 'A woolly coat under a long shaggy one'), card('⛰️', 'High up', 'It lives above where trees can grow')],
    toy: move('mountain goat', 'climb', 'Climb!', '🐐', 'To the top! 🚩', 'climb'),
    inside: [{ title: 'Grippy hooves', text: 'Each hoof has a soft, grippy pad in the middle, like the sole of a trainer.', at: 'feet' }],
    quiz: quiz('What helps a mountain goat grip the rocks?', ['Sticky fur', 'Soft pads on its hooves', 'Its long tail'], 1, 'Look at its feet.'),
    grownUps: 'Ask “Which shoes are best for climbing, and why?” Compare them with the goat’s grippy hooves.',
    next: ['snow-leopard', 'golden-eagle', 'camel'],
    sources: [ng('mammals', 'mountain-goat', 'Mountain goat')],
  },
  {
    slug: 'snow-leopard', keywords: ['big cat', 'mountain', 'spots', 'snow'], sayIt: 'SNOH LEP·urd',
    description: 'How does a snow leopard hide? Help it hide on the mountain, look inside and meet the ghost of the mountains. A 3D encyclopedia page for kids.',
    lead: 'Snow leopards live high in the cold, rocky mountains of Asia. They are so hard to spot that people call them “ghosts of the mountains”.',
    didYouKnow: 'A snow leopard can leap more than six times the length of its body.',
    cards: [card('👻', 'Mountain ghost', 'Very shy and hard to find'), card('🦘', 'Big jumper', 'Leaps across rocky gaps'), card('🧣', 'Tail blanket', 'It wraps its tail round its face to sleep')],
    toy: hide('snow leopard', [spot('🪨', 'Rocks', 'rocks', true), spot('🌿', 'Grass', 'grass'), spot('🏜️', 'Sand', 'sand')], 'Grey spots look just like rocks and snow.', 'A mountain ghost! 👀'),
    inside: [{ title: 'Long tail', text: 'Its tail is almost as long as its body. It helps it balance on rocky ledges.', at: 'tail' }],
    quiz: quiz('What do people call snow leopards?', ['Ghosts of the mountains', 'Kings of the jungle', 'Tigers of the sea'], 0, 'They are very hard to see.'),
    grownUps: 'Ask “Where would you hide on a mountain?” Then look at how its spots match the rocks.',
    next: ['mountain-goat', 'golden-eagle', 'lynx'],
    sources: [ngk('mammals', 'snow-leopard', 'Snow leopard'), sdz('snow-leopard', 'Snow leopard')],
  },
  {
    slug: 'golden-eagle', keywords: ['eagle', 'bird of prey', 'fly', 'talons'], sayIt: 'GOHL·dun EE·gul',
    description: 'How does an eagle fly so high? Help it fly, look inside and meet the hunter of the mountain sky. A 3D encyclopedia page for kids.',
    lead: 'The golden eagle is a big bird of prey. It soars high over the mountains on wide wings, watching the ground for food.',
    didYouKnow: 'Golden feathers on the back of its head and neck give the golden eagle its name.',
    cards: [card('🪽', 'Huge wings', 'Wider than a grown-up’s arms spread out'), card('🦅', 'Sharp talons', 'Strong claws for catching food'), card('🏔️', 'Cliff nest', 'It builds its nest high on a cliff')],
    toy: move('golden eagle', 'fly', 'Fly!', '🦅', 'Soaring! Made it! 🚩', 'fly'),
    inside: [{ title: 'Sharp eyes', text: 'Its eyes see far more sharply than ours. It can spot a rabbit from high in the sky.', at: 'eyes' }],
    quiz: quiz('Where does a golden eagle build its nest?', ['On a cliff', 'Under water', 'In a burrow'], 0, 'Somewhere high up.'),
    grownUps: 'Ask “What could you see if you flew as high as an eagle?” Talk about why sharp eyes help it hunt.',
    next: ['mountain-goat', 'snow-leopard', 'owl'],
    sources: [sdz('golden-eagle', 'Golden eagle'), audubon('golden-eagle', 'Golden eagle')],
  },
  // ---------- Woodland ----------
  {
    slug: 'deer', keywords: ['fawn', 'antlers', 'woodland', 'forest'], sayIt: 'DEER',
    description: 'How does a fawn grow into a deer? Watch it grow, look inside and meet the deer of the woodland. A 3D encyclopedia page for kids.',
    lead: 'Deer live in woods and meadows. They nibble leaves, grass and acorns, and run away fast if they sense danger.',
    didYouKnow: 'A baby deer, called a fawn, can stand up and walk within an hour of being born.',
    cards: [card('🦌', 'Spotty babies', 'Fawns have white spots for hiding'), card('👂', 'Big ears', 'They turn to catch every sound'), card('🏃', 'Fast runner', 'It leaps away with big bounds')],
    toy: grow('deer', [['🦌', 'Fawn'], ['🦌', 'Deer']], 'All grown up! 🦌'),
    inside: [{ title: 'New antlers', text: 'Dad deer grow antlers, drop them, and grow new ones every year.', at: 'antlers' }],
    quiz: quiz('What is a baby deer called?', ['A cub', 'A fawn', 'A chick'], 1, 'It starts with the letter F.'),
    grownUps: 'Ask “Why do fawns have spots, but grown-up deer don’t?” Spots help babies hide while they lie still.',
    next: ['red-fox', 'hedgehog', 'owl'],
    sources: [ng('mammals', 'white-tailed-deer', 'White-tailed deer')],
  },
  {
    slug: 'red-fox', keywords: ['fox', 'woodland', 'bushy tail', 'cub'], sayIt: 'RED fox',
    description: 'What does a red fox eat? Feed one, look inside and meet the clever fox of the woodland. A 3D encyclopedia page for kids.',
    lead: 'Red foxes live in woods, fields and even towns. They are clever hunters, and they eat almost anything, from mice to berries.',
    didYouKnow: 'A fox jumps high in the air and pounces on mice hiding under snow or grass.',
    cards: [card('👂', 'Great hearing', 'It hears tiny squeaks underground'), card('🍓', 'Eats lots', 'Mice, bugs, berries and fruit'), card('🏠', 'Den home', 'Cubs are born in a den underground')],
    toy: feed('red fox', [right('🐭', 'Mice'), wrong('🌾', 'Hay'), wrong('🐚', 'Shells')], 'Foxes pounce on mice hiding in the grass.', 'Yum! Thank you! 🦊'),
    inside: [{ title: 'Bushy tail', text: 'Its big bushy tail is a warm blanket when it curls up to sleep.', at: 'tail' }],
    quiz: quiz('How does a fox catch a mouse under the snow?', ['It digs a tunnel', 'It jumps and pounces', 'It waits for spring'], 1, 'It leaps up high first.'),
    grownUps: 'Ask “Have you ever seen a fox near where you live?” Foxes have learned to live in towns and cities too.',
    next: ['deer', 'hedgehog', 'fennec-fox'],
    sources: [ngk('mammals', 'red-fox', 'Red fox'), nwf('Mammals/Red-Fox', 'Red fox')],
  },
  {
    slug: 'hedgehog', keywords: ['spines', 'prickly', 'woodland', 'hoglet'], sayIt: 'HEJ·hog',
    description: 'How does a hedgehog hide? Help it hide in the leaves, look inside and count its spines. A 3D encyclopedia page for kids.',
    lead: 'Hedgehogs are small, prickly animals that snuffle through hedges and gardens at night, looking for beetles, worms and slugs.',
    didYouKnow: 'Hedgehogs sleep through the cold winter. This long sleep is called hibernation.',
    cards: [card('🌙', 'Night snuffler', 'It comes out to eat after dark'), card('⚽', 'Prickly ball', 'It rolls up when it is scared'), card('🐛', 'Bug eater', 'Beetles, worms and slugs')],
    toy: hide('hedgehog', [spot('🍂', 'Leaves', 'leaves', true), spot('❄️', 'Snow', 'snow'), spot('🌊', 'Water', 'water')], 'Its brown spines look like dry leaves.', 'Snug in the leaves! 👀'),
    inside: [{ title: 'Lots of spines', text: 'About 5,000 spines cover its back. They are made of the same stuff as your hair and nails.', at: 'spikes' }],
    quiz: quiz('What does a hedgehog do when it is scared?', ['Rolls into a ball', 'Climbs a tree', 'Sings a song'], 0, 'Its spines point out all around.'),
    grownUps: 'Ask “How could we help hedgehogs in a garden?” (Leave a wild corner and a gap in the fence.)',
    next: ['deer', 'red-fox', 'owl'],
    sources: [ngk('mammals', 'hedgehog', 'Hedgehog'), sdz('hedgehog', 'Hedgehog')],
  },
  {
    slug: 'owl', keywords: ['bird', 'night', 'hoot', 'owlet'], sayIt: 'OWL',
    description: 'How does an owl grow up? Watch an egg grow into an owl, look inside and meet the silent flyer of the night. A 3D encyclopedia page for kids.',
    lead: 'Owls hunt at night. Big eyes help them see in the dark, and soft, fluffy feathers let them fly without making a sound.',
    didYouKnow: 'An owl can’t move its eyes, so it turns its whole head instead, almost all the way round!',
    cards: [card('🌙', 'Night hunter', 'It sleeps in the day'), card('🤫', 'Silent flight', 'Soft feathers make no swoosh'), card('👂', 'Sharp ears', 'It can hear a mouse in the dark')],
    toy: grow('owl', [['🥚', 'Egg'], ['🐣', 'Owlet'], ['🦉', 'Owl']], 'All grown up! Hoot! 🦉'),
    inside: [{ title: 'Turning head', text: 'An owl turns its head most of the way round to look behind it.', at: 'head' }],
    quiz: quiz('Why does an owl turn its head so much?', ['Its eyes can’t move', 'To dance', 'It is dizzy'], 0, 'Try looking sideways without moving your eyes!'),
    grownUps: 'Ask “Why is it useful to fly without a sound?” Then try walking as quietly as an owl flies.',
    next: ['deer', 'hedgehog', 'golden-eagle'],
    sources: [ngk('birds', 'great-horned-owl', 'Great horned owl'), sdz('owl', 'Owl')],
  },
  // ---------- Bamboo forest ----------
  {
    slug: 'giant-panda', keywords: ['panda', 'bamboo', 'bear', 'china'], sayIt: 'JY·unt PAN·duh',
    description: 'What do giant pandas eat? Feed one bamboo, look inside and find its special thumb. A 3D encyclopedia page for kids.',
    lead: 'Giant pandas are black-and-white bears from the misty bamboo forests of China. They spend most of the day munching bamboo.',
    didYouKnow: 'A panda can eat as much bamboo in a day as a child weighs.',
    cards: [card('🎋', 'Bamboo lover', 'Almost all it eats is bamboo'), card('🐻', 'A real bear', 'A bear with a black-and-white coat'), card('👶', 'Tiny babies', 'A newborn is smaller than a banana')],
    toy: feed('giant panda', [right('🎋', 'Bamboo'), wrong('🍖', 'Meat'), wrong('🐟', 'Fish')], 'Pandas munch bamboo almost all day long.', 'Crunch crunch! 🐼'),
    inside: [{ title: 'Special thumb', text: 'A bump on its wrist bone works like a thumb, so it can hold bamboo.', at: 'feet' }],
    quiz: quiz('What does a giant panda eat most?', ['Fish', 'Bamboo', 'Honey'], 1, 'It grows in the panda’s forest.'),
    grownUps: 'Ask “What would it be like to eat one food all day?” Bamboo isn’t very filling, so pandas eat a lot of it.',
    next: ['red-panda', 'koala', 'polar-bear'],
    sources: [ngk('mammals', 'giant-panda', 'Giant panda'), nzoo('giant-panda', 'Giant panda')],
  },
  {
    slug: 'red-panda', keywords: ['panda', 'bamboo', 'tree', 'stripy tail'], sayIt: 'RED PAN·duh',
    description: 'How does a red panda hide in the trees? Help it hide, look inside and meet the fluffy tree climber. A 3D encyclopedia page for kids.',
    lead: 'Red pandas are small, fluffy climbers from the mountain forests of Asia. They spend most of their time up in the trees.',
    didYouKnow: 'Red pandas were called pandas first. The giant panda got the name later!',
    cards: [card('🌳', 'Tree climber', 'It even sleeps up in the branches'), card('🎋', 'Bamboo too', 'Like the giant panda, it eats bamboo'), card('🦝', 'Cat-sized', 'About as big as a pet cat')],
    toy: hide('red panda', [spot('🍂', 'Red leaves', 'leaves', true), spot('❄️', 'Snow', 'snow'), spot('🏜️', 'Sand', 'sand')], 'Its red fur matches the red-brown moss in its trees.', 'Hidden in the trees! 👀'),
    inside: [{ title: 'Furry soles', text: 'Fur on the bottom of its feet keeps them warm and stops it slipping on branches.', at: 'feet' }],
    quiz: quiz('Where does a red panda spend most of its time?', ['In the trees', 'In rivers', 'Underground'], 0, 'It is a great climber.'),
    grownUps: 'Ask “How are the red panda and the giant panda the same, and how are they different?”',
    next: ['giant-panda', 'sloth', 'koala'],
    sources: [ngk('mammals', 'red-panda', 'Red panda'), nzoo('red-panda', 'Red panda')],
  },
  // ---------- Pond ----------
  {
    slug: 'duck', keywords: ['bird', 'pond', 'quack', 'duckling'], sayIt: 'DUK',
    description: 'How does a duckling grow into a duck? Watch it grow, look inside and find out why water rolls off its back. A 3D encyclopedia page for kids.',
    lead: 'Ducks live on ponds, lakes and rivers. They paddle with their feet and tip upside down to reach plants under the water.',
    didYouKnow: 'Ducklings can swim on the very first day after they hatch.',
    cards: [card('💧', 'Waterproof', 'Oily feathers keep it dry'), card('🐣', 'Follow mum', 'Ducklings swim in a line behind her'), card('🙃', 'Bottoms up', 'It tips over to feed under water')],
    toy: grow('duck', [['🥚', 'Egg'], ['🐥', 'Duckling'], ['🦆', 'Duck']], 'All grown up! Quack! 🦆'),
    inside: [{ title: 'Webbed feet', text: 'Skin between its toes makes its feet into paddles.', at: 'feet' }],
    quiz: quiz('Why does water roll off a duck’s back?', ['Its feathers are oily', 'It is made of plastic', 'It dries very fast'], 0, 'Oil and water don’t mix.'),
    grownUps: 'Ask “What would happen if you spread your fingers in the bath, then closed them?” That’s how webbed feet help.',
    next: ['frog', 'turtle', 'dragonfly'],
    sources: [ngk('birds', 'mallard-duck', 'Mallard duck'), audubon('mallard', 'Mallard')],
  },
  {
    slug: 'frog', keywords: ['pond', 'tadpole', 'jump', 'croak'], sayIt: 'FROG',
    description: 'How does a tadpole turn into a frog? Watch it grow, look inside and find out how it jumps. A 3D encyclopedia page for kids.',
    lead: 'Frogs start life as eggs in the water. They hatch into tadpoles, grow legs, and become frogs that can live on land and in water.',
    didYouKnow: 'Some frogs can jump more than twenty times the length of their body.',
    cards: [card('🥚', 'Frogspawn', 'Eggs in a jelly blob in the pond'), card('👅', 'Sticky tongue', 'It flicks out to catch flies'), card('🌧️', 'Rain lover', 'Frogs like to stay damp')],
    toy: grow('frog', [['🥚', 'Eggs'], ['💧', 'Tadpole'], ['🐸', 'Froglet'], ['🐸', 'Frog']], 'Ribbit! All grown up! 🐸'),
    inside: [{ title: 'Jumping legs', text: 'Long, strong back legs make it a super jumper.', at: 'legs' }],
    quiz: quiz('What does a frog egg hatch into?', ['A tadpole', 'A duckling', 'A froglet'], 0, 'It has a tail and swims.'),
    grownUps: 'Ask “What changes between a tadpole and a frog?” (Legs grow, the tail goes, and it starts breathing air.)',
    next: ['duck', 'turtle', 'butterfly'],
    sources: [ngk('amphibians', 'american-bullfrog', 'American bullfrog'), nwf('Amphibians', 'Amphibians')],
  },
  {
    slug: 'turtle', keywords: ['shell', 'pond', 'reptile', 'slow'], sayIt: 'TUR·tul',
    description: 'How does a turtle swim? Help it swim across the pond, look inside and find out about its shell. A 3D encyclopedia page for kids.',
    lead: 'Pond turtles swim in ponds and slow rivers. They climb onto logs to warm up in the sun, and pull into their shell to stay safe.',
    didYouKnow: 'Turtles have lived on Earth since the time of the dinosaurs.',
    cards: [card('🏠', 'Shell home', 'It can pull its head inside'), card('☀️', 'Sun bather', 'It warms up on logs'), card('🦖', 'Very old', 'Turtles lived with the dinosaurs')],
    toy: move('turtle', 'swim', 'Swim!', '🐢', 'Splash! Made it! 🚩', 'swim'),
    inside: [{ title: 'Living shell', text: 'Its shell is part of its skeleton. It grows bigger as the turtle grows.', at: 'shell' }],
    quiz: quiz('Can a turtle climb out of its shell?', ['Yes, like a coat', 'No, it is part of its body', 'Only at night'], 1, 'The shell is joined to its bones.'),
    grownUps: 'Ask “Why do turtles sit in the sun?” Reptiles need the sun’s warmth to get moving.',
    next: ['duck', 'frog', 'sea-turtle'],
    sources: [nzoo('spotted-turtle', 'Spotted turtle')],
  },
  {
    slug: 'dragonfly', keywords: ['insect', 'pond', 'wings', 'fly'], sayIt: 'DRAG·un·fly',
    description: 'How does a dragonfly fly? Help it zoom across the pond, look inside and find out about its huge eyes. A 3D encyclopedia page for kids.',
    lead: 'Dragonflies zip over ponds on four see-through wings. They catch flies and midges in the air as they go.',
    didYouKnow: 'Dragonflies lived long before the dinosaurs. Some early ones had wings as wide as a seagull’s.',
    cards: [card('🪽', 'Four wings', 'Each wing can move on its own'), card('🔄', 'Any direction', 'It can even fly backwards'), card('💧', 'Water babies', 'Young dragonflies grow up in ponds')],
    toy: move('dragonfly', 'fly', 'Fly!', '🪰', 'Zip! Made it! 🚩', 'fly'),
    inside: [{ title: 'Huge eyes', text: 'Its giant eyes are made of thousands of tiny eyes, and see almost all the way round.', at: 'eyes' }],
    quiz: quiz('How many wings does a dragonfly have?', ['Two', 'Four', 'Six'], 1, 'Two on each side.'),
    grownUps: 'Ask “Why would eyes that see all around help catch flies?” Look for dragonflies near a pond in summer.',
    next: ['duck', 'frog', 'butterfly'],
    sources: [ng('invertebrates', 'dragonfly', 'Dragonfly'), wiki('Dragonfly', 'Dragonfly')],
  },
  // ---------- Rainforest ----------
  {
    slug: 'monkey', keywords: ['rainforest', 'swing', 'tail', 'trees'], sayIt: 'MUNG·kee',
    description: 'How do monkeys swing through trees? Help one swing, look inside and meet the acrobat of the rainforest. A 3D encyclopedia page for kids.',
    lead: 'Monkeys live in the treetops of the rainforest. They swing, climb and leap from branch to branch, looking for fruit and leaves.',
    didYouKnow: 'Spider monkeys use their tails like an extra arm to hold on to branches.',
    cards: [card('🌳', 'Tree life', 'Rarely comes down to the ground'), card('🍌', 'Fruit fan', 'Fruit, nuts, leaves and bugs'), card('🗣️', 'Chatty', 'Monkeys call to each other all day')],
    toy: move('monkey', 'swing', 'Swing!', '🐒', 'Wheee! Made it! 🚩', 'swing'),
    inside: [{ title: 'Holding tail', text: 'Some monkeys can grab branches with their tails.', at: 'tail' }],
    quiz: quiz('What can a spider monkey hold on with?', ['Its ears', 'Its tail', 'Its nose'], 1, 'It is long and curly.'),
    grownUps: 'Ask “What would you grab if you had a tail that could hold things?”',
    next: ['toucan', 'sloth', 'jaguar'],
    sources: [ngk('mammals', 'spider-monkey', 'Spider monkey'), sdz('monkey', 'Monkey')],
  },
  {
    slug: 'toucan', keywords: ['bird', 'rainforest', 'beak', 'fruit'], sayIt: 'TOO·kan',
    description: 'What do toucans eat? Feed one, look inside and find out about its giant beak. A 3D encyclopedia page for kids.',
    lead: 'Toucans are colourful birds of the rainforest. Their huge beak is light and hollow, and perfect for picking fruit.',
    didYouKnow: 'A toucan tosses fruit in the air with its beak, then catches it and gulps it down.',
    cards: [card('🌈', 'Bright beak', 'Orange, yellow, green or red'), card('🍇', 'Fruit eater', 'Berries and fruit from the trees'), card('🕳️', 'Tree-hole nest', 'It nests in holes in tree trunks')],
    toy: feed('toucan', [right('🍇', 'Fruit'), wrong('🐟', 'Fish'), wrong('🌾', 'Hay')], 'Toucans pick fruit with their long beaks.', 'Tasty! Thank you! 🐦'),
    inside: [{ title: 'Long beak', text: 'Its long beak reaches fruit at the ends of thin branches.', at: 'beak' }],
    quiz: quiz('What is a toucan’s beak like inside?', ['Heavy like a stone', 'Light, like a sponge', 'Full of water'], 1, 'It is huge but not heavy.'),
    grownUps: 'Ask “How would you reach fruit at the end of a thin branch?” Then look at the toucan’s long beak.',
    next: ['monkey', 'sloth', 'kingfisher'],
    sources: [sdz('toucan', 'Toucan'), wiki('Toucan', 'Toucan')],
  },
  {
    slug: 'sloth', keywords: ['slow', 'rainforest', 'hang', 'trees'], sayIt: 'SLOHTH',
    description: 'How does a sloth hide in the trees? Help it hide, look inside and meet the slowest animal of the rainforest. A 3D encyclopedia page for kids.',
    lead: 'Sloths hang upside down in the rainforest trees. They move so slowly that tiny green plants grow in their fur!',
    didYouKnow: 'Sloths come down from their tree only about once a week, to go to the toilet.',
    cards: [card('🐢', 'Very slow', 'Slower than a walking person by far'), card('🙃', 'Upside down', 'It eats, sleeps and even has babies hanging'), card('🏊', 'Good swimmer', 'It swims much faster than it walks')],
    toy: hide('sloth', [spot('🌳', 'Green trees', 'forest', true), spot('❄️', 'Snow', 'snow'), spot('🏜️', 'Sand', 'sand')], 'Tiny green plants grow on its fur.', 'Hanging out, hidden! 👀'),
    inside: [{ title: 'Hook claws', text: 'Long, curved claws hook over branches, so it can hang without trying.', at: 'feet' }],
    quiz: quiz('What grows in a sloth’s fur?', ['Flowers', 'Tiny green plants', 'Mushrooms'], 1, 'They make it look green.'),
    grownUps: 'Ask “Why might being slow help a sloth hide?” Predators spot movement.',
    next: ['monkey', 'toucan', 'koala'],
    sources: [ngk('mammals', 'sloth', 'Sloth'), nzoo('two-toed-sloth', 'Two-toed sloth')],
  },
  {
    slug: 'jaguar', keywords: ['big cat', 'rainforest', 'spots', 'night'], sayIt: 'JAG·war',
    description: 'Can jaguars swim? Help one swim across the river, look inside and meet the big cat of the rainforest. A 3D encyclopedia page for kids.',
    lead: 'Jaguars are big cats of the rainforest. Unlike most cats, they love water, and they swim across rivers to hunt.',
    didYouKnow: 'The spots on a jaguar have little dots inside them, like rosettes.',
    cards: [card('🏊', 'Swimmer', 'It loves the water'), card('🌙', 'Night prowler', 'It often hunts at night'), card('🌹', 'Rose spots', 'Its spots are shaped like roses')],
    toy: move('jaguar', 'swim', 'Swim!', '🐆', 'Splash! Made it! 🚩', 'swim'),
    inside: [{ title: 'Powerful bite', text: 'For its size, it has the strongest bite of all the big cats.', at: 'head' }],
    quiz: quiz('What do jaguars love that most cats don’t?', ['Water', 'Snow', 'Bananas'], 0, 'They cross rivers to hunt.'),
    grownUps: 'Ask “How are a jaguar and a pet cat alike?” Then talk about what makes the jaguar different.',
    next: ['monkey', 'sloth', 'lion'],
    sources: [ngk('mammals', 'jaguar', 'Jaguar'), sdz('jaguar', 'Jaguar')],
  },
  {
    slug: 'butterfly', keywords: ['insect', 'caterpillar', 'wings', 'flowers'], sayIt: 'BUT·ur·fly',
    description: 'How does a caterpillar become a butterfly? Watch it grow, look inside and find out about its wings. A 3D encyclopedia page for kids.',
    lead: 'A butterfly starts life as a tiny egg. It hatches into a caterpillar, makes a chrysalis, and comes out with bright wings.',
    didYouKnow: 'Butterflies taste with their feet! They stand on a leaf to check if it is good for their eggs.',
    cards: [card('🐛', 'Hungry baby', 'A caterpillar eats and eats'), card('🌸', 'Flower drinker', 'It sips sweet nectar'), card('🦶', 'Tasty feet', 'It tastes with its feet')],
    toy: grow('butterfly', [['🥚', 'Egg'], ['🐛', 'Caterpillar'], ['🫛', 'Chrysalis'], ['🦋', 'Butterfly']], 'Fly away, butterfly! 🦋'),
    inside: [{ title: 'Scaly wings', text: 'Its wings are covered in tiny scales, like coloured dust.', at: 'wings' }],
    quiz: quiz('What does a caterpillar turn into first?', ['A chrysalis', 'A butterfly', 'An egg'], 0, 'It rests inside it while it changes.'),
    grownUps: 'Ask “Which stage do you think lasts longest?” Draw the four stages in a circle together.',
    next: ['dragonfly', 'frog', 'toucan'],
    sources: [ngk('invertebrates', 'monarch-butterfly', 'Monarch butterfly'), ng('invertebrates', 'monarch-butterfly', 'Monarch butterfly')],
  },
  // ---------- Savanna ----------
  {
    slug: 'lion', keywords: ['big cat', 'savanna', 'mane', 'pride'], sayIt: 'LY·un',
    description: 'What do lions eat? Feed one, look inside and meet the big cat of the savanna. A 3D encyclopedia page for kids.',
    lead: 'Lions live on the grassy savanna in family groups called prides. The mums do most of the hunting, and the cubs play together.',
    didYouKnow: 'A lion’s roar can be heard about eight kilometres away.',
    cards: [card('👨‍👩‍👧', 'Family pride', 'Mums, cubs and a few dads'), card('😴', 'Sleepy cats', 'They nap most of the day'), card('📣', 'Loud roar', 'Heard far across the savanna')],
    toy: feed('lion', [right('🍖', 'Meat'), wrong('🌿', 'Grass'), wrong('🍌', 'Fruit')], 'Lions hunt other animals.', 'Yum! 🦁'),
    inside: [{ title: 'Big mane', text: 'A dad lion’s shaggy mane makes him look big and strong.', at: 'mane' }],
    quiz: quiz('What is a lion family called?', ['A pack', 'A pride', 'A school'], 1, 'It starts with the letter P.'),
    grownUps: 'Ask “Why do lions sleep so much?” (Hunting takes lots of energy, and the savanna is hot.)',
    next: ['giraffe', 'zebra', 'elephant'],
    sources: [ngk('mammals', 'lion', 'Lion'), sdz('lion', 'Lion')],
  },
  {
    slug: 'giraffe', keywords: ['savanna', 'tall', 'long neck', 'spots'], sayIt: 'juh·RAF',
    description: 'What do giraffes eat? Feed one, look inside its long neck and meet the tallest animal in the world. A 3D encyclopedia page for kids.',
    lead: 'Giraffes are the tallest animals in the world. Their long necks reach the leaves at the tops of trees that other animals can’t.',
    didYouKnow: 'A newborn giraffe is already taller than most grown-up people.',
    cards: [card('📏', 'Super tall', 'Taller than a double-decker bus'), card('👅', 'Long tongue', 'As long as your arm'), card('🦒', 'Own pattern', 'No two giraffes have the same spots')],
    toy: feed('giraffe', [right('🌿', 'Tree leaves'), wrong('🍖', 'Meat'), wrong('🐟', 'Fish')], 'Giraffes reach up high for leaves.', 'Munch! Delicious! 🦒'),
    inside: [{ title: 'Neck bones', text: 'Its long neck has just 7 bones, the same as yours! Each one is very long.', at: 'neck' }],
    quiz: quiz('How many bones are in a giraffe’s neck?', ['7', '70', '700'], 0, 'The same number as in your neck.'),
    grownUps: 'Ask “What can a giraffe reach that you can’t?” Then measure how tall a giraffe is against your house.',
    next: ['lion', 'elephant', 'zebra'],
    sources: [ngk('mammals', 'giraffe', 'Giraffe'), sdz('giraffe', 'Giraffe')],
  },
  {
    slug: 'elephant', keywords: ['savanna', 'trunk', 'tusks', 'calf'], sayIt: 'EL·uh·funt',
    description: 'How does an elephant calf grow up? Watch it grow, look inside its trunk and meet the biggest land animal. A 3D encyclopedia page for kids.',
    lead: 'African elephants are the biggest animals on land. They live in close families led by the oldest mum, called the matriarch.',
    didYouKnow: 'A baby elephant sometimes sucks its trunk, like a child sucks a thumb.',
    cards: [card('⚖️', 'Heaviest', 'The biggest animal on land'), card('👂', 'Fan ears', 'Flapping ears keep it cool'), card('👵', 'Wise leader', 'The oldest mum leads the family')],
    toy: grow('elephant', [['🐘', 'Calf'], ['🐘', 'Elephant']], 'All grown up! 🐘'),
    inside: [{ title: 'Trunk', text: 'Its trunk is its nose and top lip together, with lots of muscles and no bones.', at: 'trunk' }],
    quiz: quiz('What is an elephant’s trunk?', ['Its nose and lip', 'Its tail', 'A very long tooth'], 0, 'It breathes and smells with it.'),
    grownUps: 'Ask “What can an elephant do with its trunk?” (Smell, drink, grab, hug, spray.) Try it with your arm!',
    next: ['giraffe', 'lion', 'zebra'],
    sources: [ngk('mammals', 'african-elephant', 'African elephant'), sdz('elephant', 'Elephant')],
  },
  {
    slug: 'zebra', keywords: ['savanna', 'stripes', 'herd', 'horse'], sayIt: 'ZEB·ruh',
    description: 'How fast can a zebra run? Help one run across the savanna, look inside and find out about its stripes. A 3D encyclopedia page for kids.',
    lead: 'Zebras are striped cousins of horses. They live in herds on the savanna and graze on grass all day.',
    didYouKnow: 'Every zebra has its own stripe pattern, like a fingerprint.',
    cards: [card('🦓', 'Own stripes', 'No two zebras are the same'), card('🌾', 'Grass eater', 'It grazes most of the day'), card('🐴', 'Horse cousin', 'A wild relative of horses')],
    toy: move('zebra', 'run', 'Run!', '🦓', 'Gallop! Made it! 🚩', 'run'),
    inside: [{ title: 'Under the stripes', text: 'Under its fur, a zebra’s skin is dark all over.', at: 'back' }],
    quiz: quiz('What is special about every zebra’s stripes?', ['They glow at night', 'Each pattern is different', 'They wash off'], 1, 'Like your fingerprints.'),
    grownUps: 'Ask “How might stripes help a whole herd?” Scientists think they may confuse biting flies and hunters.',
    next: ['lion', 'giraffe', 'meerkat'],
    sources: [ngk('mammals', 'zebra', 'Zebra'), sdz('zebra', 'Zebra')],
  },
  {
    slug: 'meerkat', keywords: ['savanna', 'burrow', 'lookout', 'mob'], sayIt: 'MEER·kat',
    description: 'How does a meerkat hide? Help it hide in the sand, look inside and meet the lookout of the desert plains. A 3D encyclopedia page for kids.',
    lead: 'Meerkats live in big family groups in dry, sandy places in Africa. They dig burrows and take turns keeping watch.',
    didYouKnow: 'When danger comes, the lookout meerkat gives a loud call and everyone dives into the burrow.',
    cards: [card('👀', 'Lookout', 'One stands guard while others eat'), card('🕳️', 'Diggers', 'They dig tunnels to live in'), card('🦂', 'Bug hunters', 'Beetles, spiders and even scorpions')],
    toy: hide('meerkat', [spot('🏜️', 'Sand', 'sand', true), spot('❄️', 'Snow', 'snow'), spot('🌳', 'Green trees', 'forest')], 'Its fur is the colour of sand.', 'Hidden in the sand! 👀'),
    inside: [{ title: 'Built-in sunglasses', text: 'Dark patches around its eyes cut the glare of the bright sun.', at: 'eyes' }],
    quiz: quiz('What does a meerkat lookout do?', ['Keeps watch for danger', 'Cooks dinner', 'Sleeps all day'], 0, 'It stands up tall on its back legs.'),
    grownUps: 'Ask “Why is it good to take turns keeping watch?” Talk about how meerkats help each other.',
    next: ['lion', 'zebra', 'fennec-fox'],
    sources: [ngk('mammals', 'meerkat', 'Meerkat'), sdz('meerkat', 'Meerkat')],
  },
  // ---------- Mangrove ----------
  {
    slug: 'crocodile', keywords: ['reptile', 'river', 'teeth', 'swamp'], sayIt: 'KROK·uh·dile',
    description: 'How does a crocodile hide? Help it hide in the water, look inside and meet the river’s ancient hunter. A 3D encyclopedia page for kids.',
    lead: 'Crocodiles are big reptiles that live in rivers, swamps and mangroves. They lie still in the water, waiting for food to come close.',
    didYouKnow: 'Crocodile mums carry their tiny babies gently in their mouths.',
    cards: [card('🦖', 'Very ancient', 'Around since the dinosaurs'), card('🦷', 'New teeth', 'Lost teeth grow back'), card('☀️', 'Sunbather', 'It warms up on the riverbank')],
    toy: hide('crocodile', [spot('🌊', 'Water', 'water', true), spot('❄️', 'Snow', 'snow'), spot('🍂', 'Leaves', 'leaves')], 'It lies low in the water with only its eyes showing.', 'Just eyes above the water! 👀'),
    inside: [{ title: 'Eyes on top', text: 'Its eyes and nose are on top of its head, so it can see and breathe while hiding under water.', at: 'eyes' }],
    quiz: quiz('How does a crocodile mum carry her babies?', ['In a basket', 'Gently in her mouth', 'On her tail'], 1, 'She is very careful with her big jaws.'),
    grownUps: 'Ask “Why is it useful to have eyes on top of your head?” Try peeking over the edge of the bath!',
    next: ['mudskipper', 'kingfisher', 'lizard'],
    sources: [ngk('reptiles', 'nile-crocodile', 'Nile crocodile'), ng('reptiles', 'saltwater-crocodile', 'Saltwater crocodile')],
  },
  {
    slug: 'mudskipper', keywords: ['fish', 'mud', 'mangrove', 'walking fish'], sayIt: 'MUD·skip·ur',
    description: 'Can a fish walk? Help a mudskipper skip across the mud, look inside and find out how. A 3D encyclopedia page for kids.',
    lead: 'Mudskippers are fish that spend lots of time out of the water. They skip and crawl across muddy mangrove shores on their fins.',
    didYouKnow: 'A mudskipper carries a gulp of water in its gill space, so it can breathe on land.',
    cards: [card('🐟', 'Land fish', 'It lives on the mud at low tide'), card('👀', 'Pop-up eyes', 'Its eyes poke up like a frog’s'), card('🤸', 'Skipper', 'It flips its tail to jump')],
    toy: move('mudskipper', 'skip', 'Skip!', '🐟', 'Skip, skip, made it! 🚩', 'skip'),
    inside: [{ title: 'Walking fins', text: 'It uses its strong front fins like little arms to skip across the mud.', at: 'fins' }],
    quiz: quiz('How does a mudskipper move on land?', ['It flies', 'It skips on its fins', 'It rolls'], 1, 'Its fins work like arms.'),
    grownUps: 'Ask “How is a mudskipper like a frog, and how is it different?” It is still a fish, with gills.',
    next: ['crocodile', 'kingfisher', 'frog'],
    sources: [wiki('Mudskipper', 'Mudskipper')],
  },
  {
    slug: 'kingfisher', keywords: ['bird', 'fish', 'dive', 'river'], sayIt: 'KING·fish·ur',
    description: 'What do kingfishers eat? Feed one, look inside and find out how it dives for fish. A 3D encyclopedia page for kids.',
    lead: 'Kingfishers are bright little birds that live by rivers and mangroves. They watch the water from a branch, then dive in to catch fish.',
    didYouKnow: 'A kingfisher bashes its fish on a branch before swallowing it head-first.',
    cards: [card('🎯', 'Diver', 'It plunges head-first into water'), card('💙', 'Bright colours', 'Flashing blue and orange'), card('🕳️', 'Tunnel nest', 'It digs a nest in a muddy bank')],
    toy: feed('kingfisher', [right('🐟', 'Fish'), wrong('🌰', 'Nuts'), wrong('🌾', 'Hay')], 'Kingfishers dive into the water for little fish.', 'Splash! Got it! 🐦'),
    inside: [{ title: 'Dagger beak', text: 'Its long, pointed beak slices into the water with hardly a splash.', at: 'beak' }],
    quiz: quiz('How does a kingfisher catch its food?', ['It dives into the water', 'It digs in the ground', 'It chases it on foot'], 0, 'It goes head-first.'),
    grownUps: 'Ask “Why might a pointed beak be good for diving?” Fast trains have pointed noses for the same reason.',
    next: ['crocodile', 'mudskipper', 'toucan'],
    sources: [sdz('kingfisher', 'Kingfisher'), audubon('belted-kingfisher', 'Belted kingfisher')],
  },
  // ---------- Desert ----------
  {
    slug: 'camel', keywords: ['desert', 'hump', 'sand', 'dromedary'], sayIt: 'KAM·ul',
    description: 'How does a camel cross the desert? Help one walk, look inside its hump and find out. A 3D encyclopedia page for kids.',
    lead: 'Camels are made for the hot, dry desert. They can walk for days across the sand, and go a long time without a drink.',
    didYouKnow: 'A thirsty camel can drink a bathtub full of water in just a few minutes.',
    cards: [card('👀', 'Long eyelashes', 'Two rows keep sand out'), card('👃', 'Closing nose', 'It shuts its nose in sandstorms'), card('🦶', 'Wide feet', 'Big pads don’t sink in sand')],
    toy: move('camel', 'walk', 'Walk!', '🐪', 'Plod, plod, made it! 🚩', 'walk'),
    inside: [{ title: 'Fat hump', text: 'Its hump stores fat, not water. It is food for long trips.', at: 'hump' }],
    quiz: quiz('What is inside a camel’s hump?', ['Water', 'Fat', 'Sand'], 1, 'It is a food store.'),
    grownUps: 'Ask “What would you pack for a long trip across the desert?” Then talk about what the camel carries in its body.',
    next: ['fennec-fox', 'lizard', 'kangaroo'],
    sources: [sdz('camel', 'Camel'), ng('mammals', 'arabian-camel', 'Arabian camel')],
  },
  {
    slug: 'fennec-fox', keywords: ['fox', 'desert', 'big ears', 'night'], sayIt: 'FEN·ik fox',
    description: 'What do fennec foxes eat? Feed one, look inside and find out why its ears are so big. A 3D encyclopedia page for kids.',
    lead: 'The fennec fox is the smallest fox in the world. It lives in the Sahara desert and comes out at night, when the sand is cool.',
    didYouKnow: 'A fennec fox’s ears can be as long as half its body.',
    cards: [card('👂', 'Giant ears', 'They let heat out and catch sounds'), card('🌙', 'Night time', 'It sleeps in a burrow by day'), card('🐾', 'Tiny fox', 'Smaller than a pet cat')],
    toy: feed('fennec fox', [right('🦗', 'Bugs'), wrong('🐟', 'Fish'), wrong('🎋', 'Bamboo')], 'Fennec foxes dig for bugs in the sand.', 'Crunchy! Thank you! 🦊'),
    inside: [{ title: 'Furry feet', text: 'Fur on the soles of its feet keeps it from burning its paws on hot sand.', at: 'feet' }],
    quiz: quiz('Why does a fennec fox have such big ears?', ['To stay cool and hear well', 'To fly', 'To carry food'], 0, 'Think about the hot desert.'),
    grownUps: 'Ask “Why come out at night in the desert?” The sand is much cooler after dark.',
    next: ['camel', 'lizard', 'arctic-fox'],
    sources: [ngk('mammals', 'fennec-fox', 'Fennec fox'), sdz('fennec-fox', 'Fennec fox')],
  },
  {
    slug: 'lizard', keywords: ['reptile', 'desert', 'sun', 'scales'], sayIt: 'LIZ·urd',
    description: 'How does a lizard hide in the desert? Help it hide, look inside and find out about its amazing tail. A 3D encyclopedia page for kids.',
    lead: 'Lizards are scaly reptiles. Desert lizards lie in the sun to warm up, then dart into the shade or under the sand to cool down.',
    didYouKnow: 'Some lizards can run across the top of water on their back legs!',
    cards: [card('☀️', 'Sun lovers', 'They warm up in the sunshine'), card('🦎', 'Scaly skin', 'Dry scales keep water in'), card('🏃', 'Quick darters', 'They dash away in a flash')],
    toy: hide('lizard', [spot('🏜️', 'Sand', 'sand', true), spot('❄️', 'Snow', 'snow'), spot('🌊', 'Water', 'water')], 'It is the colour of the sand.', 'Sandy and sneaky! 👀'),
    inside: [{ title: 'Spare tail', text: 'Many lizards can drop their tail to escape, then grow a new one.', at: 'tail' }],
    quiz: quiz('Why does a lizard lie in the sun?', ['To get a tan', 'To warm up', 'To sleep'], 1, 'Reptiles need outside heat.'),
    grownUps: 'Ask “How do you warm up when you are cold?” A lizard uses the sun instead of making its own heat.',
    next: ['camel', 'fennec-fox', 'crocodile'],
    sources: [sdz('lizard', 'Lizard'), ng('reptiles', 'lizards', 'Lizards')],
  },
  // ---------- Outback ----------
  {
    slug: 'kangaroo', keywords: ['hop', 'outback', 'pouch', 'joey'], sayIt: 'kang·guh·ROO',
    description: 'How far can a kangaroo hop? Help one hop, look inside and meet the bouncy animal of Australia. A 3D encyclopedia page for kids.',
    lead: 'Kangaroos live in Australia. They hop on their big back feet, and a baby kangaroo, called a joey, grows up in its mum’s pouch.',
    didYouKnow: 'A red kangaroo can cover about eight metres in one hop.',
    cards: [card('🦘', 'Super hopper', 'It can hop very fast'), card('👶', 'Joey', 'The baby lives in a pouch'), card('🌾', 'Grass eater', 'It grazes in the cool of evening')],
    toy: move('kangaroo', 'hop', 'Hop!', '🦘', 'Boing! Made it! 🚩', 'hop'),
    inside: [{ title: 'Strong tail', text: 'Its thick tail helps it balance, and it can lean on it like a stool.', at: 'tail' }],
    quiz: quiz('What is a baby kangaroo called?', ['A cub', 'A joey', 'A kid'], 1, 'It rhymes with “Zoey”.'),
    grownUps: 'Ask “How far can you jump?” Measure it, then compare with a kangaroo’s eight-metre hop.',
    next: ['koala', 'emu', 'camel'],
    sources: [ngk('mammals', 'kangaroo', 'Kangaroo'), amuseum('mammals/red-kangaroo', 'Red kangaroo')],
  },
  {
    slug: 'koala', keywords: ['outback', 'gum tree', 'eucalyptus', 'sleepy'], sayIt: 'koh·AH·luh',
    description: 'What do koalas eat? Feed one gum leaves, look inside and meet the sleepy tree-dweller of Australia. A 3D encyclopedia page for kids.',
    lead: 'Koalas live in the gum trees of Australia. They eat gum leaves and sleep most of the day, wedged in a comfy fork of a branch.',
    didYouKnow: 'Koalas are not bears. Like kangaroos, they carry their babies in a pouch.',
    cards: [card('😴', 'Big sleeper', 'Up to twenty hours a day'), card('🌿', 'Leaf eater', 'Gum leaves, and little else'), card('👶', 'Pouch baby', 'A baby koala is called a joey too')],
    toy: feed('koala', [right('🌿', 'Gum leaves'), wrong('🍖', 'Meat'), wrong('🐟', 'Fish')], 'Koalas eat the leaves of gum trees.', 'Munch… yawn! 🐨'),
    inside: [{ title: 'Sniffy nose', text: 'Its big nose sniffs out the best gum leaves to eat.', at: 'nose' }],
    quiz: quiz('Is a koala a bear?', ['Yes', 'No, it has a pouch like a kangaroo', 'Only when it sleeps'], 1, 'Its baby grows in a pouch.'),
    grownUps: 'Ask “Why might a koala sleep so much?” Gum leaves give it very little energy.',
    next: ['kangaroo', 'emu', 'giant-panda'],
    sources: [ngk('mammals', 'koala', 'Koala'), amuseum('mammals/koala', 'Koala')],
  },
  {
    slug: 'emu', keywords: ['bird', 'outback', 'run', 'chick'], sayIt: 'EE·myoo',
    description: 'How does an emu chick grow up? Watch it grow, look inside and meet the fast-running bird of Australia. A 3D encyclopedia page for kids.',
    lead: 'Emus are huge birds from Australia. They can’t fly, but their long, strong legs make them very fast runners.',
    didYouKnow: 'Emu dads sit on the eggs for about eight weeks and look after the stripy chicks.',
    cards: [card('🏃', 'Fast runner', 'As fast as a car in town'), card('🥚', 'Green eggs', 'Big, dark green eggs'), card('👨', 'Dad’s job', 'Dad hatches and raises the chicks')],
    toy: grow('emu', [['🥚', 'Egg'], ['🐣', 'Chick'], ['🐦', 'Emu']], 'All grown up! 🐦'),
    inside: [{ title: 'Long legs', text: 'Strong legs let it run fast and take big strides.', at: 'legs' }],
    quiz: quiz('Who sits on emu eggs?', ['The mum', 'The dad', 'Nobody'], 1, 'It is his job in the emu family.'),
    grownUps: 'Ask “Which other birds can’t fly?” (Penguins, ostriches, kiwis.) What do they do instead?',
    next: ['kangaroo', 'koala', 'emperor-penguin'],
    sources: [sdz('emu', 'Emu'), amuseum('birds/emu', 'Emu')],
  },
  // ---------- Antarctica ----------
  {
    slug: 'emperor-penguin', keywords: ['penguin', 'bird', 'antarctica', 'ice'], sayIt: 'EM·pur·ur PENG·gwin',
    description: 'How does a penguin chick grow up? Watch it grow, look inside and meet the biggest penguin of all. A 3D encyclopedia page for kids.',
    lead: 'Emperor penguins are the biggest penguins. They live on the ice of Antarctica, the coldest place on Earth, and swim to catch fish.',
    didYouKnow: 'Penguin dads keep the egg warm on their feet, under a flap of belly skin, all through the dark winter.',
    cards: [card('🥶', 'Huddle', 'They crowd together to keep warm'), card('🏊', 'Deep diver', 'It dives deep to catch fish'), card('🐧', 'Tallest penguin', 'As tall as a young child')],
    toy: grow('emperor penguin', [['🥚', 'Egg'], ['🐣', 'Chick'], ['🐧', 'Penguin']], 'All grown up! 🐧'),
    inside: [{ title: 'Warm coat', text: 'Thick fat and tightly packed feathers keep it warm in the freezing cold.', at: 'belly' }],
    quiz: quiz('Where does a penguin dad keep the egg?', ['In a nest', 'On his feet', 'In the sea'], 1, 'Under a warm flap of skin.'),
    grownUps: 'Ask “Why do penguins huddle?” Try standing close together with family to feel the warmth.',
    next: ['seal', 'snow-petrel', 'emu'],
    sources: [ngk('birds', 'emperor-penguin', 'Emperor penguin'), aad('penguins/emperor-penguin', 'Emperor penguin')],
  },
  {
    slug: 'seal', keywords: ['antarctica', 'ice', 'swim', 'whiskers'], sayIt: 'SEEL',
    description: 'What do seals eat? Feed one, look inside and meet the speedy swimmer of the icy sea. A 3D encyclopedia page for kids.',
    lead: 'Seals live in the icy seas around Antarctica. They look clumsy on land, but under water they are fast, graceful swimmers.',
    didYouKnow: 'Weddell seals can stay under water for more than an hour, and keep breathing holes open in the ice with their teeth.',
    cards: [card('🏊', 'Speedy swimmer', 'Graceful under water'), card('🧊', 'Ice breather', 'It comes up at holes in the ice'), card('🧥', 'Blubber', 'A thick fat layer keeps it warm')],
    toy: feed('seal', [right('🐟', 'Fish'), wrong('🌿', 'Grass'), wrong('🍌', 'Bananas')], 'Seals catch fish under the ice.', 'Fishy! Yum! 🦭'),
    inside: [{ title: 'Feeling whiskers', text: 'Its whiskers feel the water move, so it can find fish even in the dark.', at: 'nose' }],
    quiz: quiz('What keeps a seal warm in icy water?', ['A woolly jumper', 'A thick layer of fat', 'Hot water'], 1, 'It is called blubber.'),
    grownUps: 'Ask “How do you keep warm when it’s cold outside?” A seal’s blubber works like a thick coat.',
    next: ['emperor-penguin', 'snow-petrel', 'walrus'],
    sources: [ng('mammals', 'weddell-seal', 'Weddell seal'), aad('seals/weddell-seals', 'Weddell seal')],
  },
  {
    slug: 'snow-petrel', keywords: ['bird', 'antarctica', 'white', 'snow'], sayIt: 'SNOH PET·rul',
    description: 'How does a snow petrel hide? Help it hide on the snow, look inside and meet the white bird of Antarctica. A 3D encyclopedia page for kids.',
    lead: 'Snow petrels are pure white seabirds that nest on icy cliffs in Antarctica. They fly out over the sea to catch krill and fish.',
    didYouKnow: 'Snow petrels nest further south than almost any other bird.',
    cards: [card('🤍', 'Pure white', 'Only its beak and eyes are dark'), card('🏔️', 'Cliff nest', 'It nests in rocky cracks'), card('🦐', 'Krill catcher', 'It snatches food from the sea')],
    toy: hide('snow petrel', [spot('❄️', 'Snow', 'snow', true), spot('🌳', 'Green trees', 'forest'), spot('🏜️', 'Sand', 'sand')], 'Its feathers are pure white.', 'White on white! 👀'),
    inside: [{ title: 'Tube nose', text: 'Little tubes on top of its beak help it smell food far out at sea.', at: 'beak' }],
    quiz: quiz('What colour is a snow petrel?', ['Bright red', 'Pure white', 'Green'], 1, 'Like the snow it lives on.'),
    grownUps: 'Ask “Where else would a white animal be easy to miss?” Compare it with the arctic fox at the other end of the Earth.',
    next: ['emperor-penguin', 'seal', 'arctic-fox'],
    sources: [wiki('Snow_petrel', 'Snow petrel')],
  },
  // ---------- Cold sea ----------
  {
    slug: 'blue-whale', keywords: ['whale', 'ocean', 'biggest', 'krill'], sayIt: 'BLOO WAYL',
    description: 'What does the biggest animal eat? Feed a blue whale, look inside and find out. A 3D encyclopedia page for kids.',
    lead: 'The blue whale is the biggest animal that has ever lived, bigger than any dinosaur. Yet it eats some of the tiniest animals in the sea.',
    didYouKnow: 'A blue whale’s heart is about the size of a small car.',
    cards: [card('📏', 'Enormous', 'As long as two buses'), card('🦐', 'Tiny food', 'Millions of krill a day'), card('🎶', 'Deep songs', 'Its calls travel far under water')],
    toy: feed('blue whale', [right('🦐', 'Krill'), wrong('🐚', 'Shells'), wrong('🌿', 'Seaweed')], 'The biggest animal eats tiny shrimp called krill.', 'Gulp! Millions of krill! 🐋'),
    inside: [{ title: 'Blowholes', text: 'It breathes air through two blowholes on top of its head.', at: 'head' }],
    quiz: quiz('What does a blue whale eat?', ['Tiny krill', 'Big sharks', 'Seaweed'], 0, 'They are tiny shrimp-like animals.'),
    grownUps: 'Ask “How can the biggest animal live on the tiniest food?” It filters huge mouthfuls of water.',
    next: ['narwhal', 'walrus', 'shark'],
    sources: [ngk('mammals', 'blue-whale', 'Blue whale'), noaa('blue-whale', 'Blue whale')],
  },
  {
    slug: 'narwhal', keywords: ['whale', 'tusk', 'arctic', 'unicorn'], sayIt: 'NAR·wul',
    description: 'What is a narwhal’s tusk? Help one swim, look inside and meet the unicorn of the sea. A 3D encyclopedia page for kids.',
    lead: 'Narwhals are whales of the icy Arctic sea. Many have one long, spiral tusk, so they are called the unicorns of the sea.',
    didYouKnow: 'A narwhal’s tusk is really a tooth that grows out through its lip.',
    cards: [card('🦄', 'Sea unicorn', 'One long spiral tusk'), card('🧊', 'Under the ice', 'It lives in the frozen north'), card('🐳', 'Pod life', 'Narwhals swim in groups')],
    toy: move('narwhal', 'swim', 'Swim!', '🐳', 'Swoosh! Made it! 🚩', 'swim'),
    inside: [{ title: 'Giant tooth', text: 'The tusk can grow longer than a grown-up is tall.', at: 'tusks' }],
    quiz: quiz('What is a narwhal’s tusk?', ['A horn', 'A tooth', 'A bone in its nose'], 1, 'It grows out of its mouth.'),
    grownUps: 'Ask “Why do people call it the unicorn of the sea?” Then look at a picture of a unicorn together.',
    next: ['blue-whale', 'walrus', 'polar-bear'],
    sources: [ngk('mammals', 'narwhal', 'Narwhal'), noaa('narwhal', 'Narwhal')],
  },
  // ---------- Coral reef ----------
  {
    slug: 'clownfish', keywords: ['fish', 'reef', 'anemone', 'orange'], sayIt: 'KLOWN·fish',
    description: 'Where does a clownfish hide? Help it hide in an anemone, look inside and find out why it doesn’t get stung. A 3D encyclopedia page for kids.',
    lead: 'Clownfish are small orange-and-white fish of the coral reef. They live among the stinging arms of sea anemones, where they are safe.',
    didYouKnow: 'A clownfish and its anemone help each other. The fish cleans the anemone and chases away fish that would eat it.',
    cards: [card('🪸', 'Reef home', 'It lives in warm, shallow seas'), card('🤝', 'Best friends', 'Clownfish and anemone help each other'), card('🧡', 'Bright stripes', 'Orange with white bands')],
    toy: hide('clownfish', [spot('🪸', 'Anemone', 'anemone', true), spot('🏖️', 'Sand', 'sand'), spot('🌊', 'Open water', 'water')], 'It hides among the wiggly arms of a sea anemone.', 'Safe in the anemone! 👀'),
    inside: [{ title: 'Slimy coat', text: 'A slimy coat on its skin stops the anemone from stinging it.', at: 'back' }],
    quiz: quiz('Why doesn’t the anemone sting the clownfish?', ['It is asleep', 'A slimy coat protects it', 'Clownfish are made of rubber'], 1, 'It is on the fish’s skin.'),
    grownUps: 'Ask “How do the clownfish and the anemone help each other?” Talk about friends who help each other out.',
    next: ['sea-turtle', 'seahorse', 'shark'],
    sources: [ngk('fish', 'clown-anemonefish', 'Clown anemonefish'), ng('fish', 'clownfish', 'Clownfish')],
  },
  {
    slug: 'sea-turtle', keywords: ['turtle', 'reef', 'ocean', 'flippers'], sayIt: 'SEE TUR·tul',
    description: 'How far do sea turtles swim? Help one swim across the reef, look inside and find out. A 3D encyclopedia page for kids.',
    lead: 'Sea turtles swim through warm oceans all over the world. Green sea turtles munch sea grass and algae on the reef.',
    didYouKnow: 'A sea turtle mum swims back to the beach where she hatched to lay her own eggs.',
    cards: [card('🌊', 'Ocean traveller', 'Swims across whole oceans'), card('🏖️', 'Beach nest', 'Eggs are laid in the sand'), card('🌿', 'Sea grass', 'Green turtles eat sea plants')],
    toy: move('sea turtle', 'swim', 'Swim!', '🐢', 'Swoosh! Made it! 🚩', 'swim'),
    inside: [{ title: 'Flipper wings', text: 'Big front flippers work like wings, so it “flies” through the water.', at: 'legs' }],
    quiz: quiz('Where does a sea turtle lay her eggs?', ['On a beach', 'In a tree', 'On the sea floor'], 0, 'She digs a hole in the sand.'),
    grownUps: 'Ask “How are a sea turtle and a pond turtle different?” (Flippers instead of feet, and it can’t pull its head in.)',
    next: ['clownfish', 'seahorse', 'turtle'],
    sources: [ngk('reptiles', 'green-sea-turtle', 'Green sea turtle'), noaa('green-turtle', 'Green turtle')],
  },
  {
    slug: 'seahorse', keywords: ['fish', 'reef', 'pouch', 'curly tail'], sayIt: 'SEE·horss',
    description: 'How do baby seahorses grow? Watch them grow, look inside and find out why seahorse dads are special. A 3D encyclopedia page for kids.',
    lead: 'Seahorses are little fish with a head like a horse. They swim upright and hold on to sea grass with their curly tails.',
    didYouKnow: 'Seahorse dads carry the eggs in a pouch on their belly until the babies are born.',
    cards: [card('🐴', 'Horse head', 'A fish with a horse-shaped head'), card('👨', 'Dad’s pouch', 'Dads carry the babies'), card('🐢', 'Slow swimmer', 'It flutters a tiny back fin')],
    toy: grow('seahorse', [['🥚', 'Eggs in dad’s pouch'], ['🐣', 'Babies'], ['🐴', 'Seahorse']], 'All grown up! 🐴'),
    inside: [{ title: 'Curly tail', text: 'It wraps its curly tail around sea grass to hold on in the current.', at: 'tail' }],
    quiz: quiz('Who carries baby seahorses before they are born?', ['The mum', 'The dad', 'A crab'], 1, 'He has a pouch on his belly.'),
    grownUps: 'Ask “Which other animal dads do a lot of baby care?” (Emperor penguins and emus too!)',
    next: ['clownfish', 'sea-turtle', 'emperor-penguin'],
    sources: [ngk('fish', 'seahorse', 'Seahorse'), ng('fish', 'seahorses', 'Seahorses')],
  },
  {
    slug: 'shark', keywords: ['fish', 'ocean', 'teeth', 'fin'], sayIt: 'SHARK',
    description: 'How do sharks swim? Help one swim across the reef, look inside and find out about its amazing skin. A 3D encyclopedia page for kids.',
    lead: 'Sharks have lived in the oceans for hundreds of millions of years. They have a super sense of smell and grow new teeth all their lives.',
    didYouKnow: 'A shark’s skeleton is made of cartilage, the bendy stuff in your ears and nose, not bone.',
    cards: [card('🦷', 'Tooth factory', 'New teeth replace lost ones'), card('👃', 'Super smell', 'It smells tiny traces in water'), card('🦴', 'Bendy skeleton', 'Made of cartilage, not bone')],
    toy: move('shark', 'swim', 'Swim!', '🦈', 'Swoosh! Made it! 🚩', 'swim'),
    inside: [{ title: 'Tooth skin', text: 'Its skin is covered in tiny tooth-like scales that help it glide through water.', at: 'back' }],
    quiz: quiz('What is a shark’s skeleton made of?', ['Bone', 'Cartilage', 'Wood'], 1, 'The same bendy stuff as your ears.'),
    grownUps: 'Ask “Are sharks scary or amazing?” Most sharks are harmless to people, and the oceans need them.',
    next: ['blue-whale', 'clownfish', 'sea-turtle'],
    sources: [ngk('fish', 'great-white-shark', 'Great white shark'), noaa('white-shark', 'White shark')],
  },
];

mkdirSync('content/things/animals', { recursive: true });
for (const page of PAGES) {
  const { name, emoji } = island(page.slug);
  const { slug, keywords, sayIt, description, lead, didYouKnow, cards, toy, inside, quiz: q, grownUps, next, sources } = page;
  const thing = { slug, name, emoji, keywords, section: 'animals', sayIt, description, lead, didYouKnow, cards, toy, inside, quiz: q, grownUps, next, sources };
  writeFileSync(`content/things/animals/${slug}.json`, `${JSON.stringify(thing, null, 2)}\n`);
}
console.log(`wrote ${PAGES.length} animal pages`);
```

Apply to `src/app/search.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/app/search.js b/src/app/search.js
index 72d7707..03357e3 100644
--- a/src/app/search.js
+++ b/src/app/search.js
@@ -1,4 +1,5 @@
 // Search (spec §10): what can be found, how well it fits a query, and the pages a search trip passes through.
+import { thingsOf } from '../content/order.js';
 
 const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
 const words = (text) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
@@ -20,7 +21,7 @@ export function searchItems(sections, things, base) {
   const items = [];
   for (const s of sections) {
     if (s.status !== 'open') continue;
-    for (const slug of s.things) {
+    for (const slug of thingsOf(s)) {
       const t = things[slug];
       if (!t) continue;
       items.push({
```

Apply to `src/content/load.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/content/load.js b/src/content/load.js
index ea0c20c..5ed8901 100644
--- a/src/content/load.js
+++ b/src/content/load.js
@@ -198,6 +198,13 @@ export function loadContent(root) {
   for (const slug of anyIsland ? Object.keys(animals) : []) {
     if (!homeOf.has(slug)) errors.push(`animals/${slug}.json: no habitat lists this animal`);
   }
+  // Every animal of an open Animals island has its page.
+  for (const s of Object.values(sections)) {
+    if (s.status !== 'open' || s.island?.kind !== 'habitats') continue;
+    for (const slug of thingsOf(s)) {
+      if (animals[slug] && !things[slug]) errors.push(`animals/${slug}.json: no page (things/animals/${slug}.json)`);
+    }
+  }
   const groups = anyIsland ? readGroups(root, errors) : {};
 
   if (errors.length) throw new Error(`Content is invalid:\n- ${errors.join('\n- ')}`);
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/content.test.js tests/unit/emit.test.js tests/unit/fallback.test.js tests/unit/search.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1057 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests content
git commit -m "Animal pages: facts, quizzes, toys and Look inside for all 47 animals"
```

---

## Task 3: Animal page HTML, habitat links and the list by habitat

An animal's page leads back through its habitat (trail, kicker, "↩ Back to Savanna"), says where it lives, what it eats and its group, and lists Look inside as two steps from its group (marked `data-part`) and its own (marked `data-at`). The page hands the 3D stage its toy through `data-toy-kind` and `data-toy-choices`. Without WebGL an animal shows its emoji until Part 5c makes its picture. Habitat pages link to their animals, `/list/` lists every animal under its habitat, and Earth counts "47 animals".

**Files:**
- Modify: `src/pages/views/earth.js`, `src/pages/views/habitat.js`, `src/pages/views/list.js`, `src/pages/views/section.js`, `src/pages/views/thing.js`, `src/styles/base.css`
- Test: `tests/unit/render.test.js`

- [ ] **Step 1: Write the failing tests.**

Apply to `tests/unit/render.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/render.test.js b/tests/unit/render.test.js
index 137cafa..918ad0c 100644
--- a/tests/unit/render.test.js
+++ b/tests/unit/render.test.js
@@ -50,6 +50,8 @@ describe('renderPage', () => {
     expect(html).toContain('<h2 class="places-title">In space</h2>');
     expect(html).toContain('Moon<small>soon</small>');
     expect(html).toContain('role="img" aria-label="Earth"');
+    expect(html).toContain('Animals<small>47 animals</small>');
+    expect(html).toContain('Nature<small>10 things</small>');
     expect(html).toContain('<span aria-current="page"><span aria-hidden="true">🌍</span> Earth</span>');
   });
 
@@ -144,13 +146,17 @@ describe('renderPage', () => {
     expect(html).toContain('href="/curiola/things/volcano/"');
   });
 
-  it('lists the habitats of the Animals island on the list page', () => {
+  it('lists the Animals island by habitat on the list page, every animal under its habitat', () => {
     const doc = new JSDOM(render(route('list'))).window.document;
     const group = [...doc.querySelectorAll('.list-section')].find((g) => g.querySelector('h2').textContent.includes('Animals'));
-    const links = [...group.querySelectorAll('a')];
-    expect(links).toHaveLength(14);
-    expect(links.map((a) => a.getAttribute('href'))).toContain('/curiola/animals/savanna/');
-    expect(links.find((a) => a.getAttribute('href') === '/curiola/animals/savanna/').textContent.trim()).toBe('🌾 Savanna');
+    const habitats = [...group.querySelectorAll('h3 a')];
+    expect(habitats).toHaveLength(14);
+    expect(habitats[7].getAttribute('href')).toBe('/curiola/animals/savanna/');
+    expect(habitats[7].textContent.trim()).toBe('🌾 Savanna');
+    const savanna = habitats[7].closest('h3').nextElementSibling;
+    expect([...savanna.querySelectorAll('a')].map((a) => a.textContent.trim())).toEqual(['🦁 Lion', '🦒 Giraffe', '🐘 Elephant', '🦓 Zebra', '🐾 Meerkat']);
+    expect(group.querySelectorAll('ul.things a')).toHaveLength(47);
+    expect(group.querySelector('a[href="/curiola/things/lion/"]')).not.toBeNull();
   });
 
   it('escapes habitat names on the list page', () => {
@@ -187,6 +193,7 @@ describe('habitat pages', () => {
     expect(doc.querySelector('h1').textContent).toBe('🌾 Savanna');
     expect(doc.querySelector('.lead').textContent).toBe('Hot and grassy, with a few tall trees.');
     expect([...doc.querySelectorAll('.things li')].map((li) => li.textContent.trim())).toEqual(['🦁 Lion', '🦒 Giraffe', '🐘 Elephant', '🦓 Zebra', '🐾 Meerkat']);
+    expect(doc.querySelector('.things a').getAttribute('href')).toBe('/curiola/things/lion/');
     expect(doc.querySelector('.crumbs').textContent).toContain('Animals');
     expect(doc.querySelector('.bar-actions a.back').getAttribute('href')).toBe('/curiola/animals/');
   });
@@ -204,3 +211,56 @@ describe('habitat pages', () => {
     expect(html).toContain('href="/curiola/animals/reef/"');
   });
 });
+
+describe('animal pages', () => {
+  const animal = (slug) => new JSDOM(render(routes.find((r) => r.kind === 'thing' && r.slug === slug))).window.document;
+
+  it('lead back through the habitat: trail, kicker and the Back button', () => {
+    const doc = animal('lion');
+    expect(doc.title).toBe('Lion · Animals · Curiola');
+    expect(doc.body.dataset).toMatchObject({ level: 'thing', section: 'animals', slug: 'lion' });
+    expect([...doc.querySelectorAll('.crumbs a')].map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
+      ['🌍 Earth', '/curiola/'], ['🐾 Animals', '/curiola/animals/'], ['🌾 Savanna', '/curiola/animals/savanna/'],
+    ]);
+    expect(doc.querySelector('.crumbs [aria-current]').textContent).toBe('Lion');
+    const back = doc.querySelector('.bar-actions a.back');
+    expect([back.textContent, back.getAttribute('href')]).toEqual(['↩ Back to Savanna', '/curiola/animals/savanna/']);
+    expect(doc.querySelector('.kicker').textContent).toBe('🌾 Savanna');
+  });
+
+  it('say where it lives, what it eats and its group', () => {
+    expect(animal('lion').querySelector('.animal-facts').textContent).toBe('🏠 Lives in: Savanna · 🍽️ Eats: meat · 🐾 Group: mammal');
+    expect(animal('red-fox').querySelector('.animal-facts').textContent).toBe('🏠 Lives in: Woodland · 🍽️ Eats: plants and meat · 🐾 Group: mammal');
+    expect(animal('duck').querySelector('.animal-facts').textContent).toContain('🪶 Group: bird');
+  });
+
+  it('look inside with two steps from its group, then its own, each marked for the stage', () => {
+    const steps = [...animal('giraffe').querySelectorAll('.steps li')];
+    expect(steps.map((li) => li.querySelector('b').textContent)).toEqual(['Backbone', 'Lungs and milk', 'Neck bones']);
+    expect(steps.map((li) => li.dataset.part ?? li.dataset.at)).toEqual(['backbone', 'lungs', 'neck']);
+    expect(animal('clownfish').querySelector('.steps li b').textContent).toBe('Gills');
+  });
+
+  it('give the stage the toy kind, and the choices of a feed or hide toy', () => {
+    const lion = animal('lion').querySelector('.facts').dataset;
+    expect(lion.toyKind).toBe('feed');
+    expect(JSON.parse(lion.toyChoices)).toEqual([
+      { icon: '🍖', label: 'Meat', right: true }, { icon: '🌿', label: 'Grass' }, { icon: '🍌', label: 'Fruit' },
+    ]);
+    expect(lion.toyHint).toBe('Lions hunt other animals.');
+    expect(JSON.parse(animal('arctic-fox').querySelector('.facts').dataset.toyChoices)[0]).toEqual({ icon: '❄️', label: 'Snow', right: true, ground: 'snow' });
+    const kangaroo = animal('kangaroo').querySelector('.facts').dataset;
+    expect(kangaroo.toyKind).toBe('move');
+    expect(kangaroo.toyChoices).toBeUndefined();
+  });
+
+  it('show the animal’s emoji without WebGL (its picture comes in Part 5c)', () => {
+    const doc = animal('lion');
+    expect(doc.querySelector('.fallback .fallback-art').getAttribute('aria-label')).toBe('Lion');
+    expect(doc.querySelector('.fallback-pic')).toBeNull();
+  });
+
+  it('suggest animals to visit next', () => {
+    expect([...animal('lion').querySelectorAll('.next a')].map((a) => a.getAttribute('href'))).toEqual(['/curiola/things/giraffe/', '/curiola/things/zebra/', '/curiola/things/elephant/']);
+  });
+});
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/render.test.js`
Expected: FAIL. Eight tests fail: no habitat in the trail, no facts line, no animal links.

- [ ] **Step 3: Write the code.**

Apply to `src/pages/views/earth.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/views/earth.js b/src/pages/views/earth.js
index 202f4ad..8c14a7c 100644
--- a/src/pages/views/earth.js
+++ b/src/pages/views/earth.js
@@ -1,10 +1,11 @@
 import { esc, crumbTrail } from '../html.js';
-import { sectionsInOrder } from '../../content/order.js';
+import { sectionsInOrder, thingsOf } from '../../content/order.js';
 
 function placeItem(s, base) {
   const label = `<span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}`;
   if (s.status !== 'open') return `<li><span class="place soon">${label}<small>soon</small></span></li>`;
-  const count = `${s.things.length} ${s.things.length === 1 ? 'thing' : 'things'}`;
+  const n = thingsOf(s).length;
+  const count = `${n} ${s.island?.kind === 'habitats' ? 'animal' : 'thing'}${n === 1 ? '' : 's'}`;
   return `<li><a class="place" href="${esc(base)}${esc(s.id)}/">${label}<small>${count}</small></a></li>`;
 }
```

Apply to `src/pages/views/habitat.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/views/habitat.js b/src/pages/views/habitat.js
index a06d2ba..97f3578 100644
--- a/src/pages/views/habitat.js
+++ b/src/pages/views/habitat.js
@@ -1,15 +1,12 @@
 import { esc, crumbTrail } from '../html.js';
 import { place } from '../../app/animals.js';
+import { thingLinks } from './section.js';
 
 /** A habitat on a habitats island (spec Animals §3): what it is like, and who lives there. */
 export function habitatView(route, content, base) {
   const s = content.sections[route.section];
   const h = s.island.habitats.find((item) => item.id === route.slug);
   const sectionHref = `${base}${s.id}/`;
-  const animals = h.animals
-    .map((slug) => content.animals[slug])
-    .map((a) => `<li class="thing-link"><span aria-hidden="true">${esc(a.emoji)}</span> ${esc(a.name)}</li>`)
-    .join('');
   return {
     title: `${h.name} · ${s.name} · Curiola`,
     description: `${h.about} Meet the animals that live in ${place(h)}.`,
@@ -23,6 +20,6 @@ export function habitatView(route, content, base) {
 <h1><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</h1>
 <p class="lead">${esc(h.about)}</p>
 <h2 class="things-title">Who lives here</h2>
-<ul class="things">${animals}</ul>`,
+<ul class="things">${thingLinks(h.animals, content, base)}</ul>`,
   };
 }
```

Apply to `src/pages/views/list.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/views/list.js b/src/pages/views/list.js
index bebd838..c9b866d 100644
--- a/src/pages/views/list.js
+++ b/src/pages/views/list.js
@@ -1,22 +1,19 @@
 import { esc, crumbTrail } from '../html.js';
 import { sectionsInOrder } from '../../content/order.js';
-import { habitatLinks } from './section.js';
+import { thingLinks } from './section.js';
 
 export function listView(route, content, base) {
   const groups = sectionsInOrder(content.sections)
     .filter((s) => s.status === 'open')
     .map((s) => {
-      // A habitats island lists its habitats; other islands list their things.
-      const items = s.island?.kind === 'habitats'
-        ? habitatLinks(s, base)
-        : s.things
-          .map((slug) => content.things[slug])
-          .map(
-            (t) =>
-              `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
-          )
-          .join('');
-      return `<section class="list-section"><h2><span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}</h2><ul class="things">${items}</ul></section>`;
+      const title = `<h2><span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}</h2>`;
+      if (s.island?.kind !== 'habitats') return `<section class="list-section">${title}<ul class="things">${thingLinks(s.things, content, base)}</ul></section>`;
+      // A habitats island lists its animals by habitat.
+      const habitats = s.island.habitats
+        .map((h) => `<h3 class="list-habitat"><a href="${esc(base)}${esc(s.id)}/${esc(h.id)}/"><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</a></h3>
+<ul class="things">${thingLinks(h.animals, content, base)}</ul>`)
+        .join('');
+      return `<section class="list-section">${title}${habitats}</section>`;
     })
     .join('');
   return {
```

Apply to `src/pages/views/section.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/views/section.js b/src/pages/views/section.js
index 740338d..bfc44ce 100644
--- a/src/pages/views/section.js
+++ b/src/pages/views/section.js
@@ -1,5 +1,11 @@
 import { esc, crumbTrail } from '../html.js';
 
+/** Things (on a habitats island, animals) as list items linking to their pages. */
+export const thingLinks = (slugs, content, base) => slugs
+  .map((slug) => content.things[slug])
+  .map((t) => `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`)
+  .join('');
+
 /** A habitats island's habitats as list items. */
 export const habitatLinks = (s, base) => s.island.habitats
   .map((h) => `<li><a class="thing-link" href="${esc(base)}${esc(s.id)}/${esc(h.id)}/"><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</a></li>`)
@@ -8,15 +14,7 @@ export const habitatLinks = (s, base) => s.island.habitats
 export function sectionView(route, content, base) {
   const s = content.sections[route.section];
   // A habitats island lists its habitats; other islands list their things.
-  const things = s.island?.kind === 'habitats'
-    ? habitatLinks(s, base)
-    : s.things
-      .map((slug) => content.things[slug])
-      .map(
-        (t) =>
-          `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
-      )
-      .join('');
+  const things = s.island?.kind === 'habitats' ? habitatLinks(s, base) : thingLinks(s.things, content, base);
   return {
     title: `${s.name} · Curiola`,
     description: s.intro,
```

Apply to `src/pages/views/thing.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/pages/views/thing.js b/src/pages/views/thing.js
index 2077b97..ea1aa13 100644
--- a/src/pages/views/thing.js
+++ b/src/pages/views/thing.js
@@ -1,9 +1,30 @@
 import { esc, crumbTrail } from '../html.js';
 
+// What an animal eats, in words (`eats` in content/animals).
+const EATS = { meat: 'meat', plants: 'plants', both: 'plants and meat', fish: 'fish', insects: 'insects', krill: 'krill' };
+
+/**
+ * The parts of an animal's page (spec Animals §6): its habitat, the Lives in · Eats · Group line, and Look inside
+ * as two steps from its group (marked with the inner part they point at) and its own (marked with its spot on the body).
+ */
+function animalPage(t, s, content, base) {
+  const habitat = s.island.habitats.find((h) => h.animals.includes(t.slug));
+  const animal = content.animals[t.slug];
+  const group = content.groups[animal.group];
+  const [own] = t.inside;
+  return {
+    habitat,
+    habitatHref: `${base}${s.id}/${habitat.id}/`,
+    line: `<p class="animal-facts">🏠 Lives in: ${esc(habitat.name)} · 🍽️ Eats: ${esc(EATS[animal.eats])} · ${esc(group.emoji)} Group: ${esc(group.name)}</p>`,
+    steps: [...group.steps.map((step) => ({ ...step, mark: ` data-part="${esc(step.part)}"` })), { ...own, mark: ` data-at="${esc(own.at)}"` }],
+  };
+}
+
 export function thingView(route, content, base) {
   const t = content.things[route.slug];
   const s = content.sections[t.section];
   const sectionHref = `${base}${s.id}/`;
+  const animal = s.island?.kind === 'habitats' ? animalPage(t, s, content, base) : null;
 
   const cards = t.cards
     .map(
@@ -11,13 +32,15 @@ export function thingView(route, content, base) {
         `<li class="card"><span class="card-icon" aria-hidden="true">${esc(c.icon)}</span><b>${esc(c.title)}</b><span>${esc(c.text)}</span></li>`,
     )
     .join('');
-  const steps = t.inside
-    .map((step, i) => `<li><span class="step-n" aria-hidden="true">${i + 1}</span><span><b>${esc(step.title)}</b> ${esc(step.text)}</span></li>`)
+  const steps = (animal?.steps ?? t.inside)
+    .map((step, i) => `<li${step.mark ?? ''}><span class="step-n" aria-hidden="true">${i + 1}</span><span><b>${esc(step.title)}</b> ${esc(step.text)}</span></li>`)
     .join('');
   const options = t.quiz.options
     .map((o, i) => `<button type="button" class="quiz-option" data-option="${i}">${esc(o)}</button>`)
     .join('');
   const toyData = [
+    ['toy-kind', t.toy.kind],
+    ['toy-choices', t.toy.choices && JSON.stringify(t.toy.choices)],
     ['toy-label', t.toy.label],
     ['toy-icon', t.toy.icon],
     ['toy-second-label', t.toy.second?.label],
@@ -40,23 +63,30 @@ export function thingView(route, content, base) {
     .join('');
   const sources = t.sources.map((src) => `<li><a href="${esc(src.url)}" rel="noopener">${esc(src.name)}</a></li>`).join('');
 
+  // An animal goes back to its habitat; a Nature thing to its island.
+  const home = animal ? { icon: animal.habitat.emoji, label: animal.habitat.name, href: animal.habitatHref } : { icon: s.emoji, label: s.name, href: sectionHref };
+  // lazy: while WebGL works the figure is hidden, so the picture is never fetched. Animals show their emoji until Part 5c.
+  const picture = animal
+    ? `<span class="fallback-art" role="img" aria-label="${esc(t.name)}">${esc(t.emoji)}</span>`
+    : `<img class="fallback-pic" src="${esc(base)}fallback/${esc(t.slug)}.webp" width="800" height="800" loading="lazy" alt="${esc(t.name)} on its little island, with Ola the owl">`;
+
   return {
     title: `${t.name} · ${s.name} · Curiola`,
     description: t.description,
     crumbs: crumbTrail([
       { icon: '🌍', label: 'Earth', href: base },
       { icon: s.emoji, label: s.name, href: sectionHref },
+      ...(animal ? [home] : []),
       { label: t.name },
     ]),
-    actions: `<a class="pill back" href="${esc(sectionHref)}">↩ Back to ${esc(s.name)}</a>`,
-    // lazy: while WebGL works the figure is hidden, so the picture is never fetched
-    body: `<figure class="fallback"><img class="fallback-pic" src="${esc(base)}fallback/${esc(t.slug)}.webp" width="800" height="800" loading="lazy" alt="${esc(t.name)} on its little island, with Ola the owl"></figure>
+    actions: `<a class="pill back" href="${esc(home.href)}">↩ Back to ${esc(home.label)}</a>`,
+    body: `<figure class="fallback">${picture}</figure>
 <article class="facts"${toyData}>
-<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
+<span class="kicker">${esc(home.icon)} ${esc(home.label)}</span>
 <h1>${esc(t.name)}</h1>
 <p class="say">say it: <b>${esc(t.sayIt)}</b> <button type="button" class="say-btn" data-say="${esc(t.name)}" aria-label="Hear how to say ${esc(t.name)}" hidden>🔊</button></p>
 <p class="lead">${esc(t.lead)}</p>
-<aside class="dyk"><b>Did you know?</b> ${esc(t.didYouKnow)}</aside>
+${animal?.line ?? ''}<aside class="dyk"><b>Did you know?</b> ${esc(t.didYouKnow)}</aside>
 <ul class="cards">${cards}</ul>
 <details class="inside">
 <summary>🔍 Look inside</summary>
```

Apply to `src/styles/base.css` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/styles/base.css b/src/styles/base.css
index 20ad93e..c7563a8 100644
--- a/src/styles/base.css
+++ b/src/styles/base.css
@@ -43,6 +43,7 @@ body[data-level="list"] .world, body[data-level="not-found"] .world { display: n
 /* text */
 h1 { font-size: clamp(36px, 5vw, 52px); line-height: 1.05; letter-spacing: -1px; margin: 8px 0 4px; }
 .lead { font-size: 20px; margin: 12px 0 16px; }
+.animal-facts { color: var(--ink2); font-weight: 600; margin: -6px 0 16px; }
 .kicker { display: inline-block; font-size: 13px; font-weight: 800; letter-spacing: 0.5px; text-transform: uppercase; color: var(--leaf-ink); background: var(--leaf-bg); padding: 5px 11px; border-radius: 999px; }
 .say { color: var(--ink2); font-weight: 600; margin: 0; }
 .say b { color: var(--coral-strong); }
@@ -84,7 +85,7 @@ h1 { font-size: clamp(36px, 5vw, 52px); line-height: 1.05; letter-spacing: -1px;
 .webgl body[data-level="thing"] .inside { border: 0; padding: 0; background: none; }
 .webgl body[data-level="thing"] .inside > summary { display: none; }
 .webgl body[data-level="thing"]:not([data-mode="inside"]) .inside { display: none; }
-.webgl body[data-level="thing"][data-mode="inside"] :is(.lead, .dyk, .cards) { display: none; }
+.webgl body[data-level="thing"][data-mode="inside"] :is(.lead, .animal-facts, .dyk, .cards) { display: none; }
 @media (prefers-reduced-motion: reduce) { .sticker.new .sticker-icon { animation: none; } }
 .places, .things, .next ul { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
 .next { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin: 0 0 16px; }
@@ -100,6 +101,8 @@ h1 { font-size: clamp(36px, 5vw, 52px); line-height: 1.05; letter-spacing: -1px;
 .fallback-art { display: grid; place-items: center; height: 220px; border-radius: var(--radius-lg); background: linear-gradient(var(--sky-top), var(--sky-bottom)); font-size: 110px; }
 .fallback-pic { display: block; width: 100%; max-width: 480px; height: auto; aspect-ratio: 1; margin: 0 auto; border-radius: var(--radius-lg); background: linear-gradient(var(--sky-top), var(--sky-bottom)); }
 .list-section h2 { font-size: 24px; margin: 20px 0 8px; }
+.list-habitat { font-size: 17px; margin: 14px 0 6px; }
+.list-habitat a { color: inherit; }
 
 /* ---------- Earth home, overlay, passport (Part 2) ---------- */
 .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/render.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1063 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "Animal pages: habitat trail and Back, Lives in · Eats · Group, Look inside steps, list by habitat"
```

---

## Task 4: Named body parts and spotOf

Every body plan names the parts Look inside can point at (`body`, `head`, `neck`, `tail`, `legs`, `feet`, `trunk`, …; on one side only). `spotOf(animal, spot)` finds a spot on an animal built by `buildAnimal`, trying nearby parts in turn (a bird's nose is its beak; a four-legged animal's feet are the bottom of a leg). The painted island geometry is unchanged.

**Files:**
- Modify: `src/animals/plans.js`
- Test: `tests/unit/animal-plans.test.js`

- [ ] **Step 1: Write the failing tests.**

Apply to `tests/unit/animal-plans.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/animal-plans.test.js b/tests/unit/animal-plans.test.js
index b9cd319..39141d0 100644
--- a/tests/unit/animal-plans.test.js
+++ b/tests/unit/animal-plans.test.js
@@ -1,8 +1,11 @@
 // Animal bodies (spec Animals §5.1): every animal in the content builds from its body plan.
 import { describe, it, expect } from 'vitest';
 import * as THREE from 'three';
+import { readFileSync } from 'node:fs';
 import { ANIMALS } from '../../src/content/client.js';
-import { PLANS, buildAnimal, animalGeometry } from '../../src/animals/plans.js';
+import { PLANS, buildAnimal, animalGeometry, spotOf } from '../../src/animals/plans.js';
+
+const ownStep = (slug) => JSON.parse(readFileSync(`content/things/animals/${slug}.json`, 'utf8')).inside[0];
 
 const FLOATING = new Set(['whale', 'fish', 'insect']);   // built round their middle: they swim or fly
 
@@ -38,4 +41,32 @@ describe.each(Object.values(ANIMALS).map((a) => [a.slug, a]))('%s', (slug, anima
     if (FLOATING.has(animal.body.plan) || animal.body.spread) expect(box.min.y).toBeLessThan(0);
     else expect(box.min.y).toBeGreaterThan(-0.03);
   });
+
+  it('has a body, and the part its own Look inside step points at, on the animal', () => {
+    const model = buildAnimal(animal.body);
+    const bounds = new THREE.Box3().setFromObject(model).expandByScalar(0.01);
+    expect(model.getObjectByName('body') ?? model.getObjectByName('shell')).toBeTruthy();
+    const point = spotOf(model, ownStep(slug).at);
+    expect(point, ownStep(slug).at).not.toBeNull();
+    expect(bounds.containsPoint(point)).toBe(true);
+  });
+});
+
+describe('spotOf', () => {
+  const lion = buildAnimal(ANIMALS.lion.body);
+
+  it('finds a part’s middle, the top of the body for its back and its underside for the belly', () => {
+    const body = new THREE.Box3().setFromObject(lion.getObjectByName('body'));
+    expect(spotOf(lion, 'back').y).toBeCloseTo(body.max.y);
+    expect(spotOf(lion, 'belly').y).toBeCloseTo(body.min.y);
+    expect(spotOf(lion, 'mane').x).toBeGreaterThan(body.max.x - 0.1);   // the mane is at the front
+    expect(spotOf(lion, 'tail').x).toBeLessThan(body.min.x + 0.05);    // the tail at the back
+  });
+
+  it('falls back to a nearby part, and gives null when the animal has none', () => {
+    const duck = buildAnimal(ANIMALS.duck.body);
+    expect(spotOf(duck, 'nose')).toEqual(spotOf(duck, 'beak'));       // a bird's nose is its beak
+    expect(spotOf(lion, 'feet').y).toBeLessThan(0.05);                 // a four-legged animal's feet: the bottom of a leg
+    expect(spotOf(lion, 'wings')).toBeNull();
+  });
 });
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/animal-plans.test.js`
Expected: FAIL. Forty-nine tests fail: no animal has named parts, and `spotOf` does not exist.

- [ ] **Step 3: Write the code.**

Apply to `src/animals/plans.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/animals/plans.js b/src/animals/plans.js
index e9bffe4..c4ad29d 100644
--- a/src/animals/plans.js
+++ b/src/animals/plans.js
@@ -23,6 +23,12 @@ function add(g, geo, color, [x, y, z], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] =
 }
 
 const UP = new THREE.Vector3(0, 1, 0);
+
+/** Name a part (on one side only: `side` > 0), so the animal page can point at it (spotOf). */
+function tag(mesh, name, side = 1) {
+  if (side > 0) mesh.name = name;
+  return mesh;
+}
 /** A limb from point `a` to point `b` (necks, tails, trunks): radius r1 at a, r2 at b. */
 function stick(g, r1, r2, a, b, color, segments = 6) {
   const from = new THREE.Vector3(...a);
@@ -49,7 +55,7 @@ function eyes(g, hx, hy, hr, { size = 0.2, spread = 0.5, up = 0.25, color = INK
   const r = hr * size;
   const forward = Math.sqrt(Math.max(0, 1 - spread * spread - up * up)) * hr * 0.96;
   sides((s) => {
-    add(g, S(r, 8, 6), color, [hx + forward, hy + up * hr, s * spread * hr]);
+    tag(add(g, S(r, 8, 6), color, [hx + forward, hy + up * hr, s * spread * hr]), 'eyes', s);
     add(g, S(r * 0.38, 6, 4), SHINE, [hx + forward + r * 0.75, hy + up * hr + r * 0.45, s * spread * hr + s * r * 0.2]);
   });
 }
@@ -67,29 +73,29 @@ function quad(g, o) {
   const hr = o.head ?? 0.12;
   const t = h / 0.26;                                  // limb thickness follows the body
   const y = leg + h / 2;
-  add(g, S(1, 12, 9), color, [0, y, 0], [len / 2, h / 2, h / 2.1]);
+  tag(add(g, S(1, 12, 9), color, [0, y, 0], [len / 2, h / 2, h / 2.1]), 'body');
   if (o.belly) add(g, S(1, 10, 8), o.belly, [len * 0.05, leg + h * 0.36, 0], [len * 0.4, h * 0.3, h * 0.4]);
   for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
-    add(g, C(0.036 * t, 0.03 * t, leg + 0.04, 6), o.legs ?? color, [sx * len * 0.3, leg / 2, sz * h * 0.24]);
+    tag(add(g, C(0.036 * t, 0.03 * t, leg + 0.04, 6), o.legs ?? color, [sx * len * 0.3, leg / 2, sz * h * 0.24]), 'legs', sx + sz - 1);
   }
   const hx = len / 2 + hr * 0.35 + neck * 0.35;
   const hy = leg + h * 0.72 + neck;
-  if (neck) stick(g, 0.065 * t, 0.045 * t, [len * 0.32, leg + h * 0.55, 0], [hx - hr * 0.3, hy - hr * 0.2, 0], color);
-  if (o.mane) add(g, S(hr * 1.5, 10, 8), o.mane, [hx - hr * 0.35, hy - hr * 0.1, 0], [0.75, 1, 1]);
-  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
+  if (neck) tag(stick(g, 0.065 * t, 0.045 * t, [len * 0.32, leg + h * 0.55, 0], [hx - hr * 0.3, hy - hr * 0.2, 0], color), 'neck');
+  if (o.mane) tag(add(g, S(hr * 1.5, 10, 8), o.mane, [hx - hr * 0.35, hy - hr * 0.1, 0], [0.75, 1, 1]), 'mane');
+  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
   const snout = o.snout ?? 0.55;
   const sx = hx + hr * (0.55 + snout * 0.45);
-  add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [sx, hy - hr * 0.3, 0], [0.9 + snout, 0.8, 0.9]);
+  tag(add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [sx, hy - hr * 0.3, 0], [0.9 + snout, 0.8, 0.9]), 'nose');
   if (!o.trunk) nose(g, sx + hr * 0.5 * (0.9 + snout) * 0.55, hy - hr * 0.2, hr * 0.16);
   eyes(g, hx, hy, hr, { spread: 0.52, up: 0.3 });
   if (o.patches) sides((s) => add(g, S(hr * 0.26, 8, 6), o.patches, [hx + hr * 0.6, hy + hr * 0.26, s * hr * 0.52], [0.9, 1.2, 0.6]));
   const ear = o.ear ?? 'point';
   const earColor = o.earColor ?? color;
   sides((s) => {
-    if (ear === 'point') add(g, K(hr * 0.34, hr * 0.75, 5), earColor, [hx - hr * 0.2, hy + hr * 0.88, s * hr * 0.55], [1, 1, 0.6], [s * 0.3, 0, 0]);
-    if (ear === 'tall') add(g, K(hr * 0.42, hr * 1.5, 5), earColor, [hx - hr * 0.25, hy + hr * 1.2, s * hr * 0.6], [1, 1, 0.5], [s * 0.35, 0, 0]);
-    if (ear === 'round') add(g, S(hr * 0.32, 8, 6), earColor, [hx - hr * 0.2, hy + hr * 0.85, s * hr * 0.62], [0.6, 1, 1]);
-    if (ear === 'flap') add(g, S(hr * 0.8, 10, 8), earColor, [hx - hr * 0.45, hy, s * hr * 0.95], [0.25, 1, 1]);
+    if (ear === 'point') tag(add(g, K(hr * 0.34, hr * 0.75, 5), earColor, [hx - hr * 0.2, hy + hr * 0.88, s * hr * 0.55], [1, 1, 0.6], [s * 0.3, 0, 0]), 'ears', s);
+    if (ear === 'tall') tag(add(g, K(hr * 0.42, hr * 1.5, 5), earColor, [hx - hr * 0.25, hy + hr * 1.2, s * hr * 0.6], [1, 1, 0.5], [s * 0.35, 0, 0]), 'ears', s);
+    if (ear === 'round') tag(add(g, S(hr * 0.32, 8, 6), earColor, [hx - hr * 0.2, hy + hr * 0.85, s * hr * 0.62], [0.6, 1, 1]), 'ears', s);
+    if (ear === 'flap') tag(add(g, S(hr * 0.8, 10, 8), earColor, [hx - hr * 0.45, hy, s * hr * 0.95], [0.25, 1, 1]), 'ears', s);
   });
   if (o.antlers) {
     const big = o.antlers === 'big';
@@ -99,20 +105,20 @@ function quad(g, o) {
       if (big) {                                       // a short sturdy beam into a palm that rises outward
         const palm = [hx - hr * 0.4, hy + hr * 0.95, s * (hr * 0.55 + 0.12)];
         stick(g, 0.028, 0.022, base, palm, '#d8c39a', 6);
-        add(g, S(1, 8, 6), '#d8c39a', palm, [0.09, 0.03, 0.12], [-s * 0.65, 0, 0]);
+        tag(add(g, S(1, 8, 6), '#d8c39a', palm, [0.09, 0.03, 0.12], [-s * 0.65, 0, 0]), 'antlers', s);
         return;
       }
       const top = [hx - hr * 0.35, hy + hr + 0.16, s * (hr * 0.6 + 0.09)];
-      stick(g, 0.016, 0.011, base, top, '#d8c39a', 5);
+      tag(stick(g, 0.016, 0.011, base, top, '#d8c39a', 5), 'antlers', s);
       stick(g, 0.011, 0.008, [(base[0] + top[0]) / 2, (base[1] + top[1]) / 2, (base[2] + top[2]) / 2], [hx + 0.04 * k, hy + hr + 0.12 * k, s * (hr * 0.55 + 0.04 * k)], '#d8c39a', 5);
     });
   }
   if (o.horns) sides((s) => add(g, K(0.024, 0.16, 5), o.horns, [hx - hr * 0.3, hy + hr * 0.95, s * hr * 0.32], [1, 1, 1], [0, 0, 0.7]));
   if (o.trunk) {
-    stick(g, 0.055 * t, 0.032 * t, [hx + hr * 0.75, hy - hr * 0.35, 0], [hx + hr * 1.25, leg * 0.35, 0], color);
-    if (o.tusks) sides((s) => stick(g, 0.018, 0.004, [hx + hr * 0.7, hy - hr * 0.6, s * hr * 0.32], [hx + hr * 1.25, hy - hr * 0.75, s * hr * 0.4], '#f4efe2', 5));
+    tag(stick(g, 0.055 * t, 0.032 * t, [hx + hr * 0.75, hy - hr * 0.35, 0], [hx + hr * 1.25, leg * 0.35, 0], color), 'trunk');
+    if (o.tusks) sides((s) => tag(stick(g, 0.018, 0.004, [hx + hr * 0.7, hy - hr * 0.6, s * hr * 0.32], [hx + hr * 1.25, hy - hr * 0.75, s * hr * 0.4], '#f4efe2', 5), 'tusks', s));
   }
-  if (o.hump) add(g, S(h * 0.55, 10, 8), color, [-len * 0.05, leg + h * 0.98, 0], [1, 0.9, 0.9]);
+  if (o.hump) tag(add(g, S(h * 0.55, 10, 8), color, [-len * 0.05, leg + h * 0.98, 0], [1, 0.9, 0.9]), 'hump');
   const bodyR = [len / 2, h / 2, h / 2.1];
   if (o.stripes) for (let i = 0; i < 6; i++) ring(g, o.stripes, [0, y], bodyR, -len * 0.34 + i * len * 0.135, 0.016);
   if (o.spots) {
@@ -124,17 +130,17 @@ function quad(g, o) {
   const tail = o.tail ?? 'thin';
   const tx = -len / 2;
   const ty = leg + h * 0.62;
-  if (tail === 'thin') stick(g, 0.022, 0.012, [tx + 0.02, ty, 0], [tx - 0.14, ty - 0.18, 0], color, 5);
+  if (tail === 'thin') tag(stick(g, 0.022, 0.012, [tx + 0.02, ty, 0], [tx - 0.14, ty - 0.18, 0], color, 5), 'tail');
   if (tail === 'tuft') {
-    stick(g, 0.02, 0.012, [tx + 0.02, ty, 0], [tx - 0.12, ty - 0.2, 0], color, 5);
+    tag(stick(g, 0.02, 0.012, [tx + 0.02, ty, 0], [tx - 0.12, ty - 0.2, 0], color, 5), 'tail');
     add(g, S(0.035, 7, 5), o.tip ?? color, [tx - 0.12, ty - 0.22, 0], [1, 1.3, 1]);
   }
   if (tail === 'bushy') {
-    add(g, S(0.075, 9, 7), color, [tx - 0.1, ty - 0.02, 0], [2.2, 0.9, 0.9], [0, 0, 0.45]);
+    tag(add(g, S(0.075, 9, 7), color, [tx - 0.1, ty - 0.02, 0], [2.2, 0.9, 0.9], [0, 0, 0.45]), 'tail');
     if (o.tip) add(g, S(0.05, 8, 6), o.tip, [tx - 0.24, ty - 0.08, 0]);
   }
-  if (tail === 'ringed') for (let i = 0; i < 4; i++) add(g, S(0.055, 8, 6), i % 2 ? o.tip : color, [tx - 0.05 - i * 0.055, ty - i * 0.03, 0]);
-  if (tail === 'short') add(g, S(0.04, 7, 5), o.tip ?? color, [tx - 0.01, ty + 0.02, 0]);
+  if (tail === 'ringed') for (let i = 0; i < 4; i++) tag(add(g, S(0.055, 8, 6), i % 2 ? o.tip : color, [tx - 0.05 - i * 0.055, ty - i * 0.03, 0]), 'tail', i === 1 ? 1 : 0);
+  if (tail === 'short') tag(add(g, S(0.04, 7, 5), o.tip ?? color, [tx - 0.01, ty + 0.02, 0]), 'tail');
 }
 
 // ---------- birds (standing, flying, penguins) ----------
@@ -142,18 +148,18 @@ function quad(g, o) {
 function flyingBird(g, o) {
   const { color } = o;
   const w = o.w ?? 0.12;
-  add(g, S(1, 12, 9), color, [0, 0, 0], [w * 1.7, w * 0.75, w * 0.85]);
+  tag(add(g, S(1, 12, 9), color, [0, 0, 0], [w * 1.7, w * 0.75, w * 0.85]), 'body');
   const hr = w * 0.62;
   const hx = w * 1.55;
-  add(g, S(hr, 10, 8), o.headColor ?? color, [hx, w * 0.2, 0]);
+  tag(add(g, S(hr, 10, 8), o.headColor ?? color, [hx, w * 0.2, 0]), 'head');
   eyes(g, hx, w * 0.2, hr, { spread: 0.5, up: 0.22, size: 0.22 });
-  add(g, K(o.beakR ?? 0.025, o.beakLen ?? 0.08, 6), o.beak ?? '#f2a65a', [hx + hr * 0.95 + (o.beakLen ?? 0.08) * 0.35, w * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2 - 0.3]);
+  tag(add(g, K(o.beakR ?? 0.025, o.beakLen ?? 0.08, 6), o.beak ?? '#f2a65a', [hx + hr * 0.95 + (o.beakLen ?? 0.08) * 0.35, w * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2 - 0.3]), 'beak');
   sides((s) => {
-    add(g, S(1, 10, 6), o.wings ?? color, [-w * 0.1, w * 0.15, s * (w * 0.6 + o.spread * 0.45)], [w * 1.1, 0.018, o.spread * 0.5], [0, s * 0.12, s * 0.08]);
+    tag(add(g, S(1, 10, 6), o.wings ?? color, [-w * 0.1, w * 0.15, s * (w * 0.6 + o.spread * 0.45)], [w * 1.1, 0.018, o.spread * 0.5], [0, s * 0.12, s * 0.08]), 'wings', s);
     add(g, S(1, 8, 5), o.wings ?? color, [-w * 0.45, w * 0.15, s * (w * 0.6 + o.spread * 0.85)], [w * 0.7, 0.015, o.spread * 0.2], [0, s * 0.35, 0]);
   });
-  add(g, S(1, 8, 5), o.wings ?? color, [-w * 1.9, 0.01, 0], [w * 0.7, 0.015, w * 0.7]);
-  sides((s) => add(g, B(0.05, 0.02, 0.03), o.feet ?? '#f2a65a', [-w * 1.2, -w * 0.55, s * w * 0.3]));
+  tag(add(g, S(1, 8, 5), o.wings ?? color, [-w * 1.9, 0.01, 0], [w * 0.7, 0.015, w * 0.7]), 'tail');
+  sides((s) => tag(add(g, B(0.05, 0.02, 0.03), o.feet ?? '#f2a65a', [-w * 1.2, -w * 0.55, s * w * 0.3]), 'feet', s));
 }
 
 function bird(g, o) {
@@ -164,59 +170,59 @@ function bird(g, o) {
   const legs = o.legs ?? 0;
   const neck = o.neck ?? 0;
   const base = legs;
-  add(g, S(1, 12, 9), color, [0, base + h * 0.42, 0], [w * 1.05, h * 0.42, w * 0.95]);
+  tag(add(g, S(1, 12, 9), color, [0, base + h * 0.42, 0], [w * 1.05, h * 0.42, w * 0.95]), 'body');
   if (o.belly) add(g, S(1, 10, 8), o.belly, [w * 0.38, base + h * 0.38, 0], [w * 0.72, h * 0.34, w * 0.75]);
-  if (neck) add(g, C(w * 0.22, w * 0.3, neck + 0.06), color, [w * 0.3, base + h * 0.8 + neck / 2, 0]);
+  if (neck) tag(add(g, C(w * 0.22, w * 0.3, neck + 0.06), color, [w * 0.3, base + h * 0.8 + neck / 2, 0]), 'neck');
   const hr = o.head ?? w * 0.72;
   const hx = w * 0.15 + (neck ? w * 0.2 : 0);
   const hy = base + h * 0.86 + hr * 0.4 + neck;
-  add(g, S(hr, 10, 8), o.headColor ?? color, [hx, hy, 0]);
+  tag(add(g, S(hr, 10, 8), o.headColor ?? color, [hx, hy, 0]), 'head');
   if (o.face) add(g, S(hr * 0.7, 10, 8), o.face, [hx + hr * 0.45, hy, 0], [0.5, 0.9, 1.15]);
   eyes(g, hx, hy, hr, { spread: o.face ? 0.42 : 0.5, up: 0.22, size: o.face ? 0.28 : 0.22 });
   const beakLen = o.beakLen ?? 0.1;
   const beakR = o.beakR ?? 0.03;
-  add(g, K(beakR, beakLen, 6), o.beak ?? '#f2a65a', [hx + hr * 0.92 + beakLen * 0.4, hy - hr * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2]);
+  tag(add(g, K(beakR, beakLen, 6), o.beak ?? '#f2a65a', [hx + hr * 0.92 + beakLen * 0.4, hy - hr * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2]), 'beak');
   if (o.tipColor) add(g, K(beakR * 0.5, beakLen * 0.35, 6), o.tipColor, [hx + hr * 0.92 + beakLen * 0.82, hy - hr * 0.12, 0], [1, 1, 0.8], [0, 0, -Math.PI / 2]);
   if (o.tufts) sides((s) => add(g, K(hr * 0.25, hr * 0.6, 4), color, [hx - hr * 0.2, hy + hr * 0.9, s * hr * 0.55], [1, 1, 0.6], [s * 0.35, 0, 0]));
   if (o.crest) add(g, K(hr * 0.3, hr * 0.8, 4), o.crest, [hx - hr * 0.5, hy + hr * 0.6, 0], [1, 1, 0.5], [0, 0, 0.9]);
   const wing = o.wings ?? color;
   if (o.flippers) {
-    sides((s) => add(g, S(1, 8, 6), wing, [0, base + h * 0.42, s * w * 0.95], [w * 0.38, h * 0.32, 0.025], [s * -0.2, 0, 0.25]));
+    sides((s) => tag(add(g, S(1, 8, 6), wing, [0, base + h * 0.42, s * w * 0.95], [w * 0.38, h * 0.32, 0.025], [s * -0.2, 0, 0.25]), 'wings', s));
   } else {
-    sides((s) => add(g, S(1, 10, 6), wing, [-w * 0.2, base + h * 0.5, s * w * 0.82], [w * 0.85, h * 0.3, 0.035], [s * -0.12, 0, 0.18]));
+    sides((s) => tag(add(g, S(1, 10, 6), wing, [-w * 0.2, base + h * 0.5, s * w * 0.82], [w * 0.85, h * 0.3, 0.035], [s * -0.12, 0, 0.18]), 'wings', s));
   }
-  if (o.tail) add(g, K(w * 0.4, h * 0.35, 4), wing, [-w * 1.05, base + h * 0.3, 0], [1, 1, 0.5], [0, 0, 2.2]);
+  if (o.tail) tag(add(g, K(w * 0.4, h * 0.35, 4), wing, [-w * 1.05, base + h * 0.3, 0], [1, 1, 0.5], [0, 0, 2.2]), 'tail');
   const foot = o.feet ?? '#f2a65a';
-  if (legs) sides((s) => add(g, C(0.016, 0.016, legs + 0.04, 5), foot, [0, legs / 2, s * w * 0.4]));
-  sides((s) => add(g, B(0.07, 0.02, 0.045), foot, [w * 0.35, 0.01, s * w * 0.4]));
+  if (legs) sides((s) => tag(add(g, C(0.016, 0.016, legs + 0.04, 5), foot, [0, legs / 2, s * w * 0.4]), 'legs', s));
+  sides((s) => tag(add(g, B(0.07, 0.02, 0.045), foot, [w * 0.35, 0.01, s * w * 0.4]), 'feet', s));
 }
 
 // ---------- sitting climbers: monkey, sloth, koala ----------
 function primate(g, o) {
   const { color } = o;
   const r = o.r ?? 0.13;
-  add(g, S(r, 10, 8), color, [0, r * 1.2, 0], [1, 1.2, 1]);
+  tag(add(g, S(r, 10, 8), color, [0, r * 1.2, 0], [1, 1.2, 1]), 'body');
   add(g, S(r * 0.7, 10, 8), o.face ?? color, [r * 0.45, r * 1.1, 0], [0.45, 0.9, 0.85]);
   const hr = r * 0.78;
   const hx = r * 0.15;
   const hy = r * 2.55;
-  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
+  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
   add(g, S(hr * 0.72, 10, 8), o.face ?? color, [hx + hr * 0.5, hy - hr * 0.05, 0], [0.5, 0.85, 1.05]);
   if (o.mask) sides((s) => add(g, S(hr * 0.3, 8, 6), o.mask, [hx + hr * 0.72, hy + hr * 0.18, s * hr * 0.38], [0.5, 0.7, 1.2]));
   eyes(g, hx, hy, hr, { spread: 0.38, up: 0.2, size: 0.2 });
-  if (o.bigNose) add(g, S(hr * 0.24, 8, 6), INK, [hx + hr * 1.0, hy - hr * 0.2, 0], [0.9, 1.3, 1]);
-  else nose(g, hx + hr * 1.0, hy - hr * 0.25, hr * 0.12);
+  if (o.bigNose) tag(add(g, S(hr * 0.24, 8, 6), INK, [hx + hr * 1.0, hy - hr * 0.2, 0], [0.9, 1.3, 1]), 'nose');
+  else tag(nose(g, hx + hr * 1.0, hy - hr * 0.25, hr * 0.12), 'nose');
   const ear = o.ear ?? 'round';
   sides((s) => {
-    if (ear === 'round') add(g, S(hr * 0.32, 8, 6), o.face ?? color, [hx - hr * 0.1, hy + hr * 0.35, s * hr * 0.95], [0.5, 1, 1]);
-    if (ear === 'fluffy') add(g, S(hr * 0.5, 8, 6), color, [hx - hr * 0.15, hy + hr * 0.6, s * hr * 0.95], [0.6, 1, 1]);
+    if (ear === 'round') tag(add(g, S(hr * 0.32, 8, 6), o.face ?? color, [hx - hr * 0.1, hy + hr * 0.35, s * hr * 0.95], [0.5, 1, 1]), 'ears', s);
+    if (ear === 'fluffy') tag(add(g, S(hr * 0.5, 8, 6), color, [hx - hr * 0.15, hy + hr * 0.6, s * hr * 0.95], [0.6, 1, 1]), 'ears', s);
   });
   const arm = o.arms === 'long' ? 0.32 : 0.2;
   sides((s) => {
     add(g, C(0.025, 0.028, arm, 6), color, [r * 0.55, r * 1.3, s * r * 0.85], [1, 1, 1], [s * 0.2, 0, -0.9]);
-    add(g, C(0.03, 0.032, 0.14, 6), color, [r * 0.55, r * 0.35, s * r * 0.5], [1, 1, 1], [0, 0, -1.3]);
+    tag(add(g, C(0.03, 0.032, 0.14, 6), color, [r * 0.55, r * 0.35, s * r * 0.5], [1, 1, 1], [0, 0, -1.3]), 'legs', s);
   });
-  if (o.tail) add(g, new THREE.TorusGeometry(r * 0.75, 0.018, 5, 12, Math.PI * 1.3), color, [-r * 1.2, r * 1.1, 0], [1, 1, 1], [0, 0, 0.9]);
+  if (o.tail) tag(add(g, new THREE.TorusGeometry(r * 0.75, 0.018, 5, 12, Math.PI * 1.3), color, [-r * 1.2, r * 1.1, 0], [1, 1, 1], [0, 0, 0.9]), 'tail');
 }
 
 // ---------- upright on big feet: kangaroo, meerkat ----------
@@ -224,23 +230,23 @@ function hopper(g, o) {
   const { color } = o;
   const h = o.h ?? 0.55;
   const w = o.w ?? 0.15;
-  add(g, S(1, 12, 9), color, [0, h * 0.45, 0], [w, h * 0.42, w * 0.85], [0, 0, -0.18]);
+  tag(add(g, S(1, 12, 9), color, [0, h * 0.45, 0], [w, h * 0.42, w * 0.85], [0, 0, -0.18]), 'body');
   if (o.belly) add(g, S(1, 10, 8), o.belly, [w * 0.4, h * 0.42, 0], [w * 0.65, h * 0.32, w * 0.7], [0, 0, -0.18]);
   const hr = o.head ?? w * 0.62;
   const hx = w * 0.45;
   const hy = h * 0.9 + hr * 0.3;
-  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
-  add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [hx + hr * 0.75, hy - hr * 0.25, 0], [1.2, 0.8, 0.9]);
+  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
+  tag(add(g, S(hr * 0.55, 8, 6), o.muzzle ?? color, [hx + hr * 0.75, hy - hr * 0.25, 0], [1.2, 0.8, 0.9]), 'nose');
   nose(g, hx + hr * 1.35, hy - hr * 0.15, hr * 0.14);
   if (o.mask) sides((s) => add(g, S(hr * 0.28, 8, 6), o.mask, [hx + hr * 0.62, hy + hr * 0.24, s * hr * 0.48], [0.8, 1.1, 0.6]));
   eyes(g, hx, hy, hr, { spread: 0.5, up: 0.3 });
   const earLen = o.ears ?? 1.2;
-  sides((s) => add(g, K(hr * 0.3, hr * earLen, 5), color, [hx - hr * 0.2, hy + hr * (0.6 + earLen * 0.4), s * hr * 0.45], [1, 1, 0.55], [s * 0.2, 0, 0]));
+  sides((s) => tag(add(g, K(hr * 0.3, hr * earLen, 5), color, [hx - hr * 0.2, hy + hr * (0.6 + earLen * 0.4), s * hr * 0.45], [1, 1, 0.55], [s * 0.2, 0, 0]), 'ears', s));
   sides((s) => add(g, C(0.018, 0.02, h * 0.28, 5), color, [w * 0.75, h * 0.62, s * w * 0.55], [1, 1, 1], [0, 0, -0.6]));
   const foot = o.feet ?? 0.18;
-  sides((s) => add(g, B(foot, 0.04, 0.06), color, [w * 0.2, 0.02, s * w * 0.45]));
+  sides((s) => tag(add(g, B(foot, 0.04, 0.06), color, [w * 0.2, 0.02, s * w * 0.45]), 'feet', s));
   const tail = o.tail ?? 0.4;
-  stick(g, tail * 0.13, 0.02, [-w * 0.5, h * 0.3, 0], [-w - tail * 0.8, 0.02, 0], color);
+  tag(stick(g, tail * 0.13, 0.02, [-w * 0.5, h * 0.3, 0], [-w - tail * 0.8, 0.02, 0], color), 'tail');
 }
 
 // ---------- lying on flippers: walrus, seal ----------
@@ -248,17 +254,17 @@ function seal(g, o) {
   const { color } = o;
   const len = o.len ?? 0.6;
   const h = o.h ?? 0.22;
-  add(g, S(1, 12, 9), color, [0, h * 0.5, 0], [len / 2, h / 2, h * 0.6]);
+  tag(add(g, S(1, 12, 9), color, [0, h * 0.5, 0], [len / 2, h / 2, h * 0.6]), 'body');
   const hr = o.head ?? h * 0.55;
   const hx = len * 0.48;
   const hy = h * 0.85;
-  add(g, S(hr, 10, 8), color, [hx, hy, 0]);
-  add(g, S(hr * 0.6, 8, 6), o.muzzle ?? color, [hx + hr * 0.7, hy - hr * 0.3, 0], [1, 0.8, 1.2]);
+  tag(add(g, S(hr, 10, 8), color, [hx, hy, 0]), 'head');
+  tag(add(g, S(hr * 0.6, 8, 6), o.muzzle ?? color, [hx + hr * 0.7, hy - hr * 0.3, 0], [1, 0.8, 1.2]), 'nose');
   nose(g, hx + hr * 1.2, hy - hr * 0.15, hr * 0.14);
   eyes(g, hx, hy, hr, { spread: 0.5, up: 0.3 });
-  if (o.tusks) sides((s) => add(g, K(0.02, 0.16, 5), '#f4efe2', [hx + hr * 0.75, hy - hr * 0.95, s * hr * 0.28], [1, 1, 1], [Math.PI, 0, 0]));
-  sides((s) => add(g, S(1, 8, 6), color, [len * 0.2, 0.04, s * h * 0.6], [0.1, 0.025, 0.07], [0, s * 0.6, 0]));
-  sides((s) => add(g, S(1, 8, 6), color, [-len * 0.52, 0.04, s * 0.05], [0.09, 0.025, 0.06], [0, s * -0.5, 0]));
+  if (o.tusks) sides((s) => tag(add(g, K(0.02, 0.16, 5), '#f4efe2', [hx + hr * 0.75, hy - hr * 0.95, s * hr * 0.28], [1, 1, 1], [Math.PI, 0, 0]), 'tusks', s));
+  sides((s) => tag(add(g, S(1, 8, 6), color, [len * 0.2, 0.04, s * h * 0.6], [0.1, 0.025, 0.07], [0, s * 0.6, 0]), 'legs', s));
+  sides((s) => tag(add(g, S(1, 8, 6), color, [-len * 0.52, 0.04, s * 0.05], [0.09, 0.025, 0.06], [0, s * -0.5, 0]), 'tail', s));
 }
 
 // ---------- whales ----------
@@ -266,12 +272,12 @@ function whale(g, o) {
   const { color } = o;
   const len = o.len ?? 1.2;
   const h = len * 0.26;
-  add(g, S(1, 14, 10), color, [0, 0, 0], [len / 2, h / 2, h * 0.62]);
+  tag(add(g, S(1, 14, 10), color, [0, 0, 0], [len / 2, h / 2, h * 0.62]), 'body');
   if (o.belly) add(g, S(1, 12, 8), o.belly, [len * 0.06, -h * 0.18, 0], [len * 0.4, h * 0.34, h * 0.5]);
-  sides((s) => add(g, S(1, 8, 6), color, [-len * 0.56, h * 0.08, s * h * 0.35], [0.06, 0.02, h * 0.42], [0, s * 0.4, 0]));
-  add(g, K(h * 0.14, h * 0.3, 4), color, [-len * 0.22, h * 0.52, 0], [1, 1, 0.35], [0, 0, 0.5]);
+  sides((s) => tag(add(g, S(1, 8, 6), color, [-len * 0.56, h * 0.08, s * h * 0.35], [0.06, 0.02, h * 0.42], [0, s * 0.4, 0]), 'tail', s));
+  tag(add(g, K(h * 0.14, h * 0.3, 4), color, [-len * 0.22, h * 0.52, 0], [1, 1, 0.35], [0, 0, 0.5]), 'fins');
   eyes(g, len * 0.34, -h * 0.02, h * 0.42, { spread: 0.9, up: 0.05, size: 0.14 });
-  if (o.tusk) add(g, K(0.018, len * 0.5, 6), '#f4efe2', [len * 0.72, h * 0.05, 0], [1, 1, 1], [0, 0, -Math.PI / 2]);
+  if (o.tusk) tag(add(g, K(0.018, len * 0.5, 6), '#f4efe2', [len * 0.72, h * 0.05, 0], [1, 1, 1], [0, 0, -Math.PI / 2]), 'tusks');
   if (o.spots) for (let i = 0; i < 6; i++) add(g, S(0.025, 6, 4), o.spots, [-len * 0.3 + i * len * 0.1, h * 0.42 - (i % 2) * 0.02, (i % 3 - 1) * h * 0.2], [1.3, 0.35, 1]);
 }
 
@@ -281,29 +287,29 @@ function fish(g, o) {
   const len = o.len ?? 0.3;
   const h = o.h ?? len * 0.55;
   const w = o.w ?? h * 0.5;
-  add(g, S(1, 12, 9), color, [0, 0, 0], [len / 2, h / 2, w / 2]);
+  tag(add(g, S(1, 12, 9), color, [0, 0, 0], [len / 2, h / 2, w / 2]), 'body');
   if (o.belly) add(g, S(1, 10, 8), o.belly, [len * 0.05, -h * 0.2, 0], [len * 0.4, h * 0.3, w * 0.45]);
   if (o.stripes) for (const x of [0.2, -0.12]) ring(g, o.stripes, [0, 0], [len / 2, h / 2, w / 2], x * len, len * 0.045);
-  add(g, K(h * 0.42, len * 0.32, 4), o.fins ?? color, [-len * 0.6, 0, 0], [1, 1, 0.3], [0, 0, Math.PI / 2]);
+  tag(add(g, K(h * 0.42, len * 0.32, 4), o.fins ?? color, [-len * 0.6, 0, 0], [1, 1, 0.3], [0, 0, Math.PI / 2]), 'tail');
   add(g, K(h * 0.2, h * (o.tall ? 0.75 : 0.45), 4), o.fins ?? color, [len * 0.02, h * (o.tall ? 0.72 : 0.55), 0], [1, 1, 0.3], [0, 0, 0.4]);
-  sides((s) => add(g, S(1, 6, 4), o.fins ?? color, [len * 0.12, -h * 0.2, s * w * 0.5], [len * 0.12, 0.012, h * 0.2], [0, s * 0.5, 0]));
+  sides((s) => tag(add(g, S(1, 6, 4), o.fins ?? color, [len * 0.12, -h * 0.2, s * w * 0.5], [len * 0.12, 0.012, h * 0.2], [0, s * 0.5, 0]), 'fins', s));
   const eyeR = o.bulgy ? 0.5 : 0.36;
   eyes(g, len * 0.3, o.bulgy ? h * 0.35 : h * 0.05, h * 0.5, { spread: o.bulgy ? 0.55 : 0.82, up: o.bulgy ? 0.6 : 0.15, size: eyeR });
-  if (o.walker) sides((s) => add(g, C(0.02, 0.025, h * 0.6, 5), o.fins ?? color, [len * 0.2, -h * 0.5, s * w * 0.55], [1, 1, 1], [s * 0.4, 0, 0.3]));
+  if (o.walker) sides((s) => tag(add(g, C(0.02, 0.025, h * 0.6, 5), o.fins ?? color, [len * 0.2, -h * 0.5, s * w * 0.55], [1, 1, 1], [s * 0.4, 0, 0.3]), 'fins', s));   // walking fins win
 }
 
 function seahorse(g, o) {
   const { color } = o;
   const r = o.r ?? 0.06;
   const spine = [[0, 0.1], [0.03, 0.18], [0.04, 0.26], [0.02, 0.34], [-0.01, 0.41]];
-  spine.forEach(([x, y], i) => add(g, S(r * (1 - Math.abs(i - 2) * 0.12), 9, 7), color, [x, y, 0]));
-  add(g, new THREE.TorusGeometry(0.045, 0.02, 5, 10, Math.PI * 1.5), color, [-0.03, 0.05, 0], [1, 1, 1], [0, 0, 1.2]);
+  spine.forEach(([x, y], i) => tag(add(g, S(r * (1 - Math.abs(i - 2) * 0.12), 9, 7), color, [x, y, 0]), 'body', i === 2 ? 1 : 0));
+  tag(add(g, new THREE.TorusGeometry(0.045, 0.02, 5, 10, Math.PI * 1.5), color, [-0.03, 0.05, 0], [1, 1, 1], [0, 0, 1.2]), 'tail');
   const hx = 0.02;
   const hy = 0.47;
-  add(g, S(r * 0.9, 9, 7), color, [hx, hy, 0]);
-  add(g, C(0.016, 0.022, 0.1, 6), color, [hx + 0.08, hy - 0.02, 0], [1, 1, 1], [0, 0, Math.PI / 2 - 0.2]);
+  tag(add(g, S(r * 0.9, 9, 7), color, [hx, hy, 0]), 'head');
+  tag(add(g, C(0.016, 0.022, 0.1, 6), color, [hx + 0.08, hy - 0.02, 0], [1, 1, 1], [0, 0, Math.PI / 2 - 0.2]), 'nose');
   add(g, K(r * 0.35, r * 0.9, 4), o.fins ?? color, [hx - 0.02, hy + r * 0.9, 0], [1, 1, 0.5]);
-  add(g, K(r * 0.5, r * 1.1, 4), o.fins ?? color, [-0.05, 0.28, 0], [1, 1, 0.3], [0, 0, 1.6]);
+  tag(add(g, K(r * 0.5, r * 1.1, 4), o.fins ?? color, [-0.05, 0.28, 0], [1, 1, 0.3], [0, 0, 1.6]), 'fins');
   eyes(g, hx, hy, r * 0.9, { spread: 0.6, up: 0.2, size: 0.3 });
 }
 
@@ -314,20 +320,20 @@ function reptile(g, o) {
   const h = o.h ?? 0.1;
   const w = o.w ?? 0.18;
   const leg = h * 0.6;
-  add(g, S(1, 12, 8), color, [0, leg + h * 0.4, 0], [len * 0.32, h * 0.5, w * 0.5]);
+  tag(add(g, S(1, 12, 8), color, [0, leg + h * 0.4, 0], [len * 0.32, h * 0.5, w * 0.5]), 'body');
   if (o.belly) add(g, S(1, 10, 6), o.belly, [0, leg + h * 0.2, 0], [len * 0.28, h * 0.3, w * 0.42]);
-  add(g, K(w * 0.35, len * 0.55, 6), color, [-len * 0.55, leg + h * 0.3, 0], [1, 1, 0.6], [0, 0, Math.PI / 2]);
+  tag(add(g, K(w * 0.35, len * 0.55, 6), color, [-len * 0.55, leg + h * 0.3, 0], [1, 1, 0.6], [0, 0, Math.PI / 2]), 'tail');
   const snout = o.snout ?? 0.3;
   const hx = len * 0.38;
   const hy = leg + h * 0.5;
-  add(g, S(1, 10, 7), color, [hx, hy, 0], [h * 0.9 + snout * 0.25, h * 0.55, w * 0.38]);
+  tag(add(g, S(1, 10, 7), color, [hx, hy, 0], [h * 0.9 + snout * 0.25, h * 0.55, w * 0.38]), 'head');
   sides((s) => {
     add(g, S(h * 0.2, 7, 5), color, [hx - h * 0.1, hy + h * 0.4, s * w * 0.18]);
-    add(g, S(h * 0.13, 7, 5), INK, [hx - h * 0.02, hy + h * 0.5, s * w * 0.2]);
+    tag(add(g, S(h * 0.13, 7, 5), INK, [hx - h * 0.02, hy + h * 0.5, s * w * 0.2]), 'eyes', s);
     add(g, S(h * 0.05, 5, 4), SHINE, [hx + h * 0.06, hy + h * 0.56, s * w * 0.21]);
   });
   for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
-    add(g, C(0.022, 0.018, w * 0.5, 5), color, [sx * len * 0.18, leg * 0.6, sz * w * 0.55], [1, 1, 1], [sz * 1.1, 0, 0]);
+    tag(add(g, C(0.022, 0.018, w * 0.5, 5), color, [sx * len * 0.18, leg * 0.6, sz * w * 0.55], [1, 1, 1], [sz * 1.1, 0, 0]), 'legs', sx + sz - 1);
   }
   if (o.ridges) for (let i = 0; i < 7; i++) add(g, K(0.018, 0.04, 4), o.ridges, [len * 0.2 - i * len * 0.1, leg + h * 0.88 - Math.max(0, i - 3) * 0.012, 0]);
 }
@@ -336,7 +342,7 @@ function turtle(g, o) {
   const { color } = o;
   const r = o.r ?? 0.18;
   const shell = new THREE.SphereGeometry(r, 12, 7, 0, Math.PI * 2, 0, Math.PI / 2);
-  add(g, shell, color, [0, r * 0.2, 0], [1.2, 0.75, 1]);
+  tag(add(g, shell, color, [0, r * 0.2, 0], [1.2, 0.75, 1]), 'shell');
   add(g, C(r * 1.2, r * 1.2, 0.03, 12), o.belly ?? color, [0, r * 0.2, 0], [1, 1, 0.85]);
   for (let i = 0; i < 5; i++) {
     const a = (i / 5) * Math.PI * 2;
@@ -345,24 +351,24 @@ function turtle(g, o) {
   add(g, S(r * 0.3, 6, 4), o.plates ?? color, [0, r * 0.93, 0], [1, 0.3, 1]);
   const skin = o.skin ?? '#9bbf7a';
   const hr = r * 0.32;
-  add(g, S(hr, 9, 7), skin, [r * 1.3, r * 0.32, 0], [1.2, 1, 1]);
+  tag(add(g, S(hr, 9, 7), skin, [r * 1.3, r * 0.32, 0], [1.2, 1, 1]), 'head');
   eyes(g, r * 1.3, r * 0.32, hr, { spread: 0.55, up: 0.3, size: 0.24 });
   const limb = o.flippers ? [r * 0.55, 0.02, r * 0.22] : [r * 0.22, r * 0.16, r * 0.22];
   for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
-    add(g, S(1, 7, 5), skin, [sx * r * 0.7, r * 0.12, sz * r * 0.85], limb, [0, sz * sx * (o.flippers ? -0.6 : 0), 0]);
+    tag(add(g, S(1, 7, 5), skin, [sx * r * 0.7, r * 0.12, sz * r * 0.85], limb, [0, sz * sx * (o.flippers ? -0.6 : 0), 0]), 'legs', sx + sz - 1);
   }
 }
 
 function frog(g, o) {
   const { color } = o;
   const r = o.r ?? 0.11;
-  add(g, S(r, 10, 8), color, [0, r * 0.65, 0], [1.2, 0.75, 1]);
+  tag(add(g, S(r, 10, 8), color, [0, r * 0.65, 0], [1.2, 0.75, 1]), 'body');
   if (o.belly) add(g, S(r * 0.8, 10, 8), o.belly, [r * 0.3, r * 0.5, 0], [1, 0.6, 0.9]);
   sides((s) => {
     add(g, S(r * 0.38, 8, 6), color, [r * 0.55, r * 1.15, s * r * 0.45]);
-    add(g, S(r * 0.24, 8, 6), INK, [r * 0.72, r * 1.22, s * r * 0.5]);
+    tag(add(g, S(r * 0.24, 8, 6), INK, [r * 0.72, r * 1.22, s * r * 0.5]), 'eyes', s);
     add(g, S(r * 0.09, 5, 4), SHINE, [r * 0.86, r * 1.3, s * r * 0.52]);
-    add(g, S(1, 8, 6), color, [-r * 0.55, r * 0.3, s * r * 0.75], [r * 0.6, r * 0.3, r * 0.35]);
+    tag(add(g, S(1, 8, 6), color, [-r * 0.55, r * 0.3, s * r * 0.75], [r * 0.6, r * 0.3, r * 0.35]), 'legs', s);
     add(g, C(0.016, 0.016, r * 0.6, 5), color, [r * 0.75, r * 0.25, s * r * 0.55], [1, 1, 1], [0, 0, 0.3]);
   });
   add(g, B(r * 0.05, r * 0.03, r * 0.9), INK, [r * 1.17, r * 0.6, 0]);
@@ -372,15 +378,15 @@ function frog(g, o) {
 function hedgehog(g, o) {
   const { color } = o;
   const r = o.r ?? 0.13;
-  add(g, S(r, 10, 8), color, [0, r * 0.75, 0], [1.2, 0.85, 1]);
+  tag(add(g, S(r, 10, 8), color, [0, r * 0.75, 0], [1.2, 0.85, 1]), 'body');
   for (let i = 0; i < 14; i++) {
     const a = (i / 14) * Math.PI * 2;
     const up = 0.3 + (i % 3) * 0.25;
     const dir = new THREE.Vector3(-Math.abs(Math.cos(a)) * 0.6 - 0.2, up, Math.sin(a)).normalize();
-    const spike = add(g, K(0.03, 0.09, 4), o.spikes ?? color, [dir.x * r * 1.05, r * 0.75 + dir.y * r * 0.8, dir.z * r * 0.9]);
+    const spike = tag(add(g, K(0.03, 0.09, 4), o.spikes ?? color, [dir.x * r * 1.05, r * 0.75 + dir.y * r * 0.8, dir.z * r * 0.9]), 'spikes', i === 5 ? 1 : 0);
     spike.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
   }
-  add(g, K(r * 0.42, r * 0.8, 7), o.face ?? color, [r * 1.15, r * 0.6, 0], [1, 1, 1], [0, 0, -Math.PI / 2]);
+  tag(add(g, K(r * 0.42, r * 0.8, 7), o.face ?? color, [r * 1.15, r * 0.6, 0], [1, 1, 1], [0, 0, -Math.PI / 2]), 'head');
   nose(g, r * 1.55, r * 0.6, r * 0.12);
   eyes(g, r * 0.95, r * 0.75, r * 0.4, { spread: 0.6, up: 0.35, size: 0.28 });
 }
@@ -389,9 +395,9 @@ function insect(g, o) {
   const { color } = o;
   const wings = o.wings ?? '#e8f3f7';
   if (o.kind === 'butterfly') {
-    add(g, C(0.014, 0.014, 0.16, 5), INK, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
+    tag(add(g, C(0.014, 0.014, 0.16, 5), INK, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), 'body');
     sides((s) => {
-      add(g, S(1, 10, 6), wings, [0.03, 0.005, s * 0.1], [0.08, 0.01, 0.1], [0, s * 0.3, 0]);
+      tag(add(g, S(1, 10, 6), wings, [0.03, 0.005, s * 0.1], [0.08, 0.01, 0.1], [0, s * 0.3, 0]), 'wings', s);
       add(g, S(1, 10, 6), o.wings2 ?? wings, [-0.05, 0.004, s * 0.07], [0.055, 0.01, 0.065], [0, s * -0.4, 0]);
       add(g, S(0.018, 6, 4), o.dots ?? SHINE, [0.05, 0.015, s * 0.14]);
       add(g, C(0.004, 0.004, 0.08, 4), INK, [0.1, 0.03, s * 0.025], [1, 1, 1], [s * 0.4, 0, -1.1]);
@@ -399,12 +405,12 @@ function insect(g, o) {
     eyes(g, 0.08, 0, 0.02, { spread: 0.7, up: 0.1, size: 0.5 });
     return;
   }
-  add(g, C(0.014, 0.01, 0.22, 5), color, [-0.1, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
-  add(g, S(0.03, 8, 6), color, [0.02, 0, 0], [1.3, 1, 1]);
-  add(g, S(0.025, 8, 6), color, [0.07, 0.005, 0]);
+  tag(add(g, C(0.014, 0.01, 0.22, 5), color, [-0.1, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]), 'tail');
+  tag(add(g, S(0.03, 8, 6), color, [0.02, 0, 0], [1.3, 1, 1]), 'body');
+  tag(add(g, S(0.025, 8, 6), color, [0.07, 0.005, 0]), 'head');
   eyes(g, 0.07, 0.005, 0.025, { spread: 0.6, up: 0.2, size: 0.55 });
   sides((s) => {
-    add(g, S(1, 8, 4), wings, [0.03, 0.02, s * 0.1], [0.025, 0.004, 0.1], [0, s * 0.25, 0]);
+    tag(add(g, S(1, 8, 4), wings, [0.03, 0.02, s * 0.1], [0.025, 0.004, 0.1], [0, s * 0.25, 0]), 'wings', s);
     add(g, S(1, 8, 4), wings, [-0.01, 0.02, s * 0.09], [0.022, 0.004, 0.09], [0, s * -0.25, 0]);
   });
 }
@@ -412,6 +418,32 @@ function insect(g, o) {
 /** Body plans by name. Each builds into a group from its parameters. */
 export const PLANS = { quad, bird, primate, hopper, seal, whale, fish, seahorse, reptile, turtle, frog, hedgehog, insect };
 
+// Where each Look inside spot is on an animal: the named parts to try, in order. `part:top` is the top of a part (its back),
+// `part:bottom` its underside (the belly), `part:low` the bottom of a limb (the feet); otherwise a part's middle.
+const SPOTS = {
+  head: ['head', 'eyes'], eyes: ['eyes'], ears: ['ears'], nose: ['nose', 'beak'], beak: ['beak', 'nose'], neck: ['neck'],
+  back: ['body:top', 'shell:top'], belly: ['body:bottom', 'shell:bottom'], legs: ['legs', 'feet'], feet: ['feet', 'legs:low'],
+  tail: ['tail'], wings: ['wings'], fins: ['fins'], shell: ['shell'], hump: ['hump'], trunk: ['trunk'], tusks: ['tusks'],
+  antlers: ['antlers'], mane: ['mane'], spikes: ['spikes'],
+};
+
+/** A spot on an animal (a group from buildAnimal, not moved): a point in its space, or null when it has none of the parts. */
+export function spotOf(animal, spot) {
+  animal.updateMatrixWorld(true);
+  const toAnimal = animal.matrixWorld.clone().invert();
+  for (const candidate of SPOTS[spot] ?? []) {
+    const [name, where] = candidate.split(':');
+    const part = animal.getObjectByName(name);
+    if (!part) continue;
+    const box = new THREE.Box3().setFromObject(part);
+    const point = box.getCenter(new THREE.Vector3());
+    if (where === 'top') point.y = box.max.y;
+    if (where === 'bottom' || where === 'low') point.y = box.min.y + (where === 'low' ? 0.02 : 0);
+    return point.applyMatrix4(toAnimal);
+  }
+  return null;
+}
+
 /** The animal as a group of plain meshes (for the animal page, where parts may move on their own later). */
 export function buildAnimal(body) {
   const plan = PLANS[body.plan];
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/animal-plans.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1112 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "Animal bodies: named parts and spotOf, for Look inside"
```

---

## Task 5: A habitat's plinth

An animal stands on a round piece of its habitat: `buildPlinth({ ground, props })` paints the grass its habitat's colour and puts three of the habitat's props round the back, clear of the animal and Ola (sea habitats: in the water round the sand bank). The props are one merged group named `Props`, so Hide it can swap them (`plinthProps`). A sea anemone joins the prop kinds, for the clownfish.

**Files:**
- Modify: `src/habitats/props.js`, `src/things/plinth.js`
- Test: `tests/unit/thing-scene.test.js`

- [ ] **Step 1: Write the failing tests.**

Apply to `tests/unit/thing-scene.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/thing-scene.test.js b/tests/unit/thing-scene.test.js
index 4f57c75..3c40cbe 100644
--- a/tests/unit/thing-scene.test.js
+++ b/tests/unit/thing-scene.test.js
@@ -70,6 +70,40 @@ describe('buildPlinth', () => {
   });
 });
 
+describe('buildPlinth for an animal', () => {
+  it('takes its habitat’s ground colour and three of its props instead of the trees', () => {
+    const plinth = buildPlinth({ ground: '#dcc66c', props: 'acacia' });
+    const grass = plinth.getObjectByName('Grass');
+    const savanna = new THREE.Color('#dcc66c');
+    expect(grass.material[0].color.r).toBeGreaterThan(grass.material[0].color.b);   // sandy yellow, not Nature's green
+    expect(grass.material[0].color.getHexString()).not.toBe(savanna.getHexString()); // softened, like every colour
+    const props = plinth.getObjectByName('Props');
+    expect(props).toBeTruthy();
+    const box = new THREE.Box3().setFromObject(props);
+    expect(box.max.y).toBeGreaterThan(0.6);                                          // tall acacias
+    expect(Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z)).toBeLessThan(2.9); // on the plinth
+  });
+
+  it('keeps props round the back, clear of the animal in the middle and of Ola in front on the right', () => {
+    const props = buildPlinth({ ground: '#82c06c', props: 'reeds' }).getObjectByName('Props');
+    props.updateMatrixWorld(true);
+    const pos = props.children[0].geometry.getAttribute('position');
+    const p = new THREE.Vector3();
+    for (let i = 0; i < pos.count; i += 7) {
+      p.fromBufferAttribute(pos, i);
+      expect(Math.hypot(p.x, p.z)).toBeGreaterThan(1.7);
+      expect(p.distanceTo(new THREE.Vector3(2.0, p.y, 0.4))).toBeGreaterThan(1);
+    }
+  });
+
+  it('puts a sea habitat’s props in the water round the sand bank', () => {
+    const plinth = buildPlinth({ land: false, bank: new THREE.Vector3(2, 0, 0.5), props: 'coral' });
+    const box = new THREE.Box3().setFromObject(plinth.getObjectByName('Props'));
+    expect(box.min.y).toBeLessThan(SEA_Y);
+    expect(plinth.getObjectByName('Grass')).toBeUndefined();
+  });
+});
+
 /** The scaled resting size of a thing on its stage: radius from the middle, height above the ground. */
 function stageSize(view, slug) {
   const model = view.scene.getObjectByName(`Thing:${slug}`);
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/thing-scene.test.js`
Expected: FAIL. Three tests fail: the plinth has Nature's green grass and trees.

- [ ] **Step 3: Write the code.**

Apply to `src/habitats/props.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/habitats/props.js b/src/habitats/props.js
index 2692500..1d359e8 100644
--- a/src/habitats/props.js
+++ b/src/habitats/props.js
@@ -77,6 +77,13 @@ export const PROP_KINDS = {
   },
   coral: (g, rand) => add(g, S(0.13, 6, 5), ['#f7a3b4', '#f6bd6a', '#c7a6f0', '#f28b7e'][Math.floor(rand() * 4)], [0, 0.05, 0], [1, 0.7 + rand() * 0.8, 1]),
   floe: (g, rand) => add(g, C(0.34, 0.38, 0.08, 7), '#f4f8fb', [0, 0, 0], [1, 1, 0.8 + rand() * 0.3], [0, rand() * 3, 0]),
+  anemone: (g, rand) => {              // a sea anemone, for the clownfish's Hide it (not on the island)
+    add(g, C(0.1, 0.12, 0.08, 8), '#c77fb0', [0, 0.02, 0]);
+    for (let i = 0; i < 9; i++) {
+      const a = (i / 9) * Math.PI * 2;
+      add(g, C(0.012, 0.02, 0.2 + rand() * 0.08, 5), '#f4a0c8', [Math.cos(a) * 0.07, 0.14, Math.sin(a) * 0.07], [1, 1, 1], [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]);
+    }
+  },
   fern: (g, rand) => {                 // low jungle plants between the few giant trees
     for (let i = 0; i < 3; i++) {
       const a = (i / 3) * Math.PI * 2 + rand();
```

Apply to `src/things/plinth.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/things/plinth.js b/src/things/plinth.js
index 93622c4..eb2d5aa 100644
--- a/src/things/plinth.js
+++ b/src/things/plinth.js
@@ -3,6 +3,8 @@ import * as THREE from 'three';
 import { SAND_R, GRASS_R, SEA_Y, islandShape } from '../island/shape.js';
 import { mergeByMaterial } from '../core/merge.js';
 import { soften } from '../core/soften.js';
+import { seeded } from '../core/random.js';
+import { PROP_KINDS } from '../habitats/props.js';
 
 const RADIUS = 3.1;                // the round sea tile: round, so no corner is cut off when it turns
 const SHRINK = 2.75 / SAND_R;      // the island outline, shrunk to a plinth (sand radius about 2.75)
@@ -62,17 +64,41 @@ const TREES = [[150, 1.0], [200, 1.2], [245, 0.9], [300, 1.1]];
 const BUSHES = [75, 105];
 const around = (deg, r) => [Math.cos(THREE.MathUtils.degToRad(deg)) * r, -Math.sin(THREE.MathUtils.degToRad(deg)) * r];
 
+// A habitat's props on an animal's plinth (spec Animals §6): three, round the back, clear of the animal and of Ola.
+const PROP_SPOTS = { land: [[150, 2.1], [215, 2.2], [285, 2.05]], sea: [[135, 2.45], [195, 2.6], [255, 2.45]] };
+const PROP_SCALE = 1.6;   // the island's props are sized for the small island animals
+
+/** Three props of a habitat's kind (see PROP_KINDS), merged, named 'Props'. Sea props float or poke out of the water. */
+export function plinthProps(kind, { sea = false } = {}) {
+  const loose = new THREE.Group();
+  const rand = seeded(3);
+  for (const [deg, r] of PROP_SPOTS[sea ? 'sea' : 'land']) {
+    const prop = new THREE.Group();
+    PROP_KINDS[kind](prop, rand);
+    const [x, z] = around(deg, r);
+    prop.position.set(x, sea ? SEA_Y + (kind === 'floe' ? 0.02 : -0.05) : 0, z);   // coral pokes out of the water
+    prop.rotation.y = rand() * Math.PI * 2;
+    prop.scale.setScalar(PROP_SCALE);
+    loose.add(prop);
+  }
+  const props = mergeByMaterial(soften(loose), { shadows: true, paint: true });
+  props.name = 'Props';
+  return props;
+}
+
 /**
  * The plinth, ground at y = 0. Slabs and decor are merged by material; the two-material layers stay whole.
  * @param land false for a thing out at sea: only the sea, and a sand bank for Ola at `bank`
+ * @param ground the grass colour (an animal's habitat; Nature's grass by default)
+ * @param props a habitat's prop kind: three of those instead of the trees and bushes
  */
-export function buildPlinth({ land = true, bank = null } = {}) {
+export function buildPlinth({ land = true, bank = null, ground = null, props = null } = {}) {
   const g = new THREE.Group();
   g.add(
     disc(RADIUS - 0.02, 0.55, '#b89574', -0.95),
     disc(RADIUS, 0.42, '#7ccbe2', SEA_Y - 0.21, { roughness: 0.25, transparent: true, opacity: 0.94 }),
   );
-  if (land) {
+  if (land && !props) {
     for (const [deg, scale] of TREES) g.add(tree(...around(deg, 2.15), scale));
     for (const deg of BUSHES) g.add(bush(...around(deg, 2.2)));
   }
@@ -80,11 +106,14 @@ export function buildPlinth({ land = true, bank = null } = {}) {
   if (land) {
     // mergeByMaterial keys on one material per mesh, so the [top, side] layers are added as they are
     const sand = mat('#f1dcae');
+    const top = ground ? new THREE.Color(ground) : new THREE.Color('#9fd486');
+    const side = ground ? top.clone().multiplyScalar(0.85) : new THREE.Color('#88b86f');
     plinth.add(soften(layer('Sand', SAND_R, 0.2, sand, sand, -0.62)));
-    plinth.add(soften(layer('Grass', GRASS_R, 0.3, mat('#9fd486'), mat('#88b86f'), -0.44)));
+    plinth.add(soften(layer('Grass', GRASS_R, 0.3, mat(top), mat(side), -0.44)));
   } else if (bank) {
     plinth.add(soften(sandBank(bank)));
   }
+  if (props) plinth.add(plinthProps(props, { sea: !land }));
   plinth.name = 'Plinth';
   plinth.traverse((o) => {
     if (!o.isMesh) return;
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/thing-scene.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1115 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "Plinth: a habitat's ground colour and props for an animal's page"
```

---

## Task 6: Look inside an animal

`createInside(animal)` turns a copy of the animal to glass (each part keeps a light tint of its colour, like Ola's goggle lenses) and adds its group's inner parts: a backbone and lungs, or gills, or for an insect just the amber shell. Its three steps are points on the animal: the group's two (backbone, lungs, gills, skin, shell or body) and its own spot, marked with a glowing marker that the page can move later (`setSpot`).

**Files:**
- Create: `src/animals/inside.js`
- Test: `tests/unit/animal-inside.test.js`

- [ ] **Step 1: Write the failing tests.**

Create `tests/unit/animal-inside.test.js`:

```js
// Look inside an animal (spec Animals §6.2): glass, the group's inner parts, and three steps.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ANIMALS } from '../../src/content/client.js';
import { createInside } from '../../src/animals/inside.js';
import { spotOf, buildAnimal } from '../../src/animals/plans.js';

const parts = (inside) => ['Backbone', 'Lungs', 'Gills', 'Marker'].filter((name) => inside.group.getObjectByName(name));

describe('createInside', () => {
  it('shows a mammal’s backbone and lungs, the rest of it as glass', () => {
    const inside = createInside(ANIMALS.lion);
    expect(parts(inside)).toEqual(['Backbone', 'Lungs', 'Marker']);
    const glass = [];
    inside.group.traverse((o) => { if (o.isMesh && o.material.transparent) glass.push(o); });
    expect(glass.length).toBeGreaterThan(10);
    expect(glass.every((o) => o.material.opacity < 0.6 && o.material.depthWrite === false)).toBe(true);
    expect(inside.keepPlinth).toBe(true);
  });

  it('gives a fish gills instead of lungs, and an insect only its shell', () => {
    expect(parts(createInside(ANIMALS.shark))).toEqual(['Backbone', 'Gills', 'Marker']);
    expect(parts(createInside(ANIMALS.butterfly))).toEqual(['Marker']);
  });

  it('has three steps inside the animal: its group’s two, then its own spot', () => {
    const inside = createInside(ANIMALS.giraffe, { spot: 'neck' });
    expect(inside.steps).toHaveLength(3);
    const bounds = new THREE.Box3().setFromObject(buildAnimal(ANIMALS.giraffe.body)).expandByScalar(0.02);
    for (const step of inside.steps) expect(bounds.containsPoint(step)).toBe(true);
    expect(inside.steps[2]).toEqual(spotOf(buildAnimal(ANIMALS.giraffe.body), 'neck'));
    expect(inside.group.getObjectByName('Marker').position).toEqual(inside.steps[2]);
  });

  it('moves its own step when the page names the spot later', () => {
    const inside = createInside(ANIMALS.camel);
    const before = inside.steps[2].clone();
    inside.setSpot('hump');
    expect(inside.steps[2].y).toBeGreaterThan(before.y);
    inside.setSpot('wheels');                               // not a spot: the middle of the body
    expect(inside.steps[2]).toEqual(before);
  });

  it('puts a bird’s feathers step on its back, and a reptile’s scaly skin too', () => {
    const duck = createInside(ANIMALS.duck);
    expect(duck.steps[1]).toEqual(spotOf(buildAnimal(ANIMALS.duck.body), 'back'));
    const croc = createInside(ANIMALS.crocodile);
    expect(croc.steps[0]).toEqual(spotOf(buildAnimal(ANIMALS.crocodile.body), 'back'));
  });

  it('pulses the marker, and holds it steady with reduced motion', () => {
    const inside = createInside(ANIMALS.lion);
    const marker = inside.group.getObjectByName('Marker');
    inside.update(0.5);
    const a = marker.material.emissiveIntensity;
    inside.update(1.1);
    expect(marker.material.emissiveIntensity).not.toBe(a);
    inside.update(1.7, true);
    expect(marker.material.emissiveIntensity).toBe(0.6);
  });
});
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/animal-inside.test.js`
Expected: FAIL. The test file fails to load: `src/animals/inside.js` does not exist.

- [ ] **Step 3: Write the code.**

Create `src/animals/inside.js`:

```js
// An animal's Look inside (spec Animals §6.2): the animal turns to glass, and simple inner parts show
// (a backbone and lungs, or gills, or an outer shell); three numbered spots: two from its group, one its own.
import * as THREE from 'three';
import GROUPS from '../../content/animal-groups.json';
import { buildAnimal, spotOf } from './plans.js';
import { softenColor } from '../core/soften.js';

const BONE = '#f4efe2';
const LUNG = '#f2a0a0';
const GILL = '#e8827c';
const MARK = '#f6c35a';
// Inner parts glow a little, so they read through the glass.
const solid = (color) => {
  const tint = softenColor(new THREE.Color(color));
  return new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.35, roughness: 0.6, flatShading: true });
};

/** The see-through look of the body, like Ola's goggle lenses: each part keeps a light tint of its colour. */
function glass(color, { shell = false } = {}) {
  const tint = new THREE.Color(color).lerp(new THREE.Color(shell ? '#f0c27a' : '#cfe9f6'), shell ? 0.4 : 0.3);
  return new THREE.MeshStandardMaterial({
    color: tint, roughness: 0.05, metalness: 0.35, transparent: true, opacity: shell ? 0.55 : 0.4, depthWrite: false,
  });
}

/** The box of the animal's main body (its torso, or a turtle's shell), in the animal's space. */
function bodyBox(animal) {
  animal.updateMatrixWorld(true);
  const part = animal.getObjectByName('body') ?? animal.getObjectByName('shell');
  return new THREE.Box3().setFromObject(part ?? animal);
}

/** A backbone: a row of small bones along the top of the body (up the middle, for an upright body). */
function backbone(box) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const upright = s.y > s.x * 1.1;
  const group = new THREE.Group();
  group.name = 'Backbone';
  const r = Math.min(s.x, s.y, s.z) * 0.12;
  const material = solid(BONE);
  for (let i = 0; i < 7; i++) {
    const k = i / 6 - 0.5;
    const bone = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), material);
    if (upright) bone.position.set(c.x - s.x * 0.18, c.y + k * s.y * 0.8, 0);
    else bone.position.set(c.x + k * s.x * 0.8, c.y + s.y * 0.22, 0);
    bone.scale.set(upright ? 1 : 0.7, upright ? 0.7 : 1, 1);
    group.add(bone);
  }
  return { group, point: new THREE.Vector3(upright ? c.x - s.x * 0.18 : c.x, upright ? c.y : c.y + s.y * 0.22, s.z * 0.1) };
}

/** Two lungs in the chest. */
function lungs(box) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = 'Lungs';
  const r = Math.min(s.x, s.y) * 0.28;
  const material = solid(LUNG);
  for (const side of [1, -1]) {
    const lung = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), material);
    lung.position.set(c.x + s.x * 0.14, c.y - s.y * 0.04, side * s.z * 0.17);
    lung.scale.set(1.2, 1, 0.75);
    group.add(lung);
  }
  return { group, point: new THREE.Vector3(c.x + s.x * 0.14, c.y - s.y * 0.04, s.z * 0.2) };
}

/** Feathery gills behind the head, one set each side. */
function gills(box) {
  const c = box.getCenter(new THREE.Vector3());
  const s = box.getSize(new THREE.Vector3());
  const group = new THREE.Group();
  group.name = 'Gills';
  const material = solid(GILL);
  for (const side of [1, -1]) {
    for (let i = 0; i < 3; i++) {
      const gill = new THREE.Mesh(new THREE.TorusGeometry(s.y * (0.22 - i * 0.04), s.y * 0.025, 4, 10, Math.PI), material);
      gill.position.set(c.x + s.x * (0.28 - i * 0.05), c.y, side * s.z * 0.3);
      gill.rotation.z = -Math.PI / 2;
      group.add(gill);
    }
  }
  return { group, point: new THREE.Vector3(c.x + s.x * 0.26, c.y, s.z * 0.35) };
}

/** The glowing marker on the animal's own spot (step 3). */
function marker(at, size) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(size, 12, 10),
    new THREE.MeshStandardMaterial({ color: MARK, emissive: MARK, emissiveIntensity: 0.6, roughness: 0.3 }),
  );
  mesh.name = 'Marker';
  mesh.position.copy(at);
  return mesh;
}

/**
 * Look inside for an animal. `spot` is its own step's spot on the body (see spotOf); set it later with setSpot.
 * Returns { group, steps: [Vector3 × 3] (in group space), keepPlinth, setSpot(spot), update(time, still) }.
 */
export function createInside(animal, { spot = null } = {}) {
  const { body, group: groupName } = animal;
  const info = GROUPS[groupName];
  const shape = buildAnimal(body);
  const box = bodyBox(shape);
  const group = new THREE.Group();
  group.name = 'AnimalInside';
  const insect = info.parts.includes('shell');
  shape.traverse((o) => {
    if (!o.isMesh) return;
    o.material = glass(o.material.color, { shell: insect });
    o.renderOrder = 1;                              // glass draws after the parts inside it
  });
  group.add(shape);

  const built = {};
  if (info.parts.includes('backbone')) built.backbone = backbone(box);
  if (info.parts.includes('lungs')) built.lungs = lungs(box);
  if (info.parts.includes('gills')) built.gills = gills(box);
  for (const part of Object.values(built)) group.add(part.group);

  const center = box.getCenter(new THREE.Vector3());
  const points = {
    ...Object.fromEntries(Object.entries(built).map(([name, part]) => [name, part.point])),
    shell: new THREE.Vector3(center.x, box.max.y, 0),
    skin: spotOf(shape, 'back') ?? new THREE.Vector3(center.x, box.max.y, 0),
    body: center,
  };
  const steps = [...info.steps.map((step) => points[step.part].clone()), center.clone()];
  const mark = marker(center, Math.min(...box.getSize(new THREE.Vector3()).toArray()) * 0.16);
  group.add(mark);

  function setSpot(name) {
    const at = (name && spotOf(shape, name)) ?? center;
    steps[2].copy(at);
    mark.position.copy(at);
  }
  setSpot(spot);

  return {
    group,
    steps,
    keepPlinth: true,                                // the glass animal still stands on its piece of habitat
    setSpot,
    /** The marker glows brighter and dimmer (steady with `still`). */
    update(time, still = false) {
      mark.material.emissiveIntensity = still ? 0.6 : 0.45 + Math.sin(time * 3) * 0.25;
    },
  };
}
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/animal-inside.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1121 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "Look inside an animal: glass, its group's inner parts and three steps"
```

---

## Task 7: Feed it and Hide it

Both toys are `choices` toys: three buttons, pressed by place (0–2), on the stage the animal stage gives them (model, body, plinth, scale, mouth, …).
- **Feed it:** the right food (its emoji on a sprite) arcs into the mouth, the animal munches, the tummy fills a third; a wrong one gets a sniff, a turn away and a hint (a new tap cuts the sniff short). The buttons shuffle after each meal; three meals: done.
- **Hide it:** the plinth's ground and props change to the chosen place. On the right one the ground takes on some of the animal's colour, the animal turns see-through and a dashed ring and a 👀 show where it is: done. On a wrong one it hops and Ola gives a hint.

**Files:**
- Create: `src/animals/toys/emoji.js`, `src/animals/toys/feed.js`, `src/animals/toys/hide.js`
- Test: `tests/unit/animal-toys.test.js`

- [ ] **Step 1: Write the failing tests.**

Create `tests/unit/animal-toys.test.js`:

```js
// Feed it and Hide it (spec Animals §6.1), on a hand-built stage.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createFeed, FEEDS, shuffled } from '../../src/animals/toys/feed.js';
import { createHide, GROUNDS } from '../../src/animals/toys/hide.js';
import { buildPlinth } from '../../src/things/plinth.js';

const FOODS = [{ icon: '🍖', label: 'Meat', right: true }, { icon: '🌿', label: 'Grass' }, { icon: '🍌', label: 'Fruit' }];
const PLACES = [{ icon: '❄️', label: 'Snow', ground: 'snow', right: true }, { icon: '🌿', label: 'Grass', ground: 'grass' }, { icon: '🏜️', label: 'Sand', ground: 'sand' }];

/** What a toy gets from the animal stage (see src/animals/stage.js), for a small animal at the middle of a plinth. */
function fakeStage({ sea = false } = {}) {
  const model = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.2), new THREE.MeshStandardMaterial());
  model.add(body);
  const plinth = buildPlinth(sea ? { land: false, props: 'coral' } : { ground: '#f4f8fb', props: 'ice' });
  return {
    model, body, plinth, sea, scale: 5, floor: 0, top: 0.3, radius: 0.25, color: '#f6f5f1',
    mouth: new THREE.Vector3(0.2, 0.25, 0), toward: new THREE.Vector3(0, 0, 1),
  };
}
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt); };
const place = (toy, choices, right) => toy.order.findIndex((i) => Boolean(choices[i].right) === right);

describe('Feed it', () => {
  it('flies the right food to the mouth, munches, and fills the tummy a third', () => {
    const stage = fakeStage();
    const toy = createFeed({ stage, choices: FOODS, rand: () => 0.3 });
    expect(toy.kind).toBe('choices');
    expect(toy.press(place(toy, FOODS, true))).toBe(true);
    const food = stage.model.getObjectByName('Food');
    expect(food).toBeTruthy();
    const start = food.position.distanceTo(stage.mouth);
    run(toy, 0.3);
    expect(food.position.distanceTo(stage.mouth)).toBeLessThan(start);
    run(toy, 1.2);
    expect(stage.model.getObjectByName('Food')).toBeUndefined();        // eaten
    expect(toy.meter).toBeCloseTo(1 / FEEDS);
  });

  it('is done after three meals, once, and starts a new meal after a rest', () => {
    const onDone = vi.fn();
    const toy = createFeed({ stage: fakeStage(), choices: FOODS, onDone });
    for (let i = 0; i < FEEDS; i++) {
      toy.press(place(toy, FOODS, true));
      run(toy, 1.5);
    }
    expect(onDone).toHaveBeenCalledOnce();
    expect(toy.meter).toBe(1);
    run(toy, 1.6);                                                     // the rest after the cheer
    toy.press(place(toy, FOODS, true));
    expect(toy.meter).toBe(0);
  });

  it('sniffs and turns away from a wrong food, and asks for a hint', () => {
    const onHint = vi.fn();
    const toy = createFeed({ stage: fakeStage(), choices: FOODS, onHint });
    toy.press(place(toy, FOODS, false));
    expect(onHint).toHaveBeenCalledOnce();
    run(toy, 0.7);
    expect(toy.motion.lean).toBeGreaterThan(0);                        // a sniff
    run(toy, 0.2);
    expect(Math.abs(toy.motion.yaw)).toBeGreaterThan(0.3);             // a turn away
    run(toy, 0.5);
    expect(toy.meter).toBe(0);
  });

  it('holds still with reduced motion, but still eats', () => {
    const toy = createFeed({ stage: fakeStage(), choices: FOODS, reduceMotion: () => true });
    toy.press(place(toy, FOODS, false));
    run(toy, 0.9);
    expect(toy.motion).toEqual({ dy: 0, yaw: 0, lean: 0, sy: 1 });
    run(toy, 0.5);
    toy.press(place(toy, FOODS, true));
    run(toy, 1.5);
    expect(toy.meter).toBeCloseTo(1 / FEEDS);
  });

  it('shuffles the three choices', () => {
    expect(shuffled([0, 1, 2], () => 0)).toEqual([1, 2, 0]);
    expect(shuffled([0, 1, 2], () => 0.99)).toEqual([0, 1, 2]);
  });
});

describe('Hide it', () => {
  it('repaints the ground and swaps the props for the chosen place', () => {
    const stage = fakeStage();
    const toy = createHide({ stage, choices: PLACES });
    const props = stage.plinth.getObjectByName('Props');
    toy.press(2);                                                      // sand
    expect(stage.plinth.getObjectByName('Props')).not.toBe(props);
    const grass = stage.plinth.getObjectByName('Grass').material[0].color;
    expect(grass.r).toBeGreaterThan(grass.b);                          // sandy
  });

  it('blends the animal in on the right ground, with a ring and a 👀; done', () => {
    const stage = fakeStage();
    const onDone = vi.fn();
    const toy = createHide({ stage, choices: PLACES, onDone });
    toy.press(0);
    expect(onDone).toHaveBeenCalledOnce();
    expect(toy.hidden).toBe(true);
    run(toy, 1);
    expect(stage.body.material.opacity).toBeLessThan(0.5);
    expect(stage.model.getObjectByName('HideRing').visible).toBe(true);
    expect(stage.model.getObjectByName('Peek').visible).toBe(true);
  });

  it('on a wrong ground the animal stands out with a hop, and Ola gets a hint', () => {
    const stage = fakeStage();
    const onHint = vi.fn();
    const toy = createHide({ stage, choices: PLACES, onHint });
    toy.press(0);
    run(toy, 1);
    toy.press(1);
    expect(onHint).toHaveBeenCalledOnce();
    run(toy, 0.2);
    expect(toy.motion.dy).toBeGreaterThan(0);
    run(toy, 1);
    expect(stage.body.material.opacity).toBe(1);
    expect(stage.model.getObjectByName('HideRing').visible).toBe(false);
  });

  it('at sea, changes only the props: an anemone grows round the animal', () => {
    const stage = fakeStage({ sea: true });
    const toy = createHide({ stage, choices: [
      { icon: '🪸', label: 'Anemone', ground: 'anemone', right: true }, { icon: '🏖️', label: 'Sand', ground: 'sand' }, { icon: '🌊', label: 'Open water', ground: 'water' },
    ] });
    toy.press(1);
    expect(stage.plinth.getObjectByName('Props')).toBeUndefined();     // bare sand: nothing to hide in
    toy.press(0);
    const box = new THREE.Box3().setFromObject(stage.plinth.getObjectByName('Props'));
    expect(box.min.x).toBeLessThan(0.3);                               // one right round the animal in the middle
    expect(box.max.x).toBeGreaterThan(-0.3);
  });

  it('knows a look for every ground', () => {
    for (const [name, look] of Object.entries(GROUNDS)) expect(look.props, name).toBeTruthy();
  });
});
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/animal-toys.test.js`
Expected: FAIL. The test file fails to load: `src/animals/toys/feed.js` does not exist.

- [ ] **Step 3: Write the code.**

Create `src/animals/toys/emoji.js`:

```js
// An emoji on a little card that always faces the camera (the food in Feed it, the 👀 in Hide it).
import * as THREE from 'three';

/** A sprite showing `icon`, one unit across; a plain ball of `color` where there is no 2D canvas (tests). */
export function emojiSprite(icon, { name = 'Emoji', color = '#e8a05a' } = {}) {
  const canvas = globalThis.document?.createElement?.('canvas');
  const ctx = canvas?.getContext?.('2d');
  if (!ctx) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), new THREE.MeshStandardMaterial({ color }));
    ball.name = name;
    return ball;
  }
  canvas.width = 128;
  canvas.height = 128;
  ctx.font = '96px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(icon, 64, 70);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  sprite.name = name;
  return sprite;
}

/** Free a sprite (or the test ball) made by emojiSprite. */
export function disposeSprite(sprite) {
  sprite.material.map?.dispose();
  sprite.material.dispose();
  if (!sprite.isSprite) sprite.geometry.dispose();
}
```

Create `src/animals/toys/feed.js`:

```js
// Feed it (spec Animals §6.1): three food buttons, one right. The right food flies to the animal, it munches,
// and its tummy fills a third; a wrong one gets a sniff, a turn away and Ola's hint. Three right feeds: done.
import * as THREE from 'three';
import { createBurst, REST_SECONDS } from '../../things/parts.js';
import { emojiSprite, disposeSprite } from './emoji.js';

export const FEEDS = 3;                 // right feeds to fill the tummy
const FLY_SECONDS = 0.55;
const MUNCH_SECONDS = 0.7;
const SNIFF_SECONDS = 1.1;
const FOOD_SIZE = 0.75;                 // on the stage, whatever the animal's size
const ARC = 0.6;                        // the food flies up this high (stage units) on its way

/** The three choices in a new order (Fisher–Yates), as indexes into the toy's choices. */
export function shuffled(order, rand) {
  const next = [...order];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * @param stage { model, mouth (Vector3 in the model's space), scale (the stage's scale for the model), toward (unit Vector3 to the camera, model space) }
 * @param choices [{ icon, label, right? }] from the page
 */
export function createFeed({ stage, choices, rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} }) {
  let order = [0, 1, 2];
  let fed = 0;
  let act = null;          // { kind: 'eat' | 'sniff', t, food } while something is happening
  let restUntil = -1;      // after done, presses wait this long (so a quick extra tap can't undo the cheer)
  let time = 0;
  const burst = createBurst({ name: 'FeedBurst', count: 24, colors: ['#f6c35a', '#f29a9a', '#ffffff'], size: 0.035, rise: 1.6, spread: 0.6, rand });
  burst.mesh.position.copy(stage.mouth);
  stage.model.add(burst.mesh);
  // The food comes from in front (toward the camera, a little up) to the mouth; wrong food stops just short of it.
  const from = stage.mouth.clone().addScaledVector(stage.toward, 1.2 / stage.scale).add(new THREE.Vector3(0, 0.45 / stage.scale, 0));
  const sniffAt = stage.mouth.clone().addScaledVector(stage.toward, 0.35 / stage.scale);

  function throwFood(choice, kind) {
    const food = emojiSprite(choice.icon, { name: 'Food' });
    food.scale.setScalar(FOOD_SIZE / stage.scale);
    food.position.copy(from);
    stage.model.add(food);
    act = { kind, t: 0, food };
  }

  function dropFood() {
    if (!act) return;
    stage.model.remove(act.food);
    disposeSprite(act.food);
    act = null;
  }

  return {
    kind: 'choices',
    get meter() { return fed / FEEDS; },
    /** The buttons' order now: indexes into the choices. */
    get order() { return order; },
    /** Press the button in place `place` (0–2). */
    press(place) {
      const index = order[place];
      const choice = choices[index];
      if (!choice || act?.kind === 'eat' || time < restUntil) return false;   // a meal is eaten to the end…
      dropFood();                                                                // …but a sniff stops for a new food
      if (fed >= FEEDS) fed = 0;                  // done before: a new meal
      throwFood(choice, choice.right ? 'eat' : 'sniff');
      if (!choice.right) onHint();
      return true;
    },
    /** How the animal moves because of the toy now: { dy, yaw, lean, sy } (model space, radians). */
    motion: { dy: 0, yaw: 0, lean: 0, sy: 1 },
    update(dt) {
      time += dt;
      burst.update(dt);
      const m = this.motion;
      m.dy = 0; m.yaw = 0; m.lean = 0; m.sy = 1;
      if (!act) return;
      act.t += dt;
      const calm = reduceMotion();
      const fly = Math.min(1, act.t / FLY_SECONDS);
      const lift = Math.sin(fly * Math.PI) * (ARC / stage.scale);
      if (act.kind === 'eat') {
        act.food.position.lerpVectors(from, stage.mouth, fly);
        act.food.position.y += lift;
        act.food.visible = fly < 1;
        const chew = Math.max(0, act.t - FLY_SECONDS);
        if (!calm && chew > 0) m.sy = 1 - Math.abs(Math.sin(chew * 14)) * 0.05;   // munch, munch
        if (act.t < FLY_SECONDS + MUNCH_SECONDS) return;
        dropFood();
        fed += 1;
        order = shuffled(order, rand);
        if (fed >= FEEDS) {
          burst.start(stage.mouth, { calm });
          restUntil = time + REST_SECONDS;
          onDone();
        }
        return;
      }
      act.food.position.lerpVectors(from, sniffAt, fly);
      act.food.position.y += lift;
      const k = Math.max(0, act.t - FLY_SECONDS) / (SNIFF_SECONDS - FLY_SECONDS);
      if (!calm) {
        m.lean = k < 0.4 ? Math.sin((k / 0.4) * Math.PI) * 0.12 : 0;               // a sniff…
        m.yaw = k >= 0.4 ? Math.sin(((k - 0.4) / 0.6) * Math.PI) * 0.9 : 0;        // …and a turn away
      }
      if (act.t >= SNIFF_SECONDS) dropFood();
    },
  };
}
```

Create `src/animals/toys/hide.js`:

```js
// Hide it (spec Animals §6.1): three ground buttons. The plinth's ground and props change to that place.
// On the right one the animal blends in (its colours match; a 👀 and a dashed ring show where it is): done.
// On a wrong one it stands out with a little hop, and Ola gives a hint.
import * as THREE from 'three';
import { plinthProps } from '../../things/plinth.js';
import { PROP_KINDS } from '../../habitats/props.js';
import { SEA_Y } from '../../island/shape.js';
import { soften, softenColor } from '../../core/soften.js';
import { mergeByMaterial } from '../../core/merge.js';
import { emojiSprite } from './emoji.js';

// What each ground looks like: the grass colour and the props on land, the props at sea (none for open water or sand).
export const GROUNDS = {
  snow: { color: '#f4f8fb', props: 'ice' },
  rocks: { color: '#a9a49c', props: 'rock' },
  grass: { color: '#9fd486', props: 'reeds' },
  leaves: { color: '#c98d52', props: 'oak' },
  forest: { color: '#5f8c50', props: 'jungle' },
  sand: { color: '#e6cf98', props: 'cactus', seaProps: null },
  water: { color: '#74bfdc', props: 'reeds', seaProps: null },
  anemone: { color: '#c77fb0', props: 'anemone', seaProps: 'anemone', around: true },
};
const HIDDEN_OPACITY = 0.45;            // the animal on the right ground: hard to see, not gone
const MATCH = 0.45;                     // the right ground takes on this much of the animal's colour
const HOP_SECONDS = 0.45;

/** A dashed ring on the ground (eight arcs), in the model's space: where the hidden animal is. */
function dashedRing(radius) {
  const ring = new THREE.Group();
  ring.name = 'HideRing';
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(radius * 0.92, radius, 12, 1, (i / 8) * Math.PI * 2, Math.PI / 6), material);
    arc.rotation.x = -Math.PI / 2;
    ring.add(arc);
  }
  return ring;
}

/** A big anemone round the animal (the clownfish hides right inside it), in the stage's space. */
function anemoneAround(rand) {
  const loose = new THREE.Group();
  const prop = new THREE.Group();
  PROP_KINDS.anemone(prop, rand);
  prop.scale.setScalar(4);
  prop.position.y = SEA_Y - 0.55;
  loose.add(prop);
  return mergeByMaterial(soften(loose), { paint: true });
}

/**
 * @param stage { model, body (the animal's mesh), plinth, sea, scale, floor (ground height in model space), radius (model space), color (the animal's colour) }
 * @param choices [{ icon, label, ground, right? }] from the page
 */
export function createHide({ stage, choices, rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} }) {
  const grass = stage.plinth.getObjectByName('Grass');
  const animalColor = softenColor(new THREE.Color(stage.color));
  let hidden = false;
  let opacity = 1;
  let hop = null;                        // seconds into a wrong-ground hop
  let time = 0;
  const ring = dashedRing(stage.radius * 1.25);
  ring.position.y = stage.floor + 0.02 / stage.scale;
  ring.visible = false;
  stage.model.add(ring);
  const peek = emojiSprite('👀', { name: 'Peek', color: '#ffffff' });
  peek.scale.setScalar(0.5 / stage.scale);
  peek.visible = false;
  stage.model.add(peek);
  const peekY = stage.top + 0.45 / stage.scale;

  function setGround(key, right) {
    const look = GROUNDS[key];
    if (grass) {
      const top = softenColor(new THREE.Color(look.color));
      if (right) top.lerp(animalColor, MATCH);
      grass.material[0].color.copy(top);
      grass.material[1].color.copy(top).multiplyScalar(0.85);
    }
    const old = stage.plinth.getObjectByName('Props');
    if (old) {
      stage.plinth.remove(old);
      old.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }
    const kind = stage.sea ? look.seaProps : look.props;
    if (!kind) return;
    const props = plinthProps(kind, { sea: stage.sea });
    if (look.around && stage.sea) props.add(anemoneAround(rand));
    stage.plinth.add(props);
  }

  return {
    kind: 'choices',
    meter: null,
    order: [0, 1, 2],
    get hidden() { return hidden; },
    /** Press the ground button in place `place` (0–2). */
    press(place) {
      const choice = choices[place];
      if (!choice) return false;
      setGround(choice.ground, Boolean(choice.right));
      hidden = Boolean(choice.right);
      ring.visible = hidden;
      peek.visible = hidden;
      if (hidden) onDone();
      else {
        hop = reduceMotion() ? null : 0;
        onHint();
      }
      return true;
    },
    motion: { dy: 0, yaw: 0, lean: 0, sy: 1 },
    update(dt) {
      time += dt;
      const calm = reduceMotion();
      const goal = hidden ? HIDDEN_OPACITY : 1;
      opacity = calm ? goal : opacity + (goal - opacity) * (1 - Math.exp(-6 * dt));
      if (Math.abs(goal - opacity) < 0.005) opacity = goal;            // land, so the body is solid again
      const material = stage.body.material;
      material.transparent = opacity < 0.999;
      material.opacity = opacity;
      material.depthWrite = !material.transparent;
      peek.position.set(0, peekY + (calm ? 0 : Math.sin(time * 3) * 0.06 / stage.scale), 0);
      this.motion.dy = 0;
      if (hop === null) return;
      hop += dt;
      this.motion.dy = Math.sin(Math.min(1, hop / HOP_SECONDS) * Math.PI) * (0.12 / stage.scale);
      if (hop >= HOP_SECONDS) hop = null;
    },
  };
}
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/animal-toys.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1131 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "Feed it and Hide it"
```

---

## Task 8: The animal stage

`createAnimalStage` is a thing module for `scenes/thing.js`, bound to the animal and its habitat by `loadThing` (animals always load it, even without toys, as it is their model). It fits the animal to the stage itself (about 1.8 tall or 2.7 long; three-quarters on, facing away from Ola; fliers hover, swimmers float), asks the scene for its habitat's plinth, keeps the glass animal on the plinth in Look inside (1.5 times bigger, steps labelled by number), and builds its toy when the page calls `configure({ toy, spot })`. Move and Grow toys come in Part 5c, so those animals have no toy yet. The scene gains `configure`, `toyOrder` and `stepNumbers`, and a `choices` toy kind.

**Files:**
- Create: `src/animals/stage.js`
- Modify: `src/scenes/index.js`, `src/scenes/thing.js`, `src/things/index.js`
- Test: `tests/unit/animal-stage.test.js`

- [ ] **Step 1: Write the failing tests.**

Create `tests/unit/animal-stage.test.js`:

```js
// The animal page's stage (spec Animals §6): the animal on its habitat's plinth, Look inside, Feed it and Hide it.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { createScene } from '../../src/scenes/thing.js';
import { loadThing } from '../../src/things/index.js';
import { STAGE_HEIGHT, STAGE_LENGTH, stagePose } from '../../src/animals/stage.js';
import { FEEDS, shuffled } from '../../src/animals/toys/feed.js';
import { GROUNDS } from '../../src/animals/toys/hide.js';
import { SEA_Y } from '../../src/island/shape.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const page = (slug) => JSON.parse(readFileSync(`content/things/animals/${slug}.json`, 'utf8'));
const configFor = (slug) => ({ toy: { kind: page(slug).toy.kind, choices: page(slug).toy.choices }, spot: page(slug).inside[0].at });
const run = (view, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) view.update(dt); };

async function stage(slug, opts = {}) {
  const thing = await loadThing(slug);
  const events = { done: 0, hint: 0 };
  const view = createScene({
    width: 800, height: 600, slug, thing, reduceMotion: () => false,
    onToyDone: () => { events.done += 1; }, onToyHint: () => { events.hint += 1; }, ...opts,
  });
  return { view, events };
}

/** The place (0–2) of the right choice among the buttons now. */
const rightPlace = (view, slug) => view.toyOrder.findIndex((i) => page(slug).toy.choices[i].right);
const wrongPlace = (view, slug) => view.toyOrder.findIndex((i) => !page(slug).toy.choices[i].right);

describe('the animal stage', () => {
  it('stands the animal on its habitat’s plinth, with Ola beside it', async () => {
    const { view } = await stage('lion');
    for (const name of ['Animal:lion', 'Plinth', 'Props', 'Ola']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    view.scene.updateMatrixWorld(true);
    const body = view.scene.getObjectByName('AnimalBody');
    expect(new THREE.Box3().setFromObject(body).min.y).toBeGreaterThan(-0.05);   // on the ground
    body.geometry.computeBoundingBox();
    const size = body.geometry.boundingBox.getSize(new THREE.Vector3()).multiplyScalar(view.thingScale);
    expect(size.y).toBeLessThan(STAGE_HEIGHT + 0.01);
    expect(Math.max(size.x, size.z)).toBeLessThan(STAGE_LENGTH + 0.01);
    expect(Math.max(size.y / STAGE_HEIGHT, size.x / STAGE_LENGTH)).toBeCloseTo(1);  // as big as fits
    const ola = view.scene.getObjectByName('Ola').position;
    expect(Math.hypot(ola.x, ola.z)).toBeGreaterThan(view.thingScale * 0.2);
  });

  it('floats a sea animal at the water line, with a sand bank for Ola', async () => {
    const { view } = await stage('clownfish');
    view.scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(view.scene.getObjectByName('AnimalBody'));
    expect(box.min.y).toBeLessThan(SEA_Y);
    expect(box.max.y).toBeGreaterThan(SEA_Y);
    expect(view.scene.getObjectByName('SandBank')).toBeTruthy();
    expect(view.scene.getObjectByName('Grass')).toBeUndefined();
  });

  it('hovers a flier above the plinth', async () => {
    const { view } = await stage('golden-eagle');
    view.scene.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(view.scene.getObjectByName('AnimalBody')).min.y).toBeGreaterThan(0.5);
  });

  it('has no toy until the page names one, and none at all for Make it move and Grow up (Part 5c)', async () => {
    const { view } = await stage('kangaroo');
    expect(view.hasToy).toBe(false);
    view.configure(configFor('kangaroo'));
    expect(view.hasToy).toBe(false);
    expect(view.toyKind).toBeNull();
    expect(view.press(0)).toBe(false);
    expect(view.hasInside).toBe(true);
  });

  it('breathes and looks about, and holds still with reduced motion', () => {
    expect(stagePose('stand', 3.1).sy).not.toBe(1);
    expect(stagePose('stand', 3.1, { still: true })).toEqual({ dy: 0, yaw: 0, sy: 1 });
    expect(stagePose('fly', 0, { still: true }).dy).toBe(0);
  });
});

describe('Look inside an animal', () => {
  it('turns the animal to glass on its plinth, with three steps: two from its group and its own spot', async () => {
    const { view } = await stage('giraffe');
    view.configure(configFor('giraffe'));
    view.setMode('inside');
    const inside = view.scene.getObjectByName('AnimalInside');
    expect(inside.visible).toBe(true);
    expect(view.scene.getObjectByName('Animal:giraffe').visible).toBe(false);
    expect(view.scene.getObjectByName('Plinth').visible).toBe(true);
    for (const name of ['Backbone', 'Lungs', 'Marker']) expect(inside.getObjectByName(name), name).toBeTruthy();
    inside.traverse((o) => {
      if (o.isMesh && o.parent.name !== 'Backbone' && o.parent.name !== 'Lungs' && o.name !== 'Marker') expect(o.material.transparent).toBe(true);
    });
    run(view, 0.5);
    expect(view.stepNumbers).toBe(true);                                 // the steps are close together: numbers only
    const anchors = view.anchors({ width: 800, height: 600 });
    expect(anchors.filter((a) => a.id.startsWith('step:')).map((a) => a.id)).toEqual(['step:1', 'step:2', 'step:3']);
    // step 3 sits on the neck: above the body, toward the front
    const marker = inside.getObjectByName('Marker').position;
    expect(marker.y).toBeGreaterThan(0.5);
  });

  it('shows gills for a fish and a shell for an insect', async () => {
    const fish = (await stage('shark')).view.scene.getObjectByName('AnimalInside');
    expect(fish.getObjectByName('Gills')).toBeTruthy();
    expect(fish.getObjectByName('Lungs')).toBeUndefined();
    const insect = (await stage('butterfly')).view.scene.getObjectByName('AnimalInside');
    expect(insect.getObjectByName('Backbone')).toBeUndefined();
  });
});

describe('Feed it', () => {
  it('fills the tummy a third with each right food, and is done after three', async () => {
    const { view, events } = await stage('lion');
    view.configure(configFor('lion'));
    expect(view.toyKind).toBe('choices');
    expect(view.meter).toBe(0);
    for (let i = 1; i <= FEEDS; i++) {
      expect(view.press(rightPlace(view, 'lion'))).toBe(true);
      run(view, 1.5);
      expect(view.meter).toBeCloseTo(i / FEEDS);
    }
    expect(events.done).toBe(1);
    expect(events.hint).toBe(0);
  });

  it('turns away from the wrong food and asks Ola for a hint, with no tummy', async () => {
    const { view, events } = await stage('lion');
    view.configure(configFor('lion'));
    view.press(wrongPlace(view, 'lion'));
    run(view, 0.9);
    const body = view.scene.getObjectByName('AnimalBody');
    expect(Math.abs(body.rotation.y)).toBeGreaterThan(0.3);              // turning away
    run(view, 1);
    expect(view.meter).toBe(0);
    expect(events.hint).toBe(1);
  });

  it('takes a new food straight after a wrong one', async () => {
    const { view } = await stage('lion');
    view.configure(configFor('lion'));
    view.press(wrongPlace(view, 'lion'));
    run(view, 0.2);
    expect(view.press(rightPlace(view, 'lion'))).toBe(true);
    run(view, 1.5);
    expect(view.meter).toBeCloseTo(1 / FEEDS);
  });

  it('waits for one food before the next, and shuffles the buttons after each meal', async () => {
    const { view } = await stage('lion');
    view.configure(configFor('lion'));
    const before = [...view.toyOrder];
    view.press(rightPlace(view, 'lion'));
    expect(view.press(0)).toBe(false);                                   // still eating
    run(view, 1.5);
    expect([...view.toyOrder].sort()).toEqual([0, 1, 2]);
    expect(shuffled([0, 1, 2], () => 0)).toEqual([1, 2, 0]);
    expect(before).toEqual([0, 1, 2]);
  });
});

describe('Hide it', () => {
  it('on the right ground the animal blends in, a 👀 and a ring show where, and it is done', async () => {
    const { view, events } = await stage('arctic-fox');
    view.configure(configFor('arctic-fox'));
    const choices = page('arctic-fox').toy.choices;
    view.press(choices.findIndex((c) => c.right));
    run(view, 1.5);
    expect(events.done).toBe(1);
    expect(view.scene.getObjectByName('AnimalBody').material.opacity).toBeLessThan(0.6);
    expect(view.scene.getObjectByName('HideRing').visible).toBe(true);
    const grass = view.scene.getObjectByName('Grass').material[0].color;
    expect(grass.r).toBeGreaterThan(0.8);                                  // snow white
  });

  it('on a wrong ground it stands out, hops and asks for a hint; the ground and props change', async () => {
    const { view, events } = await stage('arctic-fox');
    view.configure(configFor('arctic-fox'));
    const choices = page('arctic-fox').toy.choices;
    const sand = choices.findIndex((c) => c.ground === 'sand');
    view.press(sand);
    run(view, 0.2);
    expect(view.scene.getObjectByName('AnimalBody').position.y).toBeGreaterThan(0);
    run(view, 1);
    expect(events.hint).toBe(1);
    expect(events.done).toBe(0);
    expect(view.scene.getObjectByName('AnimalBody').material.opacity).toBe(1);
    expect(view.scene.getObjectByName('HideRing').visible).toBe(false);
    expect(view.scene.getObjectByName('Props')).toBeTruthy();             // cacti now
  });

  it('knows every ground the content uses; a sea animal hides in its anemone', async () => {
    for (const slug of ['arctic-fox', 'lynx', 'snow-leopard', 'hedgehog', 'red-panda', 'sloth', 'meerkat', 'crocodile', 'lizard', 'snow-petrel', 'clownfish']) {
      for (const c of page(slug).toy.choices) expect(GROUNDS[c.ground], `${slug}: ${c.ground}`).toBeTruthy();
    }
    const { view, events } = await stage('clownfish');
    view.configure(configFor('clownfish'));
    view.press(page('clownfish').toy.choices.findIndex((c) => c.right));
    run(view, 1);
    expect(events.done).toBe(1);
    expect(new THREE.Box3().setFromObject(view.scene.getObjectByName('Props')).max.y).toBeGreaterThan(SEA_Y);
  });
});
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/animal-stage.test.js`
Expected: FAIL. The test file fails to load: `src/animals/stage.js` does not exist.

- [ ] **Step 3: Write the code.**

Create `src/animals/stage.js`:

```js
// An animal's page stage (spec Animals §6): the animal on a round piece of its habitat, breathing and looking about,
// with Look inside and the toy its page names (Feed it and Hide it; Make it move and Grow up come in Part 5c).
// It is a thing module for scenes/thing.js (see src/things/index.js). The page hands it the toy and its own
// Look inside spot from the HTML (configure), so no page text is bundled.
import * as THREE from 'three';
import { animalGeometry, buildAnimal, spotOf } from './plans.js';
import { idlePose } from './motion.js';
import { createInside } from './inside.js';
import { createFeed } from './toys/feed.js';
import { createHide } from './toys/hide.js';
import { SEA_Y } from '../island/shape.js';

const TOYS = { feed: createFeed, hide: createHide };
export const STAGE_HEIGHT = 1.8;          // an animal is scaled to about this tall…
export const STAGE_LENGTH = 2.7;          // …or this long, whichever comes first
const FACING = -1.7;                      // three-quarters on: the camera sees its side and face; it looks left, away from Ola
const HOVER = 1.2;                        // fliers hover this high over the plinth
const SWIM_DEPTH = 0.15;                  // swimmers sit this share of their height below the water line
export const INSIDE_ZOOM = 1.5;           // Look inside shows the glass animal this much bigger, so its parts and steps spread out

/** How an animal's pose moves on its page: fliers hover and swimmers bob in place (on the island they circle). */
export function stagePose(moves, t, { still = false } = {}) {
  if (still) return { dy: 0, yaw: 0, sy: 1 };
  if (moves === 'fly') return { dy: Math.sin(t * 2) * 0.03, yaw: Math.sin(t * 0.6) * 0.15, sy: 1 };
  if (moves === 'swim') return { dy: Math.sin(t * 1.4) * 0.015, yaw: Math.sin(t * 0.5) * 0.12, sy: 1 };
  const { dy, yaw, sy } = idlePose(moves === 'hop' ? 'hop' : 'stand', t, 0.8);
  return { dy, yaw, sy };
}

/**
 * The stage for one animal.
 * @param animal its island data (ANIMALS[slug]: body, group, moves)
 * @param habitat its habitat (ground, props, sea)
 */
export function createAnimalStage({ animal, habitat, rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} }) {
  const sea = Boolean(habitat.sea);
  const moves = animal.moves ?? 'stand';
  const geometry = animalGeometry(animal.body);
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = Math.min(STAGE_HEIGHT / size.y, STAGE_LENGTH / Math.max(size.x, size.z));

  const body = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true }));
  body.name = 'AnimalBody';
  body.castShadow = true;
  const model = new THREE.Group();
  model.name = `Animal:${animal.slug}`;
  model.add(body);
  model.rotation.y = FACING;
  // Standing on the plinth, hovering over it, or afloat (a sea animal's wrapper is scaled about the water line).
  if (sea) model.position.y = SEA_Y - center.y - SWIM_DEPTH * size.y;
  else if (moves === 'fly') model.position.y = HOVER / scale - center.y;
  else model.position.y = -box.min.y;
  const floor = (sea ? SEA_Y : 0) - model.position.y;        // the ground (or the water line) in the model's space
  const reach = Math.hypot(Math.max(-box.min.x, box.max.x), Math.max(-box.min.z, box.max.z));
  const toward = new THREE.Vector3(1, 0, 1).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -FACING);   // the camera, in the model's space

  const shape = buildAnimal(animal.body);
  const mouth = spotOf(shape, 'nose') ?? spotOf(shape, 'head') ?? center.clone();
  const inside = createInside(animal);
  inside.group.rotation.y = FACING;
  inside.group.scale.setScalar(INSIDE_ZOOM);
  // It stands where the animal stood; a sea animal comes up to sit on the water, to be seen.
  inside.group.position.y = INSIDE_ZOOM * (sea ? SEA_Y / INSIDE_ZOOM - box.min.y : model.position.y);

  let plinth = null;
  let toy = null;
  let time = 0;

  return {
    model,
    /** How the scene fits the animal: its scale, how far it reaches from the middle, and whether it is at sea. */
    fit: { scale, radius: reach * scale, sea },
    /** The plinth the scene builds: the habitat's ground colour and props. */
    plinth: { ground: habitat.ground ?? null, props: habitat.props ?? null },
    inside: { group: inside.group, steps: inside.steps, olaSpot: null, keepPlinth: true, numbers: true },
    /** The scene's plinth, once built (Hide it repaints it). */
    mount(built) {
      plinth = built.plinth;
    },
    /**
     * The page's toy and Look inside spot (from its HTML): toy { kind, choices } or null; spot a spotOf name.
     * Make it move and Grow up have no toy yet (Part 5c).
     */
    configure({ toy: config = null, spot = null } = {}) {
      inside.setSpot(spot);
      const make = TOYS[config?.kind];
      if (!make || toy || !config.choices?.length) return;
      toy = make({
        stage: { model, body, plinth, sea, scale, floor, toward, radius: reach, top: box.max.y, mouth, color: animal.body.color },
        choices: config.choices,
        rand,
        reduceMotion,
        onDone,
        onHint,
      });
    },
    get hasToy() { return toy !== null; },
    get kind() { return toy?.kind ?? 'tap'; },
    /** The toy buttons' order: indexes into the page's choices. */
    get order() { return toy?.order ?? null; },
    get meter() { return toy?.meter ?? null; },
    press(which) {
      return toy ? toy.press(Number(which)) : false;
    },
    update(dt, t) {
      time = t;
      const still = reduceMotion();
      toy?.update(dt);
      inside.update(time, still);
      const pose = stagePose(moves, time, { still });
      const m = toy?.motion ?? { dy: 0, yaw: 0, lean: 0, sy: 1 };
      body.position.y = pose.dy + m.dy;
      body.rotation.y = pose.yaw + m.yaw;
      body.rotation.z = -m.lean;
      body.scale.y = pose.sy * m.sy;
    },
  };
}
```

Apply to `src/scenes/index.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/scenes/index.js b/src/scenes/index.js
index de28531..8f20ee0 100644
--- a/src/scenes/index.js
+++ b/src/scenes/index.js
@@ -1,6 +1,6 @@
 // One lazy chunk per level; a thing page also loads its thing's own module, when it has one.
 import { loadThing } from '../things/index.js';
-import { SECTIONS } from '../content/client.js';
+import { SECTIONS, ANIMALS } from '../content/client.js';
 
 /** The island scene for a section: the habitats island (Animals) or the river island (Nature). */
 const island = (route) => (SECTIONS[route.section]?.island?.kind === 'habitats'
@@ -12,7 +12,8 @@ const LOADERS = {
   section: (route) => island(route),
   habitat: (route) => island(route),
   thing: async (route, { toys }) => {
-    const [{ createScene }, thing] = await Promise.all([import('./thing.js'), toys ? loadThing(route.slug) : null]);
+    // An animal's stage is its model too, so it loads even without toys (its toy waits for the page to configure it).
+    const [{ createScene }, thing] = await Promise.all([import('./thing.js'), toys || ANIMALS[route.slug] ? loadThing(route.slug) : null]);
     return (options) => createScene({ ...options, thing });
   },
 };
```

Apply to `src/scenes/thing.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/scenes/thing.js b/src/scenes/thing.js
index 204b287..687910b 100644
--- a/src/scenes/thing.js
+++ b/src/scenes/thing.js
@@ -84,12 +84,13 @@ export function createScene({
     onHint: () => onToyHint(slug),
   }) ?? null;
   const model = made?.model ?? thingModel(slug);
-  const fit = fitModel(model, made?.size);
+  const fit = made?.fit ?? fitModel(model, made?.size);   // an animal's stage fits itself
   // Ola stands in front of the thing, pushed out along the same line when the thing is wide
   const olaSpot = OLA_SPOT.clone();
   if (fit.radius + OLA_CLEAR > olaSpot.length()) olaSpot.setLength(fit.radius + OLA_CLEAR);
-  const plinth = buildPlinth({ land: !fit.sea, bank: fit.sea ? olaSpot : null });
+  const plinth = buildPlinth({ land: !fit.sea, bank: fit.sea ? olaSpot : null, ...made?.plinth });   // an animal's: its habitat's ground and props
   stage.add(plinth);
+  made?.mount?.({ plinth });
 
   // The scene scales wrappers, so a module stays free to scale or move its own model.
   // A sea thing is scaled about the sea level, so it stays afloat.
@@ -106,7 +107,7 @@ export function createScene({
   }
   const inside = made?.inside ?? null;
   const insideHolder = new THREE.Group();
-  insideHolder.userData.pivotY = 0;
+  insideHolder.userData.pivotY = inside?.keepPlinth ? holder.userData.pivotY : 0;   // a glass animal stays where the animal was
   if (inside) {
     inside.group.visible = false;
     insideHolder.add(inside.group);
@@ -160,7 +161,7 @@ export function createScene({
       const cut = mode === 'inside';
       inside.group.visible = cut;
       model.visible = !cut;
-      plinth.visible = !cut;
+      plinth.visible = !cut || Boolean(inside.keepPlinth);
       pop = reduceMotion() ? 1 : 0;
     }
     placeOla();
@@ -199,12 +200,20 @@ export function createScene({
     /** How much the thing is scaled to fit the stage. */
     thingScale: fit.scale,
     get mode() { return mode; },
-    get hasToy() { return typeof made?.press === 'function'; },
-    /** How the toy is played: 'tap', 'hold', 'two' (two buttons) or 'slide' (with a slider); null without a toy. */
-    get toyKind() { return typeof made?.press === 'function' ? made.kind ?? 'tap' : null; },
+    get hasToy() { return typeof made?.press === 'function' && made.hasToy !== false; },
+    /** How the toy is played: 'tap', 'hold', 'two' (two buttons), 'slide' (with a slider) or 'choices' (Feed it, Hide it); null without a toy. */
+    get toyKind() { return this.hasToy ? made.kind ?? 'tap' : null; },
+    /** For a 'choices' toy, the buttons' order now: indexes into the page's choices. */
+    get toyOrder() { return made?.order ?? null; },
+    /** The page's toy and Look inside spot, for an animal (see src/animals/stage.js). */
+    configure(config) {
+      made?.configure?.(config);
+    },
     /** Which of the page's toy stages the toy is at (0, 1, …), or null for a toy without stages. */
     get toyStage() { return typeof made?.stage === 'number' ? made.stage : null; },
     get hasInside() { return Boolean(inside); },
+    /** Look inside labels its steps with just their numbers (an animal: the steps are close together on it). */
+    get stepNumbers() { return Boolean(inside?.numbers); },
     /** The toy's meter 0..1, or null when it has none. */
     get meter() { return made && 'meter' in made ? made.meter : null; },
     setMode,
@@ -218,7 +227,7 @@ export function createScene({
       return true;
     },
 
-    /** Press a toy button: 'main', or 'second' for a toy with two. False when the thing has no toy. */
+    /** Press a toy button: 'main', 'second' for a toy with two, or a choice's place (0–2). False when the thing has no toy. */
     press(which = 'main') {
       return made?.press ? made.press(which) !== false : false;
     },
```

Apply to `src/things/index.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/things/index.js b/src/things/index.js
index 15c0e8d..31279a6 100644
--- a/src/things/index.js
+++ b/src/things/index.js
@@ -1,4 +1,4 @@
-// Things with their own toy and cut-away (Parts 4a–4c), one lazy chunk each.
+// Things with their own toy and cut-away (Parts 4a–4c), one lazy chunk each, and the animals' shared stage (Part 5b).
 // Things not listed here get their island model and no toy.
 //
 // A module's createThing({ rand, reduceMotion, onDone, onHint }) returns
@@ -7,6 +7,11 @@
 // or 'slide' (a slider: slide(0..1)). size: { height, radius, bottom } of the full-grown thing, for a toy
 // that starts small or adds pieces later. stage: for a toy whose button walks through the page's toy stages
 // (the Rock's Break, Press, Heat), the stage it is at now: 0, 1, …. A module may animate its model; the scene scales a wrapper.
+// An animal's stage also has fit ({ scale, radius, sea }, instead of the scene's fitting), plinth (options for the
+// plinth), mount({ plinth }), configure({ toy, spot }) from the page, hasToy, order (a 'choices' toy's buttons), and
+// inside.keepPlinth / inside.numbers (the glass animal stays on its plinth; steps are labelled by number).
+import { ANIMALS, SECTIONS } from '../content/client.js';
+
 const THING_MODULES = {
   volcano: () => import('./volcano.js'),
   mountain: () => import('./mountain.js'),
@@ -22,8 +27,16 @@ const THING_MODULES = {
 
 export const THING_SLUGS = Object.keys(THING_MODULES);
 
+/** An animal's stage (src/animals/stage.js) as a thing module, bound to the animal and its habitat. */
+async function animalThing(slug) {
+  const { createAnimalStage } = await import('../animals/stage.js');
+  const habitat = Object.values(SECTIONS).flatMap((s) => s.island?.habitats ?? []).find((h) => h.animals.includes(slug));
+  return { createThing: (options) => createAnimalStage({ ...options, animal: ANIMALS[slug], habitat }) };
+}
+
 /** The thing's module ({ createThing }), or null. */
 export async function loadThing(slug) {
+  if (ANIMALS[slug]) return animalThing(slug);
   const load = THING_MODULES[slug];
   return load ? load() : null;
 }
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/animal-stage.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1145 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "The animal stage: an animal's page in 3D, with Look inside and its toy"
```

---

## Task 9: Choice buttons, and the page configures the stage

The controls under the stage get a row of three choice buttons above Spin and Look inside (hidden while Look inside is open). On entering a page, `thing-page` hands an animal's stage its toy and own spot from the HTML, shows the choices in the stage's order, follows the order when Feed it shuffles, and labels an animal's Look inside steps with just their numbers (a step label with no words gets the `number` class).

**Files:**
- Modify: `src/app/thing-page.js`, `src/styles/base.css`, `src/ui/labels.js`, `src/ui/thing-controls.js`
- Test: `tests/unit/thing-controls.test.js`, `tests/unit/thing-page.test.js`

- [ ] **Step 1: Write the failing tests.**

Apply to `tests/unit/thing-controls.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/thing-controls.test.js b/tests/unit/thing-controls.test.js
index 60a654c..a3bdcaf 100644
--- a/tests/unit/thing-controls.test.js
+++ b/tests/unit/thing-controls.test.js
@@ -242,3 +242,35 @@ describe('createThingControls', () => {
     expect(handlers.onToy).not.toHaveBeenCalled();
   });
 });
+
+describe('choice buttons (an animal’s Feed it, Hide it)', () => {
+  const FOODS = [{ label: 'Meat', icon: '🍖' }, { label: 'Grass', icon: '🌿' }, { label: 'Fruit', icon: '🍌' }];
+
+  it('show three named buttons instead of the toy button, and pass the place pressed', () => {
+    controls.show({ toy: { label: 'Feed it', icon: '🍽️' }, choices: FOODS, meter: 'Tummy' });
+    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);
+    const group = container.querySelector('.toy-choices');
+    expect(group.hidden).toBe(false);
+    expect(group.getAttribute('aria-label')).toBe('Feed it');
+    expect([...group.querySelectorAll('button')].map((b) => b.textContent.trim())).toEqual(['🍖 Meat', '🌿 Grass', '🍌 Fruit']);
+    button('Grass').click();
+    expect(handlers.onToy).toHaveBeenCalledWith(1);
+  });
+
+  it('take new words in a new order, and wait while Look inside is open', () => {
+    controls.show({ toy: { label: 'Feed it', icon: '🍽️' }, choices: FOODS });
+    controls.setChoices([FOODS[2], FOODS[0], FOODS[1]]);
+    expect(container.querySelector('[data-place="0"]').textContent.trim()).toBe('🍌 Fruit');
+    controls.setMode('inside');
+    expect(container.querySelector('.toy-choices').hidden).toBe(true);
+    controls.setMode('play');
+    expect(container.querySelector('.toy-choices').hidden).toBe(false);
+  });
+
+  it('go away for a thing with a single toy button', () => {
+    controls.show({ toy: { label: 'Feed it', icon: '🍽️' }, choices: FOODS });
+    controls.show({ toy: { label: 'Erupt!', icon: '🌋' } });
+    expect(container.querySelector('.toy-choices').hidden).toBe(true);
+    expect(container.querySelector('[data-act="toy"]').hidden).toBe(false);
+  });
+});
```

Apply to `tests/unit/thing-page.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/thing-page.test.js b/tests/unit/thing-page.test.js
index 4d337b9..074e4a2 100644
--- a/tests/unit/thing-page.test.js
+++ b/tests/unit/thing-page.test.js
@@ -378,3 +378,80 @@ describe('createThingPage (stage)', () => {
     expect(bubble.say).not.toHaveBeenCalled();
   });
 });
+
+describe('createThingPage (an animal)', () => {
+  const LION = { level: 'thing', section: 'animals', slug: 'lion' };
+  const CHOICES = [{ icon: '🍖', label: 'Meat', right: true }, { icon: '🌿', label: 'Grass' }, { icon: '🍌', label: 'Fruit' }];
+  let overlay, controls, animalPage;
+
+  /** A stand-in animal stage: no toy until configured; a choices toy with an order when it is Feed it or Hide it. */
+  function animalView() {
+    const view = {
+      mode: 'play', config: null, toyOrder: [0, 1, 2], meter: null, toyStage: null,
+      get hasToy() { return ['feed', 'hide'].includes(this.config?.toy?.kind); },
+      get toyKind() { return this.hasToy ? 'choices' : null; },
+      configure: vi.fn(function configure(config) { this.config = config; }),
+      setMode: vi.fn(function setMode(next) { this.mode = next; }),
+      press: vi.fn(() => true),
+    };
+    return view;
+  }
+
+  function facts({ kind = 'feed', choices = CHOICES } = {}) {
+    document.body.innerHTML = `<main id="panel"><article class="facts" data-toy-kind="${kind}"${choices ? ` data-toy-choices='${JSON.stringify(choices)}'` : ''} data-toy-label="Feed it" data-toy-icon="🍽️" data-toy-meter="Tummy" data-toy-hint="Lions hunt other animals." data-cheer="Yum!">
+<details class="inside"><ol class="steps"><li data-part="backbone"><b>Backbone</b></li><li data-part="lungs"><b>Lungs and milk</b></li><li data-at="mane"><b>Big mane</b></li></ol></details>
+<p class="sticker" data-sticker hidden><span class="sticker-text">Play with the Lion to earn its sticker.</span></p></article></main>`;
+    document.body.dataset.slug = 'lion';
+    overlay = document.createElement('div');
+    document.body.append(overlay);
+    controls = createThingControls(overlay, { onToy: (which) => animalPage.press(which) });
+    animalPage = createThingPage({ progress, controls, bubble: { say: vi.fn(), hide: vi.fn() } });
+  }
+  const choiceWords = () => [...overlay.querySelectorAll('.toy-choices button')].map((b) => b.textContent.trim());
+
+  it('hands the stage its toy and its own Look inside spot from the page', () => {
+    facts();
+    const view = animalView();
+    animalPage.enter(LION, view);
+    expect(view.configure).toHaveBeenCalledWith({ toy: { kind: 'feed', choices: CHOICES }, spot: 'mane' });
+  });
+
+  it('shows the choices as buttons, in the stage’s order, and presses by place', () => {
+    facts();
+    const view = animalView();
+    animalPage.enter(LION, view);
+    expect(choiceWords()).toEqual(['🍖 Meat', '🌿 Grass', '🍌 Fruit']);
+    expect(document.querySelector('[data-sticker]').hidden).toBe(false);
+    overlay.querySelector('[data-place="2"]').click();
+    expect(view.press).toHaveBeenCalledWith(2);
+  });
+
+  it('follows the stage when Feed it shuffles the foods', () => {
+    facts();
+    const view = animalView();
+    animalPage.enter(LION, view);
+    view.toyOrder = [2, 0, 1];
+    animalPage.frame();
+    expect(choiceWords()).toEqual(['🍌 Fruit', '🍖 Meat', '🌿 Grass']);
+  });
+
+  it('labels Look inside on the stage with just the step numbers when the stage asks', () => {
+    facts();
+    const labels = createLabels(overlay);
+    animalPage = createThingPage({ progress, controls, labels, bubble: { say: vi.fn(), hide: vi.fn() } });
+    animalPage.enter(LION, Object.assign(animalView(), { stepNumbers: true }));
+    const tags = [...overlay.querySelectorAll('.tag.step')];
+    expect(tags.map((t) => t.textContent)).toEqual(['1', '2', '3']);
+    expect(tags.every((t) => t.classList.contains('number'))).toBe(true);
+  });
+
+  it('has no toy and no sticker line for an animal whose toy comes in Part 5c', () => {
+    facts({ kind: 'move', choices: null });
+    const view = animalView();
+    animalPage.enter(LION, view);
+    expect(view.configure).toHaveBeenCalledWith({ toy: { kind: 'move', choices: null }, spot: 'mane' });
+    expect(overlay.querySelector('.toy-choices').hidden).toBe(true);
+    expect(overlay.querySelector('[data-act="toy"]').hidden).toBe(true);
+    expect(document.querySelector('[data-sticker]').hidden).toBe(true);
+  });
+});
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/thing-controls.test.js tests/unit/thing-page.test.js`
Expected: FAIL. Eight tests fail: no choice buttons, and the page never calls `configure`.

- [ ] **Step 3: Write the code.**

Apply to `src/app/thing-page.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/app/thing-page.js b/src/app/thing-page.js
index 3061600..e772e7e 100644
--- a/src/app/thing-page.js
+++ b/src/app/thing-page.js
@@ -6,23 +6,31 @@ import { PEEK_INSIDE } from './greeting.js';
 
 const HINT_GAP_MS = 8000;      // Ola gives a hint at most this often
 
-/** Step labels for the scene, from the page's numbered steps. */
-function stepItems(panel) {
+/** Step labels for the scene, from the page's numbered steps; with `numbers`, just the numbers (the words stay in the page). */
+function stepItems(panel, { numbers = false } = {}) {
   return [...panel.querySelectorAll('.steps li')].map((li, i) => ({
-    id: `step:${i + 1}`, kind: 'step', n: i + 1, text: li.querySelector('b')?.textContent ?? '',
+    id: `step:${i + 1}`, kind: 'step', n: i + 1, text: numbers ? '' : li.querySelector('b')?.textContent ?? '',
   }));
 }
 
-/** The toy's stage words from the page (`data-toy-stages`), or null. */
-function readStages(text) {
+/** A list from the page (`data-toy-stages`, `data-toy-choices`), or null. */
+function readList(text) {
   try {
-    const stages = text ? JSON.parse(text) : null;
-    return Array.isArray(stages) ? stages : null;     // anything else would break the stage lookup
+    const list = text ? JSON.parse(text) : null;
+    return Array.isArray(list) ? list : null;         // anything else would break the lookups
   } catch {
     return null;
   }
 }
 
+/** What an animal's stage needs from its page: the toy (kind and choices) and its own Look inside spot. */
+function animalConfig(panel, data) {
+  return {
+    toy: data.toyKind ? { kind: data.toyKind, choices: readList(data.toyChoices) } : null,
+    spot: panel?.querySelector('.steps li[data-at]')?.dataset.at ?? null,
+  };
+}
+
 export function createThingPage({ doc = document, progress, controls = null, labels = null, bubble = null, reduceMotion = () => false, now = () => performance.now() }) {
   let quiz = null;
   let slug = null;
@@ -31,6 +39,8 @@ export function createThingPage({ doc = document, progress, controls = null, lab
   let lastHint = -Infinity;
   let stages = null;           // the toy button's words for each stage, for a toy that moves through stages
   let shownStage = null;       // the stage the button is named for
+  let choices = null;          // a choices toy's buttons (an animal's Feed it, Hide it), in the page's order
+  let shownOrder = null;       // the order the buttons show them in
   const panel = () => doc.getElementById('panel');
   const facts = () => panel()?.querySelector('.facts');
 
@@ -54,22 +64,27 @@ export function createThingPage({ doc = document, progress, controls = null, lab
         onRight: () => progress.addFeather(quizFeather(slug)),
       });
       view = nextView?.setMode ? nextView : null;
+      const data = facts()?.dataset ?? {};
+      view?.configure?.(animalConfig(panel(), data));    // an animal's toy and Look inside spot come from its page
       // The sticker line only asks for a toy the child can play.
       if (progress.hasSticker(slug) || view?.hasToy) showSticker(panel(), { earned: progress.hasSticker(slug) });
       if (!view) return;
-      const data = facts()?.dataset ?? {};
       const toy = view.hasToy;
-      stages = toy ? readStages(data.toyStages) : null;
+      const picking = toy && view.toyKind === 'choices';
+      choices = picking ? readList(data.toyChoices) : null;
+      shownOrder = picking ? [...view.toyOrder] : null;
+      stages = toy && !picking ? readList(data.toyStages) : null;
       shownStage = toy && stages ? view.toyStage : null;     // the button starts named for this stage: no announcement on entry
       controls?.show({
         toy: toy ? stages?.[view.toyStage ?? 0] ?? { label: data.toyLabel, icon: data.toyIcon } : null,
         second: toy && view.toyKind === 'two' && data.toySecondLabel ? { label: data.toySecondLabel, icon: data.toySecondIcon } : null,
         hold: toy && view.toyKind === 'hold',
         slider: toy && view.toyKind === 'slide' && data.toySliderLabel ? { label: data.toySliderLabel, from: data.toySliderFrom, to: data.toySliderTo } : null,
+        choices: choices && shownOrder.map((i) => choices[i]),
         meter: view.meter !== null ? data.toyMeter ?? null : null,
         spin: !reduceMotion(),
       });
-      labels?.set(stepItems(panel()));
+      labels?.set(stepItems(panel(), { numbers: view.stepNumbers }));
       mode = 'play';
       doc.body.dataset.mode = 'play';
       view.setMode('play');
@@ -100,7 +115,7 @@ export function createThingPage({ doc = document, progress, controls = null, lab
     spin() {
       view?.spin();
     },
-    /** A toy button: 'main', or 'second' for a toy with two. */
+    /** A toy button: 'main', 'second' for a toy with two, or a choice's place (0–2). */
     press(which = 'main') {
       view?.press(which);
     },
@@ -123,6 +138,11 @@ export function createThingPage({ doc = document, progress, controls = null, lab
       if (!view) return;
       if (view.meter !== null) controls?.setMeter(view.meter);
       if (mode !== 'play') return;
+      const order = choices ? view.toyOrder : null;
+      if (order && order.some((i, place) => i !== shownOrder[place])) {   // Feed it shuffled its foods
+        shownOrder = [...order];
+        controls?.setChoices(order.map((i) => choices[i]));
+      }
       const stage = stages ? view.toyStage : null;
       if (stage !== null && stage !== shownStage && stages[stage]) {
         shownStage = stage;
```

Apply to `src/styles/base.css` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/styles/base.css b/src/styles/base.css
index c7563a8..4c5d0b2 100644
--- a/src/styles/base.css
+++ b/src/styles/base.css
@@ -396,6 +396,10 @@ body[data-level="thing"] .alt li { width: auto; padding: 4px 8px; }
 .ctl.toy[data-act="second"] { background: #3672a8; box-shadow: 0 5px 0 #1f4a72; }
 .ctl.toy.hold { touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
 .ctl.toy.holding { transform: translateY(3px); box-shadow: 0 2px 0 #7d3a21; }
+.thing-controls:has(.toy-choices:not([hidden])) { flex-wrap: wrap; }
+.toy-choices { display: flex; gap: 8px; order: -1; flex-basis: 100%; justify-content: center; }   /* the choices get a row above Spin and Look inside */
+.toy-choices[hidden] { display: none; }
+.ctl.toy.choice { padding: 12px 18px; font-size: 18px; }
 .toy-slider { position: absolute; left: 50%; bottom: 84px; transform: translateX(-50%); z-index: 2; display: flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 999px; background: var(--cream); box-shadow: inset 0 0 0 3px var(--line); pointer-events: auto; color: var(--ink); font-weight: 800; white-space: nowrap; width: max-content; max-width: calc(100% - 24px); }
 .toy-slider input { width: 180px; min-height: 44px; margin: 0; background: transparent; cursor: pointer; appearance: none; -webkit-appearance: none; }
 /* a fat thumb and a visible track, so small fingers can find and drag it */
@@ -412,11 +416,14 @@ body[data-level="thing"] .alt li { width: auto; padding: 4px 8px; }
 .spin-hint { position: absolute; left: 16px; top: 16px; z-index: 2; margin: 0; padding: 6px 12px; border-radius: 999px; background: rgba(255, 253, 248, 0.92); font-size: 14px; font-weight: 800; color: var(--ink2); pointer-events: none; }
 .tag.step { --tag-bg: var(--cream); pointer-events: none; cursor: default; font-size: 15px; }
 .tag.step i { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--ink); color: #fff; font-style: normal; font-weight: 900; }
+.tag.step.number { padding: 3px; }
 body[data-level="thing"] #stage canvas { touch-action: none; cursor: grab; }
 @media (max-width: 899px) {
   .thing-controls { bottom: 10px; gap: 6px; flex-wrap: wrap; }
   .ctl { font-size: 14px; padding: 8px 12px; min-height: 44px; min-width: 44px; }
   .ctl.toy { font-size: 15px; padding: 8px 14px; }
+  .toy-choices { gap: 6px; }
+  .ctl.toy.choice { font-size: 14px; padding: 8px 10px; }
   /* Spin shows only its arrow on a phone; its word stays for screen readers */
   .ctl[data-act="spin"] { padding: 8px; font-size: 20px; line-height: 1; }
   .ctl[data-act="spin"] .ctl-text { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
@@ -435,5 +442,7 @@ body[data-level="thing"] #stage canvas { touch-action: none; cursor: grab; }
   .thing-controls { gap: 3px; }
   .ctl { padding: 8px 6px; font-size: 13px; }
   .ctl.toy { padding: 8px 6px; font-size: 13px; }
+  .toy-choices { gap: 3px; }
+  .ctl.toy.choice { padding: 8px 6px; font-size: 13px; }
   .ctl[data-act="spin"] { padding: 8px; font-size: 20px; }
 }
```

Apply to `src/ui/labels.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/ui/labels.js b/src/ui/labels.js
index 3c12a0c..d08192a 100644
--- a/src/ui/labels.js
+++ b/src/ui/labels.js
@@ -96,6 +96,7 @@ function makeTag(item, onSoon, onFocus, onFeather, onAnimal) {
     const number = document.createElement('i');
     number.textContent = String(item.n);
     el.prepend(number);
+    if (!item.text) el.classList.add('number');   // just the number (an animal's Look inside: the words are beside the stage)
   }
   if (item.found) {
     el.classList.add('found');
```

Apply to `src/ui/thing-controls.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/ui/thing-controls.js b/src/ui/thing-controls.js
index 51a088e..14dcefe 100644
--- a/src/ui/thing-controls.js
+++ b/src/ui/thing-controls.js
@@ -1,7 +1,8 @@
 /**
  * Under the thing (spec §8): ↻ Spin · the toy · 🔍 Look inside, plus the toy's meter and a drag hint.
  * A toy may also have a second button (the Tree's Water), be held down (the Mountain's Push!),
- * or come with a slider (the Rainbow's sun). Hidden until a thing scene is on stage.
+ * come with a slider (the Rainbow's sun), or be three choices instead of one button (an animal's Feed it, Hide it).
+ * Hidden until a thing scene is on stage.
  */
 const HOLD_CLICK_MS = 500;      // a click this soon after a hold ends belongs to that hold
 const SLIDER_TO = 0.75;         // from here on the slider reads as its far word (the Rainbow's BEHIND)
@@ -22,6 +23,7 @@ export function createThingControls(container, {
   box.innerHTML = `<button type="button" class="ctl" data-act="spin"><span aria-hidden="true">↻</span> <span class="ctl-text">Spin</span></button>
 ${toyButton('toy')}
 ${toyButton('second')}
+<span class="toy-choices" role="group" hidden>${[0, 1, 2].map((i) => `<button type="button" class="ctl toy choice" data-act="choice" data-place="${i}"><span class="toy-icon" aria-hidden="true"></span> <span class="toy-label"></span></button>`).join('')}</span>
 <button type="button" class="ctl" data-act="inside" aria-pressed="false"><span aria-hidden="true">🔍</span> Look inside</button>
 <span class="sr-only toy-announce" aria-live="polite"></span>`;
   const meter = document.createElement('div');
@@ -49,13 +51,17 @@ ${toyButton('second')}
   const toy = box.querySelector('[data-act="toy"]');
   const second = box.querySelector('[data-act="second"]');
   const inside = box.querySelector('[data-act="inside"]');
+  const choiceBox = box.querySelector('.toy-choices');
+  const choiceButtons = [...choiceBox.querySelectorAll('button')];
   const announce = box.querySelector('.toy-announce');
   const range = slider.querySelector('input');
   const fill = meter.querySelector('i');
   const actions = { spin: onSpin, toy: () => onToy('main'), second: () => onToy('second'), inside: onInside };
+  actions.choice = (button) => onToy(Number(button.dataset.place));
   let hasToy = false;
   let hasSecond = false;
   let hasSlider = false;
+  let hasChoices = false;
   let hasMeter = false;
   let holdMode = false;
   let holding = false;
@@ -69,7 +75,7 @@ ${toyButton('second')}
     if (!button || button.hidden) return;     // a captured pointerup can click a button that just hid
     // A held toy is played by holding; a click counts only when no hold came just before it (a screen reader's press).
     if (button === toy && holdMode && (holding || now() - heldAt < HOLD_CLICK_MS)) return;
-    actions[button.dataset.act]();
+    actions[button.dataset.act](button);
   });
 
   function startHold() {
@@ -131,12 +137,16 @@ ${toyButton('second')}
     element: box,
     /**
      * toy: { label, icon } or null; second: a second button { label, icon } or null; hold: the toy is held down;
-     * slider: { label, from, to } or null; meter: its name or null; spin: false hides Spin (nothing to spin with reduced motion).
+     * slider: { label, from, to } or null; choices: three { label, icon } buttons instead of the toy button, or null;
+     * meter: its name or null; spin: false hides Spin (nothing to spin with reduced motion).
      */
-    show({ toy: toyText = null, second: secondText = null, hold = false, slider: sliderText = null, meter: meterName = null, spin: canSpin = true } = {}) {
+    show({ toy: toyText = null, second: secondText = null, hold = false, slider: sliderText = null, choices = null, meter: meterName = null, spin: canSpin = true } = {}) {
       endHold();
       spin.hidden = !canSpin;
-      hasToy = Boolean(toyText);
+      hasChoices = Boolean(choices?.length);
+      choiceBox.setAttribute('aria-label', toyText?.label ?? 'Choices');
+      if (hasChoices) this.setChoices(choices);
+      hasToy = Boolean(toyText) && !hasChoices;
       hasSecond = hasToy && Boolean(secondText);
       hasSlider = hasToy && Boolean(sliderText);
       holdMode = hasToy && hold;
@@ -173,6 +183,7 @@ ${toyButton('second')}
       inside.setAttribute('aria-pressed', String(looking));
       toy.hidden = !hasToy || looking;
       second.hidden = !hasSecond || looking;
+      choiceBox.hidden = !hasChoices || looking;
       slider.hidden = !hasSlider || looking;
       meter.hidden = !hasMeter || looking;
     },
@@ -183,6 +194,10 @@ ${toyButton('second')}
       meter.setAttribute('aria-valuenow', String(percent));
       fill.style.height = `${percent}%`;
     },
+    /** The three choice buttons' words, in their order now ([{ label, icon }]). */
+    setChoices(list) {
+      choiceButtons.forEach((button, i) => label(button, list[i]));
+    },
     /** New words for the toy button, for a toy that moves through stages (the Rock's Break, Press, Heat). */
     relabel(text) {
       label(toy, text);
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/thing-controls.test.js tests/unit/thing-page.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1153 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "Choice buttons for Feed it and Hide it; the page hands an animal's stage its toy and spot"
```

---

## Task 10: From the island to a page, and back

Tapping an animal (or its tag, now a link) zooms the camera close on it while Ola says its fact, then its page fades in (`zoomTo`, the director's `travel` trip without a boat). Back builds the habitat close on the animal and zooms out (`start: { from }`, `zoomOut`, the `back` trip to a habitat). Visiting an animal's page meets it, and met animals in the Field guide link to their pages.

**Files:**
- Modify: `src/app/director.js`, `src/main.js`, `src/scenes/habitats.js`, `src/styles/base.css`, `src/ui/field-guide.js`, `src/ui/labels.js`
- Test: `tests/unit/director.test.js`, `tests/unit/field-guide-ui.test.js`, `tests/unit/habitats-scene.test.js`, `tests/unit/labels.test.js`

- [ ] **Step 1: Write the failing tests.**

Apply to `tests/unit/director.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/director.test.js b/tests/unit/director.test.js
index 240a199..7348bca 100644
--- a/tests/unit/director.test.js
+++ b/tests/unit/director.test.js
@@ -68,6 +68,17 @@ describe('tripKind', () => {
     expect(tripKind(SAVANNA, EARTH, { reduce: false })).toBe('rise');
   });
 
+  it('zooms from a habitat to an animal’s page, and goes back to the habitat', () => {
+    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
+    const LION = { level: 'thing', section: 'animals', slug: 'lion' };
+    expect(tripKind(SAVANNA, LION, { reduce: false, canTravel: true })).toBe('travel');
+    expect(tripKind(SAVANNA, LION, { reduce: false })).toBe('fade');
+    expect(tripKind(SAVANNA, VOLCANO, { reduce: false, canTravel: true })).toBe('fade');   // another island's thing
+    expect(tripKind(LION, SAVANNA, { reduce: false })).toBe('back');
+    expect(tripKind(LION, { level: 'section', section: 'animals' }, { reduce: false })).toBe('back');
+    expect(tripKind(LION, SAVANNA, { reduce: true })).toBe('fade');
+  });
+
   it('keys scenes by level, section and slug', () => {
     expect(sceneKey(VOLCANO)).toBe('thing|nature|volcano');
     expect(sceneKey(EARTH)).toBe('earth||');
@@ -101,6 +112,37 @@ describe('createDirector', () => {
     expect(root().dataset.scene).toBe('thing');
   });
 
+  it('zooms in on an animal (no boat on the Animals island) before opening its page', async () => {
+    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
+    const LION = { level: 'thing', section: 'animals', slug: 'lion' };
+    const swap = vi.fn();
+    const d = make();
+    await d.show(SAVANNA);
+    built[0].zoomTo = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
+    await d.travel(SAVANNA, LION, swap);
+    expect(built[0].zoomTo).toHaveBeenCalledWith('lion');
+    expect(swap).toHaveBeenCalledOnce();
+    expect(root().dataset.lastTrip).toBe('travel');
+    expect(root().dataset.scene).toBe('thing');
+  });
+
+  it('goes back from an animal to its habitat, zoomed in on it first', async () => {
+    const SAVANNA = { level: 'habitat', section: 'animals', slug: 'savanna' };
+    const LION = { level: 'thing', section: 'animals', slug: 'lion' };
+    const d = make();
+    await d.show(LION);
+    loadScene.mockImplementation(async (level) => (opts) => {
+      const view = makeView(level, opts);
+      view.zoomOut = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
+      return view;
+    });
+    await d.travel(LION, SAVANNA, vi.fn());
+    const island = built.at(-1);
+    expect(island.opts).toMatchObject({ level: 'habitat', slug: 'savanna', start: { from: 'lion' } });
+    expect(island.zoomOut).toHaveBeenCalledWith('lion');
+    expect(root().dataset.scene).toBe('habitat');
+  });
+
   it('goes back from a thing by building the island zoomed in and zooming out', async () => {
     const swap = vi.fn();
     const d = make();
```

Apply to `tests/unit/field-guide-ui.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/field-guide-ui.test.js b/tests/unit/field-guide-ui.test.js
index 157b748..25aad58 100644
--- a/tests/unit/field-guide-ui.test.js
+++ b/tests/unit/field-guide-ui.test.js
@@ -31,6 +31,14 @@ describe('createFieldGuide', () => {
     expect(panel.hidden).toBe(true);
   });
 
+  it('links a met animal to its page', () => {
+    const container = document.createElement('div');
+    const ui = createFieldGuide(container, document, { base: '/curiola/' });
+    ui.set(guide);
+    expect(container.querySelector('li.met a').getAttribute('href')).toBe('/curiola/things/lion/');
+    expect(container.querySelector('li.unknown a')).toBeNull();
+  });
+
   it('marks a sticker with a star for the eyes and a word for screen readers', () => {
     const container = document.createElement('div');
     const ui = createFieldGuide(container);
```

Apply to `tests/unit/habitats-scene.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/habitats-scene.test.js b/tests/unit/habitats-scene.test.js
index ce98df9..4f114b4 100644
--- a/tests/unit/habitats-scene.test.js
+++ b/tests/unit/habitats-scene.test.js
@@ -1,7 +1,7 @@
 // The Animals island scene (spec Animals §4).
 import { describe, it, expect, vi } from 'vitest';
 import * as THREE from 'three';
-import { createScene, HABITAT_ZOOM, GLIDE_SECONDS, wholeZoom } from '../../src/scenes/habitats.js';
+import { createScene, HABITAT_ZOOM, GLIDE_SECONDS, ANIMAL_ZOOM, ZOOM_SECONDS, wholeZoom } from '../../src/scenes/habitats.js';
 import { drawCalls } from '../../src/core/draw-calls.js';
 import { SECTIONS } from '../../src/content/client.js';
 import { createLand } from '../../src/habitats/land.js';
@@ -111,6 +111,63 @@ describe('gliding into a habitat', () => {
   });
 });
 
+describe('an animal’s page', () => {
+  /** Where the camera looks now, on the ground plane under it. */
+  const lookAt = (view) => {
+    const dir = new THREE.Vector3();
+    view.camera.getWorldDirection(dir);
+    const p = view.camera.position.clone();
+    return p.addScaledVector(dir, -p.y / dir.y);
+  };
+
+  it('tags an animal with a link to its page', () => {
+    const view = make({ level: 'habitat', slug: 'savanna' });
+    expect(view.labelItems.find((i) => i.id === 'animal:lion')).toMatchObject({ kind: 'animal', href: '/curiola/things/lion/' });
+    expect(view.labelItems.find((i) => i.id === 'peek:meerkat').href).toBeUndefined();   // a hidden one must be found first
+  });
+
+  it('zooms in close on the animal before its page opens, and stays there', () => {
+    const view = make({ level: 'habitat', slug: 'savanna' });
+    view.update(0);
+    const trip = view.zoomTo('lion');
+    expect(trip).toBeTruthy();
+    view.update(ZOOM_SECONDS / 2);
+    expect(view.camera.zoom).toBeGreaterThan(HABITAT_ZOOM);
+    view.update(ZOOM_SECONDS);
+    expect(view.camera.zoom).toBe(ANIMAL_ZOOM);
+    view.update(0.5);                                           // no trip now: the camera stays on the lion
+    expect(view.camera.zoom).toBe(ANIMAL_ZOOM);
+    expect(view.zoomTo('volcano')).toBeNull();
+  });
+
+  it('starts close on the animal after Back, then zooms out to its habitat', () => {
+    const view = make({ level: 'habitat', slug: 'savanna', start: { from: 'lion' } });
+    view.update(0);
+    expect(view.camera.zoom).toBe(ANIMAL_ZOOM);
+    view.zoomOut('lion');
+    view.update(ZOOM_SECONDS + 0.1);
+    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
+    const savanna = land.byId.get('savanna');
+    const look = lookAt(view);
+    expect(Math.hypot(look.x - savanna.x, look.z - savanna.z)).toBeLessThan(1.5);   // framed on the Savanna again
+  });
+
+  it('lets go of the animal when a glide or a reset comes first', () => {
+    const view = make({ level: 'habitat', slug: 'savanna' });
+    view.update(0);
+    view.zoomTo('lion');
+    view.update(ZOOM_SECONDS + 0.1);
+    view.reset();
+    view.update(0.1);
+    expect(view.camera.zoom).toBe(HABITAT_ZOOM);
+    view.zoomTo('lion');
+    view.update(ZOOM_SECONDS + 0.1);
+    view.goTo(null);
+    view.update(GLIDE_SECONDS + 0.1);
+    expect(view.camera.zoom).toBe(wholeZoom(SIZE.width / SIZE.height));
+  });
+});
+
 describe('Ola in a habitat', () => {
   it('has her bubble open away from the habitat’s middle, over open ground', () => {
     for (const slug of ['savanna', 'desert', 'reef']) {
```

Apply to `tests/unit/labels.test.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/unit/labels.test.js b/tests/unit/labels.test.js
index f5f4082..e7acf0a 100644
--- a/tests/unit/labels.test.js
+++ b/tests/unit/labels.test.js
@@ -265,6 +265,16 @@ describe('Animals island labels', () => {
   });
   const tag = (id) => container.querySelector(`[data-id="${id}"]`);
 
+  it('makes an animal with a page a link to it (a 👀 stays a button)', () => {
+    labels.set([
+      { id: 'animal:lion', kind: 'animal', text: 'Lion', href: '/curiola/things/lion/' },
+      { id: 'peek:meerkat', kind: 'peek', text: '👀', label: 'Someone is hiding here' },
+    ]);
+    expect(tag('animal:lion').tagName).toBe('A');
+    expect(tag('animal:lion').getAttribute('href')).toBe('/curiola/things/lion/');
+    expect(tag('peek:meerkat').tagName).toBe('BUTTON');
+  });
+
   it('makes a habitat pin a link: the emoji shows, the name slides out, and readers hear the name', () => {
     const pin = tag('habitat:savanna');
     expect(pin.tagName).toBe('A');
```

- [ ] **Step 2: Run them to see them fail.**

Run: `npx vitest run tests/unit/director.test.js tests/unit/field-guide-ui.test.js tests/unit/habitats-scene.test.js tests/unit/labels.test.js`
Expected: FAIL. Nine tests fail: a habitat has no `zoomTo`, the director fades instead of travelling, and tags and tiles are not links.

- [ ] **Step 3: Write the code.**

Apply to `src/app/director.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/app/director.js b/src/app/director.js
index e08e343..46185ff 100644
--- a/src/app/director.js
+++ b/src/app/director.js
@@ -14,8 +14,8 @@ export function tripKind(from, to, { reduce, canDive = false, canTravel = false,
   if (onIsland(from) && onIsland(to) && from.section === to.section && canGlide) return 'glide';
   if (from.level === 'earth' && to.level === 'section' && canDive) return 'dive';
   if (onIsland(from) && to.level === 'earth') return 'rise';
-  if (from.level === 'section' && to.level === 'thing' && canTravel) return 'travel';
-  if (from.level === 'thing' && to.level === 'section' && to.section === from.section) return 'back';
+  if (onIsland(from) && to.level === 'thing' && to.section === from.section && canTravel) return 'travel';
+  if (from.level === 'thing' && onIsland(to) && to.section === from.section) return 'back';   // an animal goes back to its habitat
   return 'fade';
 }
 
@@ -144,9 +144,10 @@ export function createDirector({
     await play(result.view?.rise?.(from.section), 'rise');
   }
 
+  /** Island → thing: Nature's boat sails there (travelTo); then the camera zooms in on it, and the page fades in. */
   async function travelOnIsland(to, swap, stale) {
     const loading = build(to);   // start early so the load hides behind the trip
-    await play(current.view.travelTo(to.slug), 'travel');
+    await play(current.view.travelTo?.(to.slug), 'travel');
     if (stale()) return discard(await loading);
     await play(current.view.zoomTo?.(to.slug), 'travel');
     if (stale()) return discard(await loading);
@@ -211,7 +212,7 @@ export function createDirector({
       const kind = tripKind(from, to, {
         reduce: reduceMotion(),
         canDive: Boolean(current.view?.dive),
-        canTravel: Boolean(current.view?.travelTo),
+        canTravel: Boolean(current.view?.travelTo || current.view?.zoomTo),   // Nature's boat, or the Animals island's zoom
         canGlide: Boolean(current.view?.goTo),
       });
       root.dataset.arrive = kind;   // CSS slides the new layout in after a travel
```

Apply to `src/main.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/main.js b/src/main.js
index a6c9b74..d2f2a34 100644
--- a/src/main.js
+++ b/src/main.js
@@ -57,7 +57,7 @@ async function boot() {
   const rotate = createRotateControl(overlay, { onTurn: (degrees) => director?.view?.rotateBy?.(degrees) });
   const skyControl = createSkyControl(overlay, { onChange: (sky) => changeSky(sky) });
   const questCard = createQuestCard(overlay);
-  const guide = createFieldGuide(overlay);
+  const guide = createFieldGuide(overlay, document, { base });
   let thingPage = null;
   const thingControls = createThingControls(overlay, {
     onSpin: () => thingPage.spin(),
@@ -260,8 +260,8 @@ async function boot() {
       router.navigate(`${base}${director.view.section}/${key}/`);
       return;
     }
-    if (kind === 'animal') {
-      meetAnimal(key, meetText(ANIMALS[key]));
+    if (kind === 'animal') {             // its page (visiting it meets the animal)
+      router.navigate(`${base}things/${key}/`);
       return;
     }
     if (kind === 'peek') {
@@ -341,6 +341,7 @@ async function boot() {
   function record(route) {
     if (route.level === 'thing') {
       progress.visit(route.slug, route.section);
+      if (ANIMALS[route.slug]) progress.meet(route.slug);   // visiting an animal's page meets it (the Field guide)
       return recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky: progress.sky(), progress });
     }
     if (route.level === 'section' || route.level === 'habitat') {
@@ -399,7 +400,9 @@ async function boot() {
     transition: (swap, trip) => {
       bubble.hide();
       const thing = trip.to.level === 'thing' ? THINGS[trip.to.slug] : null;
-      if (director && thing && trip.from.level === 'section' && !reduceMotion() && director.view?.olaAt?.thing !== trip.to.slug) bubble.say(travelText(thing), { seconds: 3 });
+      const animal = thing && ANIMALS[thing.slug];
+      if (director && animal && trip.from.level === 'habitat' && !reduceMotion()) bubble.say(meetText(animal), { seconds: 3 });   // its fact while the camera zooms in
+      else if (director && thing && trip.from.level === 'section' && !reduceMotion() && director.view?.olaAt?.thing !== trip.to.slug) bubble.say(travelText(thing), { seconds: 3 });
       return director ? director.travel(trip.from, trip.to, swap) : fadeSwap(document, swap);
     },
     onRoute: (route, { quiet } = {}) => arrive(route, { quiet }),
```

Apply to `src/scenes/habitats.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/scenes/habitats.js b/src/scenes/habitats.js
index a49cba8..05a28a4 100644
--- a/src/scenes/habitats.js
+++ b/src/scenes/habitats.js
@@ -30,6 +30,8 @@ const CAMERA_OFFSET = new THREE.Vector3(20, 20, 20).sub(LOOK);
 export const wholeZoom = (aspect) => (aspect < 1.2 ? 1 : 1.1);
 export const HABITAT_ZOOM = 2.8;                      // orthographic zoom inside a habitat
 export const GLIDE_SECONDS = 1.2;
+export const ANIMAL_ZOOM = 6.5;                       // close on an animal, before its page opens (and after Back)
+export const ZOOM_SECONDS = 0.9;
 const OLA_SCALE = 0.45;
 const HEAD = new THREE.Vector3(0, 0.6, 0);
 const FACE_CAMERA = Math.PI / 4;
@@ -189,6 +191,7 @@ export function createScene({
     world.rotation.y = angles.yaw;
   }
   aim(goalFor(current));
+  let focus = null;                                        // the animal the camera is close on (zoomTo), or null
 
   let turnTarget = null;
   let easedYaw = angles.yaw;
@@ -230,7 +233,7 @@ export function createScene({
       for (const a of placed) {
         if (a.habitat !== current || !herd.isOut(a.slug)) continue;
         if (herd.isHiding(a.slug)) items.push({ id: `peek:${a.slug}`, kind: 'peek', text: '👀', label: 'Someone is hiding here' });
-        else items.push({ id: `animal:${a.slug}`, kind: 'animal', text: a.name, found: metSet.has(a.slug) });
+        else items.push({ id: `animal:${a.slug}`, kind: 'animal', text: a.name, href: `${base}things/${a.slug}/`, found: metSet.has(a.slug) });
       }
     }
     return [...items, ...feathers.labelItems()];
@@ -307,6 +310,7 @@ export function createScene({
     landTrips();
     quietLanding = false;
     current = id;
+    focus = null;
     const flight = (id && id !== olaHabitat) || wasFlying ? { from, to: standAt(id ?? olaHabitat) } : null;
     if (id) olaHabitat = id;
     if (controls) controls.enabled = false;
@@ -334,6 +338,43 @@ export function createScene({
     return next;
   }
 
+  // ---------- close on an animal (its page) ----------
+  /** Where the camera looks close on an animal (world space: the island may have turned). */
+  function animalGoal(slug) {
+    world.rotation.y = angles.yaw;
+    world.updateMatrixWorld(true);
+    return { zoom: ANIMAL_ZOOM, look: herd.top(slug).applyMatrix4(world.matrixWorld).add(new THREE.Vector3(0, -0.2, 0)) };
+  }
+
+  /** From wherever the camera is now, close on `slug` ('in', its page opens next) or back out to the view ('out'). */
+  function zoomTrip(slug, toward) {
+    const fromZoom = camera.zoom;                          // taken before the skip, so a cut-short trip does not jump
+    const fromLook = lookNow.clone();
+    quietLanding = true;
+    landTrips();
+    quietLanding = false;
+    focus = toward === 'in' ? slug : null;
+    if (controls) controls.enabled = false;
+    const next = createTrip({
+      duration: ZOOM_SECONDS,
+      onUpdate: (t) => {
+        const e = easeInOut(t);
+        const goal = toward === 'in' ? animalGoal(slug) : goalFor(current);
+        aim({ zoom: THREE.MathUtils.lerp(fromZoom, goal.zoom, e), look: fromLook.clone().lerp(goal.look, e) });
+        if (t < 1) return;
+        trip = null;
+        if (toward === 'out' && controls) controls.enabled = true;
+      },
+    });
+    trip = next;
+    return next;
+  }
+  // Back from an animal's page: start close on it (zoomOut then glides out).
+  if (start?.from && habitatOf.has(start.from)) {
+    focus = start.from;
+    aim(animalGoal(start.from));
+  }
+
   return {
     scene,
     camera,
@@ -358,6 +399,14 @@ export function createScene({
     anchors,
     pickAt,
     goTo,
+    /** Close on an animal; its page opens next. Null for an animal not on this island. */
+    zoomTo(slug) {
+      return habitatOf.has(slug) ? zoomTrip(slug, 'in') : null;
+    },
+    /** Back from an animal's page: from close on it out to the habitat (or the whole island). */
+    zoomOut(slug) {
+      return habitatOf.has(slug) ? zoomTrip(slug, 'out') : null;
+    },
     get altitude() { return 'land'; },
     get heading() { return THREE.MathUtils.radToDeg(-angles.yaw); },
     get turning() { return turnTarget !== null; },
@@ -368,6 +417,7 @@ export function createScene({
       landTrips();
       quietLanding = false;
       trip = null;
+      focus = null;
       aim(goalFor(current));
       if (controls) controls.enabled = true;
     },
@@ -409,7 +459,7 @@ export function createScene({
       }
       easedYaw = angles.yaw;
       world.rotation.y = angles.yaw;
-      if (!trip && current) aim(goalFor(current));            // inside a habitat the camera follows it round as the island turns
+      if (!trip && (focus || current)) aim(focus ? animalGoal(focus) : goalFor(current));   // the camera follows its habitat (or animal) round as the island turns
       guide.rotation.y = FACE_CAMERA - angles.yaw;
       resting.rotation.y = FACE_CAMERA - angles.yaw;
       const still = reduceMotion();
```

Apply to `src/styles/base.css` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/styles/base.css b/src/styles/base.css
index 4c5d0b2..9715790 100644
--- a/src/styles/base.css
+++ b/src/styles/base.css
@@ -286,6 +286,8 @@ body[data-level="thing"] .alt li { width: auto; padding: 4px 8px; }
 .guide-animals { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
 .guide-animals li { padding: 4px 10px; border-radius: 999px; background: #f1ede4; font-size: 13px; font-weight: 800; }
 .guide-animals li.met { background: var(--sun-bg); }
+.guide-animals li.met a { color: inherit; text-decoration: none; }
+.guide-animals li.met a:hover, .guide-animals li.met a:focus-visible { text-decoration: underline; }
 .guide-animals li.unknown { color: var(--ink2); font-weight: 700; }
 /* not met yet: a round "?" badge in the tile's colours (the ❔ emoji drew tiny and faint) */
 .guide-q { display: inline-grid; place-items: center; width: 18px; height: 18px; margin-right: 2px; border-radius: 50%; background: var(--ink2); color: #f1ede4; font-size: 12px; font-weight: 900; line-height: 1; vertical-align: -3px; }
```

Apply to `src/ui/field-guide.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/ui/field-guide.js b/src/ui/field-guide.js
index d0c6bc3..5929e2b 100644
--- a/src/ui/field-guide.js
+++ b/src/ui/field-guide.js
@@ -1,7 +1,7 @@
 import { esc } from '../pages/html.js';
 
-/** The 📖 Field guide (spec Animals §4.7): a pill with the count, and a panel with every habitat's animals. */
-export function createFieldGuide(container, doc = document) {
+/** The 📖 Field guide (spec Animals §4.7): a pill with the count, and a panel with every habitat's animals (met ones link to their pages). */
+export function createFieldGuide(container, doc = document, { base = '/' } = {}) {
   const box = document.createElement('div');
   box.className = 'field-guide';
   box.hidden = true;
@@ -28,7 +28,7 @@ export function createFieldGuide(container, doc = document) {
   container.append(box);
 
   const tile = (a) => (a.met
-    ? `<li class="met"><span aria-hidden="true">${esc(a.emoji)}</span> ${esc(a.name)}${a.sticker ? ' <span aria-hidden="true">🌟</span><span class="sr-only">sticker</span>' : ''}</li>`
+    ? `<li class="met"><a href="${esc(base)}things/${esc(a.slug)}/"><span aria-hidden="true">${esc(a.emoji)}</span> ${esc(a.name)}${a.sticker ? ' <span aria-hidden="true">🌟</span><span class="sr-only">sticker</span>' : ''}</a></li>`
     : `<li class="unknown"><span class="guide-q" aria-hidden="true">?</span> ${esc(a.clue)}</li>`);
 
   return {
```

Apply to `src/ui/labels.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/src/ui/labels.js b/src/ui/labels.js
index d08192a..840eafc 100644
--- a/src/ui/labels.js
+++ b/src/ui/labels.js
@@ -56,7 +56,7 @@ export function deoverlap(boxes, gap = 4, fixed = [], bounds = { width: Infinity
 
 function makeTag(item, onSoon, onFocus, onFeather, onAnimal) {
   let el;
-  if (item.kind === 'open' || item.kind === 'thing' || item.kind === 'pin') {
+  if (item.kind === 'open' || item.kind === 'thing' || item.kind === 'pin' || (item.kind === 'animal' && item.href)) {
     el = document.createElement('a');
     el.href = item.href;
   } else if (item.kind === 'animal' || item.kind === 'peek') {
@@ -123,7 +123,7 @@ function makeTag(item, onSoon, onFocus, onFeather, onAnimal) {
 /**
  * Labels inside `container`. set(items) builds them ({ id, kind: open|thing|pin|soon|fog|feather|animal|peek|step, text, href?, label?, found? });
  * things, open places and habitat pins are links; a found thing or animal gets a ★ and the `found` class.
- * Animals and 👀 tags are buttons: onAnimal(id) fires on a press.
+ * An animal with a page (href) is a link too; 👀 tags (and animals without one) are buttons: onAnimal(id) fires on a press.
  * place(points) moves them each frame (points: { id, x, y, visible } in stage pixels).
  * `place(points, { avoid })` keeps labels out of the `avoid` boxes (the bubble and the buttons over the stage).
  * Labels that are not visible from here get the `away` class (faded, but still reachable by Tab);
```

- [ ] **Step 4: Run the tests again.**

Run: `npx vitest run tests/unit/director.test.js tests/unit/field-guide-ui.test.js tests/unit/habitats-scene.test.js tests/unit/labels.test.js`, then `npx vitest run`
Expected: PASS; the whole suite is 1162 tests.

- [ ] **Step 5: Commit.**

```bash
git add -A src tests
git commit -m "Tap an animal to zoom in to its page; Back zooms out to its habitat; a visit meets it"
```

---

## Task 11: Browser tests

The whole path in a real browser: tap an animal, play each toy kind there is so far, Look inside, Back, the Field guide link, and pages without WebGL. Tapping an animal no longer tells its fact in place (its page does), and searching "whale" now finds the Blue whale first, so the Ocean search uses "ocean".

**Files:**
- Test: `tests/e2e/animal-page.spec.js`, `tests/e2e/animals.spec.js`, `tests/e2e/search.spec.js`

- [ ] **Step 1: Write the tests.**

Create `tests/e2e/animal-page.spec.js`:

```js
import { test, expect } from '@playwright/test';

// A returning visitor who has been to the Animals island, so no greeting covers anything.
const returning = () => {
  if (localStorage.getItem('curiola:progress')) return;
  localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature', 'animals'], seen: ['greet:earth', 'greet:nature', 'greet:animals'], things: [], lastThing: {}, last: 'animals',
  }));
};
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem('curiola:progress') ?? '{}')[k] ?? [], key);
const html = (page) => page.locator('html');

test('tapping an animal zooms in to its page, meets it, and Back returns to its habitat', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/savanna/');
  await page.locator('.tags a.tag.animal', { hasText: 'Lion' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/lion\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
  await expect(html(page)).toHaveAttribute('data-scene', 'thing');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lion');
  await expect(page.locator('.animal-facts')).toHaveText('🏠 Lives in: Savanna · 🍽️ Eats: meat · 🐾 Group: mammal');
  await expect.poll(() => saved(page, 'met')).toContain('lion');
  await page.getByRole('link', { name: '↩ Back to Savanna' }).click();
  await expect(page).toHaveURL(/\/curiola\/animals\/savanna\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'back');
  await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
  await expect(page.locator('.tags a.tag.animal', { hasText: '★ Lion' })).toBeVisible();
  await expect(page.locator('.guide-btn')).toHaveText(/Field guide 1\/47/);
});

test('Feed it: three right foods fill the tummy and earn the sticker; a wrong one gets a hint', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/lion/');
  const meat = page.locator('.toy-choices button', { hasText: 'Meat' });
  await expect(meat).toBeVisible();
  await page.locator('.toy-choices button', { hasText: 'Grass' }).click();
  await expect(page.locator('.bubble')).toHaveText('Lions hunt other animals.');
  const meter = page.locator('.meter');
  for (const full of ['33', '67', '100']) {
    await meat.click();
    await expect(meter).toHaveAttribute('aria-valuenow', full);   // eaten: the tummy fills a third (and the buttons shuffle)
  }
  await expect(page.locator('.sticker')).toContainText('New sticker! You fed the lion!');
  await expect(page.locator('.bubble')).toHaveText('Yum! 🦁');
  await expect.poll(() => saved(page, 'stickers')).toContain('lion');
});

test('Hide it: the right ground hides the animal and earns the sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/arctic-fox/');
  await page.locator('.toy-choices button', { hasText: 'Sand' }).click();
  await expect(page.locator('.bubble')).toHaveText('Look at its white coat. Where would white be hard to see?');
  await page.locator('.toy-choices button', { hasText: 'Snow' }).click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You hid the arctic fox!');
  await expect.poll(() => saved(page, 'stickers')).toContain('arctic-fox');
});

test('Look inside an animal: three numbered steps on it, and the quiz earns a feather', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/giraffe/');
  await page.getByRole('button', { name: 'Look inside' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'inside');
  await expect(page.locator('.steps li b')).toHaveText(['Backbone', 'Lungs and milk', 'Neck bones']);
  await expect(page.locator('.tag.step.number')).toHaveText(['1', '2', '3']);
  await page.getByRole('button', { name: '7', exact: true }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  await expect.poll(() => saved(page, 'feathers')).toContain('quiz:giraffe');
});

test('an animal whose toy comes later has no toy button yet, and no sticker line', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/kangaroo/');
  await expect(page.getByRole('button', { name: 'Look inside' })).toBeVisible();
  await expect(page.locator('.toy-choices')).toBeHidden();
  await expect(page.locator('.thing-controls [data-act="toy"]')).toBeHidden();
  await expect(page.locator('.sticker')).toBeHidden();
});

test('an animal from the Field guide: a met animal links to its page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature', 'animals'], seen: ['greet:earth', 'greet:nature', 'greet:animals'], things: [], lastThing: {}, last: 'animals', met: ['walrus'],
  })));
  await page.goto('animals/');
  await page.locator('.guide-btn').click();
  await page.locator('.guide-panel a', { hasText: 'Walrus' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/walrus\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Walrus');
});

test.describe('without a 3D world', () => {
  test('an animal page shows its emoji, its facts and a working quiz', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('things/camel/?nowebgl');
    await expect(page.locator('.fallback-art')).toHaveAttribute('aria-label', 'Camel');
    await page.locator('#panel').getByText('🔍 Look inside').click();
    await expect(page.locator('.steps li b')).toHaveText(['Backbone', 'Lungs and milk', 'Fat hump']);
    await page.getByRole('button', { name: 'Fat' }).click();
    await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  });

  test('habitat pages link to their animals', async ({ page }) => {
    await page.goto('animals/reef/?nowebgl');
    await page.locator('.things').getByRole('link', { name: 'Shark' }).click();
    await expect(page).toHaveURL(/\/curiola\/things\/shark\/$/);
  });
});
```

Apply to `tests/e2e/animals.spec.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/e2e/animals.spec.js b/tests/e2e/animals.spec.js
index 2718738..3660fe5 100644
--- a/tests/e2e/animals.spec.js
+++ b/tests/e2e/animals.spec.js
@@ -25,7 +25,7 @@ test('tapping a pin glides into the habitat; Whole island glides back out', asyn
   await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
   await expect(page.getByRole('heading', { level: 1 })).toHaveText('🌾 Savanna');
   await expect(page.locator('.bubble')).toContainText('Welcome to the Savanna!');
-  await expect(page.locator('.tags button.tag.animal', { hasText: 'Lion' })).toBeVisible();
+  await expect(page.locator('.tags a.tag.animal', { hasText: 'Lion' })).toBeVisible();
   await page.getByRole('link', { name: '↩ Whole island' }).click();
   await expect(page).toHaveURL(/\/curiola\/animals\/$/);
   await expect(page.locator('.tags a.tag.pin')).toHaveCount(14);
@@ -39,28 +39,20 @@ test('finding a hidden animal: Ola says how it hides, and the Field guide counts
   await expect(peek).toBeVisible();   // placed over the scene, not still at the corner
   await peek.dispatchEvent('click');   // it bobs, so a pointer click never sees it settle
   await expect(page.locator('.bubble')).toHaveText('You found the Meerkat! It pops out of its burrow to look around.');
-  await expect(page.locator('.tags button.tag.animal', { hasText: 'Meerkat' })).toBeVisible();
+  await expect(page.locator('.tags a.tag.animal', { hasText: 'Meerkat' })).toBeVisible();
   await expect(page.locator('.guide-btn')).toHaveText(/Field guide 1\/47/);
   await expect(page.locator('.quest-count')).toHaveText('1 of 3');
 });
 
-test('tapping an animal tells its fact', async ({ page }) => {
-  await page.addInitScript(returning);
-  await page.goto('animals/savanna/');
-  await page.locator('.tags button.tag.animal', { hasText: 'Lion' }).click();
-  await expect(page.locator('.bubble')).toHaveText('🦁 Lions live in family groups called prides.');
-  await expect(page.locator('.tags button.tag.animal', { hasText: '★ Lion' })).toBeVisible();
-});
-
 test('night brings the Owl out in the Woodland', async ({ page }) => {
   await page.addInitScript(returning);
   await page.goto('animals/woodland/');
   await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
-  await expect(page.locator('.tags button.tag.animal', { hasText: 'Deer' })).toBeVisible();   // the scene is up
-  await expect(page.locator('.tags button.tag.animal', { hasText: 'Owl' })).toHaveCount(0);
+  await expect(page.locator('.tags a.tag.animal', { hasText: 'Deer' })).toBeVisible();   // the scene is up
+  await expect(page.locator('.tags a.tag.animal', { hasText: 'Owl' })).toHaveCount(0);
   await page.getByRole('button', { name: 'Night' }).click();
   await expect(page.locator('.bubble')).toHaveText('🌙 Look who came out: the Owl!');
-  await expect(page.locator('.tags button.tag.animal', { hasText: 'Owl' })).toBeVisible();
+  await expect(page.locator('.tags a.tag.animal', { hasText: 'Owl' })).toBeVisible();
 });
 
 test('making it rain while already in the Pond counts for the rain quest', async ({ page }) => {
```

Apply to `tests/e2e/search.spec.js` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/tests/e2e/search.spec.js b/tests/e2e/search.spec.js
index 81a8ef7..d25bc09 100644
--- a/tests/e2e/search.spec.js
+++ b/tests/e2e/search.spec.js
@@ -27,7 +27,7 @@ test('from a thing page, search goes back to the island and on to the next thing
   await page.addInitScript(returning);
   await page.goto('things/rock/');
   await expect(html(page)).toHaveAttribute('data-scene', 'thing');
-  await search(page, 'whale');
+  await search(page, 'ocean');
   await page.keyboard.press('Enter');
   // Two trips back to back (Rock to the island, then the boat to the Ocean): ~5.6s under software WebGL.
   await expect(page).toHaveURL(/\/curiola\/things\/ocean\/$/, { timeout: 10_000 });
@@ -38,7 +38,7 @@ test('Back during a search trip ends it: the trip does not carry on to the Ocean
   await page.addInitScript(returning);
   await page.goto('things/rock/');
   await expect(html(page)).toHaveAttribute('data-scene', 'thing');
-  await search(page, 'whale');
+  await search(page, 'ocean');
   await page.keyboard.press('Enter');
   await expect(page).toHaveURL(/\/curiola\/nature\/$/);   // the first stop; its zoom-out is still playing
   await page.goBack();
```

- [ ] **Step 2: Build and run the browser tests.**

Run: `npm run build && npx playwright test --workers=2`
Expected: 78 passed. (With many browsers at once on a busy machine, the timing tests in `sky.spec.js` can flake; `--workers=1` runs them clean.)

- [ ] **Step 3: Check the size budget.**

Run: `node scripts/check-budget.js`
Expected: about 255 KB total gzipped (limit 300 KB).

- [ ] **Step 4: Commit.**

```bash
git add tests/e2e
git commit -m "Browser tests for animal pages"
```

---

## Task 12: Spec notes and the visual review

**Files:**
- Modify: `docs/superpowers/specs/2027-01-01-animals-section-design.md`

- [ ] **Step 1: Write down what building the pages changed.**

Apply to `docs/superpowers/specs/2027-01-01-animals-section-design.md` (`git apply` works on the block, or edit by hand):

```diff
diff --git a/docs/superpowers/specs/2027-01-01-animals-section-design.md b/docs/superpowers/specs/2027-01-01-animals-section-design.md
index a6fcddb..444c9c2 100644
--- a/docs/superpowers/specs/2027-01-01-animals-section-design.md
+++ b/docs/superpowers/specs/2027-01-01-animals-section-design.md
@@ -147,7 +147,8 @@ island look, icon pins, zoom, hidden and night animals). Shots:
 ### 4.6 Tapping an animal
 
 - Tapping an animal's name tag (or the animal) starts the existing zoom-to-thing trip
-  to its page. Before Part 5b ships the pages, it shows Ola's one-line fact instead.
+  to its page: the camera closes in on the animal while Ola says its one-line fact, then
+  the page fades in. Back zooms out from the animal to its habitat. Name tags are links.
 - Meeting an animal, by finding it, tapping it or visiting its page, adds it to the
   Field guide.
 
@@ -270,8 +271,11 @@ facts, say-it, Did you know, three picture cards, sticker, Next to explore, grow
 tip, sources.
 
 - **Stage:** the animal on a small round piece of its habitat (that habitat's ground
-  colour and relief, two or three of its props). Sea animals get a sea plinth with a
-  sand bank for Ola, as the Ocean thing does.
+  colour and three of its props; the top stays flat, so the animal stands level). Sea
+  animals get a sea plinth with a sand bank for Ola, as the Ocean thing does. Every
+  animal is scaled to the stage (about 1.8 tall or 2.7 long, whichever comes first) and
+  stands three-quarters on, looking left, away from Ola; fliers hover over the plinth
+  and swimmers float at the water line.
 - **Facts additions:** a line with "🏠 Lives in: Savanna · 🍽️ Eats: meat ·
   🐾 Group: mammal". "Next to explore" suggests animals from the same habitat or
   with the same toy idea.
@@ -285,6 +289,8 @@ done moment (visual burst + sticker) and a calmer version for reduced motion. Wr
 moves get a gentle Ola hint (at most every 8 s), never a fail state. The toy's choices
 are buttons under the stage (dragging the stage still spins it).
 
+- The three choices of Feed it and Hide it get their own row of buttons above Spin and
+  Look inside.
 - **🍽️ Feed it.** Three food buttons (emoji + word), one right, two wrong (for
   example Lion: 🍖 meat ✓, 🌿 grass, 🍌 fruit). Right: the food flies to the animal,
   it munches, the tummy meter fills a third. Wrong: it sniffs and turns away, Ola
@@ -313,7 +319,7 @@ parts show: a backbone or outer shell, and the breathing parts (lungs, gills, sk
 | Group | Step 1 | Step 2 |
 |---|---|---|
 | Mammal | A backbone holds it up inside. | Warm blood and lungs; babies drink milk. |
-| Bird | Light, hollow bones help it fly. | Feathers keep it warm; it lays eggs. |
+| Bird | It has light bones, a backbone and a beak with no teeth. | Feathers keep it warm, and it lays eggs. |
 | Fish | Gills take air from the water. | Fins and a backbone help it swim. |
 | Reptile | Dry, scaly skin keeps water in. | It warms up in the sun; lungs breathe air. |
 | Amphibian | It starts life in water. | It can breathe through its wet skin. |
@@ -323,6 +329,12 @@ parts show: a backbone or outer shell, and the breathing parts (lungs, gills, sk
   model), for example Giraffe: "Its long neck has 7 bones, just like yours!"; Camel:
   "Its hump stores fat for long trips."
 - Then the quick quiz (3 answers, gentle hint) and a golden feather, as on Nature.
+- The bird steps do not say "hollow bones help it fly": penguins and emus cannot fly.
+- The glass animal stays on its plinth and shows 1.5 times bigger, so its parts spread
+  out; on the stage the three steps are numbered dots (the words are in the numbered list
+  beside it). The own step's spot is named, not given as coordinates: `"at": "neck"`
+  (head, eyes, ears, nose, beak, neck, back, belly, legs, feet, tail, wings, fins, shell,
+  hump, trunk, tusks, antlers, mane, spikes); every body plan names those parts.
 
 ## 7. Content model
 
@@ -359,6 +371,12 @@ Field guide follow the same rule.
 
 ### 7.2 Animal
 
+Refined in the Part 5b plan: the page files live in `content/things/animals/<slug>.json`
+(Nature's stay in `content/things/`), because the browser bundle reads each Nature thing's
+`island` from every file in `content/things/`. The page's toy (kind and choices) and its own
+Look inside spot reach the 3D stage through the page's HTML, like the quiz answer and toy
+labels do, so no page text is bundled.
+
 Refined in the Part 5a plan: the island data (name, emoji, group, eats, the one-line fact,
 body, `hidden`, `when`, `moves`) lives in `content/animals/<slug>.json`, and each habitat
 lists its animals (`habitats[].animals`); an animal belongs to exactly one habitat. Part 5b
@@ -396,6 +414,9 @@ instead of `island`, a `toy` with a `kind`, and only the special step in `inside
 }
 ```
 
+- A hide choice names its `ground`: `snow`, `rocks`, `grass`, `leaves`, `forest`, `sand`,
+  `water` or `anemone`. On the right one the ground takes on some of the animal's colour,
+  the animal turns see-through, and a dashed ring and a 👀 show where it is.
 - `toy.kind` is `feed` (3 `choices`, one `right`), `move` (`gait`), `hide`
   (3 `choices` naming grounds, one `right`) or `grow` (2–4 `stages`).
 - `hidden` and `when` are optional.
```

- [ ] **Step 2: Commit.**

```bash
git add docs
git commit -m "Animals spec: notes from building the animal pages"
```

- [ ] **Step 3: Screenshots for Murphy's visual review** (spec Animals §10: one page per toy kind, phone and desktop). Build, run `npm run preview`, and take these at 1280 × 800 and 390 × 844:
  - `/things/lion/` (Feed it), and again mid-feed after pressing the right food;
  - `/things/arctic-fox/` after a wrong ground, then the right one (Snow);
  - `/things/clownfish/` after Anemone (Hide it at sea);
  - `/things/giraffe/` and `/things/shark/` with Look inside open;
  - `/things/kangaroo/` (no toy yet) and `/things/golden-eagle/` (a flier);
  - `/animals/savanna/` with the animal tags, and the zoom into the Lion.

Put them on one page and send them to Murphy with the known small items (below).

---

## Known small items (for the visual review)

- The Giraffe in Look inside is tall and thin, so its glass body and parts are small on the stage.
- Animals are all about the same size on their page (an elephant as big as a dragonfly); the spec asks for a close-up, so this is on purpose.
- The Feed it food is an emoji sprite; a wrong food is sniffed where the animal's head hides it.
- Hide it for the clownfish changes only the props (anemone, bare sand, open water), as the sea plinth has no ground to repaint.
- The pictures script (`npm run pictures`) still only makes Nature's pictures; animal pictures are Part 5c.

## Self-review (done while writing this plan)

- **Spec coverage (Part 5b, spec §11):** the animal page (habitat plinth: Task 5/8; facts additions, breadcrumb, back to habitat: Task 3); Look inside with the six group sets and the special marker (Tasks 4, 6, 8); quiz (unchanged thing quiz, tested in Task 11); Feed it and Hide it (Tasks 7–9); facts, quizzes and Look inside for all 47 (Task 2); Move and Grow show no toy button (Tasks 8, 11); tapping an animal opens its page (Task 10). `/list/` groups animals by habitat (Task 3); animals are searchable (Task 2). Schema rules of §7.2 (Tasks 1–2), with the folder and `at` refinements noted above.
- **Placeholders:** none; every code step is the checked code.
- **Names across tasks:** `thingsOf` (Tasks 1–3), `spotOf` (4, 6, 8), `plinthProps` and `PROP_KINDS.anemone` (5, 7), `createInside` / `setSpot` / `keepPlinth` / `numbers` (6, 8), `createFeed` / `createHide` / `order` / `motion` (7, 8), `configure` / `toyOrder` / `stepNumbers` (8, 9), `setChoices` (9), `zoomTo` / `zoomOut` / `start.from` (10).
