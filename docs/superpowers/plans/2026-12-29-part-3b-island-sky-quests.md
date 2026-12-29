# Part 3b: Island Weather, Time, Quests and Feathers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let kids change the Nature island's weather (sun / rain / snow) and time of day (morning / day / sunset / night), follow Ola's quests, and find hidden golden feathers.

**Architecture:** Weather and time are a `sky` (`{ weather, time }`) kept in progress. Pure modules hold the sky presets (`src/island/sky.js`) and the quest rules (`src/app/quests.js`). Materials are tagged when built (how much they whiten in snow, which clouds grey in rain, which things glow at night), so one helper (`src/island/looks.js`) can switch the island's look and restore it exactly. Rain, snow, night extras and the golden feather are small three.js modules. The island scene gets `setSky()`, feathers it can show and collect, and a fourth Ola pose (resting at night). In `main.js`, a sky control and a quest card live in the overlay, and the page background follows the sky through CSS variables.

**Tech Stack:** Same as before: Node 24, Vite 8, three 0.188, Ajv 8, Vitest 5 (+ jsdom 31), Playwright 1.66.

**Spec:** `docs/superpowers/specs/2026-12-28-curiola-v1-design.md` §7 (weather, time, quests, feathers), §12 (progress), §15 (accessibility). Approved look: `docs/prototypes/iso.html?t=…&w=…`, shots `24-iso-day.jpg`, `25-iso-rain.jpg`, `27-iso-night.jpg`.

**Branch:** `task/island-sky` from `main` (already created). PR #4 (CI timing fix, island shadow map 1024) is already merged into this branch's base.

**Murphy's choice (2026-12-29):** quests plus hidden feathers. Ola gives one quest at a time in a small card; each finished quest earns a golden feather. Three more feathers hide on the island and only appear in certain weather or time. Quizzes add ten more in Part 4.

**Design details decided here (tell Murphy at the end):**
- Nature's quests, in order: "Visit 3 things made of rock." (Volcano, Mountain, Rock, Crystal: any 3), "Make it rain, then visit the Rainbow.", "At night, visit 2 things that glow." (Crystal and Mushroom). A visit counts when you open the thing's page while the weather and time match.
- Hidden feathers: beside the snowman (snow), beside the dock lantern (night), on the mountain top (sunset). Tap one, or Tab to its 🪶 label, to collect it.
- The sky control sits top-left on the island (time on a little arc, weather as three buttons). On phones it is one 🌤️ button that opens it. The quest card sits top-right; on phones it is a small 🪶 chip.
- Ola rests (happy closed eyes) at night, and says a line when you change the sky: "Splash! Puddles everywhere 💧", "Brrr! Let's build a snowman ⛄", "Look at the pink sky! 🌇", "Shh… the island is sleeping. 🌙", "Good morning! ☀️", "What a sunny day! ☀️".
- The passport shows how many golden feathers you have found.
- No point lights at night (they would recompile every material). The lantern and the crystal glow with emissive light and soft glow sprites.
- Reduced motion: rain, snow and fireflies stand still; nothing else changes.

---

## File map

| File | Status | Responsibility |
|---|---|---|
| `src/content/schemas/section.schema.json`, `src/content/load.js` | modify | `quests`, `feathers`, island `props` (snowman, lantern) |
| `content/sections/nature.json` | modify | Nature's quests, feathers, props |
| `src/state/progress.js` | modify | sky, quest steps, feathers |
| `src/island/sky.js` | create | weathers, times, presets, sky colours, sky lines |
| `src/app/quests.js` | create | `matchesWhen`, active quest, quest progress, recording visits |
| `src/island/looks.js` | create | snow tint, rain grey, night glow on tagged materials |
| `src/island/diorama.js`, `src/island/models.js` | modify | tag materials; props keep-out |
| `src/island/weather.js` | create | rain (drops, ripples, grey clouds, puddles), snow (flakes, snowman) |
| `src/island/night.js` | create | lantern, glow sprites, fireflies |
| `src/island/feather.js` | create | the golden feather model |
| `src/scenes/island.js` | modify | `setSky`, `skyColors`, resting Ola, feathers |
| `src/ui/sky-control.js`, `src/ui/quest-card.js` | create | overlay controls |
| `src/ui/labels.js`, `src/ui/passport.js` | modify | feather labels; feather count |
| `src/app/greeting.js` | modify | quest and feather lines |
| `src/styles/base.css` | modify | sky backgrounds, night header, sky control, quest card |
| `src/main.js` | modify | wiring |
| `tests/unit/*.test.js`, `tests/e2e/sky.spec.js` | create/modify | tests per task |

---
## Task 1: Quests, feathers and the sky in data and progress

Sections can list `quests` and hidden `feathers`, and the island can place `props` (the snowman and the dock lantern). Progress remembers the sky, quest steps and found feathers.

**Files:**
- Modify: `src/content/schemas/section.schema.json`, `src/content/load.js`, `content/sections/nature.json`, `src/state/progress.js`
- Create: `src/island/sky.js` (constants only in this task; Task 2 adds the rest)
- Test: `tests/unit/content.test.js`, `tests/unit/progress.test.js`

- [ ] **Step 1: Write the failing tests**

Add inside `describe('loadContent', …)` in `tests/unit/content.test.js`:

```js
  it('accepts quests and feathers', () => {
    const content = loadContent(REAL);
    expect(content.sections.nature.quests.map((q) => q.id)).toEqual(['rocky', 'rain-rainbow', 'night-glow']);
    expect(content.sections.nature.feathers.map((f) => f.id)).toEqual(['snowman', 'lantern', 'summit']);
  });

  it('rejects a quest that asks for a thing the section does not have', () => {
    write({ sections: [{ ...nature(), quests: [{ id: 'q', text: 'Visit the Moon.', things: ['moon'] }] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: quest "q" lists "moon", which is not in this section/);
  });

  it('rejects a quest that needs more visits than it has things', () => {
    write({ sections: [{ ...nature(), quests: [{ id: 'q', text: 'Visit 2.', things: ['volcano'], count: 2 }] }] });
    expect(() => loadContent(dir)).toThrow(/quest "q" needs 2 visits but lists 1 thing/);
  });

  it('rejects a feather with an unknown weather or no condition', () => {
    write({ sections: [{ ...nature(), quests: [], feathers: [{ id: 'f', x: 0, y: 1, z: 0, when: { weather: 'fog' } }] }] });
    expect(() => loadContent(dir)).toThrow(/\/feathers\/0\/when\/weather must be equal to one of the allowed values \(sun, rain, snow\)/);
    write({ sections: [{ ...nature(), quests: [], feathers: [{ id: 'f', x: 0, y: 1, z: 0 }] }] });
    expect(() => loadContent(dir)).toThrow(/\/feathers\/0 must have required property 'when'/);
  });

  it('rejects duplicate quest or feather ids', () => {
    const q = { id: 'q', text: 'Visit the Volcano.', things: ['volcano'] };
    write({ sections: [{ ...nature(), quests: [q, q], feathers: [] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: quest "q" is listed twice/);
  });
```

(The `nature()` fixture keeps only Volcano; the real quests name other things, so tests that write the fixture must also override `quests`. Change the fixture to `({ ...read('sections/nature.json'), things: ['volcano'], quests: [] })`.)

Add to `tests/unit/progress.test.js`:

```js
  it('remembers the sky, starting with a sunny day', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.sky()).toEqual({ weather: 'sun', time: 'day' });
    progress.setSky({ weather: 'rain', time: 'night' });
    expect(createProgress({ storage }).sky()).toEqual({ weather: 'rain', time: 'night' });
  });

  it('ignores a saved sky it does not know', () => {
    const bad = JSON.stringify({ v: 1, stamps: [], seen: [], sky: { weather: 'fog', time: 'day' } });
    expect(createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: bad }) }).sky()).toEqual({ weather: 'sun', time: 'day' });
  });

  it('counts quest steps once each and keeps found feathers', () => {
    const progress = createProgress({ storage: fakeStorage() });
    expect(progress.questStep('rocky', 'volcano')).toBe(true);
    expect(progress.questStep('rocky', 'volcano')).toBe(false);
    expect(progress.questSteps('rocky')).toEqual(['volcano']);
    expect(progress.questSteps('toString')).toEqual([]);
    expect(progress.addFeather('island:snowman')).toBe(true);
    expect(progress.addFeather('island:snowman')).toBe(false);
    expect(progress.hasFeather('island:snowman')).toBe(true);
    expect(progress.get().feathers).toEqual(['island:snowman']);
  });
```

and update `'starts empty'` to:

```js
    expect(createProgress({ storage: fakeStorage() }).get()).toEqual({
      v: 1, stamps: [], seen: [], things: [], lastThing: {}, quests: {}, feathers: [], sky: { weather: 'sun', time: 'day' }, last: null,
    });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/progress.test.js`
Expected: FAIL.

- [ ] **Step 3: Sky constants**

Create `src/island/sky.js` (Task 2 adds presets and lines; no three.js in this file):

```js
// The island sky (spec §7): weather × time of day.
export const WEATHERS = Object.freeze(['sun', 'rain', 'snow']);
export const TIMES = Object.freeze(['morning', 'day', 'sunset', 'night']);
export const DEFAULT_SKY = Object.freeze({ weather: 'sun', time: 'day' });

export const isSky = (sky) => WEATHERS.includes(sky?.weather) && TIMES.includes(sky?.time);
```

- [ ] **Step 4: Extend the section schema**

In `src/content/schemas/section.schema.json`, add at the top level (next to `"type"`):

```json
  "definitions": {
    "slug": { "type": "string", "pattern": "^[a-z][a-z0-9-]*$" },
    "when": {
      "type": "object",
      "additionalProperties": false,
      "minProperties": 1,
      "properties": {
        "weather": { "enum": ["sun", "rain", "snow"] },
        "time": { "enum": ["morning", "day", "sunset", "night"] }
      }
    },
    "spot": {
      "type": "object",
      "additionalProperties": false,
      "required": ["x", "z"],
      "properties": {
        "x": { "type": "number", "minimum": -6.8, "maximum": 6.8 },
        "z": { "type": "number", "minimum": -6.8, "maximum": 6.8 }
      }
    }
  },
```

add these properties (after `"island"`):

