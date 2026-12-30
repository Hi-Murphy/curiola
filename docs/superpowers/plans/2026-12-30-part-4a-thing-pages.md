# Part 4a: Thing Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the thing page into the real thing: the camera zooms from the island into the thing, the thing stands on a small piece of island with Ola beside it, you can spin it, play its toy, open **Look inside** (cut-away + three numbered steps + a quick quiz), and earn a sticker and a golden feather. The Volcano is the reference toy; the other 9 toys follow in Parts 4b and 4c.

**Architecture:** The island scene gains `zoomTo` / `zoomOut` (an orthographic zoom toward the thing), and the director chains *travel → zoom → swap* on the way in and *swap → zoom out* on the way back. A new thing scene (`src/scenes/thing.js`) shows a plinth, the thing and Ola, and asks an optional per-thing module (`src/things/<slug>.js`, lazy-loaded) for the toy and the cut-away. The page side stays HTML: toy texts, steps and the quiz are in the generated page, and a small controller (`src/app/thing-page.js`) wires the stage buttons, the play/inside mode, the quiz and the sticker. The quiz and sticker work without WebGL.

**Tech Stack:** Three.js 0.188 (vanilla), Vite 8, Vitest (+ jsdom where noted), Playwright.

---

## Scope: Part 4 in three plans

| Plan | What |
|---|---|
| **4a (this plan)** | Toy texts and stickers in content and progress; the thing page HTML for play and Look inside; quiz and sticker; zoom to the thing and back; the thing stage (plinth, model, Ola, spin, modes); stage buttons and meter; the **Volcano** toy and cut-away |
| 4b | Toys and cut-aways for Mountain, Rainbow, Tree, Mushroom, Crystal |
| 4c | Toys and cut-aways for Rock, River, Cloud, Ocean; fallback pictures (`public/fallback/<slug>.webp`) |

Until 4b and 4c land, the other 9 things already get the new page: the plinth, their island model, Ola, Spin, Look inside (facts and quiz; the 3D stays the plain model) and the quiz feather. They have no toy button yet.

## Design choices

- **HTML owns the words.** The client bundle keeps only five fields per thing (see `src/content/client.js`). Toy label, icon, meter name, cheer and sticker text are `data-*` attributes on the page's `.facts`; step titles come from the page's `.steps`. Nothing new goes into the main bundle.
- **One trip rule, ≤ 3 s.** Island travel is capped at 2.4 s (was 2.8 s) and the zoom takes 0.6 s, so travel + zoom stays within the spec's 3 s. Tap or key skips each leg. Reduced motion keeps the 300 ms fade (no travel, no zoom).
- **Back is the same trip reversed.** Thing → its section builds the island already zoomed on the thing (Ola standing there, as today), lifts the cover and zooms out (`data-last-trip="back"`).
- **Layout slides.** When a page change arrives by `travel`, the stage slides into the left column and the facts slide in (`html[data-arrive="travel"]`, CSS only).
- **Thing modules are optional.** `src/things/index.js` maps slugs to lazy modules. A module's `createThing()` returns `{ model, inside?, press?, update?, meter? }`. Without a module the scene uses the island model and has no toy.
- **Ola stands on the plinth** and turns with it (a child of the spinning stage), always facing the camera. In Look inside, Ola moves onto the cut-away block.
- **Stickers and feathers.** Finishing a toy calls `onToyDone(slug)`; the page adds the sticker once (`progress.addSticker`), shows "New sticker!" and Ola cheers. A right quiz answer adds the feather `quiz:<slug>` once. Wrong answers show the hint, never a fail state.
- **Reduced motion.** No idle motion, no Ola motion, no spin, no zoom; mode changes are instant; the volcano erupts with fewer, slower rocks for 1 s.

## Volcano (reference toy)

| Piece | Behaviour |
|---|---|
| Toy button | `🌋 Erupt!` — each tap adds 0.2 pressure; pressure leaks 0.12/s (about 7 taps at 2 a second; one tap every 2 s never gets there) |
| Meter | "Pressure", fills with taps, drains during the eruption |
| Eruption | 36 lava rocks (one instanced mesh) burst from the crater and fall for 2.2 s; with reduced motion 12 slow rocks for 1 s |
| Done | every eruption calls `onDone`; the first one earns the sticker; Ola says "Whoa! Hot lava! 🔥" |
| Look inside | the back half of the volcano on a cut block of soil; the cut face shows rock bands, the magma chamber, the pipe and arrows moving up it; labels 1 Magma · 2 The pipe · 3 Lava! |

## File map

| File | Change |
|---|---|
| `src/content/schemas/thing.schema.json` | `toy` gains `cheer`, `done` (required) and `meter` (optional) |
| `content/things/*.json` (10) | toy texts |
| `src/state/progress.js` | `stickers`, `addSticker`, `hasSticker` |
| `src/ui/passport.js` | sticker count |
| `src/pages/layout.js` | `js` class on `<html>` |
| `src/pages/views/thing.js` | toy data, sticker line, numbered steps, quiz buttons |
| `src/styles/base.css` | inside mode, steps, quiz, sticker, stage buttons, meter, step labels, slide-in |
| `src/ui/quiz.js` | **new.** `wireQuiz`, `quizFeather`, texts |
| `src/ui/sticker.js` | **new.** `showSticker` |
| `src/app/thing-page.js` | **new.** page controller |
| `src/transitions/zoom-to-thing.js` | **new.** `zoomFrame`, `ZOOM_SECONDS`, `ZOOM_IN` |
| `src/island/travel.js` | `MAX_TRIP_SECONDS` 2.8 → 2.4 |
| `src/scenes/island.js` | `start`, `zoomTo`, `zoomOut`, `reset` |
| `src/app/director.js` | travel → zoom; `back` trip; `data-arrive`; `loadScene(level, route)` |
| `src/scenes/index.js` | thing loader with its module |
| `src/things/index.js` | **new.** `loadThing(slug)` |
| `src/things/plinth.js` | **new.** `buildPlinth()` |
| `src/scenes/thing.js` | **new.** the thing scene |
| `src/scenes/preview.js` | **deleted** (Part 1 placeholder) |
| `src/ui/thing-controls.js` | **new.** Spin · toy · Look inside, meter, drag hint |
| `src/ui/labels.js` | `step` label kind |
| `src/things/volcano.js` | **new.** the Volcano toy and cut-away |
| `src/app/greeting.js` | `PEEK_INSIDE`; comment fix |
| `src/main.js` | wire the thing page |
| Tests | `content`, `progress`, `overlay-ui`, `render`, `quiz` (new), `thing-page` (new), `zoom` (new), `director`, `travel`, `scenes`, `thing-scene` (new), `thing-controls` (new), `labels`, `volcano` (new); e2e `thing.spec.js` (new) |
| Docs | README, spec §17 |

## Global constraints (every task)

- Branch `task/thing-pages`. Commit at the end of each task with the message given, plus your own `Co-Authored-By:` line.
- Match the surrounding style: small named functions, short comments that say *why*, no semicolon-free style changes, 2-space indent, single quotes.
- Never write "she" or "he" for Ola in code, comments or text. Use "Ola".
- Run `npm test` before each commit (all must pass). Tasks that change pages or the browser flow also run `npm run test:e2e`.
- The JS budget is 300 KB gzipped on first load (`npm run build && node scripts/check-budget.js` runs in CI). Thing modules must stay lazy.

---

### Task 1: Toy texts and stickers

**Files:**
- Modify: `src/content/schemas/thing.schema.json`
- Modify: `content/things/*.json` (all 10)
- Modify: `src/state/progress.js`
- Modify: `src/ui/passport.js`
- Test: `tests/unit/content.test.js`, `tests/unit/progress.test.js`, `tests/unit/overlay-ui.test.js`

- [ ] **Step 1: Write the failing tests**

In `tests/unit/content.test.js`, next to `rejects a thing without exactly 3 cards`, add:

```js
  it('requires the toy’s cheer and sticker text', () => {
    const t = volcano();
    delete t.toy.done;
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/toy must have required property 'done'/);
  });
```

and in `loads the real content` (or a new test next to it):

```js
  it('gives every real toy a cheer and a sticker line', () => {
    const { things } = loadContent();
    for (const t of Object.values(things)) {
      expect(t.toy.cheer, t.slug).toBeTruthy();
      expect(t.toy.done, t.slug).toMatch(/^You /);
    }
    expect(things.volcano.toy.meter).toBe('Pressure');
  });
```

(Use `loadContent(REAL)` like the existing `loads the real content` test.) The file's `volcano()` fixture reads the real `content/things/volcano.json`, so it picks up the new toy texts from Step 4 by itself.

In `tests/unit/progress.test.js`, change the expected object in `starts empty` to include `stickers: []` (after `feathers: []`), and add:

```js
  it('keeps stickers, once each', () => {
    const storage = fakeStorage();
    const progress = createProgress({ storage });
    expect(progress.hasSticker('volcano')).toBe(false);
    expect(progress.addSticker('volcano')).toBe(true);
    expect(progress.addSticker('volcano')).toBe(false);
    expect(progress.hasSticker('volcano')).toBe(true);
    expect(JSON.parse(storage.data[PROGRESS_KEY]).stickers).toEqual(['volcano']);
  });

  it('starts fresh when saved stickers are not a list', () => {
    const bad = JSON.stringify({ v: 1, stamps: ['nature'], seen: [], stickers: 'volcano' });
    const progress = createProgress({ storage: fakeStorage({ [PROGRESS_KEY]: bad }) });
    expect(progress.get().stamps).toEqual([]);
  });
```

In `tests/unit/overlay-ui.test.js`, in the passport `describe`, after `counts golden feathers`:

```js
  it('counts stickers', () => {
    expect(panel.textContent).toContain('0 stickers');
    progress.addSticker('volcano');
    expect(panel.textContent).toContain('1 sticker');
    expect(panel.textContent).not.toContain('1 stickers');
  });
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/content.test.js tests/unit/progress.test.js tests/unit/overlay-ui.test.js`
Expected: FAIL (`hasSticker is not a function`, missing `cheer`, missing `0 stickers`).

- [ ] **Step 3: Schema**

In `src/content/schemas/thing.schema.json`, replace the `toy` property with:

```json
    "toy": {
      "type": "object",
      "additionalProperties": false,
      "required": ["label", "icon", "cheer", "done"],
      "properties": {
        "label": { "$ref": "#/definitions/text" },
        "icon": { "$ref": "#/definitions/text" },
        "meter": { "$ref": "#/definitions/text" },
        "cheer": { "$ref": "#/definitions/text" },
        "done": { "type": "string", "pattern": "^You " }
      }
    },
```

- [ ] **Step 4: Content**

Replace the `"toy"` line in each file with exactly:

| File | `"toy"` |
|---|---|
| `volcano.json` | `{ "label": "Erupt!", "icon": "🌋", "meter": "Pressure", "cheer": "Whoa! Hot lava! 🔥", "done": "You made it erupt." }` |
| `mountain.json` | `{ "label": "Push!", "icon": "🏔️", "meter": "Push", "cheer": "Up it goes! A brand-new mountain! ⛰️", "done": "You pushed up a mountain." }` |
| `rainbow.json` | `{ "label": "Make rain", "icon": "🌧️", "cheer": "Look! A rainbow! 🌈", "done": "You made a rainbow." }` |
| `tree.json` | `{ "label": "Grow!", "icon": "🌱", "meter": "Growing", "cheer": "Look how tall it grew! 🌳", "done": "You grew a tree." }` |
| `mushroom.json` | `{ "label": "Puff!", "icon": "💨", "cheer": "Pop, pop! Baby mushrooms! 🍄", "done": "You spread the spores." }` |
| `crystal.json` | `{ "label": "Add water", "icon": "💧", "meter": "Growing", "cheer": "Sparkly! It grew face by face! 💎", "done": "You grew a crystal." }` |
| `rock.json` | `{ "label": "Rock cycle", "icon": "🔄", "cheer": "Round and round the rock cycle! 🪨", "done": "You traveled the rock cycle." }` |
| `river.json` | `{ "label": "Tilt!", "icon": "↘️", "cheer": "Splash! The water found its way! 🏞️", "done": "You carved a valley." }` |
| `cloud.json` | `{ "label": "Puff!", "icon": "♨️", "meter": "Heavy", "cheer": "Plip, plop! Rain! 🌧️", "done": "You made it rain." }` |
| `ocean.json` | `{ "label": "Make waves", "icon": "💨", "cheer": "Whoosh! Big waves! 🌊", "done": "You made waves." }` |

Keep each as one line (`"toy": { … },`) like today.

- [ ] **Step 5: Progress**

In `src/state/progress.js`:

```js
const empty = () => ({
  v: VERSION, stamps: [], seen: [], things: [], lastThing: {}, quests: {}, feathers: [], stickers: [], sky: { ...DEFAULT_SKY }, last: null,
});
```

In `valid(data)` add after the feathers line:

```js
    && (data.stickers === undefined || Array.isArray(data.stickers));
```

(move the `;` from the feathers line). In the returned object, after `hasFeather`:

```js
    /** A toy was finished. True the first time (its sticker is new). */
    addSticker: (slug) => addOnce(state.stickers, slug),
    hasSticker: (slug) => state.stickers.includes(slug),
```

- [ ] **Step 6: Passport**

In `src/ui/passport.js` `render()`:

```js
    const feathers = progress.get().feathers.length;
    const stickers = progress.get().stickers.length;
    panel.innerHTML = `<h2><span aria-hidden="true">🛂</span> Explorer passport</h2><ul class="stamps">${stamps}</ul><p>${visited} of ${total} places visited</p><p class="feathers"><span aria-hidden="true">🪶</span> ${feathers} golden feather${feathers === 1 ? '' : 's'}</p><p class="stickers"><span aria-hidden="true">🌟</span> ${stickers} sticker${stickers === 1 ? '' : 's'}</p>`;
```

- [ ] **Step 7: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 8: Commit**

```bash
git add src/content/schemas/thing.schema.json content/things src/state/progress.js src/ui/passport.js tests/unit/content.test.js tests/unit/progress.test.js tests/unit/overlay-ui.test.js
git commit -m "Add toy texts and stickers"
```

---

### Task 2: Thing page HTML for play and Look inside

**Files:**
- Modify: `src/pages/layout.js`
- Modify: `src/pages/views/thing.js`
- Modify: `src/styles/base.css`
- Test: `tests/unit/render.test.js`

- [ ] **Step 1: Write the failing test**

In `tests/unit/render.test.js`, add after `renders a thing with its facts, crumbs and back link`:

```js
  it('gives a thing page its toy, sticker line, numbered steps and quiz buttons', () => {
    const html = render(route('thing'));
    expect(html).toContain('data-toy-label="Erupt!"');
    expect(html).toContain('data-toy-icon="🌋"');
    expect(html).toContain('data-toy-meter="Pressure"');
    expect(html).toContain('data-cheer="Whoa! Hot lava! 🔥"');
    expect(html).toContain('data-done="You made it erupt."');
    expect(html).toContain('<p class="sticker" data-sticker hidden>');
    expect(html).toContain('Play with the Volcano to earn its sticker.');
    expect(html).toContain('What’s inside? Follow the numbers!');
    expect(html).toContain('<span class="step-n" aria-hidden="true">1</span>');
    expect(html).toContain('<div class="quiz" data-answer="0" data-hint="It starts with the letter M.">');
    expect(html).toContain('<button type="button" class="quiz-option" data-option="1">Lava</button>');
    expect(html).toContain('<p class="quiz-note" aria-live="polite"></p>');
    expect(html).toContain('<details class="quiz-answer">');
  });

  it('marks pages that run JavaScript', () => {
    expect(render(route('thing'))).toContain("document.documentElement.classList.add('js')");
  });
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run tests/unit/render.test.js`
Expected: FAIL.

- [ ] **Step 3: Layout**

In `src/pages/layout.js`, replace the inline script line with:

```html
<script>document.documentElement.classList.add('js');if(!/[?&]nowebgl/.test(location.search))document.documentElement.classList.add('webgl')</script>
```

- [ ] **Step 4: Thing view**

In `src/pages/views/thing.js`, replace the `steps` and `options` lines with:

```js
  const steps = t.inside
    .map((step, i) => `<li><span class="step-n" aria-hidden="true">${i + 1}</span><span><b>${esc(step.title)}</b> ${esc(step.text)}</span></li>`)
    .join('');
  const options = t.quiz.options
    .map((o, i) => `<button type="button" class="quiz-option" data-option="${i}">${esc(o)}</button>`)
    .join('');
  const toyData = [
    ['toy-label', t.toy.label],
    ['toy-icon', t.toy.icon],
    ['toy-meter', t.toy.meter],
    ['cheer', t.toy.cheer],
    ['done', t.toy.done],
  ].filter(([, value]) => value).map(([key, value]) => ` data-${key}="${esc(value)}"`).join('');
```

and replace the `body` from `<article class="facts">` to the end of the `</details>` of `.inside` with:

```js
<article class="facts"${toyData}>
<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1>${esc(t.name)}</h1>
<p class="say">say it: <b>${esc(t.sayIt)}</b> <button type="button" class="say-btn" data-say="${esc(t.name)}" aria-label="Hear how to say ${esc(t.name)}" hidden>🔊</button></p>
<p class="lead">${esc(t.lead)}</p>
<aside class="dyk"><b>Did you know?</b> ${esc(t.didYouKnow)}</aside>
<ul class="cards">${cards}</ul>
<details class="inside">
<summary>🔍 Look inside</summary>
<p class="inside-intro">What’s inside? Follow the numbers!</p>
<ol class="steps">${steps}</ol>
<div class="quiz" data-answer="${t.quiz.answer}" data-hint="${esc(t.quiz.hint)}">
<p class="quiz-q"><span aria-hidden="true">🦉</span> Quick quiz: ${esc(t.quiz.question)}</p>
<div class="quiz-options">${options}</div>
<p class="quiz-note" aria-live="polite"></p>
<details class="quiz-answer"><summary>Show the answer</summary><p>${esc(t.quiz.options[t.quiz.answer])}</p></details>
</div>
</details>
<p class="sticker" data-sticker hidden><span class="sticker-icon" aria-hidden="true">${esc(t.emoji)}</span> <span class="sticker-text">Play with the ${esc(t.name)} to earn its sticker.</span></p>
```

(The `next`, `grown` and `sources` lines after it stay as they are.) The existing render test checks `<b>Magma</b>` and the quiz question; both are still present.

- [ ] **Step 5: CSS**

In `src/styles/base.css`, replace the block from `.inside {` through `.quiz details > summary { … }` (lines with `.inside`, `.inside > summary`, `.quiz`, `.quiz-q`, `.quiz-options`, `.quiz-options li`, `.quiz details > summary`) with:

```css
.inside { background: var(--cream); border: 2px solid var(--line); border-radius: var(--radius); padding: 4px 16px 12px; margin: 0 0 16px; }
.inside > summary { display: flex; align-items: center; min-height: 44px; font-weight: 800; cursor: pointer; }
.inside-intro { font-size: 18px; margin: 8px 0; }
.steps { list-style: none; padding: 0; margin: 0 0 14px; display: grid; gap: 8px; }
.steps li { display: flex; gap: 12px; align-items: center; background: var(--cream); border: 2px solid var(--line); border-radius: 16px; padding: 9px 12px; line-height: 1.4; }
.step-n { flex: none; width: 30px; height: 30px; border-radius: 50%; background: var(--ink); color: #fff; display: grid; place-items: center; font-weight: 900; }
.quiz { background: var(--sun-bg); border-radius: var(--radius); padding: 12px 14px; }
.quiz-q { font-weight: 800; margin: 0 0 8px; }
.quiz-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; margin: 0 0 8px; }
.quiz-option {
  min-height: 44px; padding: 8px 14px; border: 0; border-radius: 14px; font: inherit; font-weight: 800; color: var(--ink);
  background: var(--cream); box-shadow: var(--shadow-pill); cursor: pointer;
}
.quiz-option:focus-visible { outline: 3px solid var(--sun); outline-offset: 2px; }
.quiz-option.tried { color: var(--ink2); background: #f3eee4; }
.quiz-option.right { color: #fff; background: var(--leaf-strong); }
.quiz-option.right::before { content: "✓ "; }
.quiz.solved .quiz-option { cursor: default; }
.quiz-note { margin: 0; min-height: 1.4em; font-weight: 800; color: var(--leaf-ink); }
.quiz-answer > summary { display: flex; align-items: center; min-height: 44px; font-weight: 700; cursor: pointer; }
html:not(.js) .quiz-options, html:not(.js) .quiz-note { display: none; }
.js .quiz-answer { display: none; }
.sticker { display: flex; align-items: center; gap: 12px; margin: 0 0 16px; padding: 10px 14px; border-radius: var(--radius); background: #f3eee4; color: var(--ink2); font-weight: 700; }
.sticker-icon { font-size: 30px; filter: grayscale(1); opacity: 0.6; }
.sticker.earned { background: var(--leaf-bg); color: var(--ink); }
.sticker.earned .sticker-icon { filter: none; opacity: 1; }
.sticker.earned b { color: var(--leaf-ink); }
.sticker.new .sticker-icon { animation: sticker-pop 600ms ease-out; }
@keyframes sticker-pop { 0% { transform: scale(0.3) rotate(-20deg); } 60% { transform: scale(1.3) rotate(8deg); } 100% { transform: none; } }
/* With the 3D stage, Look inside is a mode of the page (set by src/app/thing-page.js), not a fold. */
.webgl body[data-level="thing"] .inside { border: 0; padding: 0; background: none; }
.webgl body[data-level="thing"] .inside > summary { display: none; }
.webgl body[data-level="thing"]:not([data-mode="inside"]) .inside { display: none; }
.webgl body[data-mode="inside"] :is(.lead, .dyk, .cards) { display: none; }
@media (prefers-reduced-motion: reduce) { .sticker.new .sticker-icon { animation: none; } }
```

- [ ] **Step 6: Run the tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 7: Commit**

```bash
git add src/pages/layout.js src/pages/views/thing.js src/styles/base.css tests/unit/render.test.js
git commit -m "Give the thing page a toy, numbered steps and quiz buttons"
```

---

### Task 3: Quiz and sticker in the facts

**Files:**
- Create: `src/ui/quiz.js`
- Create: `src/ui/sticker.js`
- Create: `src/app/thing-page.js`
- Modify: `src/main.js`
- Test: `tests/unit/quiz.test.js` (new), `tests/unit/thing-page.test.js` (new), `tests/e2e/thing.spec.js` (new)

- [ ] **Step 1: Write the failing unit tests**

Create `tests/unit/quiz.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { wireQuiz, quizFeather, QUIZ_RIGHT, QUIZ_RIGHT_AGAIN } from '../../src/ui/quiz.js';
import { showSticker } from '../../src/ui/sticker.js';

const QUIZ = `<article class="facts" data-done="You made it erupt."><h1>Volcano</h1>
<div class="quiz" data-answer="0" data-hint="It starts with the letter M.">
<div class="quiz-options"><button type="button" class="quiz-option" data-option="0">Magma</button><button type="button" class="quiz-option" data-option="1">Lava</button><button type="button" class="quiz-option" data-option="2">Sand</button></div>
<p class="quiz-note" aria-live="polite"></p></div>
<p class="sticker" data-sticker hidden><span class="sticker-icon">🌋</span> <span class="sticker-text">Play with the Volcano to earn its sticker.</span></p></article>`;

let root;
beforeEach(() => {
  document.body.innerHTML = `<main id="panel">${QUIZ}</main>`;
  root = document.getElementById('panel');
});
const option = (i) => root.querySelector(`[data-option="${i}"]`);
const note = () => root.querySelector('.quiz-note').textContent;

describe('wireQuiz', () => {
  it('names the quiz feather after the thing', () => {
    expect(quizFeather('volcano')).toBe('quiz:volcano');
  });

  it('gives a gentle hint for a wrong answer, then a feather for the right one', () => {
    const onRight = vi.fn(() => true);
    wireQuiz(root, { onRight });
    option(1).click();
    expect(note()).toBe('Not quite. It starts with the letter M.');
    expect(option(1).classList.contains('tried')).toBe(true);
    expect(onRight).not.toHaveBeenCalled();
    option(0).click();
    expect(onRight).toHaveBeenCalledTimes(1);
    expect(note()).toBe(QUIZ_RIGHT);
    expect(option(0).classList.contains('right')).toBe(true);
    expect(root.querySelector('.quiz').classList.contains('solved')).toBe(true);
    option(2).click();                                   // solved: further taps change nothing
    expect(note()).toBe(QUIZ_RIGHT);
    expect(onRight).toHaveBeenCalledTimes(1);
  });

  it('says so without a new feather when the feather was already earned', () => {
    wireQuiz(root, { onRight: () => false });
    option(0).click();
    expect(note()).toBe(QUIZ_RIGHT_AGAIN);
  });

  it('starts solved when the feather is already earned', () => {
    wireQuiz(root, { solved: true });
    expect(option(0).classList.contains('right')).toBe(true);
    expect(note()).toBe(QUIZ_RIGHT_AGAIN);
  });

  it('stops listening after destroy', () => {
    const onRight = vi.fn(() => true);
    wireQuiz(root, { onRight }).destroy();
    option(0).click();
    expect(onRight).not.toHaveBeenCalled();
  });

  it('does nothing on a page without a quiz', () => {
    document.body.innerHTML = '<main id="panel"></main>';
    expect(() => wireQuiz(document.getElementById('panel'), {}).destroy()).not.toThrow();
  });
});

describe('showSticker', () => {
  const sticker = () => root.querySelector('[data-sticker]');

  it('shows how to earn the sticker', () => {
    showSticker(root, { earned: false });
    expect(sticker().hidden).toBe(false);
    expect(sticker().classList.contains('earned')).toBe(false);
    expect(sticker().textContent).toContain('Play with the Volcano to earn its sticker.');
  });

  it('celebrates a new sticker, then remembers it as earned', () => {
    showSticker(root, { earned: true, fresh: true });
    expect(sticker().classList.contains('earned')).toBe(true);
    expect(sticker().classList.contains('new')).toBe(true);
    expect(sticker().textContent).toContain('New sticker! You made it erupt.');
    showSticker(root, { earned: true });
    expect(sticker().classList.contains('new')).toBe(false);
    expect(sticker().textContent).toContain('Sticker earned! You made it erupt.');
    showSticker(root, { earned: false });
    expect(sticker().textContent).toContain('Play with the Volcano to earn its sticker.');
  });
});
```