```json
    "quests": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "text", "things"],
        "properties": {
          "id": { "$ref": "#/definitions/slug" },
          "text": { "type": "string", "minLength": 1, "maxLength": 80 },
          "things": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "$ref": "#/definitions/slug" } },
          "count": { "type": "integer", "minimum": 1 },
          "when": { "$ref": "#/definitions/when" }
        }
      }
    },
    "feathers": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": ["id", "x", "y", "z", "when"],
        "properties": {
          "id": { "$ref": "#/definitions/slug" },
          "x": { "type": "number", "minimum": -6.8, "maximum": 6.8 },
          "y": { "type": "number", "minimum": 0, "maximum": 4 },
          "z": { "type": "number", "minimum": -6.8, "maximum": 6.8 },
          "when": { "$ref": "#/definitions/when" }
        }
      }
    },
```

and inside the `island` object's `properties`, add:

```json
        "props": {
          "type": "object",
          "additionalProperties": false,
          "properties": {
            "snowman": { "$ref": "#/definitions/spot" },
            "lantern": { "$ref": "#/definitions/spot" }
          }
        }
```

In the `"else"` branch add `"quests": false, "feathers": false`.

- [ ] **Step 5: Check quests and feathers in the loader**

In `src/content/load.js`, inside the section loop (after the island checks) add:

```js
    const twice = (list, what) => {
      const ids = (list ?? []).map((item) => item.id);
      const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
      if (repeated) errors.push(`${file}: ${what} "${repeated}" is listed twice`);
    };
    twice(s.quests, 'quest');
    twice(s.feathers, 'feather');
    for (const quest of s.quests ?? []) {
      for (const slug of quest.things) {
        if (!s.things.includes(slug)) errors.push(`${file}: quest "${quest.id}" lists "${slug}", which is not in this section`);
      }
      const need = quest.count ?? quest.things.length;
      if (need > quest.things.length) {
        errors.push(`${file}: quest "${quest.id}" needs ${need} visits but lists ${quest.things.length} thing${quest.things.length === 1 ? '' : 's'}`);
      }
    }
```

- [ ] **Step 6: Nature's quests, feathers and props**

In `content/sections/nature.json`, add inside `"island"` (after `"docks"`):

```json
    "props": {
      "snowman": { "x": 2.3, "z": 4.9 },
      "lantern": { "x": 1.55, "z": 5.5 }
    }
```

and at the top level, before `"things"`:

```json
  "quests": [
    { "id": "rocky", "text": "Visit 3 things made of rock.", "things": ["volcano", "mountain", "rock", "crystal"], "count": 3 },
    { "id": "rain-rainbow", "text": "Make it rain, then visit the Rainbow.", "things": ["rainbow"], "when": { "weather": "rain" } },
    { "id": "night-glow", "text": "At night, visit 2 things that glow.", "things": ["crystal", "mushroom"], "when": { "time": "night" } }
  ],
  "feathers": [
    { "id": "snowman", "x": 2.75, "y": 0.55, "z": 4.75, "when": { "weather": "snow" } },
    { "id": "lantern", "x": 1.95, "y": 0.55, "z": 5.2, "when": { "time": "night" } },
    { "id": "summit", "x": 2.2, "y": 2.25, "z": -2.4, "when": { "time": "sunset" } }
  ],
```

- [ ] **Step 7: Progress learns the sky, quest steps and feathers**

In `src/state/progress.js`, import the sky helpers:

```js
import { DEFAULT_SKY, isSky } from '../island/sky.js';
```

replace `empty` and `valid` with:

```js
const empty = () => ({
  v: VERSION, stamps: [], seen: [], things: [], lastThing: {}, quests: {}, feathers: [], sky: { ...DEFAULT_SKY }, last: null,
});

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

function valid(data) {
  return data?.v === VERSION
    && Array.isArray(data.stamps)
    && Array.isArray(data.seen)
    && (data.things === undefined || Array.isArray(data.things))
    && (data.lastThing === undefined || isPlainObject(data.lastThing))
    && (data.quests === undefined || isPlainObject(data.quests))
    && (data.feathers === undefined || Array.isArray(data.feathers));
}
```

in `load`, replace `if (valid(data)) return { ...empty(), ...data };` with:

```js
    if (valid(data)) {
      const state = { ...empty(), ...data };
      if (!isSky(state.sky)) state.sky = { ...DEFAULT_SKY };
      return state;
    }
```

and add these methods to the returned object (after `lastThingIn`):

```js
    sky: () => ({ ...state.sky }),
    setSky({ weather, time }) {
      state.sky = { weather, time };
      save();
    },
    questSteps: (id) => (Object.hasOwn(state.quests, id) ? [...state.quests[id]] : []),
    /** Count a thing toward a quest. True the first time. */
    questStep(id, slug) {
      if (!Object.hasOwn(state.quests, id)) state.quests[id] = [];
      return addOnce(state.quests[id], slug);
    },
    addFeather: (id) => addOnce(state.feathers, id),
    hasFeather: (id) => state.feathers.includes(id),
```

- [ ] **Step 8: Run all unit tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add src/content content/sections/nature.json src/state/progress.js src/island/sky.js tests/unit/content.test.js tests/unit/progress.test.js
git commit -m "$(cat <<'EOF'
Describe quests, hidden feathers and island props; remember the sky

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 2: Sky presets and quest rules

Pure modules: what each sky looks like (background colours, light colours, the sun) and what Ola says when it changes; and the quest rules (which quest is active, whether a visit counts, which hidden feathers are showing).