Create `tests/unit/thing-page.test.js` (Task 6 extends it):

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createThingPage } from '../../src/app/thing-page.js';
import { createProgress } from '../../src/state/progress.js';

const FACTS = `<article class="facts" data-toy-label="Erupt!" data-toy-icon="🌋" data-toy-meter="Pressure" data-cheer="Whoa! Hot lava! 🔥" data-done="You made it erupt.">
<h1>Volcano</h1><p class="lead">Lead</p>
<details class="inside"><summary>🔍 Look inside</summary><ol class="steps">
<li><span class="step-n">1</span><span><b>Magma</b> Hot.</span></li>
<li><span class="step-n">2</span><span><b>The pipe</b> Up.</span></li>
<li><span class="step-n">3</span><span><b>Lava!</b> Out.</span></li></ol>
<div class="quiz" data-answer="0" data-hint="M."><div class="quiz-options"><button type="button" class="quiz-option" data-option="0">Magma</button><button type="button" class="quiz-option" data-option="1">Lava</button></div><p class="quiz-note"></p></div>
</details>
<p class="sticker" data-sticker hidden><span class="sticker-icon">🌋</span> <span class="sticker-text">Play with the Volcano to earn its sticker.</span></p></article>`;

const VOLCANO = { level: 'thing', section: 'nature', slug: 'volcano' };
let progress, page;
beforeEach(() => {
  document.body.innerHTML = `<main id="panel">${FACTS}</main>`;
  progress = createProgress({ storage: null });
  page = createThingPage({ progress });
});
const panel = () => document.getElementById('panel');

describe('createThingPage (facts)', () => {
  it('wires the quiz to the quiz feather and shows the sticker line', () => {
    page.enter(VOLCANO, null);
    expect(panel().querySelector('[data-sticker]').hidden).toBe(false);
    panel().querySelector('[data-option="0"]').click();
    expect(progress.hasFeather('quiz:volcano')).toBe(true);
  });

  it('shows an earned sticker and a solved quiz on a return visit', () => {
    progress.addSticker('volcano');
    progress.addFeather('quiz:volcano');
    page.enter(VOLCANO, null);
    expect(panel().querySelector('[data-sticker]').classList.contains('earned')).toBe(true);
    expect(panel().querySelector('.quiz').classList.contains('solved')).toBe(true);
  });

  it('stops wiring the old page when it leaves', () => {
    page.enter(VOLCANO, null);
    page.leave();
    panel().querySelector('[data-option="0"]').click();
    expect(progress.hasFeather('quiz:volcano')).toBe(false);
  });
});
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/quiz.test.js tests/unit/thing-page.test.js`
Expected: FAIL (modules not found).

- [ ] **Step 3: `src/ui/quiz.js`**

```js
// The quick quiz in Look inside (spec §8): a right answer earns a golden feather; a wrong one gets a hint, never a fail.

export const quizFeather = (slug) => `quiz:${slug}`;
export const QUIZ_RIGHT = 'Yes! You earned a golden feather 🪶';
export const QUIZ_RIGHT_AGAIN = 'Yes, that’s right! 🪶';

/**
 * Wire the quiz inside `root` (a thing page's panel). The page ships the answer and hint as data.
 * @param solved the feather is already earned: show the quiz answered
 * @param onRight called once for the right answer; returns true when the feather is new
 */
export function wireQuiz(root, { solved = false, onRight = () => true } = {}) {
  const quiz = root.querySelector('.quiz[data-answer]');
  if (!quiz) return { destroy() {} };
  const answer = Number(quiz.dataset.answer);
  const note = quiz.querySelector('.quiz-note');
  const options = [...quiz.querySelectorAll('.quiz-option')];

  function markSolved(text) {
    quiz.classList.add('solved');
    for (const button of options) button.classList.toggle('right', Number(button.dataset.option) === answer);
    note.textContent = text;
  }
  if (solved) markSolved(QUIZ_RIGHT_AGAIN);

  function onClick(event) {
    const button = event.target.closest('.quiz-option');
    if (!button || quiz.classList.contains('solved')) return;
    if (Number(button.dataset.option) === answer) {
      markSolved(onRight() ? QUIZ_RIGHT : QUIZ_RIGHT_AGAIN);
    } else {
      button.classList.add('tried');
      note.textContent = `Not quite. ${quiz.dataset.hint}`;
    }
  }
  quiz.addEventListener('click', onClick);
  return { destroy: () => quiz.removeEventListener('click', onClick) };
}
```

- [ ] **Step 4: `src/ui/sticker.js`**

```js
// The sticker line on a thing page (spec §8): how to earn it, or that it is earned.
import { esc } from '../pages/html.js';

/** Show the sticker line in `root`. `fresh` celebrates a sticker earned just now. */
export function showSticker(root, { earned, fresh = false }) {
  const box = root.querySelector('[data-sticker]');
  if (!box) return;
  const text = box.querySelector('.sticker-text');
  box.dataset.todo ??= text.textContent;              // the page's own "how to earn it" line
  const done = root.querySelector('.facts')?.dataset.done ?? '';
  box.hidden = false;
  box.classList.toggle('earned', earned);
  box.classList.toggle('new', earned && fresh);
  text.innerHTML = earned ? `<b>${fresh ? 'New sticker!' : 'Sticker earned!'}</b> ${esc(done)}` : esc(box.dataset.todo);
}
```

- [ ] **Step 5: `src/app/thing-page.js`**

```js
// A thing page's moving parts (spec §8). The facts part (quiz, sticker) works without WebGL.
import { wireQuiz, quizFeather } from '../ui/quiz.js';
import { showSticker } from '../ui/sticker.js';

export function createThingPage({ doc = document, progress }) {
  let quiz = null;
  let slug = null;
  const panel = () => doc.getElementById('panel');

  return {
    /** A thing page arrived (its HTML is in place). `view` is its 3D scene, or null. */
    enter(route, view) {
      this.leave();
      slug = route.slug;
      quiz = wireQuiz(panel(), {
        solved: progress.hasFeather(quizFeather(slug)),
        onRight: () => progress.addFeather(quizFeather(slug)),
      });
      showSticker(panel(), { earned: progress.hasSticker(slug) });
    },
    /** The page is going away (or a new one arrives). */
    leave() {
      quiz?.destroy();
      quiz = null;
      slug = null;
    },
  };
}
```

(`view` is used from Task 6 on.)

- [ ] **Step 6: Wire it in `src/main.js`**

Add the import after the quest-card import:

```js
import { createThingPage } from './app/thing-page.js';
```

After `const questCard = createQuestCard(overlay);` add:

```js
  const thingPage = createThingPage({ progress });
```

In `arrive()`, replace the thing branch with:

```js
    if (route.level === 'thing') {
      thingPage.enter(route, director?.view ?? null);
      if (visit?.completed) bubble.say(QUEST_DONE);
      else bubble.hide();
      return;
    }
    thingPage.leave();
```

(`thingPage.leave()` goes right after the thing branch, before the section branch, so every other page leaves it.)

- [ ] **Step 7: Run the unit tests**

Run: `npm test`
Expected: all pass.

- [ ] **Step 8: Write the e2e test**

Create `tests/e2e/thing.spec.js`:

```js
import { test, expect } from '@playwright/test';

// A returning visitor, so no greeting covers anything.
const returning = () => {
  if (localStorage.getItem('curiola:progress')) return;
  localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
  }));
};
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem('curiola:progress') ?? '{}')[k] ?? [], key);