**Files:**
- Modify: `src/island/sky.js`
- Create: `src/app/quests.js`
- Test: `tests/unit/island-sky.test.js` (`sky.test.js` is already taken by Earth's clouds), `tests/unit/quests.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/island-sky.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { WEATHERS, TIMES, DEFAULT_SKY, isSky, skyLook, skyLine, SKY_LINES } from '../../src/island/sky.js';

describe('island sky', () => {
  it('knows three weathers and four times, and starts on a sunny day', () => {
    expect(WEATHERS).toEqual(['sun', 'rain', 'snow']);
    expect(TIMES).toEqual(['morning', 'day', 'sunset', 'night']);
    expect(DEFAULT_SKY).toEqual({ weather: 'sun', time: 'day' });
    expect(isSky({ weather: 'rain', time: 'night' })).toBe(true);
    expect(isSky({ weather: 'fog', time: 'day' })).toBe(false);
  });

  it('gives every sky a background and lights', () => {
    for (const weather of WEATHERS) {
      for (const time of TIMES) {
        const look = skyLook({ weather, time });
        expect(look.top).toMatch(/^#[0-9a-f]{6}$/);
        expect(look.bottom).toMatch(/^#[0-9a-f]{6}$/);
        expect(look.hemi.intensity).toBeGreaterThan(0);
        expect(look.sun.position).toHaveLength(3);
      }
    }
  });

  it('dims the sun and greys the sky in the rain', () => {
    expect(skyLook({ weather: 'rain', time: 'day' }).sun.intensity).toBeCloseTo(skyLook({ weather: 'sun', time: 'day' }).sun.intensity * 0.55);
    expect(skyLook({ weather: 'rain', time: 'day' }).top).toBe('#9fb0c0');
  });

  it('keeps the night sky dark even in snow', () => {
    expect(skyLook({ weather: 'snow', time: 'night' }).top).toBe(skyLook({ weather: 'sun', time: 'night' }).top);
  });

  it('says a line about whatever changed', () => {
    expect(skyLine(DEFAULT_SKY, { weather: 'rain', time: 'day' })).toBe(SKY_LINES.rain);
    expect(skyLine(DEFAULT_SKY, { weather: 'sun', time: 'night' })).toBe(SKY_LINES.night);
    expect(skyLine({ weather: 'snow', time: 'day' }, { weather: 'sun', time: 'day' })).toBe(SKY_LINES.day);
    expect(SKY_LINES.snow).toBe('Brrr! Let’s build a snowman ⛄');
  });
});
```

Create `tests/unit/quests.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { matchesWhen, activeQuest, questProgress, recordVisit, visibleFeathers, questFeather, islandFeather } from '../../src/app/quests.js';
import { createProgress } from '../../src/state/progress.js';

const section = {
  id: 'nature',
  quests: [
    { id: 'rocky', text: 'Visit 3 rock things.', things: ['volcano', 'mountain', 'rock', 'crystal'], count: 3 },
    { id: 'rain-rainbow', text: 'Rain, then Rainbow.', things: ['rainbow'], when: { weather: 'rain' } },
  ],
  feathers: [
    { id: 'snowman', x: 0, y: 0.5, z: 0, when: { weather: 'snow' } },
    { id: 'lantern', x: 1, y: 0.5, z: 1, when: { time: 'night' } },
  ],
};
const sunnyDay = { weather: 'sun', time: 'day' };
const fresh = () => createProgress({ storage: null });

describe('matchesWhen', () => {
  it('matches the parts a condition names', () => {
    expect(matchesWhen(undefined, sunnyDay)).toBe(true);
    expect(matchesWhen({ weather: 'rain' }, { weather: 'rain', time: 'night' })).toBe(true);
    expect(matchesWhen({ weather: 'rain' }, sunnyDay)).toBe(false);
    expect(matchesWhen({ weather: 'snow', time: 'night' }, { weather: 'snow', time: 'day' })).toBe(false);
  });
});

describe('quests', () => {
  it('works through quests in order', () => {
    const progress = fresh();
    expect(activeQuest(section, progress).id).toBe('rocky');
    progress.addFeather(questFeather(section.quests[0]));
    expect(activeQuest(section, progress).id).toBe('rain-rainbow');
    progress.addFeather(questFeather(section.quests[1]));
    expect(activeQuest(section, progress)).toBeNull();
    expect(activeQuest({ id: 'empty' }, progress)).toBeNull();
  });

  it('counts visits to listed things and finishes with a feather', () => {
    const progress = fresh();
    expect(recordVisit({ section, slug: 'volcano', sky: sunnyDay, progress })).toMatchObject({ step: true, completed: false });
    expect(recordVisit({ section, slug: 'volcano', sky: sunnyDay, progress }).step).toBe(false);
    expect(recordVisit({ section, slug: 'tree', sky: sunnyDay, progress }).step).toBe(false);
    recordVisit({ section, slug: 'rock', sky: sunnyDay, progress });
    expect(questProgress(section.quests[0], progress)).toEqual({ done: 2, need: 3 });
    const last = recordVisit({ section, slug: 'crystal', sky: sunnyDay, progress });
    expect(last).toMatchObject({ step: true, completed: true });
    expect(last.quest.id).toBe('rocky');
    expect(progress.hasFeather('quest:rocky')).toBe(true);
  });

  it('only counts a visit when the weather and time match', () => {
    const progress = fresh();
    progress.addFeather('quest:rocky');
    expect(recordVisit({ section, slug: 'rainbow', sky: sunnyDay, progress }).step).toBe(false);
    expect(recordVisit({ section, slug: 'rainbow', sky: { weather: 'rain', time: 'day' }, progress })).toMatchObject({ step: true, completed: true });
  });
});

describe('visibleFeathers', () => {
  it('shows hidden feathers that match the sky and are not found yet', () => {
    expect(visibleFeathers(section, sunnyDay, [])).toEqual([]);
    expect(visibleFeathers(section, { weather: 'snow', time: 'night' }, []).map((f) => f.id)).toEqual(['snowman', 'lantern']);
    expect(visibleFeathers(section, { weather: 'snow', time: 'night' }, [islandFeather(section.feathers[0])]).map((f) => f.id)).toEqual(['lantern']);
  });
});
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/island-sky.test.js tests/unit/quests.test.js`
Expected: FAIL.

- [ ] **Step 3: Sky presets and lines**

Append to `src/island/sky.js`:

```js
// From the approved prototype (docs/prototypes/iso.html): soft, low-glare light for each time of day.
const PRESETS = {
  morning: { top: '#bfe1f0', bottom: '#fbe7d2', hemi: ['#fff4e6', '#d9cdb8', 1.25], sun: ['#ffe2c0', 2.0, [8, 6, 6]] },
  day: { top: '#a8d8ec', bottom: '#e8f4ee', hemi: ['#ffffff', '#cfe0cf', 1.3], sun: ['#fff1dc', 2.2, [6, 10, 4]] },
  sunset: { top: '#f3b49a', bottom: '#dcc8e8', hemi: ['#ffe2cc', '#b7a6d6', 1.45], sun: ['#ffb47a', 1.7, [9, 7, -2]] },
  night: { top: '#27314f', bottom: '#47507a', hemi: ['#9aa6d6', '#3a3f66', 0.95], sun: ['#c2ccff', 0.9, [-6, 9, 3]] },
};

/** Background colours and lights for a sky. */
export function skyLook({ weather, time }) {
  const preset = PRESETS[time];
  let { top, bottom } = preset;
  if (weather === 'rain') [top, bottom] = time === 'night' ? ['#202a40', '#3a4560'] : ['#9fb0c0', '#d3dbe0'];
  if (weather === 'snow' && time !== 'night') [top, bottom] = ['#c3d6e6', '#eef3f7'];
  return {
    top,
    bottom,
    hemi: { sky: preset.hemi[0], ground: preset.hemi[1], intensity: preset.hemi[2] },
    sun: { color: preset.sun[0], intensity: preset.sun[1] * (weather === 'rain' ? 0.55 : 1), position: [...preset.sun[2]] },
  };
}

export const SKY_LINES = Object.freeze({
  rain: 'Splash! Puddles everywhere 💧',
  snow: 'Brrr! Let’s build a snowman ⛄',
  morning: 'Good morning! ☀️',
  day: 'What a sunny day! ☀️',
  sunset: 'Look at the pink sky! 🌇',
  night: 'Shh… the island is sleeping. 🌙',
});

/** What Ola says after the sky changes: rain or snow if that changed, otherwise the time of day. */
export function skyLine(before, after) {
  if (after.weather !== before.weather && after.weather !== 'sun') return SKY_LINES[after.weather];
  return SKY_LINES[after.time];
}
```

- [ ] **Step 4: Quest rules**

Create `src/app/quests.js`:

```js
// Ola's quests and the hidden golden feathers (spec §7). Pure rules over section data + progress.

/** True when a quest or feather condition ({ weather?, time? }) holds for the sky. No condition = always. */
export function matchesWhen(when, sky) {
  if (!when) return true;
  return (!when.weather || when.weather === sky.weather) && (!when.time || when.time === sky.time);
}

export const questFeather = (quest) => `quest:${quest.id}`;
export const islandFeather = (feather) => `island:${feather.id}`;
const need = (quest) => quest.count ?? quest.things.length;

/** The first quest whose feather is not earned yet, or null. One quest at a time. */
export function activeQuest(section, progress) {
  return (section.quests ?? []).find((quest) => !progress.hasFeather(questFeather(quest))) ?? null;
}

export function questProgress(quest, progress) {
  const done = progress.questSteps(quest.id).filter((slug) => quest.things.includes(slug)).length;
  return { done: Math.min(done, need(quest)), need: need(quest) };
}

/**
 * A thing page was opened under `sky`. It counts toward the active quest when the thing is listed
 * and the weather and time match. Finishing the quest earns its feather.
 */
export function recordVisit({ section, slug, sky, progress }) {
  const quest = activeQuest(section, progress);
  if (!quest || !quest.things.includes(slug) || !matchesWhen(quest.when, sky)) return { quest, step: false, completed: false };
  const step = progress.questStep(quest.id, slug);
  const completed = questProgress(quest, progress).done >= need(quest) && progress.addFeather(questFeather(quest));
  return { quest, step, completed };
}

/** Hidden feathers to show right now: not found yet, and their weather/time matches. */
export function visibleFeathers(section, sky, found) {
  return (section.feathers ?? []).filter((f) => !found.includes(islandFeather(f)) && matchesWhen(f.when, sky));
}
```

- [ ] **Step 5: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/island/sky.js src/app/quests.js tests/unit/island-sky.test.js tests/unit/quests.test.js
git commit -m "$(cat <<'EOF'
Add island sky presets and Ola's quest rules

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 3: Looks that change with the sky

Materials are tagged when the island is built: how much each whitens in snow, which clouds grey in rain, which things glow at night (and in what colour). `src/island/looks.js` applies or removes each look, restoring the exact softened colours.

**Files:**
- Create: `src/island/looks.js`
- Modify: `src/island/diorama.js`, `src/island/models.js`
- Test: `tests/unit/looks.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/looks.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { tag, setSnow, setRainGrey, setNightGlow } from '../../src/island/looks.js';
import { buildDiorama } from '../../src/island/diorama.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { thingModel } from '../../src/island/models.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

const materialOf = (object) => [object.material].flat()[0];
const hex = (m) => m.color.getHexString();

describe('looks', () => {
  it('whitens tagged materials in snow and restores them exactly', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#9fd486' }), { snow: 0.8 });
    const plain = new THREE.MeshStandardMaterial({ color: '#7a4b2a' });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), m), new THREE.Mesh(new THREE.BoxGeometry(), plain));
    const before = hex(m);
    setSnow(group, true);
    expect(m.color.getHSL({}).l).toBeGreaterThan(new THREE.Color(`#${before}`).getHSL({}).l + 0.1);
    expect(hex(plain)).toBe('7a4b2a');
    setSnow(group, false);
    expect(hex(m)).toBe(before);
  });

  it('greys rain clouds and restores them', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#ffffff' }), { rainGrey: true });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setRainGrey(mesh, true);
    expect(hex(m)).not.toBe('ffffff');
    setRainGrey(mesh, false);
    expect(hex(m)).toBe('ffffff');
  });

  it('lights up glowing things at night and turns them back', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#9b7bff', emissive: '#3a1f99', emissiveIntensity: 0.35 }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setNightGlow(mesh, true);
    expect(m.emissive.getHexString()).toBe('8a6cff');
    expect(m.emissiveIntensity).toBe(0.9);
    setNightGlow(mesh, false);
    expect(m.emissive.getHexString()).toBe('3a1f99');
    expect(m.emissiveIntensity).toBe(0.35);
  });

  it('tags the island: grass and sand whiten, fluffy clouds grey, crystal and mushroom spots glow', () => {
    const diorama = buildDiorama(SECTIONS.nature.island, buildWaterways(SECTIONS.nature.island), { rand: seeded(5) });
    const grass = [diorama.getObjectByName('Grass').material].flat();
    expect(grass.every((m) => m.userData.snow === 0.82)).toBe(true);
    expect([diorama.getObjectByName('Sand').material].flat()[0].userData.snow).toBe(0.5);
    expect(materialOf(diorama.getObjectByName('Fluff').children[0]).userData.rainGrey).toBe(true);
    expect(diorama.getObjectByName('Decor').children.some((m) => m.material.userData.snow === 0.55)).toBe(true);
    expect(thingModel('crystal').children.some((m) => m.material.userData.nightGlow)).toBe(true);
    expect(thingModel('mushroom').children.some((m) => m.material.userData.nightGlow)).toBe(true);
    expect(thingModel('cloud').children.every((m) => m.material.userData.rainGrey)).toBe(true);
    expect(thingModel('volcano').children.some((m) => m.material.userData.snow === 0.35)).toBe(true);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/looks.test.js`
Expected: FAIL — cannot find `src/island/looks.js`.

- [ ] **Step 3: Write the looks**

Create `src/island/looks.js`:

```js
// Weather and time looks for island materials. Materials are tagged when built:
//   userData.snow      0..1  how far they whiten in snow
//   userData.rainGrey  true  clouds that turn grey in rain
//   userData.nightGlow { color, intensity }  emissive glow at night
// The first change remembers the original (softened) values, so turning a look off restores them exactly.
import * as THREE from 'three';

const SNOW = new THREE.Color('#f3f7fb');
const RAIN = new THREE.Color('#9aa6b6');

/** Add look tags to a material and return it. */
export function tag(material, tags) {
  Object.assign(material.userData, tags);
  return material;
}

function eachMaterial(root, fn) {
  const seen = new Set();
  root.traverse((object) => {
    if (!object.isMesh) return;
    for (const material of [object.material].flat()) {
      if (material && !seen.has(material)) {
        seen.add(material);
        fn(material);
      }
    }
  });
}

const baseColor = (m) => (m.userData.baseColor ??= m.color.clone());

export function setSnow(root, on) {
  eachMaterial(root, (m) => {
    if (m.userData.snow === undefined) return;
    m.color.copy(baseColor(m)).lerp(SNOW, on ? m.userData.snow : 0);
  });
}

export function setRainGrey(root, on) {
  eachMaterial(root, (m) => {
    if (!m.userData.rainGrey) return;
    m.color.copy(baseColor(m));
    if (on) m.color.lerp(RAIN, 0.75);
  });
}

export function setNightGlow(root, on) {
  eachMaterial(root, (m) => {
    const glow = m.userData.nightGlow;
    if (!glow) return;
    m.userData.dayGlow ??= { color: m.emissive.clone(), intensity: m.emissiveIntensity };
    if (on) {
      m.emissive.set(glow.color);
      m.emissiveIntensity = glow.intensity;
    } else {
      m.emissive.copy(m.userData.dayGlow.color);
      m.emissiveIntensity = m.userData.dayGlow.intensity;
    }
  });
}
```

- [ ] **Step 4: Tag the diorama**

In `src/island/diorama.js`, add `import { tag } from './looks.js';` and tag these materials where they are created:

```js
  const sand = tag(mat('#f1dcae'), { snow: 0.5 });
  group.add(layer('Sand', SAND_R, 0.2, sand, sand, -0.62));
  group.add(layer('Grass', GRASS_R, 0.3, tag(mat('#9fd486'), { snow: 0.82 }), tag(mat('#88b86f'), { snow: 0.82 }), -0.44));
```

In `smallTree`, tag the two cone materials: `tag(mat(color, { flatShading: true }), { snow: 0.55 })`. Tag the bush material: `const bush = tag(mat('#7fc48d', { flatShading: true }), { snow: 0.6 });`. In `fluff`, tag the white: `const white = tag(mat('#ffffff', { roughness: 1, flatShading: true }), { rainGrey: true });`.

- [ ] **Step 5: Tag the thing models**

In `src/island/models.js`, add `import { tag } from './looks.js';` and tag:

- `volcano`: the body material → `tag(mat('#9c6f58'), { snow: 0.35 })`
- `mountain`: the two grey cones → `tag(mat('#8593a3'), { snow: 0.35 })` and `tag(mat('#7a8899'), { snow: 0.35 })` (the snow cap stays as it is)
- `tree`: both cones → `tag(mat('#5fb874'), { snow: 0.55 })`
- `mushroom`: the cap → `tag(mat('#e0705a'), { snow: 0.15 })`; the dots → `const dot = tag(mat('#fff6e8'), { nightGlow: { color: '#bfffe0', intensity: 1.2 } });`
- `crystal`: `const glass = tag(mat('#9b7bff', { … as before … }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });`
- `rock`: both stones → `{ snow: 0.35 }`
- `cloud`: `const puff = tag(mat('#ffffff', { roughness: 1 }), { rainGrey: true });`

- [ ] **Step 6: Run all unit tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/island/looks.js src/island/diorama.js src/island/models.js tests/unit/looks.test.js
git commit -m "$(cat <<'EOF'
Tag island materials for snow, rain and night looks

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 4: Rain and snow

Rain: grey clouds over the island, falling drops, ripples on the river and the sea, puddles on the grass. Snow: drifting flakes and a little snowman (at the island's `props.snowman`). Particles are instanced (one draw call each).

**Files:**
- Create: `src/island/weather.js`
- Test: `tests/unit/weather.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/weather.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createRain, createSnow } from '../../src/island/weather.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

const layout = SECTIONS.nature.island;
const ways = buildWaterways(layout);
const yOf = (mesh, i) => {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixPosition(m).y;
};

describe('createRain', () => {
  const rain = createRain({ rand: seeded(9), waterways: ways, keepOut: [] });

  it('has drops, grey clouds, ripples and puddles', () => {
    for (const name of ['Drops', 'RainClouds', 'Ripples', 'Puddles']) expect(rain.group.getObjectByName(name), name).toBeTruthy();
    expect(rain.group.getObjectByName('Drops').count).toBe(600);
  });

  it('makes the drops fall and start again at the top', () => {
    const drops = rain.group.getObjectByName('Drops');
    const before = Array.from({ length: drops.count }, (_, i) => yOf(drops, i));
    rain.update(0.05, 1);
    const fell = before.filter((y, i) => yOf(drops, i) < y).length;
    expect(fell).toBeGreaterThan(drops.count * 0.9);
    for (let i = 0; i < 100; i++) rain.update(0.1, 1 + i * 0.1);
    for (let i = 0; i < drops.count; i += 50) {
      expect(yOf(drops, i)).toBeGreaterThan(0);
      expect(yOf(drops, i)).toBeLessThan(5);
    }
  });
});

describe('createSnow', () => {
  it('has flakes and a snowman at the island prop', () => {
    const snow = createSnow({ rand: seeded(9), props: layout.props });
    expect(snow.group.getObjectByName('Flakes').count).toBe(500);
    const snowman = snow.group.getObjectByName('Snowman');
    expect(snowman.position.x).toBeCloseTo(layout.props.snowman.x);
    expect(snowman.position.z).toBeCloseTo(layout.props.snowman.z);
    const flakes = snow.group.getObjectByName('Flakes');
    const before = Array.from({ length: flakes.count }, (_, i) => yOf(flakes, i));
    snow.update(0.1, 0);
    expect(before.filter((y, i) => yOf(flakes, i) < y).length).toBeGreaterThan(flakes.count * 0.9);
  });

  it('skips the snowman when the island has no spot for it', () => {
    expect(createSnow({ rand: seeded(9), props: undefined }).group.getObjectByName('Snowman')).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/weather.test.js`
Expected: FAIL.

- [ ] **Step 3: Write the weather**

Create `src/island/weather.js`:

```js
// Rain and snow on the island (spec §7), from the approved prototype.
import * as THREE from 'three';
import { coastRing, islandRadius, GRASS_R } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';

const AREA = 12;      // particles fall over a 12 × 12 square
const TOP = 4.4;      // and from up to this height
const LUMPS = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]];

/** Instanced particles that fall and start again at the top. */
function fallers({ name, count, geometry, material, speed, sway, tilt, rand }) {
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.name = name;
  mesh.frustumCulled = false;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) positions.set([(rand() - 0.5) * AREA, 0.2 + rand() * TOP, (rand() - 0.5) * AREA], i * 3);
  const matrix = new THREE.Matrix4();
  const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, tilt));
  const scale = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();
  const write = () => {
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, matrix.compose(p.fromArray(positions, i * 3), rotation, scale));
    mesh.instanceMatrix.needsUpdate = true;
  };
  write();
  return {
    mesh,
    update(dt, time) {
      for (let i = 0; i < count; i++) {
        let y = positions[i * 3 + 1] - speed * dt;
        if (y < 0.1) y += TOP;
        positions[i * 3 + 1] = y;
        if (sway) positions[i * 3] += Math.sin(time * 0.8 + i) * sway * dt;
      }
      write();
    },
  };
}