test('without WebGL the quiz still works and earns a feather', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/volcano/?nowebgl');
  await page.getByText('🔍 Look inside').click();
  await page.getByRole('button', { name: 'Lava' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Not quite. It starts with the letter M.');
  await page.getByRole('button', { name: 'Magma' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  await expect.poll(() => saved(page, 'feathers')).toContain('quiz:volcano');
  await expect(page.locator('.sticker')).toContainText('Play with the Volcano to earn its sticker.');
});
```

- [ ] **Step 9: Run the e2e tests**

Run: `npm run test:e2e`
Expected: all pass.

- [ ] **Step 10: Commit**

```bash
git add src/ui/quiz.js src/ui/sticker.js src/app/thing-page.js src/main.js tests/unit/quiz.test.js tests/unit/thing-page.test.js tests/e2e/thing.spec.js
git commit -m "Wire the quick quiz and the sticker line"
```

---

### Task 4: Zoom to the thing and back

**Files:**
- Create: `src/transitions/zoom-to-thing.js`
- Modify: `src/island/travel.js`
- Modify: `src/scenes/island.js`
- Modify: `src/app/director.js`
- Modify: `src/styles/base.css`
- Test: `tests/unit/zoom.test.js` (new), `tests/unit/director.test.js`, `tests/e2e/island.spec.js`

- [ ] **Step 1: Write the failing unit tests**

Create `tests/unit/zoom.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { zoomFrame, ZOOM_IN, ZOOM_SECONDS } from '../../src/transitions/zoom-to-thing.js';
import { createScene } from '../../src/scenes/island.js';
import { MAX_TRIP_SECONDS } from '../../src/island/travel.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const make = (opts = {}) => createScene({ width: 800, height: 600, reduceMotion: () => false, ...opts });
const run = (view, seconds) => { for (let t = 0; t < seconds; t += 0.05) view.update(0.05); };

describe('zoomFrame', () => {
  it('eases from the whole island to close on the thing', () => {
    const from = new THREE.Vector3(0, 0, 0);
    const to = new THREE.Vector3(2, 1, -2);
    expect(zoomFrame(0, { from, to })).toMatchObject({ zoom: 1 });
    expect(zoomFrame(0, { from, to }).look.equals(from)).toBe(true);
    const end = zoomFrame(1, { from, to });
    expect(end.zoom).toBe(ZOOM_IN);
    expect(end.look.equals(to)).toBe(true);
    expect(zoomFrame(0.5, { from, to }).zoom).toBeGreaterThan(1);
  });

  it('keeps travel plus zoom within the 3 s trip rule', () => {
    expect(MAX_TRIP_SECONDS + ZOOM_SECONDS).toBeLessThanOrEqual(3);
  });
});

describe('island zoom', () => {
  it('zooms in on a thing, so the thing ends up in the middle of the view', async () => {
    const view = make();
    const trip = view.zoomTo('volcano');
    run(view, ZOOM_SECONDS + 0.2);
    await trip.done;
    expect(view.camera.zoom).toBeCloseTo(ZOOM_IN);
    const volcano = view.scene.getObjectByName('Thing:volcano');
    const p = new THREE.Box3().setFromObject(volcano).getCenter(new THREE.Vector3()).project(view.camera);
    expect(Math.abs(p.x)).toBeLessThan(0.1);
    expect(Math.abs(p.y)).toBeLessThan(0.1);
  });

  it('zooms toward where the thing is after the island turned', async () => {
    const view = make();
    view.rotateBy(90);
    run(view, 1.5);
    const trip = view.zoomTo('ocean');
    run(view, ZOOM_SECONDS + 0.2);
    await trip.done;
    const ocean = view.scene.getObjectByName('Thing:ocean');
    const p = new THREE.Box3().setFromObject(ocean).getCenter(new THREE.Vector3()).project(view.camera);
    expect(Math.abs(p.x)).toBeLessThan(0.15);
  });

  it('can start zoomed on a thing and zoom back out to the whole island', async () => {
    const view = make({ at: 'volcano', start: { from: 'volcano' } });
    expect(view.camera.zoom).toBeCloseTo(ZOOM_IN);
    const trip = view.zoomOut('volcano');
    run(view, ZOOM_SECONDS + 0.2);
    await trip.done;
    expect(view.camera.zoom).toBe(1);
  });

  it('reset() puts the whole island back in view', () => {
    const view = make();
    view.zoomTo('volcano');
    run(view, 0.3);
    view.reset();
    expect(view.camera.zoom).toBe(1);
  });

  it('returns null for things the island does not have', () => {
    const view = make();
    expect(view.zoomTo('nowhere')).toBeNull();
    expect(view.zoomOut('nowhere')).toBeNull();
  });
});
```

In `tests/unit/director.test.js`:

1. In `tripKind` → `dives from Earth…`, add:

```js
    expect(tripKind(VOLCANO, NATURE, { reduce: false })).toBe('back');
    expect(tripKind(VOLCANO, NATURE, { reduce: true })).toBe('fade');
    expect(tripKind(VOLCANO, { level: 'section', section: 'animals' }, { reduce: false })).toBe('fade');
```

2. In `travels on the island before opening a thing`, give the island view a zoom too and check both ran and the arrival mark:

```js
    built[0].zoomTo = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
```

(add it next to the `travelTo` line), and after the existing expectations:

```js
    expect(built[0].zoomTo).toHaveBeenCalledWith('volcano');
    expect(root().dataset.arrive).toBe('travel');
```

3. Add a new test after it:

```js
  it('goes back from a thing by building the island zoomed in and zooming out', async () => {
    const swap = vi.fn();
    const d = make();
    await d.show(VOLCANO);
    loadScene.mockImplementation(async (level) => (opts) => {
      const view = makeView(level, opts);
      view.zoomOut = vi.fn(() => { const t = fakeTrip(); t.finish(); return t; });
      return view;
    });
    await d.travel(VOLCANO, NATURE, swap);
    const island = built.at(-1);
    expect(island.opts.start).toEqual({ from: 'volcano' });
    expect(island.zoomOut).toHaveBeenCalledWith('volcano');
    expect(swap).toHaveBeenCalledTimes(1);
    expect(root().dataset.lastTrip).toBe('back');
    expect(root().dataset.scene).toBe('section');
  });
```

Also add `delete document.documentElement.dataset.arrive;` to the `beforeEach`.

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/zoom.test.js tests/unit/director.test.js`
Expected: FAIL (module not found; `back` not a trip kind).

- [ ] **Step 3: `src/transitions/zoom-to-thing.js`**

```js
// Island → thing (spec §10): after the island travel, the camera zooms in on the thing.
import * as THREE from 'three';
import { easeInOut } from '../core/trip.js';

export const ZOOM_SECONDS = 0.6;
export const ZOOM_IN = 3.4;          // orthographic zoom at the end: the thing fills the view

/** The island camera at k (0 = the whole island, 1 = close on the thing): its zoom and the point it looks at. */
export function zoomFrame(k, { from, to }) {
  const e = easeInOut(k);
  return { zoom: THREE.MathUtils.lerp(1, ZOOM_IN, e), look: from.clone().lerp(to, e) };
}
```

- [ ] **Step 4: Travel cap**

In `src/island/travel.js`: `export const MAX_TRIP_SECONDS = 2.4;    // plus the 0.6 s zoom: within the 3 s trip rule`. While there, fix the JSDoc of `planTravel`: `(or null: Ola is at the boat)` instead of `(or null: she is at the boat)`.

- [ ] **Step 5: Island scene**

In `src/scenes/island.js`:

Add the import:

```js
import { zoomFrame, ZOOM_SECONDS } from '../transitions/zoom-to-thing.js';
```

Add `start = null,` to the `createScene` options (after `at = null,`).

Replace the camera setup lines

```js
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
  camera.position.set(20, 20, 20);
  camera.lookAt(LOOK);
```

with:

```js
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200);
  const CAMERA_OFFSET = new THREE.Vector3(20, 20, 20).sub(LOOK);   // the camera stays this far from what it looks at
  /** Point the camera: `look` in world space, `zoom` 1 for the whole island. */
  function aim({ zoom, look }) {
    camera.position.copy(look).add(CAMERA_OFFSET);
    camera.lookAt(look);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
  }
  aim({ zoom: 1, look: LOOK });
```

After `frame(width, height);` add:

```js
  /** The middle of a thing's resting pieces, where it is now (the island may have turned). */
  function focusPoint(slug) {
    world.rotation.y = angles.yaw;
    world.updateMatrixWorld(true);
    return restingBox(models.get(slug)).getCenter(new THREE.Vector3());
  }

  /** A zoom trip between the whole island (k = 0) and close on `slug` (k = 1). */
  function zoomTrip(slug, toward) {
    quietLanding = true;
    trip?.skip();
    quietLanding = false;
    const to = focusPoint(slug);
    if (controls) controls.enabled = false;
    const next = createTrip({
      duration: ZOOM_SECONDS,
      onUpdate: (t) => {
        aim(zoomFrame(toward === 'in' ? t : 1 - t, { from: LOOK, to }));
        if (t < 1) return;
        trip = null;
        if (toward === 'out' && controls) controls.enabled = true;
      },
    });
    trip = next;
    return next;
  }
```

`angles` is declared further down; move the `const angles = { yaw: 0, tilt: 0 };` line up so it sits right after `frame(width, height);`, before `focusPoint` (delete it from its old place). Then, after the label points block (after `thingItems` is built), add:

```js
  if (start?.from && models.has(start.from)) aim(zoomFrame(1, { from: LOOK, to: focusPoint(start.from) }));
```

In the returned object, after `travelTo(slug) { … },` add:

```js
    /** After travelling: zoom in on a thing (the page then swaps to it). */
    zoomTo(slug) {
      return models.has(slug) ? zoomTrip(slug, 'in') : null;
    },

    /** Back from a thing's page: from close on it out to the whole island. */
    zoomOut(slug) {
      return models.has(slug) ? zoomTrip(slug, 'out') : null;
    },

    /** The whole island in view again, with controls (a zoom was cut short). */
    reset() {
      trip?.skip();
      trip = null;
      aim({ zoom: 1, look: LOOK });
      if (controls) controls.enabled = true;
    },
```

Note: `aim` keeps the zoom separate from `frame()` (left/right/top/bottom), so `resize` mid-zoom keeps the zoom.

- [ ] **Step 6: Director**

In `src/app/director.js`:

```js
/** Which trip a page change gets. */
export function tripKind(from, to, { reduce, canDive = false, canTravel = false }) {
  if (reduce) return 'fade';
  if (from.level === 'earth' && to.level === 'section' && canDive) return 'dive';
  if (from.level === 'section' && to.level === 'earth') return 'rise';
  if (from.level === 'section' && to.level === 'thing' && canTravel) return 'travel';
  if (from.level === 'thing' && to.level === 'section' && to.section === from.section) return 'back';
  return 'fade';
}
```

Replace `travelOnIsland` with:

```js
  async function travelOnIsland(to, swap, stale) {
    await play(current.view.travelTo(to.slug), 'travel');
    if (stale()) return;
    await play(current.view.zoomTo?.(to.slug), 'travel');
    if (stale()) return;
    await fade(to, swap, stale);
  }

  /** Thing → its island: the island starts zoomed on the thing, then zooms out. */
  async function back(from, to, swap, stale) {
    await setCover(true);
    if (stale()) return;
    const result = await build(to, { start: { from: from.slug } });
    if (stale()) return discard(result);
    swap();
    mount(to, result);
    if (result.error) return;
    setCover(false);
    await play(result.view?.zoomOut?.(from.slug), 'back');
  }
```

In `travel()`, right after `const kind = tripKind(…);` add:

```js
      root.dataset.arrive = kind;   // CSS slides the new layout in after a travel
```

and add the branch: `else if (kind === 'back') await back(from, to, swap, stale);` after the `rise` branch.

In `build()`, pass the route to the loader: `const create = await loadScene(route.level, route);` (used by Task 5).

- [ ] **Step 7: CSS slide-in**

Append to `src/styles/base.css`:

```css
/* Island → thing: the stage slides into its column and the facts slide in (set by the director). */
@media (min-width: 900px) {
  html.webgl[data-arrive="travel"] body[data-level="thing"] .world { animation: stage-in 500ms ease-out both; }
  html.webgl[data-arrive="travel"] body[data-level="thing"] #panel { animation: facts-in 500ms ease-out both; }
}
@keyframes stage-in { from { transform: translateX(14%) scale(1.04); } }
@keyframes facts-in { from { opacity: 0; transform: translateX(48px); } }
@media (prefers-reduced-motion: reduce) {
  html.webgl[data-arrive] body[data-level="thing"] :is(.world, #panel) { animation: none; }
}
```

- [ ] **Step 8: e2e**

In `tests/e2e/island.spec.js`, at the end of `tapping a thing travels there, then opens its page; it is starred afterwards`, before `await page.goBack();`, add:

```js
  await expect(html(page)).toHaveAttribute('data-arrive', 'travel');
```

and after `await page.goBack();` add:

```js
  await expect(html(page)).toHaveAttribute('data-last-trip', 'back');
```

- [ ] **Step 9: Run the tests**

Run: `npm test && npm run test:e2e`
Expected: all pass. (If `tests/unit/travel.test.js` checks a time that only fit under 2.8 s, it must use `MAX_TRIP_SECONDS`, not a number; fix the test, not the cap.)

- [ ] **Step 10: Commit**

```bash
git add src/transitions/zoom-to-thing.js src/island/travel.js src/scenes/island.js src/app/director.js src/styles/base.css tests/unit/zoom.test.js tests/unit/director.test.js tests/e2e/island.spec.js
git commit -m "Zoom from the island into a thing and back out"
```

---

### Task 5: The thing stage

**Files:**
- Create: `src/things/index.js`
- Create: `src/things/plinth.js`
- Create: `src/scenes/thing.js`
- Modify: `src/scenes/index.js`
- Delete: `src/scenes/preview.js`
- Test: `tests/unit/thing-scene.test.js` (new), `tests/unit/scenes.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/thing-scene.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { createScene, THING_SCALE } from '../../src/scenes/thing.js';
import { buildPlinth } from '../../src/things/plinth.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const SIZE = { width: 800, height: 600 };
const make = (opts = {}) => createScene({ ...SIZE, slug: 'tree', reduceMotion: () => false, ...opts });
const run = (view, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) view.update(dt); };

/** A stand-in thing module: a toy that is done after two presses, and a cut-away with three steps. */
function fakeThing() {
  const calls = { press: 0, update: [] };
  const thing = {
    createThing: vi.fn(({ onDone }) => {
      const model = new THREE.Group();
      model.name = 'Thing:fake';
      model.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()));
      const group = new THREE.Group();
      group.name = 'FakeInside';
      return {
        model,
        inside: { group, steps: [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 2, 0)], olaSpot: new THREE.Vector3(-1.5, 0, -0.5) },
        get meter() { return calls.press / 2; },
        press() { calls.press += 1; if (calls.press === 2) onDone(); return true; },
        update(dt) { calls.update.push(dt); },
      };
    }),
  };
  return { thing, calls };
}

describe('buildPlinth', () => {
  it('is a small piece of island: sea, soil, sand, grass and a few trees', () => {
    const plinth = buildPlinth();
    expect(plinth.name).toBe('Plinth');
    const box = new THREE.Box3().setFromObject(plinth);
    expect(box.max.y).toBeGreaterThan(0.2);          // trees stand above the grass
    expect(box.max.x - box.min.x).toBeLessThan(7);
  });
});

describe('thing scene', () => {
  it('stands the island model on the plinth with Ola beside it', () => {
    const view = make();
    for (const name of ['ThingStage', 'Plinth', 'Thing:tree', 'Ola']) expect(view.scene.getObjectByName(name), name).toBeTruthy();
    expect(view.scene.getObjectByName('Thing:tree').scale.x).toBe(THING_SCALE);
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.altitude).toBe('land');
    expect(view.labelItems).toEqual([]);
  });

  it('has no toy and no cut-away without a thing module', () => {
    const view = make();
    expect(view.hasToy).toBe(false);
    expect(view.meter).toBeNull();
    expect(view.press()).toBe(false);
    view.setMode('inside');
    expect(view.mode).toBe('inside');
    expect(view.scene.getObjectByName('Thing:tree').visible).toBe(true);
    expect(view.scene.getObjectByName('Plinth').visible).toBe(true);
  });

  it('gives a screen point for Ola’s bubble', () => {
    const view = make();
    view.update(0);
    const ola = view.anchors(SIZE).find((p) => p.id === 'ola');
    expect(ola.visible).toBe(true);
    expect(ola.x).toBeGreaterThan(0);
    expect(ola.x).toBeLessThan(SIZE.width);
  });

  it('spins all the way round once, then stops', () => {
    const view = make();
    const stage = view.scene.getObjectByName('ThingStage');
    expect(view.spin()).toBe(true);
    run(view, 0.6);
    expect(stage.rotation.y).toBeGreaterThan(0.5);
    run(view, 1.2);
    expect(stage.rotation.y).toBeCloseTo(Math.PI * 2, 3);
  });

  it('does not spin with reduced motion', () => {
    const view = make({ reduceMotion: () => true });
    expect(view.spin()).toBe(false);
  });

  it('plays the module’s toy and passes on that it is done', () => {
    const { thing, calls } = fakeThing();
    const onToyDone = vi.fn();
    const view = make({ slug: 'volcano', thing, onToyDone });
    expect(view.hasToy).toBe(true);
    expect(view.scene.getObjectByName('Thing:fake')).toBeTruthy();
    expect(view.press()).toBe(true);
    expect(view.meter).toBe(0.5);
    view.press();
    expect(onToyDone).toHaveBeenCalledWith('volcano');
    view.update(0.05);
    expect(calls.update).toContain(0.05);
  });

  it('Look inside swaps the model and plinth for the cut-away, faces it to the camera and shows numbered points', () => {
    const { thing } = fakeThing();
    const view = make({ slug: 'volcano', thing });
    const steps = () => view.anchors(SIZE).filter((p) => p.id.startsWith('step:'));
    view.update(0);
    expect(steps().map((p) => p.id)).toEqual(['step:1', 'step:2', 'step:3']);
    expect(steps().every((p) => !p.visible)).toBe(true);
    view.setMode('inside');
    run(view, 1);
    expect(view.scene.getObjectByName('FakeInside').visible).toBe(true);
    expect(view.scene.getObjectByName('Thing:fake').visible).toBe(false);
    expect(view.scene.getObjectByName('Plinth').visible).toBe(false);
    expect(steps().every((p) => p.visible)).toBe(true);
    const yaw = view.scene.getObjectByName('ThingStage').rotation.y;
    expect(Math.cos(yaw - Math.PI / 4)).toBeCloseTo(1, 2);   // the cut face (+z) looks at the camera
    view.setMode('play');
    expect(view.scene.getObjectByName('Thing:fake').visible).toBe(true);
    expect(view.scene.getObjectByName('FakeInside').visible).toBe(false);
  });

  it('keeps Ola facing the camera however the stage turns', () => {
    const view = make();
    const ola = view.scene.getObjectByName('Ola');
    const forward = new THREE.Vector3();
    const toCamera = new THREE.Vector3();
    view.spin();
    for (let i = 0; i < 30; i++) {
      view.update(0.05);
      ola.updateWorldMatrix(true, false);
      forward.set(0, 0, 1).transformDirection(ola.matrixWorld).setY(0).normalize();
      toCamera.copy(view.camera.position).sub(ola.getWorldPosition(new THREE.Vector3())).setY(0).normalize();
      expect(forward.dot(toCamera)).toBeGreaterThan(0.9);
    }
  });

  it('frees its GPU resources', () => {
    const view = make();
    expect(() => view.dispose()).not.toThrow();
  });
});
```

In `tests/unit/scenes.test.js`, replace the `it.each(['thing'])('loads the preview scene for %s', …)` test with:

```js
  it('loads the thing scene for a thing, with its module when it has one', async () => {
    const create = await loadScene('thing', { level: 'thing', section: 'nature', slug: 'tree' });
    const view = create({ width: 800, height: 600, level: 'thing', slug: 'tree' });
    expect(view.scene.getObjectByName('ThingStage')).toBeTruthy();
    expect(view.scene.getObjectByName('Thing:tree')).toBeTruthy();
    view.resize(400, 400);
    expect(view.camera.aspect).toBe(1);
    expect(() => view.update(0.016)).not.toThrow();
    view.dispose();
  });
```

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/thing-scene.test.js tests/unit/scenes.test.js`
Expected: FAIL (modules not found).

- [ ] **Step 3: `src/things/index.js`**

```js
// Things with their own toy and cut-away (Parts 4a–4c), one lazy chunk each.
// Things not listed here get their island model and no toy.
const THING_MODULES = {};

/** The thing's module ({ createThing }), or null. */
export async function loadThing(slug) {
  const load = THING_MODULES[slug];
  return load ? load() : null;
}
```

- [ ] **Step 4: `src/things/plinth.js`**

```js
// The small piece of island a thing stands on (spec §8): the same sea, soil, sand and grass as the island.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { SAND_R, GRASS_R, SEA_Y, islandShape } from '../island/shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';

const SIZE = 6.2;                  // the square sea tile
const SHRINK = 2.75 / SAND_R;      // the island outline, shrunk to a plinth (sand radius about 2.75)
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function slab(w, h, r, color, y, extra) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, w, 4, r), mat(color, extra));
  mesh.position.y = y;
  return mesh;
}