function cloudCluster(material, spots) {
  const group = new THREE.Group();
  for (const [cx, cy, cz, s] of spots) {
    for (const [x, y, z, r] of LUMPS) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), material);
      puff.position.set(cx + x * s, cy + y * s, cz + z * s);
      group.add(puff);
    }
  }
  return mergeByMaterial(group, { shadows: false });
}

/**
 * @param keepOut circles ({ x, z, r }) puddles must avoid (things, the river, piers)
 */
export function createRain({ rand, waterways, keepOut = [] }) {
  const group = new THREE.Group();
  group.name = 'Rain';

  const drops = fallers({
    name: 'Drops', count: 600, rand, speed: 6, tilt: 0.15,
    geometry: new THREE.BoxGeometry(0.02, 0.34, 0.02),
    material: new THREE.MeshBasicMaterial({ color: '#e6f2fb', transparent: true, opacity: 0.7 }),
  });
  group.add(drops.mesh);

  const clouds = cloudCluster(
    new THREE.MeshStandardMaterial({ color: '#9aa6b6', roughness: 1, flatShading: true }),
    [[-1.2, 4.4, -0.6, 1.4], [1.9, 4.6, 0.8, 1.2], [-0.2, 4.9, 2.4, 1.0], [3.2, 4.3, -2.6, 1.1]],
  );
  clouds.name = 'RainClouds';
  group.add(clouds);

  const ripples = new THREE.Group();
  ripples.name = 'Ripples';
  const rings = [];
  for (let i = 0; i < 14; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.013, 6, 32),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }),
    );
    ring.rotation.x = Math.PI / 2;
    const p = i < 6 ? waterways.river.getPointAt(rand()) : coastRing(rand() * Math.PI * 2);
    ring.position.set(p.x, p.y + 0.02, p.z);
    ring.userData.phase = rand();
    ripples.add(ring);
    rings.push(ring);
  }
  group.add(ripples);

  const puddles = new THREE.Group();
  puddles.name = 'Puddles';
  const water = new THREE.MeshStandardMaterial({ color: '#8fc8de', roughness: 0.1 });
  for (let made = 0, tries = 0; made < 3 && tries < 200; tries++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 3.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.hypot(x, z) > islandRadius(a, GRASS_R) - 0.7) continue;
    if (keepOut.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + 0.5)) continue;
    const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), water);
    puddle.rotation.x = -Math.PI / 2;
    puddle.scale.set(1.4, 0.8, 1);
    puddle.position.set(x, 0.012, z);
    puddles.add(puddle);
    made++;
  }
  group.add(puddles);

  return {
    group,
    update(dt, time) {
      drops.update(dt, time);
      for (const ring of rings) {
        const k = (time * 0.6 + ring.userData.phase) % 1;
        ring.scale.setScalar(0.4 + k * 1.2);
        ring.material.opacity = 0.75 * (1 - k);
      }
    },
  };
}

function snowman() {
  const g = new THREE.Group();
  g.name = 'Snowman';
  const snow = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });
  for (const [y, r] of [[0.18, 0.2], [0.46, 0.14], [0.66, 0.1]]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), snow);
    ball.position.y = y;
    ball.castShadow = true;
    g.add(ball);
  }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.12, 8), new THREE.MeshStandardMaterial({ color: '#ee8a5e' }));
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.66, 0.12);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: '#6fa8dc' }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.56;
  g.add(nose, scarf);
  return g;
}

/** @param props the island's props ({ snowman: { x, z } } puts a snowman there) */
export function createSnow({ rand, props }) {
  const group = new THREE.Group();
  group.name = 'Snow';
  const flakes = fallers({
    name: 'Flakes', count: 500, rand, speed: 0.7, sway: 0.3, tilt: 0,
    geometry: new THREE.IcosahedronGeometry(0.045, 0),
    material: new THREE.MeshBasicMaterial({ color: '#ffffff' }),
  });
  group.add(flakes.mesh);
  if (props?.snowman) {
    const man = snowman();
    man.position.set(props.snowman.x, 0, props.snowman.z);
    man.rotation.y = Math.PI / 4;           // faces the camera
    group.add(man);
  }
  return { group, update: (dt, time) => flakes.update(dt, time) };
}
```

- [ ] **Step 4: Run the test**

Run: `npx vitest run tests/unit/weather.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add src/island/weather.js tests/unit/weather.test.js
git commit -m "$(cat <<'EOF'
Add island rain and snow

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 5: Night extras, the lantern and the golden feather

A lantern post at the island's `props.lantern` (lit at night), soft glow sprites, fireflies, and the golden feather model. The glow texture is made in code (no canvas), so it works in tests too.

**Files:**
- Create: `src/island/night.js`, `src/island/feather.js`
- Test: `tests/unit/night.test.js`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/night.test.js`:

```js
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { glowTexture, glowSprite, createLantern, createNight } from '../../src/island/night.js';
import { createFeather } from '../../src/island/feather.js';
import { seeded } from '../../src/core/random.js';