/** Same extruded layers as the island (see diorama.js), shrunk around the middle. */
function layer(base, depth, top, side, y) {
  const geo = new THREE.ExtrudeGeometry(islandShape(base), {
    depth, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.14, bevelSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.scale(SHRINK, 1, SHRINK);
  const mesh = new THREE.Mesh(geo, [top, side]);
  mesh.position.y = y;
  return mesh;
}

function tree(x, z, scale) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 6), mat('#8a6047', { flatShading: true }));
  trunk.position.y = 0.1;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 7), mat('#5fae7a', { flatShading: true }));
  crown.position.y = 0.42;
  g.add(trunk, crown);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function bush(x, z) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), mat('#7cc283', { flatShading: true }));
  mesh.position.set(x, 0.1, z);
  mesh.scale.y = 0.8;
  return mesh;
}

// Trees and bushes near the grass edge, clear of the thing (radius < 1.8) and of Ola's spot (front right).
const TREES = [[150, 1.0], [200, 1.2], [245, 0.9], [300, 1.1]];
const BUSHES = [105, 335];
const around = (deg, r) => [Math.cos(THREE.MathUtils.degToRad(deg)) * r, -Math.sin(THREE.MathUtils.degToRad(deg)) * r];

/** The plinth, ground at y = 0. Slabs and decor are merged by material; the two-material layers stay whole. */
export function buildPlinth() {
  const g = new THREE.Group();
  g.add(
    slab(SIZE + 0.02, 0.55, 0.3, '#b89574', -0.95),
    slab(SIZE + 0.04, 0.42, 0.2, '#7ccbe2', SEA_Y - 0.21, { roughness: 0.25, transparent: true, opacity: 0.94 }),
  );
  for (const [deg, scale] of TREES) g.add(tree(...around(deg, 2.15), scale));
  for (const deg of BUSHES) g.add(bush(...around(deg, 2.2)));
  const plinth = mergeByMaterial(soften(g), { shadows: true });
  // mergeByMaterial keys on one material per mesh, so the [top, side] layers are added as they are
  const sand = mat('#f1dcae');
  plinth.add(soften(layer(SAND_R, 0.2, sand, sand, -0.62)));
  plinth.add(soften(layer(GRASS_R, 0.3, mat('#9fd486'), mat('#88b86f'), -0.44)));
  plinth.name = 'Plinth';
  plinth.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return plinth;
}
```

Ground check: the grass top is at y = −0.44 + 0.3 + 0.14 = 0. `soften()` walks material arrays too, and skips glowing (emissive) materials.

- [ ] **Step 5: `src/scenes/thing.js`**

```js
// A thing's page (spec §8): the thing on a small piece of island, Ola beside it, a toy and a cut-away.
import * as THREE from 'three';
import { thingModel } from '../island/models.js';
import { createIdle } from '../island/idle.js';
import { buildPlinth } from '../things/plinth.js';
import { createOla } from '../actors/ola.js';
import { createOlaMotion } from '../actors/ola-motion.js';
import { createTurntable } from '../earth/controls.js';
import { shortestAngle } from '../earth/geo.js';
import { easeInOut, easeOut } from '../core/trip.js';
import { seeded } from '../core/random.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';
import { projectAnchors } from '../ui/project.js';

export const THING_SCALE = 1.1;               // island models are small; the stage shows them a little bigger
const FACE_CAMERA = Math.PI / 4;              // the camera looks from (+x, +z): this yaw turns +z toward it
const LOOK = new THREE.Vector3(0, 0.95, 0);
const CAMERA_DIR = new THREE.Vector3(1, 0.85, 1).normalize();
const DISTANCE = 11;
const SPIN_SECONDS = 1.2;
const POP_SECONDS = 0.3;
const OLA_SPOT = new THREE.Vector3(1.5, 0, 1.5);   // front right on the grass, in stage space
const OLA_HEAD = new THREE.Vector3(0, 1.0, 0);

let motionQuery;
const prefersReducedMotion = () =>
  (motionQuery ??= globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'))?.matches ?? false;

/**
 * @param slug the thing
 * @param thing its module ({ createThing }) from src/things/, or null
 * @param onToyDone called with the slug each time the toy is finished
 */
export function createScene({
  width,
  height,
  slug,
  thing = null,
  reduceMotion = prefersReducedMotion,
  onToyDone = () => {},
}) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#cfe0cf', 1.3));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.2);
  sun.position.set(5, 9, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 0.5, far: 30 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const stage = new THREE.Group();
  stage.name = 'ThingStage';
  scene.add(stage);
  const plinth = buildPlinth();
  stage.add(plinth);

  const made = thing?.createThing?.({ rand: seeded(17), reduceMotion, onDone: () => onToyDone(slug) }) ?? null;
  const model = made?.model ?? thingModel(slug);
  model.scale.setScalar(THING_SCALE);
  stage.add(model);
  const inside = made?.inside ?? null;
  if (inside) {
    inside.group.scale.setScalar(THING_SCALE);
    inside.group.visible = false;
    stage.add(inside.group);
  }
  const idle = createIdle([model], { rand: seeded(13) });

  const ola = createOla({ pose: 'wave' });
  ola.scale.setScalar(0.85);
  soften(ola);
  ola.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  stage.add(ola);
  const olaMotion = createOlaMotion(ola, { rand: seeded(21) });
  const insideSpot = inside?.olaSpot ? inside.olaSpot.clone().multiplyScalar(THING_SCALE) : OLA_SPOT;

  const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);
  function frame(w, h) {
    camera.aspect = w / h;
    // narrow screens: step back so the whole plinth stays in view
    camera.position.copy(CAMERA_DIR).multiplyScalar(DISTANCE * Math.max(1, 1.1 / camera.aspect)).add(LOOK);
    camera.lookAt(LOOK);
    camera.updateProjectionMatrix();
  }
  frame(width, height);

  const angles = { yaw: 0, tilt: 0 };
  let controls = null;
  let mode = 'play';
  let spin = null;            // { from, t } while a Spin is running
  let turnTarget = null;      // yaw to ease to (Look inside faces the cut to the camera)
  let lastYaw = 0;            // yaw after the last frame, to notice a drag
  let pop = 1;                // 0 → 1: the cut-away (or model) pops in after a mode change
  let time = 0;
  let wasStill = false;

  function placeOla() {
    ola.position.copy(mode === 'inside' && inside ? insideSpot : OLA_SPOT);
  }
  placeOla();

  function setMode(next) {
    mode = next === 'inside' ? 'inside' : 'play';
    if (inside) {
      const cut = mode === 'inside';
      inside.group.visible = cut;
      model.visible = !cut;
      plinth.visible = !cut;
      pop = reduceMotion() ? 1 : 0;
    }
    placeOla();
    spin = null;
    turnTarget = mode === 'inside' && inside ? shortestAngle(angles.yaw, FACE_CAMERA) : null;   // the nearest yaw that faces the cut to us
    if (turnTarget !== null && reduceMotion()) {
      angles.yaw = turnTarget;
      turnTarget = null;
    }
  }

  function anchors(size) {
    stage.rotation.y = angles.yaw;
    stage.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    const points = [{ id: 'ola', position: ola.position.clone().add(OLA_HEAD).applyMatrix4(stage.matrixWorld), visible: true }];
    if (inside) {
      inside.steps.forEach((p, i) => points.push({
        id: `step:${i + 1}`,
        position: p.clone().applyMatrix4(inside.group.matrixWorld),
        visible: mode === 'inside' && pop >= 1,
      }));
    }
    return projectAnchors(points, camera, size);
  }

  return {
    scene,
    camera,
    labelItems: [],            // the page adds the step labels (their words are in the HTML)
    anchors,
    get altitude() { return 'land'; },
    get mode() { return mode; },
    get hasToy() { return typeof made?.press === 'function'; },
    get hasInside() { return Boolean(inside); },
    /** The toy's meter 0..1, or null when it has none. */
    get meter() { return made && 'meter' in made ? made.meter : null; },
    setMode,

    /** Turn the thing all the way round once. False with reduced motion. */
    spin() {
      if (reduceMotion()) return false;
      turnTarget = null;
      spin = { from: angles.yaw, t: 0 };
      return true;
    },

    /** Press the toy's button. False when the thing has no toy. */
    press() {
      return made?.press ? made.press() !== false : false;
    },

    attach(element) {
      controls = createTurntable(element, angles, { tiltLimit: 0, idleSpin: 0, reduceMotion });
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
      if (angles.yaw !== lastYaw) {                 // the visitor dragged: let go of Spin and the turn
        spin = null;
        turnTarget = null;
      }
      controls?.update(dt);
      if (spin) {
        spin.t = Math.min(1, spin.t + dt / SPIN_SECONDS);
        angles.yaw = spin.from + Math.PI * 2 * easeInOut(spin.t);
        if (spin.t >= 1) spin = null;
      } else if (turnTarget !== null) {
        angles.yaw += (turnTarget - angles.yaw) * (1 - Math.exp(-8 * dt));
        if (Math.abs(turnTarget - angles.yaw) < 1e-3) {
          angles.yaw = turnTarget;
          turnTarget = null;
        }
      }
      lastYaw = angles.yaw;
      stage.rotation.y = angles.yaw;
      ola.rotation.y = FACE_CAMERA - angles.yaw;     // Ola turns with the stage but keeps facing us

      pop = Math.min(1, pop + dt / POP_SECONDS);
      const shown = mode === 'inside' && inside ? inside.group : model;
      shown.scale.setScalar(THING_SCALE * (0.85 + 0.15 * easeOut(pop)));

      made?.update?.(dt, time);                      // the toy calms itself down with reduced motion
      const still = reduceMotion();
      if (still && !wasStill) {
        idle.reset();
        olaMotion.rest();
      }
      wasStill = still;
      if (still) return;
      idle.update(time);
      olaMotion.update(dt);
    },

    dispose() {
      controls?.detach();
      disposeObject(scene);
    },
  };
}
```

Notes for the implementer:
- `shortestAngle(from, to)` in `src/earth/geo.js` returns `to` moved by whole turns to within π of `from` (an absolute angle), so a Look inside after several spins turns the short way.
- The idle smoke and Ola motion only run without reduced motion, like the island.

- [ ] **Step 6: `src/scenes/index.js`**

```js
// One lazy chunk per level; a thing page also loads its thing's own module, when it has one.
import { loadThing } from '../things/index.js';

const LOADERS = {
  earth: () => import('./earth.js').then((m) => m.createScene),
  section: () => import('./island.js').then((m) => m.createScene),
  thing: async (route) => {
    const [{ createScene }, thing] = await Promise.all([import('./thing.js'), loadThing(route.slug)]);
    return (options) => createScene({ ...options, thing });
  },
};

/** Resolve the scene factory for a level (and route), or null when the level has no 3D. */
export async function loadScene(level, route = {}) {
  const load = LOADERS[level];
  return load ? load(route) : null;
}
```

Then delete `src/scenes/preview.js` (`git rm src/scenes/preview.js`) and search for other uses: `grep -rn "preview" src tests` must show none left (except unrelated words).

- [ ] **Step 7: Run the tests**

Run: `npm test && npm run test:e2e`
Expected: all pass. The e2e `WebGL draws the 3D stage` and thing-page tests now draw the new scene.

- [ ] **Step 8: Commit**

```bash
git add -A src/things src/scenes tests/unit/thing-scene.test.js tests/unit/scenes.test.js
git commit -m "Stand each thing on a piece of island with Ola"
```

---

### Task 6: Stage buttons, meter and the page controller

**Files:**
- Create: `src/ui/thing-controls.js`
- Modify: `src/ui/labels.js`
- Modify: `src/app/thing-page.js`
- Modify: `src/app/greeting.js`
- Modify: `src/main.js`
- Modify: `src/styles/base.css`
- Test: `tests/unit/thing-controls.test.js` (new), `tests/unit/labels.test.js`, `tests/unit/thing-page.test.js`

- [ ] **Step 1: Write the failing tests**

Create `tests/unit/thing-controls.test.js`:

```js
// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createThingControls } from '../../src/ui/thing-controls.js';

let container, handlers, controls;
beforeEach(() => {
  container = document.createElement('div');
  handlers = { onSpin: vi.fn(), onToy: vi.fn(), onInside: vi.fn() };
  controls = createThingControls(container, handlers);
});
const button = (name) => [...container.querySelectorAll('button')].find((b) => b.textContent.includes(name));

describe('createThingControls', () => {
  it('starts hidden', () => {
    expect(controls.element.hidden).toBe(true);
  });

  it('shows Spin, the toy and Look inside, and calls back', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' }, meter: 'Pressure' });
    expect(controls.element.hidden).toBe(false);
    button('Spin').click();
    button('Erupt!').click();
    button('Look inside').click();
    expect(handlers.onSpin).toHaveBeenCalled();
    expect(handlers.onToy).toHaveBeenCalled();
    expect(handlers.onInside).toHaveBeenCalled();
    expect(container.querySelector('.meter').hidden).toBe(false);
    expect(container.querySelector('.meter-label').textContent).toBe('Pressure');
    expect(container.querySelector('.spin-hint').hidden).toBe(false);
  });

  it('hides the toy and meter for a thing without a toy', () => {
    controls.show({ toy: null, meter: null });
    expect(button('Spin').hidden).toBe(false);
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);
    expect(container.querySelector('.meter').hidden).toBe(true);
  });

  it('fills the meter and marks Look inside as pressed in inside mode', () => {
    controls.show({ toy: { label: 'Erupt!', icon: '🌋' }, meter: 'Pressure' });
    controls.setMeter(0.42);
    const bar = container.querySelector('.meter');
    expect(bar.getAttribute('aria-valuenow')).toBe('42');
    expect(bar.querySelector('i').style.height).toBe('42%');
    controls.setMode('inside');
    expect(button('Look inside').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(true);   // the toy waits while looking inside
    controls.setMode('play');
    expect(button('Look inside').getAttribute('aria-pressed')).toBe('false');
    expect(container.querySelector('[data-act="toy"]').hidden).toBe(false);
    controls.hide();
    expect(controls.element.hidden).toBe(true);
    expect(container.querySelector('.meter').hidden).toBe(true);
    expect(container.querySelector('.spin-hint').hidden).toBe(true);
  });
});
```

In `tests/unit/labels.test.js`, add inside `describe('createLabels')`:

```js
  it('shows numbered step labels that screen readers skip (the facts have the same steps)', () => {
    labels.set([{ id: 'step:1', kind: 'step', n: 1, text: 'Magma' }]);
    const el = tag('step:1');
    expect(el.tagName).toBe('SPAN');
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('i').textContent).toBe('1');
    expect(el.textContent).toBe('1Magma');
  });
```

(`tag(id)` is the file's existing helper that finds a label by `data-id`; if it is named differently, use that.)

Append to `tests/unit/thing-page.test.js`:

```js
import { createThingControls } from '../../src/ui/thing-controls.js';
import { createLabels } from '../../src/ui/labels.js';

function fakeView({ toy = true } = {}) {
  return {
    mode: 'play',
    hasToy: toy,
    meter: toy ? 0.3 : null,
    setMode: vi.fn(function setMode(next) { this.mode = next; }),
    spin: vi.fn(() => true),
    press: vi.fn(() => true),
  };
}

describe('createThingPage (stage)', () => {
  let overlay, controls, labels, bubble, stagePage;
  beforeEach(() => {
    overlay = document.createElement('div');
    document.body.append(overlay);
    labels = createLabels(overlay);
    bubble = { say: vi.fn(), hide: vi.fn() };
    controls = createThingControls(overlay, {
      onSpin: () => stagePage.spin(),
      onToy: () => stagePage.press(),
      onInside: () => stagePage.toggleInside(),
    });
    stagePage = createThingPage({ progress, controls, labels, bubble });
  });
  const button = (name) => [...overlay.querySelectorAll('button')].find((b) => b.textContent.includes(name));

  it('shows the toy from the page and step labels from the steps', () => {
    stagePage.enter(VOLCANO, fakeView());
    expect(controls.element.hidden).toBe(false);
    expect(button('Erupt!')).toBeTruthy();
    expect(overlay.querySelector('.meter-label').textContent).toBe('Pressure');
    expect([...overlay.querySelectorAll('.tag.step')].map((t) => t.textContent)).toEqual(['1Magma', '2The pipe', '3Lava!']);
  });

  it('switches the page and the scene between play and Look inside', () => {
    const view = fakeView();
    stagePage.enter(VOLCANO, view);
    button('Look inside').click();
    expect(document.body.dataset.mode).toBe('inside');
    expect(view.setMode).toHaveBeenLastCalledWith('inside');
    expect(panel().querySelector('.inside').open).toBe(true);
    expect(bubble.say).toHaveBeenCalledWith('Let’s peek inside! 👀', { seconds: 3 });
    button('Look inside').click();
    expect(document.body.dataset.mode).toBe('play');
    expect(view.setMode).toHaveBeenLastCalledWith('play');
  });

  it('spins and plays the toy, and keeps the meter in step', () => {
    const view = fakeView();
    stagePage.enter(VOLCANO, view);
    button('Spin').click();
    button('Erupt!').click();
    expect(view.spin).toHaveBeenCalled();
    expect(view.press).toHaveBeenCalled();
    stagePage.frame();
    expect(overlay.querySelector('.meter').getAttribute('aria-valuenow')).toBe('30');
  });

  it('earns the sticker once when the toy is done, and Ola cheers each time', () => {
    stagePage.enter(VOLCANO, fakeView());
    stagePage.toyDone('volcano');
    expect(progress.hasSticker('volcano')).toBe(true);
    expect(panel().querySelector('[data-sticker]').textContent).toContain('New sticker! You made it erupt.');
    expect(bubble.say).toHaveBeenLastCalledWith('Whoa! Hot lava! 🔥', { seconds: 3 });
    stagePage.toyDone('volcano');
    expect(panel().querySelector('[data-sticker]').textContent).toContain('Sticker earned!');
    expect(bubble.say).toHaveBeenCalledTimes(2);
    stagePage.toyDone('mountain');                   // a late call from an old page changes nothing
    expect(progress.hasSticker('mountain')).toBe(false);
  });

  it('hides the stage buttons and forgets the mode when the page leaves', () => {
    stagePage.enter(VOLCANO, fakeView());
    button('Look inside').click();
    stagePage.leave();
    expect(controls.element.hidden).toBe(true);
    expect(document.body.dataset.mode).toBeUndefined();
  });

  it('without a 3D view, leaves the stage buttons hidden', () => {
    stagePage.enter(VOLCANO, null);
    expect(controls.element.hidden).toBe(true);
  });
});
```

The `createThingPage (facts)` tests from Task 3 create the page with only `{ progress }`; keep that working (controls, labels and bubble are optional).

- [ ] **Step 2: Run them to see them fail**

Run: `npx vitest run tests/unit/thing-controls.test.js tests/unit/labels.test.js tests/unit/thing-page.test.js`
Expected: FAIL.

- [ ] **Step 3: `src/ui/thing-controls.js`**

```js
/**
 * Under the thing (spec §8): ↻ Spin · the toy · 🔍 Look inside, plus the toy's meter and a drag hint.
 * Hidden until a thing scene is on stage.
 */