describe('glow', () => {
  it('makes a soft round texture once and reuses it', () => {
    const texture = glowTexture();
    expect(texture.image.width).toBe(32);
    expect(glowTexture()).toBe(texture);
    const sprite = glowSprite('#ffbe6e', 0.9);
    expect(sprite.scale.x).toBeCloseTo(0.9);
    expect(sprite.material.blending).toBe(THREE.AdditiveBlending);
  });
});

describe('createLantern', () => {
  it('lights up at night and goes dark by day', () => {
    const lantern = createLantern({ x: 1.55, z: 5.5 });
    expect(lantern.group.position.x).toBeCloseTo(1.55);
    lantern.setLit(true);
    expect(lantern.group.getObjectByName('Glow').visible).toBe(true);
    const lamp = lantern.group.getObjectByName('Lamp');
    expect(lamp.material.emissiveIntensity).toBeGreaterThan(1);
    lantern.setLit(false);
    expect(lantern.group.getObjectByName('Glow').visible).toBe(false);
    expect(lamp.material.emissiveIntensity).toBe(0);
  });
});

describe('createNight', () => {
  it('has fireflies that wander and a glow at the crystal', () => {
    const night = createNight({ rand: seeded(3), crystalAt: new THREE.Vector3(3.2, 0.6, 0.9) });
    const flies = night.group.getObjectByName('Fireflies');
    expect(flies.geometry.attributes.position.count).toBe(30);
    const before = flies.geometry.attributes.position.getX(0);
    night.update(0.1, 2);
    expect(flies.geometry.attributes.position.getX(0)).not.toBe(before);
    expect(night.group.getObjectByName('CrystalGlow').position.x).toBeCloseTo(3.2);
    night.setFireflies(false);
    expect(flies.visible).toBe(false);
  });
});

describe('createFeather', () => {
  it('builds a small golden feather that glows', () => {
    const feather = createFeather();
    const box = new THREE.Box3().setFromObject(feather);
    expect(box.max.y - box.min.y).toBeGreaterThan(0.3);
    expect(box.max.y - box.min.y).toBeLessThan(0.8);
    const gold = feather.getObjectByName('Vane').material;
    expect(gold.emissiveIntensity).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/night.test.js`
Expected: FAIL.

- [ ] **Step 3: Write the night extras**

Create `src/island/night.js`:

```js
// Night on the island (spec §7): a glowing crystal, a dock lantern and fireflies.
// No point lights: they would recompile every material when night starts.
import * as THREE from 'three';

let texture;
/** A soft white dot (32 × 32, alpha fades to the edge), made once in code. */
export function glowTexture() {
  if (texture) return texture;
  const size = 32;
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2) / (size / 2);
      const i = (y * size + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(255 * Math.max(0, 1 - d) ** 2);
    }
  }
  texture = new THREE.DataTexture(data, size, size);
  texture.needsUpdate = true;
  return texture;
}

export function glowSprite(color, size) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  sprite.scale.setScalar(size);
  return sprite;
}

/** A lamp post at `spot` ({ x, z }), lit at night. */
export function createLantern(spot) {
  const group = new THREE.Group();
  group.name = 'Lantern';
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a3b', roughness: 0.8, flatShading: true });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.55, 6), wood);
  post.position.y = 0.275;
  post.castShadow = true;
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.16, 0.12),
    new THREE.MeshStandardMaterial({ color: '#ffd08a', emissive: '#ffb45e', emissiveIntensity: 0 }),
  );
  lamp.name = 'Lamp';
  lamp.position.y = 0.63;
  const glow = glowSprite('#ffbe6e', 0.9);
  glow.name = 'Glow';
  glow.position.y = 0.63;
  glow.visible = false;
  group.add(post, lamp, glow);
  group.position.set(spot.x, 0, spot.z);
  return {
    group,
    setLit(on) {
      lamp.material.emissiveIntensity = on ? 1.6 : 0;
      glow.visible = on;
    },
  };
}

function fireflies(rand, count) {
  const base = [];
  for (let made = 0; made < count;) {
    const p = new THREE.Vector3((rand() - 0.5) * 9.5, 0.25 + rand() * 1.1, (rand() - 0.5) * 9.5);
    if (p.length() > 5) continue;
    base.push(p);
    made++;
  }
  const geo = new THREE.BufferGeometry().setFromPoints(base);
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: '#f2ffa8', size: 0.32, map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.name = 'Fireflies';
  return { points, base };
}

/** Night extras. `crystalAt` (optional) puts a soft purple glow around the crystal. */
export function createNight({ rand, crystalAt = null }) {
  const group = new THREE.Group();
  group.name = 'Night';
  const flies = fireflies(rand, 30);
  group.add(flies.points);
  if (crystalAt) {
    const glow = glowSprite('#a082ff', 2.2);
    glow.name = 'CrystalGlow';
    glow.position.copy(crystalAt);
    group.add(glow);
  }
  const pos = flies.points.geometry.attributes.position;
  return {
    group,
    setFireflies(on) {
      flies.points.visible = on;
    },
    update(dt, time) {
      flies.base.forEach((p, i) => {
        pos.setXYZ(i, p.x + Math.sin(time * 0.7 + i) * 0.25, p.y + Math.sin(time * 1.3 + i * 2) * 0.12, p.z + Math.cos(time * 0.6 + i) * 0.25);
      });
      pos.needsUpdate = true;
    },
  };
}
```

- [ ] **Step 4: Write the golden feather**

Create `src/island/feather.js`:

```js
// A golden feather (spec §7: hidden on the island, earned from quests and quizzes).
import * as THREE from 'three';
import { glowSprite } from './night.js';

export function createFeather() {
  const group = new THREE.Group();
  group.name = 'Feather';
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.13, 0.12, 0.07, 0.42);
  shape.quadraticCurveTo(0.02, 0.48, 0, 0.5);
  shape.quadraticCurveTo(-0.02, 0.48, -0.07, 0.42);
  shape.quadraticCurveTo(-0.13, 0.12, 0, 0);
  const gold = new THREE.MeshStandardMaterial({
    color: '#f6c35a', emissive: '#e8a93a', emissiveIntensity: 0.45, metalness: 0.3, roughness: 0.35, side: THREE.DoubleSide,
  });
  const vane = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false }), gold);
  vane.name = 'Vane';
  vane.position.set(0, 0.04, -0.0075);
  const quill = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.56, 6), new THREE.MeshStandardMaterial({ color: '#fff1c8' }));
  quill.position.y = 0.28;
  const glow = glowSprite('#ffd77a', 0.7);
  glow.position.y = 0.3;
  group.add(vane, quill, glow);
  group.rotation.z = 0.35;
  return group;
}
```

- [ ] **Step 5: Run the test**

Run: `npx vitest run tests/unit/night.test.js`
Expected: PASS (4 tests).

- [ ] **Step 6: Commit**

```bash
git add src/island/night.js src/island/feather.js tests/unit/night.test.js
git commit -m "$(cat <<'EOF'
Add night extras (lantern, glows, fireflies) and the golden feather

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 6: The island scene follows the sky and shows feathers

The island scene gets a `sky` option and `setSky()`: lights follow the presets, materials take the snow / rain / night looks, rain or snow appears, the lantern lights up, fireflies come out on clear nights, and Ola rests at night. Hidden feathers show when their weather or time matches; they have labels and can be picked and collected.

**Files:**
- Modify: `src/scenes/island.js`
- Test: `tests/unit/island-scene.test.js`, `tests/unit/island-layout.test.js`

- [ ] **Step 1: Write the failing tests**

Add to `tests/unit/island-scene.test.js` (import `skyLook` from `../../src/island/sky.js`):

```js
describe('sky', () => {
  const at = (view, name) => view.scene.getObjectByName(name);
  const grassColor = (view) => [at(view, 'Grass').material].flat()[0].color.getHexString();

  it('starts on a sunny day with no weather', () => {
    const view = make();
    expect(view.sky).toEqual({ weather: 'sun', time: 'day' });
    expect(at(view, 'Rain')).toBeUndefined();
    expect(at(view, 'Snow')).toBeUndefined();
    expect(at(view, 'Night').visible).toBe(false);
    expect(view.skyColors).toEqual({ top: '#a8d8ec', bottom: '#e8f4ee' });
  });

  it('can start in the saved sky', () => {
    const view = make({ sky: { weather: 'rain', time: 'sunset' } });
    expect(at(view, 'Rain')).toBeTruthy();
    expect(view.skyColors.top).toBe(skyLook({ weather: 'rain', time: 'sunset' }).top);
  });

  it('snows, then clears up again', () => {
    const view = make();
    const sunny = grassColor(view);
    view.setSky({ weather: 'snow', time: 'day' });
    expect(at(view, 'Snow')).toBeTruthy();
    expect(at(view, 'Snowman')).toBeTruthy();
    expect(grassColor(view)).not.toBe(sunny);
    view.setSky({ weather: 'sun', time: 'day' });
    expect(at(view, 'Snow')).toBeUndefined();
    expect(grassColor(view)).toBe(sunny);
  });

  it('dims the lights at night, lights the lantern and lets Ola rest', () => {
    const view = make();
    view.setSky({ weather: 'sun', time: 'night' });
    const hemi = view.scene.children.find((c) => c.isHemisphereLight);
    expect(hemi.intensity).toBeCloseTo(skyLook({ weather: 'sun', time: 'night' }).hemi.intensity);
    expect(at(view, 'Night').visible).toBe(true);
    expect(at(view, 'Lantern').getObjectByName('Glow').visible).toBe(true);
    expect(at(view, 'OlaResting').visible).toBe(true);
    expect(at(view, 'Ola').visible).toBe(false);
    view.setSky({ weather: 'sun', time: 'day' });
    expect(at(view, 'Ola').visible).toBe(true);
    expect(at(view, 'OlaResting').visible).toBe(false);
  });
});

describe('golden feathers', () => {
  const featherIds = (view) => view.labelItems.filter((i) => i.kind === 'feather').map((i) => i.id);

  it('shows a hidden feather only when its sky comes, with a label', () => {
    const view = make();
    expect(featherIds(view)).toEqual([]);
    view.setSky({ weather: 'sun', time: 'night' });
    expect(featherIds(view)).toEqual(['feather:lantern']);
    expect(view.labelItems.find((i) => i.id === 'feather:lantern')).toEqual({ id: 'feather:lantern', kind: 'feather', text: '🪶', label: 'Golden feather' });
    expect(view.anchors(SIZE).find((p) => p.id === 'feather:lantern').visible).toBe(true);
  });

  it('can be picked and collected, and stays found', () => {
    const view = make({ sky: { weather: 'snow', time: 'day' } });
    const feather = view.scene.children.find((c) => c.name === 'Island').children.find((c) => c.userData.featherId === 'snowman');
    view.update(0);
    view.camera.updateMatrixWorld();
    const p = feather.localToWorld(new THREE.Vector3(0, 0.25, 0)).project(view.camera);
    expect(view.pickAt(((p.x + 1) / 2) * SIZE.width, ((1 - p.y) / 2) * SIZE.height, RECT)).toBe('feather:snowman');
    expect(view.collectFeather('snowman')).toBe(true);
    expect(view.collectFeather('snowman')).toBe(false);
    expect(featherIds(view)).toEqual([]);
    expect(make({ sky: { weather: 'snow', time: 'day' }, feathersFound: ['island:snowman'] }).labelItems.some((i) => i.kind === 'feather')).toBe(false);
  });
});
```