export function createThingControls(container, { onSpin = () => {}, onToy = () => {}, onInside = () => {} } = {}) {
  const box = document.createElement('div');
  box.className = 'thing-controls';
  box.hidden = true;
  box.innerHTML = `<button type="button" class="ctl" data-act="spin">↻ Spin</button>
<button type="button" class="ctl toy" data-act="toy" hidden><span class="toy-icon" aria-hidden="true"></span> <span class="toy-label"></span></button>
<button type="button" class="ctl" data-act="inside" aria-pressed="false">🔍 Look inside</button>`;
  const meter = document.createElement('div');
  meter.className = 'meter';
  meter.hidden = true;
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', '100');
  meter.innerHTML = '<span class="meter-label"></span><span class="meter-track"><i></i></span>';
  const hint = document.createElement('p');
  hint.className = 'spin-hint';
  hint.hidden = true;
  hint.textContent = '👆 Drag to spin';
  container.append(box, meter, hint);

  const toy = box.querySelector('[data-act="toy"]');
  const inside = box.querySelector('[data-act="inside"]');
  const fill = meter.querySelector('i');
  const actions = { spin: onSpin, toy: onToy, inside: onInside };
  let hasToy = false;
  let hasMeter = false;
  box.addEventListener('click', (event) => {
    const button = event.target.closest('[data-act]');
    if (button) actions[button.dataset.act]();
  });

  return {
    element: box,
    /** toy: { label, icon } or null; meter: its name or null. */
    show({ toy: toyText = null, meter: meterName = null } = {}) {
      hasToy = Boolean(toyText);
      hasMeter = Boolean(meterName);
      if (toyText) {
        toy.querySelector('.toy-icon').textContent = toyText.icon;
        toy.querySelector('.toy-label').textContent = toyText.label;
      }
      meter.querySelector('.meter-label').textContent = meterName ?? '';
      meter.setAttribute('aria-label', meterName ?? '');
      box.hidden = false;
      hint.hidden = false;
      this.setMode('play');
      this.setMeter(0);
    },
    hide() {
      box.hidden = true;
      meter.hidden = true;
      hint.hidden = true;
    },
    /** In Look inside the toy (and its meter) waits. */
    setMode(mode) {
      const looking = mode === 'inside';
      inside.setAttribute('aria-pressed', String(looking));
      toy.hidden = !hasToy || looking;
      meter.hidden = !hasMeter || looking;
    },
    setMeter(value) {
      const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
      meter.setAttribute('aria-valuenow', String(percent));
      fill.style.height = `${percent}%`;
    },
  };
}
```

- [ ] **Step 4: Step labels in `src/ui/labels.js`**

In `makeTag`, add a branch before the final `else`:

```js
  } else if (item.kind === 'step') {
    el = document.createElement('span');
    el.setAttribute('aria-hidden', 'true');   // the same steps are in the facts
```

After the `el.textContent = item.text;` line add:

```js
  if (item.kind === 'step') {
    const number = document.createElement('i');
    number.textContent = String(item.n);
    el.prepend(number);
  }
```

and change the focus-listener condition to `if (item.kind !== 'fog' && item.kind !== 'step') {`. Update the JSDoc of `createLabels` to list `step` among the kinds.

- [ ] **Step 5: Greeting**

In `src/app/greeting.js` add:

```js
/** What Ola says when Look inside opens. */
export const PEEK_INSIDE = 'Let’s peek inside! 👀';
```

and fix the comment above `travelText`: `/** What Ola says while travelling to a thing. */`.

- [ ] **Step 6: `src/app/thing-page.js` (full file)**

```js
// A thing page's moving parts (spec §8). The facts part (quiz, sticker) works without WebGL;
// the stage part (buttons, Look inside, the toy) needs the thing scene.
import { wireQuiz, quizFeather } from '../ui/quiz.js';
import { showSticker } from '../ui/sticker.js';
import { PEEK_INSIDE } from './greeting.js';

/** Step labels for the scene, from the page's numbered steps. */
function stepItems(panel) {
  return [...panel.querySelectorAll('.steps li')].map((li, i) => ({
    id: `step:${i + 1}`, kind: 'step', n: i + 1, text: li.querySelector('b')?.textContent ?? '',
  }));
}

export function createThingPage({ doc = document, progress, controls = null, labels = null, bubble = null }) {
  let quiz = null;
  let slug = null;
  let view = null;
  let mode = 'play';
  const panel = () => doc.getElementById('panel');
  const facts = () => panel()?.querySelector('.facts');

  function setMode(next) {
    mode = next;
    doc.body.dataset.mode = next;
    const fold = panel()?.querySelector('.inside');
    if (fold) fold.open = next === 'inside';
    view?.setMode?.(next);
    controls?.setMode(next);
    if (next === 'inside') bubble?.say(PEEK_INSIDE, { seconds: 3 });
  }

  return {
    /** A thing page arrived (its HTML is in place). `view` is its 3D scene, or null. */
    enter(route, nextView) {
      this.leave();
      slug = route.slug;
      quiz = wireQuiz(panel(), {
        solved: progress.hasFeather(quizFeather(slug)),
        onRight: () => progress.addFeather(quizFeather(slug)),
      });
      showSticker(panel(), { earned: progress.hasSticker(slug) });
      view = nextView?.setMode ? nextView : null;
      if (!view) return;
      const data = facts()?.dataset ?? {};
      controls?.show({
        toy: view.hasToy ? { label: data.toyLabel, icon: data.toyIcon } : null,
        meter: view.meter !== null ? data.toyMeter ?? null : null,
      });
      labels?.set(stepItems(panel()));
      mode = 'play';
      doc.body.dataset.mode = 'play';
      view.setMode('play');
    },
    /** The page is going away (or a new one arrives). */
    leave() {
      quiz?.destroy();
      quiz = null;
      slug = null;
      view = null;
      controls?.hide();
      delete doc.body.dataset.mode;
    },
    toggleInside() {
      if (view) setMode(mode === 'inside' ? 'play' : 'inside');
    },
    spin() {
      view?.spin();
    },
    press() {
      view?.press();
    },
    /** Every frame: keep the meter in step with the toy. */
    frame() {
      if (view && view.meter !== null) controls?.setMeter(view.meter);
    },
    /** The scene says the toy is done: the sticker (once) and a cheer (each time). */
    toyDone(doneSlug) {
      if (!slug || doneSlug !== slug) return;
      const fresh = progress.addSticker(slug);
      showSticker(panel(), { earned: true, fresh });
      const cheer = facts()?.dataset.cheer;
      if (cheer) bubble?.say(cheer, { seconds: 3 });
    },
  };
}
```

- [ ] **Step 7: Wire it in `src/main.js`**

Add the import:

```js
import { createThingControls } from './ui/thing-controls.js';
```

Replace `const thingPage = createThingPage({ progress });` with:

```js
  let thingPage = null;
  const thingControls = createThingControls(overlay, {
    onSpin: () => thingPage.spin(),
    onToy: () => thingPage.press(),
    onInside: () => thingPage.toggleInside(),
  });
  thingPage = createThingPage({ progress, controls: thingControls, labels, bubble });
```

In `sceneOptions`, add `onToyDone: (slug) => thingPage.toyDone(slug),`.

In `stage.onFrame`, add as the first line inside the listener (before the `anchors` check):

```js
      thingPage.frame();
```

In `fallBack`, add `thingControls.hide();`.

- [ ] **Step 8: CSS**

Append to `src/styles/base.css`:

```css
/* thing stage: buttons under the thing, the toy's meter and the drag hint */
.thing-controls { position: absolute; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 2; display: flex; gap: 10px; align-items: center; }
.thing-controls[hidden] { display: none; }
.ctl {
  min-height: 48px; padding: 10px 18px; border: 0; border-radius: 999px; font: inherit; font-size: 16px; font-weight: 800; white-space: nowrap;
  color: var(--ink); background: var(--cream); box-shadow: 0 4px 0 rgba(43, 58, 85, 0.18); cursor: pointer;
}
.ctl:active { transform: translateY(2px); box-shadow: 0 2px 0 rgba(43, 58, 85, 0.18); }
.ctl:focus-visible { outline: 3px solid var(--sun); outline-offset: 3px; }
.ctl.toy { font-size: 20px; padding: 12px 26px; color: #fff; background: var(--coral-strong); box-shadow: 0 5px 0 #7d3a21; }
.ctl[aria-pressed="true"] { color: #fff; background: var(--ink); }
.meter { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); z-index: 2; display: grid; justify-items: center; gap: 6px; }
.meter[hidden] { display: none; }
.meter-label { font-size: 12px; font-weight: 900; letter-spacing: 0.5px; text-transform: uppercase; color: var(--ink2); }
.meter-track { position: relative; width: 26px; height: 180px; border-radius: 999px; background: var(--cream); box-shadow: inset 0 0 0 3px var(--line); overflow: hidden; }
.meter-track i { position: absolute; left: 3px; right: 3px; bottom: 3px; height: 0; max-height: calc(100% - 6px); border-radius: 999px; background: linear-gradient(var(--coral), var(--lava-2)); }
.spin-hint { position: absolute; left: 16px; top: 16px; z-index: 2; margin: 0; padding: 6px 12px; border-radius: 999px; background: rgba(255, 253, 248, 0.92); font-size: 14px; font-weight: 800; color: var(--ink2); pointer-events: none; }
.spin-hint[hidden] { display: none; }
.tag.step { --tag-bg: var(--cream); pointer-events: none; cursor: default; font-size: 15px; }
.tag.step i { display: grid; place-items: center; width: 26px; height: 26px; border-radius: 50%; background: var(--ink); color: #fff; font-style: normal; font-weight: 900; }
body[data-level="thing"] #stage canvas { touch-action: none; cursor: grab; }
@media (max-width: 899px) {
  .thing-controls { bottom: 10px; gap: 6px; }
  .ctl { font-size: 14px; padding: 8px 12px; min-height: 44px; }
  .ctl.toy { font-size: 16px; padding: 10px 16px; }
  .meter-track { height: 120px; }
  .spin-hint { display: none; }
}
```

Note: the meter sits on the left, the bubble near Ola on the right, the altitude bar on the far right. Check there is no overlap at 1280 × 800 and 390 × 844 in Task 8's screenshots.

- [ ] **Step 9: Run the tests**

Run: `npm test && npm run test:e2e`
Expected: all pass.

- [ ] **Step 10: Commit**

```bash
git add src/ui/thing-controls.js src/ui/labels.js src/app/thing-page.js src/app/greeting.js src/main.js src/styles/base.css tests/unit/thing-controls.test.js tests/unit/labels.test.js tests/unit/thing-page.test.js
git commit -m "Add the stage buttons, the meter and Look inside mode"
```

---

### Task 7: The Volcano toy and cut-away

**Files:**
- Create: `src/things/volcano.js`
- Modify: `src/things/index.js`
- Test: `tests/unit/volcano.test.js` (new)

- [ ] **Step 1: Write the failing test**

Create `tests/unit/volcano.test.js`:

```js
import { describe, it, expect, vi } from 'vitest';
import { createThing, PRESS, ERUPT_SECONDS, CALM_ERUPT_SECONDS, ROCKS, CALM_ROCKS } from '../../src/things/volcano.js';
import { loadThing } from '../../src/things/index.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const volcano = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  return { volcano, onDone, rocks: volcano.model.getObjectByName('LavaRocks') };
};
const tapsToFill = Math.ceil(1 / PRESS);
const run = (volcano, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) volcano.update(dt, t); };

describe('volcano toy', () => {
  it('is the island volcano with hidden lava rocks', () => {
    const { volcano, rocks } = make();
    expect(volcano.model.name).toBe('Thing:volcano');
    expect(rocks.visible).toBe(false);
    expect(volcano.meter).toBe(0);
  });

  it('fills with fast taps and erupts', () => {
    const { volcano, onDone, rocks } = make();
    for (let i = 0; i < tapsToFill - 1; i++) volcano.press();
    expect(volcano.meter).toBeGreaterThan(0.5);
    expect(onDone).not.toHaveBeenCalled();
    volcano.press();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(rocks.visible).toBe(true);
    expect(rocks.count).toBe(ROCKS);
  });

  it('leaks pressure, so slow taps never erupt', () => {
    const { volcano, onDone } = make();
    for (let i = 0; i < 20; i++) {
      volcano.press();
      run(volcano, 1);
    }
    expect(onDone).not.toHaveBeenCalled();
  });

  it('throws rocks up out of the crater, then they fall and the eruption ends', () => {
    const { volcano, onDone, rocks } = make();
    for (let i = 0; i < tapsToFill; i++) volcano.press();
    expect(volcano.press()).toBe(false);              // taps wait while it erupts
    run(volcano, 0.3);
    rocks.updateMatrixWorld();
    const y = rocks.instanceMatrix.array[13];         // the first rock's matrix: y of its position
    expect(y).toBeGreaterThan(1.7);
    expect(volcano.meter).toBeLessThan(1);            // the meter drains during the eruption
    run(volcano, ERUPT_SECONDS);
    expect(rocks.visible).toBe(false);
    expect(volcano.meter).toBe(0);
    for (let i = 0; i < tapsToFill; i++) volcano.press();
    expect(onDone).toHaveBeenCalledTimes(2);          // it can erupt again
  });

  it('erupts calmer with reduced motion: fewer, slower rocks for a shorter time', () => {
    const { volcano, rocks } = make({ reduceMotion: () => true });
    for (let i = 0; i < tapsToFill; i++) volcano.press();
    expect(rocks.count).toBe(CALM_ROCKS);
    run(volcano, CALM_ERUPT_SECONDS + 0.1);
    expect(rocks.visible).toBe(false);
  });

  it('has a cut-away with three steps from deep down to the top, and a spot for Ola on the block', () => {
    const { volcano } = make();
    expect(volcano.inside.group.name).toBe('VolcanoInside');
    const [magma, pipe, lava] = volcano.inside.steps;
    expect(magma.y).toBeLessThan(0);
    expect(pipe.y).toBeGreaterThan(magma.y);
    expect(lava.y).toBeGreaterThan(1.5);
    expect(volcano.inside.olaSpot.z).toBeLessThan(0);   // on the block, behind the cut
  });

  it('is loaded as its own module', async () => {
    const module = await loadThing('volcano');
    expect(typeof module.createThing).toBe('function');
    expect(await loadThing('tree')).toBeNull();
  });
});
```

- [ ] **Step 2: Run it to see it fail**

Run: `npx vitest run tests/unit/volcano.test.js`
Expected: FAIL (module not found).

- [ ] **Step 3: `src/things/volcano.js`**

```js
// The Volcano (spec §9): tap Erupt! fast to fill the pressure meter, then it erupts.
// Look inside: the back half of the volcano on a cut block; magma → pipe → lava.
import * as THREE from 'three';
import { thingModel } from '../island/models.js';
import { soften } from '../core/soften.js';

export const PRESS = 0.2;                 // pressure per tap
export const LEAK = 0.22;                 // pressure lost per second, so slow taps never get there
export const ERUPT_SECONDS = 2.2;
export const CALM_ERUPT_SECONDS = 1;
export const ROCKS = 36;
export const CALM_ROCKS = 12;
const CRATER_Y = 1.66;                    // top of the crater in the island model
const GRAVITY = 6;
const FULL = 1 - 1e-9;

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const lavaMat = () => mat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.55 });
const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

/** Lava rocks for the eruption: one instanced mesh, hidden until it blows. */
function lavaRocks() {
  const rocks = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.075, 0),
    mat('#ffffff', { emissive: '#e8692e', emissiveIntensity: 0.3 }),
    ROCKS,
  );
  rocks.name = 'LavaRocks';
  rocks.visible = false;
  rocks.frustumCulled = false;              // they fly well outside the volcano's bounds
  const colors = ['#f08a4b', '#f6c35a', '#f6c35a', '#5b4a44'].map((c) => new THREE.Color(c));
  for (let i = 0; i < ROCKS; i++) rocks.setColorAt(i, colors[i % colors.length]);
  return rocks;
}

/** A band of the cut face between heights a and b, following the volcano's slope. */
function band(a, b, color) {
  const half = (y) => 1.44 - (1.44 - 0.5) * (y / 1.62);
  const shape = new THREE.Shape([
    new THREE.Vector2(-half(a), a), new THREE.Vector2(half(a), a),
    new THREE.Vector2(half(b), b), new THREE.Vector2(-half(b), b),
  ]);
  return put(new THREE.Mesh(new THREE.ShapeGeometry(shape), mat(color)), 0, 0, 0.004);
}