Add to `tests/unit/island-layout.test.js` (rule 8 and 9):

```js
  it('rule 8: props and low feathers stand on land, clear of every model', () => {
    const spots = [
      ...Object.entries(layout.props).map(([id, s]) => ({ id, x: s.x, z: s.z, clear: 0.3 })),
      ...SECTIONS.nature.feathers.filter((f) => f.y < 1).map((f) => ({ id: `feather:${f.id}`, x: f.x, z: f.z, clear: 0.15 })),
    ];
    for (const s of spots) {
      expect(onLand(s), s.id).toBe(true);
      for (const t of placed) expect(gap(s, t), `${s.id} vs ${t.slug}`).toBeGreaterThan(s.clear);
    }
  });

  it('rule 9: high feathers float above whatever is under them', () => {
    for (const f of SECTIONS.nature.feathers.filter((f) => f.y >= 1)) {
      for (const t of placed) {
        if (gap(f, t) < 0) expect(f.y, `${f.id} over ${t.slug}`).toBeGreaterThan(t.box.max.y + 0.1);
      }
    }
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/island-scene.test.js tests/unit/island-layout.test.js`
Expected: FAIL (the layout rules may already pass; the scene tests fail).

- [ ] **Step 3: Teach the island scene the sky**

In `src/scenes/island.js`:

1. Add imports:

```js
import { DEFAULT_SKY, skyLook } from '../island/sky.js';
import { setSnow, setRainGrey, setNightGlow } from '../island/looks.js';
import { createRain, createSnow } from '../island/weather.js';
import { createLantern, createNight } from '../island/night.js';
import { createFeather } from '../island/feather.js';
import { visibleFeathers, islandFeather } from '../app/quests.js';
```

2. Add `sky: startSky = DEFAULT_SKY,` and `feathersFound = [],` to the options of `createScene`.

3. Keep a handle on the hemisphere light: replace `scene.add(new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3));` with

```js
  const hemi = new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3);
  scene.add(hemi);
```

4. After the loop that places the things (before `world.add(buildDiorama(…))`), keep decor away from props and low feathers:

```js
  const props = data.island.props ?? {};
  for (const spot of Object.values(props)) avoid.push({ x: spot.x, z: spot.z, r: 0.5 });
  for (const f of data.feathers ?? []) if (f.y < 1) avoid.push({ x: f.x, z: f.z, r: 0.4 });
```

5. After `world.add(buildDiorama(…))`, add the lantern, the night extras and the feathers:

```js
  const lantern = props.lantern ? createLantern(props.lantern) : null;
  if (lantern) world.add(lantern.group);
  const crystal = models.get('crystal');
  const night = createNight({ rand: seeded(11), crystalAt: crystal ? crystal.position.clone().setY(0.6) : null });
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
```

6. Add a resting Ola next to the other two:

```js
  const resting = createOla({ pose: 'rest' });
  resting.name = 'OlaResting';
  resting.scale.setScalar(OLA_SCALE);
  resting.visible = false;
```

and include it in the actor loop: `for (const actor of [boat, guide, flyer, resting]) {`.

7. Declare the sky state before `placeOla` (`let sky = { ...DEFAULT_SKY };` and `let weather = null;`), and add a helper that stands Ola awake or resting:

```js
  /** Ola standing still: awake by day, resting at night. */
  function showStanding(position) {
    const sleepy = sky.time === 'night';
    guide.position.copy(position);
    resting.position.copy(position);
    guide.visible = !sleepy;
    resting.visible = sleepy;
    flyer.visible = false;
  }
```

Use it in `placeOla` (replace the three lines that set `guide.position`, `guide.visible` and `flyer.visible` with `showStanding(spot);`) and at the end of a trip in `applyTravel` (replace the `if (t >= 1) { … }` body with `showStanding(plan.legs.at(-1).to);`). In the fly and sail branches of `applyTravel`, also set `resting.visible = false;`.

8. In `anchors`, pick the visible Ola: `const ola = flyer.visible ? flyer : resting.visible ? resting : guide;`, and add the visible feathers:

```js
    for (const [id, model] of featherModels) {
      if (!model.visible) continue;
      points.push({ id: `feather:${id}`, position: model.position.clone().add(new THREE.Vector3(0, 0.45, 0)).applyMatrix4(world.matrixWorld), visible: true });
    }
```

9. Make `pickAt` find feathers too:

```js
    const targets = [...models.values(), ...[...featherModels.values()].filter((m) => m.visible)];
    const [hit] = raycaster.intersectObjects(targets, true);
    let object = hit?.object;
    while (object && !object.userData.slug && !object.userData.featherId) object = object.parent;
    if (object?.userData.featherId) return `feather:${object.userData.featherId}`;
    return object?.userData.slug ?? null;
```

10. Add the sky itself, after the feathers are built:

```js
  function applySky(next) {
    sky = { weather: next.weather, time: next.time };
    const look = skyLook(sky);
    hemi.color.set(look.hemi.sky);
    hemi.groundColor.set(look.hemi.ground);
    hemi.intensity = look.hemi.intensity;
    sun.color.set(look.sun.color);
    sun.intensity = look.sun.intensity;
    sun.position.set(...look.sun.position);

    const isNight = sky.time === 'night';
    setSnow(world, sky.weather === 'snow');
    setRainGrey(world, sky.weather === 'rain');
    setNightGlow(world, isNight);
    lantern?.setLit(isNight);
    night.group.visible = isNight;
    night.setFireflies(sky.weather === 'sun');

    if (weather) {
      world.remove(weather.group);
      disposeObject(weather.group);
      weather = null;
    }
    if (sky.weather === 'rain') weather = createRain({ rand: seeded(9), waterways, keepOut: avoid });
    if (sky.weather === 'snow') weather = createSnow({ rand: seeded(9), props });
    if (weather) world.add(weather.group);

    for (const model of featherModels.values()) model.visible = false;
    for (const f of visibleFeathers(data, sky, [...collected])) featherModels.get(f.id).visible = true;

    if (!trip) showStanding((guide.visible ? guide : resting).position.clone());
  }
```

Call it once at the very end of the setup code, right before `return {` (by then `trip`, `controls` and everything `applySky` touches exist):

```js
  applySky(startSky);
```

11. Replace `labelItems` with thing items plus a getter that adds visible feathers. Rename the existing array to `thingItems`, and in the returned object replace `labelItems,` with:

```js
    /** Labels: every thing, plus the hidden feathers that are showing right now. */
    get labelItems() {
      const feathers = [...featherModels]
        .filter(([, model]) => model.visible)
        .map(([id]) => ({ id: `feather:${id}`, kind: 'feather', text: '🪶', label: 'Golden feather' }));
      return [...thingItems, ...feathers];
    },
    get sky() { return { ...sky }; },
    get skyColors() {
      const { top, bottom } = skyLook(sky);
      return { top, bottom };
    },
    setSky(next) {
      applySky(next);
    },
    /** Collect a showing feather. True the first time. */
    collectFeather(id) {
      const model = featherModels.get(id);
      const key = islandFeather({ id });
      if (!model || collected.has(key)) return false;
      collected.add(key);
      model.visible = false;
      return true;
    },
```

12. In `update(dt)`, keep the resting Ola facing the camera and animate the extras (unless motion is reduced):

```js
      resting.rotation.y = FACE_CAMERA - angles.yaw;
      if (!reduceMotion()) {
        weather?.update(dt, time);
        if (night.group.visible) night.update(dt, time);
        for (const model of featherModels.values()) {
          if (!model.visible) continue;
          model.rotation.y += dt * 1.2;
          model.position.y = model.userData.baseY + Math.sin(time * 2) * 0.05;
        }
      }
```

- [ ] **Step 4: Run all unit tests**

Run: `npm test`
Expected: PASS. If rule 8 or 9 fails for the data from Task 1, move the prop or feather in `content/sections/nature.json` (keep the snowman and lantern near the home dock, and the summit feather above the mountain) and say so in your report.

- [ ] **Step 5: Commit**

```bash
git add src/scenes/island.js tests/unit/island-scene.test.js tests/unit/island-layout.test.js content/sections/nature.json
git commit -m "$(cat <<'EOF'
Island follows the sky; hidden golden feathers can be found

- Lights, snow and rain looks, rain and snow effects, night glow and lantern
- Ola rests at night
- Feathers appear in their weather or time, with labels; tap to collect

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 7: Sky control, quest card, feather labels and passport count

Overlay UI: the sky control (time of day on a little arc, weather as three buttons; on phones one 🌤️ button opens it), Ola's quest card, 🪶 labels for showing feathers, and the passport's feather count. Plus the CSS: the island background follows the sky, stars at night, and a light header on dark skies.

**Files:**
- Create: `src/ui/sky-control.js`, `src/ui/quest-card.js`
- Modify: `src/ui/labels.js`, `src/ui/passport.js`, `src/styles/base.css`
- Test: `tests/unit/sky-control.test.js`, `tests/unit/quest-card.test.js`, `tests/unit/labels.test.js`, `tests/unit/overlay-ui.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/sky-control.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { createSkyControl } from '../../src/ui/sky-control.js';

const button = (root, name) => root.querySelector(`[aria-label="${name}"]`);