/** The cut-away: the cut face is the z = 0 plane, looking down +z. */
function cutAway() {
  const g = new THREE.Group();
  g.name = 'VolcanoInside';
  // soil block under the grass, cut at z = 0
  ['#c9a58e', '#9c6f58', '#b8865f'].forEach((color, i) => {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.45, 2.4), mat(color)), 0, -0.225 - i * 0.45, -1.2));
  });
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 2.4), mat('#9fd486')), 0, 0.04, -1.2));
  // the back half of the volcano
  const half = new THREE.CylinderGeometry(0.5, 1.44, 1.62, 18, 1, false, Math.PI / 2, Math.PI);
  g.add(put(new THREE.Mesh(half, mat('#9c6f58')), 0, 0.81 + 0.08, 0));
  // rock layers on the cut face
  [[0, 0.4, '#a8755d'], [0.4, 0.8, '#c9a58e'], [0.8, 1.2, '#a8755d'], [1.2, 1.62, '#c9a58e']]
    .forEach(([a, b, color]) => { const m = band(a, b, color); m.position.y = 0.08; g.add(m); });
  // magma chamber, pipe, and the lava at the top
  const chamber = put(new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), lavaMat()), 0, -0.85, 0.008);
  chamber.scale.y = 0.45;
  g.add(chamber);
  g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 2.55), lavaMat()), 0, 0.42, 0.01));
  g.add(put(new THREE.Mesh(new THREE.CircleGeometry(0.18, 16), lavaMat()), 0, 1.72, 0.012));
  // arrows that move up the pipe
  const arrows = [0, 1, 2].map(() => {
    const arrow = put(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), mat('#fff3cf')), 0, 0, 0.03);
    g.add(arrow);
    return arrow;
  });
  soften(g);
  return {
    group: g,
    arrows,
    steps: [new THREE.Vector3(0, -0.85, 0.05), new THREE.Vector3(0, 0.5, 0.05), new THREE.Vector3(0, 1.85, 0.05)],
    olaSpot: new THREE.Vector3(-1.65, 0.08, -0.6),
  };
}

/**
 * @param onDone called at every eruption (the page awards the sticker the first time)
 * @param reduceMotion calmer eruption and still arrows when true
 */
export function createThing({ rand = Math.random, reduceMotion = () => false, onDone = () => {} } = {}) {
  const model = thingModel('volcano');
  const rocks = lavaRocks();
  model.add(rocks);
  const flights = Array.from({ length: ROCKS }, () => ({ velocity: new THREE.Vector3(), spin: 0 }));
  const dummy = new THREE.Object3D();
  const cut = cutAway();
  let pressure = 0;
  let eruption = null;      // { t, seconds, count } while erupting

  function erupt() {
    const calm = reduceMotion();
    eruption = { t: 0, seconds: calm ? CALM_ERUPT_SECONDS : ERUPT_SECONDS, count: calm ? CALM_ROCKS : ROCKS };
    const speed = calm ? 0.6 : 1;
    for (const flight of flights) {
      const angle = rand() * Math.PI * 2;
      const out = (0.4 + rand() * 0.7) * speed;
      flight.velocity.set(Math.cos(angle) * out, (2.6 + rand() * 1.2) * speed, Math.sin(angle) * out);
      flight.spin = rand() * 6;
    }
    rocks.count = eruption.count;
    rocks.visible = true;
    pressure = 0;
    onDone();
  }

  function poseRocks() {
    const { t, seconds, count } = eruption;
    const shrink = 1 - Math.max(0, (t - seconds * 0.7) / (seconds * 0.3));   // rocks shrink away at the end
    for (let i = 0; i < count; i++) {
      const { velocity, spin } = flights[i];
      dummy.position.set(velocity.x * t, Math.max(0.05, CRATER_Y + velocity.y * t - 0.5 * GRAVITY * t * t), velocity.z * t);
      dummy.rotation.set(spin * t, spin * t * 0.7, 0);
      dummy.scale.setScalar(Math.max(shrink, 1e-3));
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
  }

  return {
    model,
    inside: { group: cut.group, steps: cut.steps, olaSpot: cut.olaSpot },
    /** Pressure while filling; drains while erupting. */
    get meter() {
      return eruption ? Math.max(0, 1 - eruption.t / eruption.seconds) : pressure;
    },
    press() {
      if (eruption) return false;
      pressure = Math.min(1, pressure + PRESS);
      if (pressure >= FULL) erupt();
      return true;
    },
    update(dt, time) {
      if (cut.group.visible) {
        cut.arrows.forEach((arrow, i) => {
          const k = reduceMotion() ? (i + 0.5) / 3 : (time * 0.6 + i / 3) % 1;
          arrow.position.y = -0.6 + k * 2.1;
        });
      }
      if (!eruption) {
        pressure = Math.max(0, pressure - LEAK * dt);
        return;
      }
      eruption.t += dt;
      if (eruption.t >= eruption.seconds) {
        eruption = null;
        rocks.visible = false;
        return;
      }
      poseRocks();
    },
  };
}
```

Notes:
- The first rock's instance matrix y is at index 13 of `instanceMatrix.array` (column-major 4×4: translation at 12, 13, 14). The test relies on that; keep `setMatrixAt(0, …)` for the first rock.
- `rand: () => 0.5` in the test makes every rock fly the same way; with that, at t = 0.3 a rock is at about 1.66 + 3.2 × 0.3 − 3 × 0.09 ≈ 2.35.

- [ ] **Step 4: Register it in `src/things/index.js`**

```js
const THING_MODULES = {
  volcano: () => import('./volcano.js'),
};
```

- [ ] **Step 5: Run the tests**

Run: `npm test && npm run test:e2e`
Expected: all pass.

- [ ] **Step 6: Commit**

```bash
git add src/things/volcano.js src/things/index.js tests/unit/volcano.test.js
git commit -m "Make the Volcano erupt and show what is inside"
```

---

### Task 8: Browser checks, docs and the full run

**Files:**
- Modify: `tests/e2e/thing.spec.js`
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-12-28-curiola-v1-design.md`

- [ ] **Step 1: e2e tests**

Append to `tests/e2e/thing.spec.js`:

```js
test('tapping a thing zooms in and opens its page with the toy', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.locator('.tags a.tag', { hasText: 'Volcano' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-arrive', 'travel');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');
  await expect(page.getByRole('button', { name: 'Erupt!' })).toBeVisible();
  await expect(page.getByRole('button', { name: '↻ Spin' })).toBeVisible();
});

test('erupting the Volcano earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/volcano/');
  const erupt = page.getByRole('button', { name: 'Erupt!' });
  await expect(erupt).toBeVisible();
  for (let i = 0; i < 6; i++) await erupt.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You made it erupt.');
  await expect(page.locator('.bubble')).toHaveText('Whoa! Hot lava! 🔥');
  await expect.poll(() => saved(page, 'stickers')).toContain('volcano');
});

test('Look inside shows the steps and the quiz, and a right answer earns a feather', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/volcano/');
  const inside = page.getByRole('button', { name: '🔍 Look inside' });
  await inside.click();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'inside');
  await expect(page.locator('.steps')).toBeVisible();
  await expect(page.locator('#panel .lead')).toBeHidden();
  await expect(page.locator('.tag.step')).toHaveCount(3);
  await page.getByRole('button', { name: 'Lava' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Not quite. It starts with the letter M.');
  await page.getByRole('button', { name: 'Magma' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  await expect.poll(() => saved(page, 'feathers')).toContain('quiz:volcano');
  await inside.click();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'play');
  await expect(page.locator('#panel .lead')).toBeVisible();
});

test('a thing without its own toy still has Spin and Look inside', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/tree/');
  await expect(page.getByRole('button', { name: '↻ Spin' })).toBeVisible();
  await expect(page.locator('[data-act="toy"]')).toBeHidden();
  await page.getByRole('button', { name: '🔍 Look inside' }).click();
  await expect(page.locator('.steps')).toBeVisible();
});

test('Back to Nature zooms out to the island', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.locator('.tags a.tag', { hasText: 'Volcano' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await page.getByRole('link', { name: '↩ Back to Nature' }).click();
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-last-trip', 'back');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'section');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('the toy still works', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('things/volcano/');
    const erupt = page.getByRole('button', { name: 'Erupt!' });
    for (let i = 0; i < 6; i++) await erupt.click();
    await expect(page.locator('.sticker')).toContainText('New sticker!');
  });
});
```

Note: CI runs software WebGL at about 1 fps, so pressure barely leaks between clicks there; locally it leaks 0.22/s, still far below 6 quick clicks. If the Erupt test is flaky, click 8 times, not fewer.

- [ ] **Step 2: Run everything**

Run: `npm test && npm run build && node scripts/check-budget.js && npm run test:e2e`
Expected: all pass; the budget check prints the first-load size under 300 KB. Report the numbers.

- [ ] **Step 3: Screenshots for review**

Build, then `npx vite preview --host 127.0.0.1 --port 4173 --strictPort` in the background, and a throwaway Playwright script in `/tmp/curiola-p4a/` (seed localStorage like `returning` above; launch Chromium with `--use-angle=metal`). Save:
- `play-desktop.png`: `things/volcano/` at 1280 × 800, after 6 Erupt! clicks and 0.4 s (rocks flying, sticker line, bubble).
- `inside-desktop.png`: after clicking 🔍 Look inside and 1 s (cut-away, three step labels, steps and quiz).
- `tree-desktop.png`: `things/tree/` at 1280 × 800.
- `play-phone.png` and `inside-phone.png`: the same two volcano states at 390 × 844.
Look at each with Read. Check: the buttons, meter, bubble, step labels and altitude bar do not cover each other or the thing; the cut face faces the camera; Ola stands on the grass (play) or the block (inside), not in the air. Fix what is wrong (small layout values only), then stop the server.

- [ ] **Step 4: Docs**

In `README.md`, after the "Island motion" paragraph, add:

```markdown
Thing pages: `src/scenes/thing.js` stands a thing on a plinth (`src/things/plinth.js`) with Ola. A thing with its own toy has a lazy module in `src/things/` (registered in `src/things/index.js`) whose `createThing()` returns `{ model, inside, press, update, meter }`; the others use their island model. Toy words, step titles and the quiz live in the page HTML (`src/pages/views/thing.js`); `src/app/thing-page.js` wires the stage buttons, Look inside, the quiz feather and the sticker.
```

In the spec, §17 item 4, append: ` Split into 4a (template, zoom, Look inside, quiz, stickers, Volcano), 4b (Mountain, Rainbow, Tree, Mushroom, Crystal) and 4c (Rock, River, Cloud, Ocean, fallback pictures).`

- [ ] **Step 5: Commit**

```bash
git add tests/e2e/thing.spec.js README.md docs/superpowers/specs/2026-12-28-curiola-v1-design.md
git commit -m "Check thing pages in the browser and document them"
```

---

## Self-review

- **Spec coverage (§8, §9, §10, §12):** layout and breadcrumb (existing) ✓; 3D stage on a piece of island with Ola, drag to spin, Spin · toy · Look inside (Tasks 5–6) ✓; play view with sticker (Tasks 1, 3, 6, 7) ✓; Look inside: cut-away, three numbered labels matching the steps, quiz with a feather, hint for wrong answers (Tasks 2, 3, 6, 7) ✓; facts column items 1–7 incl. sticker status before "Next to explore" (Task 2) ✓; steps and quiz in the HTML and working without WebGL (Tasks 2–3) ✓; island → thing: travel, zoom, stage slides left, facts slide in (Task 4) ✓; Back plays it reversed (Task 4) ✓; ≤ 3 s and skippable (Task 4) ✓; reduced motion (Tasks 4–7) ✓; stickers in progress and passport (Task 1) ✓; toy rules: one finger or keyboard (buttons), under 20 s, clear done moment, calmer with reduced motion (Task 7) ✓. Deferred on purpose: 9 toys and their cut-aways (4b, 4c); fallback pictures (4c).
- **Names used across tasks:** `quizFeather`, `wireQuiz`, `showSticker`, `createThingPage({ doc, progress, controls, labels, bubble })` with `enter / leave / toggleInside / spin / press / frame / toyDone`; `createThingControls(container, { onSpin, onToy, onInside })` with `show / hide / setMode / setMeter`; thing scene `setMode / mode / spin / press / hasToy / hasInside / meter / anchors / labelItems`; module `createThing({ rand, reduceMotion, onDone })` → `{ model, inside: { group, steps, olaSpot }, press, update(dt, time), meter }`; island `zoomTo / zoomOut / reset / start.from`; director kinds `travel` and `back`, `data-arrive`; `loadScene(level, route)`; `loadThing(slug)`. Consistent.
- **Checked against the code while writing:** `mergeByMaterial` takes one material per mesh, so the plinth's two-material layers stay whole (Task 5 Step 4); `shortestAngle` returns an absolute angle (Task 5 Step 5); `soften` handles material arrays; the content test's `volcano()` fixture reads the real file; the labels test has a `tag(id)` helper. Still to watch: the instance-matrix index in the volcano test (Task 7 Step 3).