describe('createSkyControl', () => {
  it('starts hidden, then picks a time and a weather', () => {
    const container = document.createElement('div');
    const onChange = vi.fn();
    const control = createSkyControl(container, { onChange });
    expect(control.element.hidden).toBe(true);
    control.show(true);
    control.set({ weather: 'sun', time: 'day' });
    expect(button(container, 'Day').getAttribute('aria-pressed')).toBe('true');
    button(container, 'Night').click();
    expect(onChange).toHaveBeenLastCalledWith({ weather: 'sun', time: 'night' });
    button(container, 'Rain').click();
    expect(onChange).toHaveBeenLastCalledWith({ weather: 'rain', time: 'night' });
    expect(button(container, 'Rain').getAttribute('aria-pressed')).toBe('true');
    expect(button(container, 'Sunny').getAttribute('aria-pressed')).toBe('false');
  });

  it('has a toggle for small screens', () => {
    const container = document.createElement('div');
    const control = createSkyControl(container, { onChange: () => {} });
    const toggle = container.querySelector('.sky-toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(control.element.classList.contains('open')).toBe(true);
  });
});
```

Create `tests/unit/quest-card.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { createQuestCard } from '../../src/ui/quest-card.js';

describe('createQuestCard', () => {
  it('shows the quest and how far along it is', () => {
    const container = document.createElement('div');
    const card = createQuestCard(container);
    expect(card.element.hidden).toBe(true);
    card.show({ text: 'Visit 3 things made of rock.', done: 1, need: 3 });
    expect(card.element.hidden).toBe(false);
    expect(card.element.textContent).toContain('Ola’s quest');
    expect(card.element.textContent).toContain('Visit 3 things made of rock.');
    expect(card.element.querySelector('.quest-count').textContent).toBe('1 of 3');
  });

  it('celebrates when every quest is done, and hides on request', () => {
    const card = createQuestCard(document.createElement('div'));
    card.show({ allDone: true });
    expect(card.element.textContent).toContain('All quests done!');
    card.show(null);
    expect(card.element.hidden).toBe(true);
  });
});
```

Add to `describe('createLabels', …)` in `tests/unit/labels.test.js`:

```js
  it('makes feather labels into buttons that collect the feather', () => {
    const onFeather = vi.fn();
    const box = document.createElement('div');
    const featherLabels = createLabels(box, { onFeather });
    featherLabels.set([{ id: 'feather:lantern', kind: 'feather', text: '🪶', label: 'Golden feather' }]);
    const el = box.querySelector('[data-id="feather:lantern"]');
    expect(el.tagName).toBe('BUTTON');
    expect(el.getAttribute('aria-label')).toBe('Golden feather');
    el.click();
    expect(onFeather).toHaveBeenCalledWith('feather:lantern');
  });
```

Add to the passport tests in `tests/unit/overlay-ui.test.js`:

```js
  it('counts golden feathers', () => {
    expect(panel.textContent).toContain('0 golden feathers');
    progress.addFeather('island:lantern');
    expect(panel.textContent).toContain('1 golden feather');
    expect(panel.textContent).not.toContain('1 golden feathers');
  });
```

- [ ] **Step 2: Run the tests to see them fail**

Run: `npx vitest run tests/unit/sky-control.test.js tests/unit/quest-card.test.js tests/unit/labels.test.js tests/unit/overlay-ui.test.js`
Expected: FAIL.

- [ ] **Step 3: The sky control**

Create `src/ui/sky-control.js`:

```js
// Weather and time of day for the island (spec §7). Time sits on a little arc, like the sun's path.
import { WEATHERS, TIMES, DEFAULT_SKY } from '../island/sky.js';

const ICONS = { morning: '🌅', day: '☀️', sunset: '🌇', night: '🌙', sun: '☀️', rain: '🌧️', snow: '❄️' };
const NAMES = { morning: 'Morning', day: 'Day', sunset: 'Sunset', night: 'Night', sun: 'Sunny', rain: 'Rain', snow: 'Snow' };
// Positions of the four times along the arc (px inside a 200 × 70 box).
const ARC = [[6, 46], [56, 10], [122, 10], [172, 46]];

export function createSkyControl(container, { onChange }) {
  const box = document.createElement('div');
  box.className = 'sky-control';
  box.hidden = true;
  const timeButtons = TIMES.map((t, i) =>
    `<button type="button" class="sky-btn" data-time="${t}" aria-pressed="false" aria-label="${NAMES[t]}" style="left:${ARC[i][0]}px;top:${ARC[i][1]}px">${ICONS[t]}</button>`).join('');
  const weatherButtons = WEATHERS.map((w) =>
    `<button type="button" class="sky-btn" data-weather="${w}" aria-pressed="false" aria-label="${NAMES[w]}">${ICONS[w]}</button>`).join('');
  box.innerHTML = `<button type="button" class="sky-toggle" aria-expanded="false" aria-label="Weather and time">🌤️</button>
<div class="sky-panel">
  <div class="sky-group" role="group" aria-label="Time of day"><span class="sky-title">Time</span><div class="sky-arc">${timeButtons}</div></div>
  <div class="sky-group" role="group" aria-label="Weather"><span class="sky-title">Weather</span><div class="sky-row">${weatherButtons}</div></div>
</div>`;
  container.append(box);

  let sky = { ...DEFAULT_SKY };
  const toggle = box.querySelector('.sky-toggle');

  function render() {
    for (const b of box.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', String(b.dataset.time === sky.time));
    for (const b of box.querySelectorAll('[data-weather]')) b.setAttribute('aria-pressed', String(b.dataset.weather === sky.weather));
  }

  box.addEventListener('click', (event) => {
    if (event.target.closest('.sky-toggle')) {
      const open = !box.classList.contains('open');
      box.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      return;
    }
    const b = event.target.closest('[data-time], [data-weather]');
    if (!b) return;
    sky = b.dataset.time ? { ...sky, time: b.dataset.time } : { ...sky, weather: b.dataset.weather };
    render();
    onChange({ ...sky });
  });

  render();
  return {
    element: box,
    show(on) {
      box.hidden = !on;
    },
    set(next) {
      sky = { weather: next.weather, time: next.time };
      render();
    },
  };
}
```

- [ ] **Step 4: The quest card**

Create `src/ui/quest-card.js`:

```js
import { esc } from '../pages/html.js';

/** Ola's current quest (spec §7). show({ text, done, need }), show({ allDone: true }), or show(null) to hide. */
export function createQuestCard(container) {
  const card = document.createElement('section');
  card.className = 'quest-card';
  card.setAttribute('aria-label', 'Ola’s quest');
  card.hidden = true;
  container.append(card);
  return {
    element: card,
    show(quest) {
      card.hidden = !quest;
      if (!quest) return;
      const title = '<h2><span aria-hidden="true">🪶</span> Ola’s quest</h2>';
      card.innerHTML = quest.allDone
        ? `${title}<p class="quest-text">All quests done! 🎉</p>`
        : `${title}<p class="quest-text">${esc(quest.text)}</p><p class="quest-count" role="status">${quest.done} of ${quest.need}</p>`;
    },
  };
}
```

- [ ] **Step 5: Feather labels and the passport count**

In `src/ui/labels.js` `makeTag(item, onSoon, onFocus)` → add an `onFeather` parameter and a branch before the final `else`:

```js
  } else if (item.kind === 'feather') {
    el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', item.label);
    el.addEventListener('click', () => onFeather(item.id));
```

Pass `onFeather` through: `createLabels(container, { onSoon = () => {}, onFocus = () => {}, onFeather = () => {} } = {})` and `makeTag(item, onSoon, onFocus, onFeather)`. Update the JSDoc kinds to `open | thing | soon | fog | feather`.

In `src/ui/passport.js` `render()`, after the visited line add the feather count:

```js
    const feathers = progress.get().feathers.length;
    panel.innerHTML += `<p class="feathers"><span aria-hidden="true">🪶</span> ${feathers} golden feather${feathers === 1 ? '' : 's'}</p>`;
```

- [ ] **Step 6: Styles**

In `src/styles/base.css`, change the section background rule to follow the sky:

```css
.webgl body[data-level="section"] { background: linear-gradient(var(--island-top, var(--sky-top)), var(--island-bottom, var(--sky-bottom))); }
```

and append:

```css
/* island at night: stars and a soft moon behind the canvas, and a light header */
.webgl body[data-level="section"][data-time="night"] {
  background:
    radial-gradient(circle at 14% 22%, rgba(255, 244, 207, 0.95) 0 22px, rgba(255, 240, 190, 0.25) 23px 48px, transparent 49px),
    radial-gradient(1.5px 1.5px at 30% 12%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 48% 26%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 62% 9%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 78% 21%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 88% 34%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 22% 40%, #fff7d6 99%, transparent),
    radial-gradient(1.5px 1.5px at 70% 44%, #fff7d6 99%, transparent),
    linear-gradient(var(--island-top), var(--island-bottom));
}
.webgl body[data-level="section"][data-time="night"] .bar { color: var(--cream); border-color: rgba(255, 253, 248, 0.12); }
.webgl body[data-level="section"][data-time="night"] .crumbs,
.webgl body[data-level="section"][data-time="night"] .crumbs [aria-current] { color: var(--cream); }

/* feather labels */
.tag.feather { --tag-bg: var(--sun); color: var(--ink); font-size: 18px; padding: 6px 12px; animation: tag-glow 1.6s ease-in-out infinite; }

/* sky control: top-left on the island */
.sky-control { position: absolute; left: 16px; top: 16px; z-index: 2; pointer-events: auto; }
.sky-toggle { display: none; }
.sky-panel { width: 232px; padding: 12px 14px; background: var(--cream); border-radius: var(--radius); box-shadow: 0 8px 24px rgba(43, 58, 85, 0.16); }
.sky-title { display: block; font-size: 13px; font-weight: 800; color: var(--ink2); }
.sky-arc { position: relative; height: 96px; margin: 2px 0 6px; }
.sky-arc::before { content: ""; position: absolute; left: 22px; right: 22px; top: 30px; height: 64px; border: 8px solid transparent; border-bottom: 0; border-radius: 120px 120px 0 0; background: linear-gradient(90deg, #f7c9a0, #9fd4ec, #f0a98e, #4a5490) border-box; -webkit-mask: linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0); mask: linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0); opacity: 0.8; }
.sky-arc .sky-btn { position: absolute; }
.sky-row { display: flex; gap: 8px; margin-top: 6px; }
.sky-btn { width: 44px; height: 44px; border: 0; border-radius: 14px; background: #f1ede4; font-size: 20px; cursor: pointer; }
.sky-btn[aria-pressed="true"] { background: #dff0fa; box-shadow: inset 0 0 0 3px #4f9bc4; }

/* Ola's quest card: top-right on the island */
.quest-card { position: absolute; right: 16px; top: 16px; z-index: 2; width: 240px; padding: 12px 14px; pointer-events: auto; background: var(--cream); border-radius: var(--radius); box-shadow: 0 8px 24px rgba(43, 58, 85, 0.16); }
.quest-card h2 { margin: 0; font-size: 14px; color: var(--ink2); }
.quest-text { margin: 4px 0; font-weight: 800; }
.quest-count { margin: 0; font-size: 13px; font-weight: 800; color: var(--coral-strong); }

@media (max-width: 899px) {
  .sky-control { left: auto; right: 12px; top: 116px; }
  .sky-toggle { display: grid; place-items: center; width: 44px; height: 44px; margin-left: auto; border: 0; border-radius: 50%; background: var(--cream); font-size: 22px; box-shadow: 0 6px 18px rgba(43, 58, 85, 0.16); cursor: pointer; }
  .sky-panel { display: none; margin-top: 8px; }
  .sky-control.open .sky-panel { display: block; }
  .quest-card { top: auto; right: auto; left: 12px; bottom: calc(40% + 12px); width: auto; max-width: calc(100% - 24px); padding: 8px 12px; }
  .quest-card h2 { display: none; }
}
```

(If the CSS `mask … exclude` trick for the arc's coloured ring does not render well in Chromium, replace `.sky-arc::before` with an inline SVG arc in `sky-control.js` — a 200 × 70 `path` with the same gradient stroke — and say so in the report.)

- [ ] **Step 7: Run the tests**

Run: `npm test`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/ui/sky-control.js src/ui/quest-card.js src/ui/labels.js src/ui/passport.js src/styles/base.css tests/unit/sky-control.test.js tests/unit/quest-card.test.js tests/unit/labels.test.js tests/unit/overlay-ui.test.js
git commit -m "$(cat <<'EOF'
Add the sky control, Ola's quest card, feather labels and count

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 8: Wiring it all up

`main.js` shows the sky control and the quest card on the island, saves sky changes, recolours the page, has Ola say a line, collects feathers, records quest visits on thing pages and celebrates finished quests.

**Files:**
- Modify: `src/app/greeting.js`, `src/main.js`
- Test: `tests/unit/greeting.test.js`

- [ ] **Step 1: Write the failing test**

Add to `tests/unit/greeting.test.js` (import `QUEST_DONE`, `FEATHER_FOUND`):

```js
describe('feather lines', () => {
  it('celebrates quests and found feathers', () => {
    expect(QUEST_DONE).toBe('Quest done! You earned a golden feather 🪶');
    expect(FEATHER_FOUND).toBe('You found a golden feather! 🪶');
  });
});
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run tests/unit/greeting.test.js`
Expected: FAIL.

- [ ] **Step 3: The lines**

Append to `src/app/greeting.js`:

```js
export const QUEST_DONE = 'Quest done! You earned a golden feather 🪶';
export const FEATHER_FOUND = 'You found a golden feather! 🪶';
```

- [ ] **Step 4: Wire up `main.js`**

In `src/main.js`:

1. Imports:

```js
import { earthGreeting, islandGreeting, soonText, travelText, QUEST_DONE, FEATHER_FOUND } from './app/greeting.js';
import { activeQuest, questProgress, recordVisit } from './app/quests.js';
import { skyLine } from './island/sky.js';
import { createSkyControl } from './ui/sky-control.js';
import { createQuestCard } from './ui/quest-card.js';
```

2. After the rotate control:

```js
  const skyControl = createSkyControl(overlay, { onChange: (sky) => changeSky(sky) });
  const questCard = createQuestCard(overlay);
```

and give the labels a feather handler: add `onFeather: (id) => collect(id),` to the `createLabels` options.

3. Add these helpers after `pick`:

```js
  // The island's sky colours the page behind the canvas (and turns the header light at night).
  function paintSky(view) {
    const body = document.body;
    if (view?.setSky) {
      const { top, bottom } = view.skyColors;
      body.style.setProperty('--island-top', top);
      body.style.setProperty('--island-bottom', bottom);
      body.dataset.time = view.sky.time;
      body.dataset.weather = view.sky.weather;
    } else {
      body.style.removeProperty('--island-top');
      body.style.removeProperty('--island-bottom');
      delete body.dataset.time;
      delete body.dataset.weather;
    }
  }

  function changeSky(sky) {
    const before = progress.sky();
    progress.setSky(sky);
    skyControl.set(sky);
    const view = director?.view;
    if (view?.setSky) {
      view.setSky(sky);
      labels.set(view.labelItems);
      paintSky(view);
    }
    bubble.say(skyLine(before, sky));
  }

  function collect(labelId) {
    const id = labelId.replace(/^feather:/, '');
    const view = director?.view;
    if (!view?.collectFeather?.(id)) return;
    progress.addFeather(`island:${id}`);
    labels.set(view.labelItems);
    bubble.say(FEATHER_FOUND);
  }

  function showQuest(sectionId) {
    const section = SECTIONS[sectionId];
    if (!section?.quests?.length) {
      questCard.show(null);
      return;
    }
    const quest = activeQuest(section, progress);
    questCard.show(quest ? { text: quest.text, ...questProgress(quest, progress) } : { allDone: true });
  }
```

4. In `pick`, handle feathers first:

```js
    if (id.startsWith('feather:')) {
      collect(id);
      return;
    }
```

5. In `sceneOptions`, add:

```js
        sky: progress.sky(),
        feathersFound: progress.get().feathers,
```

6. In `onScene`, add:

```js
        skyControl.show(Boolean(view?.setSky));
        skyControl.set(progress.sky());
        paintSky(view);
        if (route.level === 'section') showQuest(route.section);
        else questCard.show(null);
```

7. In `arrive`, replace the first line that handles things:

```js
    if (route.level === 'thing') progress.visit(route.slug, route.section);
```

with:

```js
    if (route.level === 'thing') {
      progress.visit(route.slug, route.section);
      const result = recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky: progress.sky(), progress });
      if (result.completed) bubble.say(QUEST_DONE);
      else bubble.hide();
      return;
    }
```

(The `bubble.hide()` that used to run for thing pages at the end of `arrive` stays for other levels.)

- [ ] **Step 5: Run unit and browser tests**

Run: `npm test && npm run test:e2e`
Expected: PASS.

- [ ] **Step 6: Try it**

Build, preview, and look (Playwright screenshots in /tmp are fine): change to rain, snow, sunset and night on `/curiola/nature/`; at night the lantern feather shows with a 🪶 label; tapping it says "You found a golden feather! 🪶"; the quest card reads "Visit 3 things made of rock." and counts up as you open Volcano, Mountain and Rock; the third one says "Quest done! …"; the passport counts feathers.

- [ ] **Step 7: Commit**

```bash
git add src/app/greeting.js src/main.js tests/unit/greeting.test.js
git commit -m "$(cat <<'EOF'
Wire up the island sky, quests and golden feathers

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

---

## Task 9: Browser tests, budget and review

**Files:**
- Create: `tests/e2e/sky.spec.js`
- Modify: `README.md`

- [ ] **Step 1: Write the browser tests**

Create `tests/e2e/sky.spec.js`:

```js
import { test, expect } from '@playwright/test';

const body = (page) => page.locator('body');
// A returning visitor. addInitScript runs on every page load, so only write when nothing is saved yet.
const returning = () => {
  if (localStorage.getItem('curiola:progress')) return;
  localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
  }));
};

test('changing the weather and time recolours the island and is remembered', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Rain' }).click();
  await expect(body(page)).toHaveAttribute('data-weather', 'rain');
  await expect(page.locator('.bubble')).toHaveText('Splash! Puddles everywhere 💧');
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(body(page)).toHaveAttribute('data-time', 'night');
  await page.reload();
  await expect(body(page)).toHaveAttribute('data-weather', 'rain');
  await expect(page.getByRole('button', { name: 'Night' })).toHaveAttribute('aria-pressed', 'true');
});

test('a hidden feather appears at night and can be collected', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(page.getByRole('button', { name: 'Golden feather' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Night' }).click();
  await page.getByRole('button', { name: 'Golden feather' }).click();
  await expect(page.locator('.bubble')).toHaveText('You found a golden feather! 🪶');
  await expect(page.getByRole('button', { name: 'Golden feather' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Passport' }).click();
  await expect(page.locator('#passport')).toContainText('1 golden feather');
});

test('Ola’s quest counts visits and celebrates', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(page.locator('.quest-card')).toContainText('Visit 3 things made of rock.');
  await expect(page.locator('.quest-count')).toHaveText('0 of 3');
  await page.goto('things/volcano/');
  await page.goto('things/mountain/');
  await page.goto('things/rock/');
  await expect(page.locator('.bubble')).toHaveText('Quest done! You earned a golden feather 🪶');
  await page.goto('nature/');
  await expect(page.locator('.quest-card')).toContainText('Make it rain, then visit the Rainbow.');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the sky control opens from one button', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('nature/');
    await expect(page.getByRole('button', { name: 'Rain' })).toBeHidden();
    await page.getByRole('button', { name: 'Weather and time' }).click();
    await page.getByRole('button', { name: 'Snow' }).click();
    await expect(body(page)).toHaveAttribute('data-weather', 'snow');
  });
});
```

- [ ] **Step 2: Run the browser tests**

Run: `npm run test:e2e`
Expected: PASS (all previous tests plus these 4).

- [ ] **Step 3: Check the budget**

Run: `npm run check:budget`
Expected: under 300 KB gzipped.

- [ ] **Step 4: Update the README**

In `README.md`, after the island paragraph, add:

```markdown
A section can also have `quests` (`{ id, text, things, count?, when? }`: open `count` of the listed things — all of them by default — while the weather and time match `when`, e.g. `{ "weather": "rain" }` or `{ "time": "night" }`) and hidden `feathers` (`{ id, x, y, z, when }`, shown only in that weather or time). The island's `props` place the snowman (`snowman: { x, z }`) and the dock lantern (`lantern: { x, z }`).
```

- [ ] **Step 5: Screenshots for Murphy**

With `npm run preview` running, capture desktop 1280 × 800 shots of `/curiola/nature/` (returning visitor) in: day (sun), rain, snow (with the snowman feather), sunset (with the summit feather), night (with the lantern feather and fireflies); a phone (390 × 844) shot with the sky panel open; and one with the quest card after one visit. Save to `/tmp/curiola-shots/part3b-*.png`. Look at each: colours soft, labels readable, header readable at night, nothing overlapping.

- [ ] **Step 6: Commit**

```bash
git add tests/e2e/sky.spec.js README.md
git commit -m "$(cat <<'EOF'
Add sky, quest and feather browser tests; document them in the README

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
EOF
)"
```

- [ ] **Step 7: Report**

Do not push or merge without asking. Report to Murphy: test results, budget, screenshots and the design details at the top of this plan. Ask whether to push `task/island-sky` and open a PR to `main`.
