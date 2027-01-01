# Curiola v1 — Design

_Date: 2026-12-28 · Status: draft for review · Owner: Murphy_

## 1. Summary

Curiola is an adventurer's encyclopedia for children. The home page is **one Earth**
you can spin. Each section of the encyclopedia is a made-up continent on that Earth.
Tap a continent and the camera flies down into it. The land unrolls into an
**isometric island** you can rotate and play with. Tap a thing on the island and you
land on its **thing page**: a 3D toy on the left, real HTML facts on the right.

A mascot, **Ola the owl**, guides every step and rides every vehicle.

**v1 ships:** Earth + the Nature section + 10 Nature things. Every other place is
visible on Earth but hidden under "Not explored yet" clouds.

Stack and hosting follow [HANDOFF.md](../../../HANDOFF.md): vanilla Three.js + Vite,
static site, GitHub Pages, content in HTML, WebGL fallback, ≤ ~300 KB JS gzipped.

## 2. Audience and tone

- **Children are the main audience.** Parents read along.
- **Toy first.** Every thing has one signature toy-like interaction. Text is short.
- Each thing page has one small **"For grown-ups"** tip.
- **Comfortable colors.** Soft, never neon, no harsh pure red or pure white, good text
  contrast (WCAG AA for all text).

## 3. Visual language

**Palette** (tokens in `src/styles/tokens.css`):

| Token | Hex | Use |
|---|---|---|
| `--cream` | `#fffdf8` | panels, bubbles, labels |
| `--paper` | `#fbf6ec` | thing-page background |
| `--line` | `#eee4d3` | borders |
| `--ink` | `#2b3a55` | text (navy, not black) |
| `--ink2` | `#6b7690` | secondary text |
| `--coral` / `--coral-d` | `#ee8a5e` / `#cf6f45` | main action, logo |
| `--leaf` | `#5fae7a` | "go" / back / correct |
| `--sun` | `#f4c455` | highlights, rewards |
| sky (day) | `#a8d8ec` | island background |
| grass | `#9fd486` | land |
| night sky | `#27314f` | night, space |
| lava | `#f08a4b` + `#f6c35a` | warm apricot + butter, no red |

All 3D materials go through a `soften()` pass: saturation × 0.8, lightness +8 %.

**3D style:** low-poly, rounded, warm, built in code (no model files in v1).
**UI style:** rounded pills and cards, chunky 3px drop shadows, Avenir Next / Nunito.

**Quality bar:** the prototypes are a direction, not the target. The final build must
refine geometry, shaders (soft lighting, water, atmosphere) and animation (easing,
squash-and-stretch on Ola) well beyond them.

## 4. Ola the owl

- Approved model: `docs/prototypes/owl5.js` (v5.1). Render: `docs/prototypes/shots/12-owl-poses.jpg`.
- Smooth sculpted body. Heart-shaped face discs, big eyes with highlights, small beak,
  notched ear tufts. Goggles on the head, belt with pouch and compass, boots, backpack.
- Wings are real wings, never hands. Same size in every pose.
- Poses: **idle, wave, fly, rest** (rest uses happy closed eyes).
- Ola speaks through speech bubbles. Bubbles never cover the thing being explained.

## 5. Structure: four levels

| Level | URL | What it is | v1 |
|---|---|---|---|
| Space | `/moon/` … | Places outside Earth, reached by rocket | later |
| Earth | `/` | The home globe | ✅ |
| Section | `/nature/` | The section's isometric island | ✅ Nature |
| Habitat | `/animals/<habitat>/` | A habitat on a habitats island | Part 5a |
| Thing | `/things/<slug>/` | The thing page | ✅ 10 things |
| List | `/list/` | Plain list of every thing (text) | ✅ |

Every URL is a real HTML file with its own `<title>`, meta description and full text
content. GitHub Pages has no rewrites, so the build writes one file per route.

## 6. Earth (home)

Prototype: `docs/prototypes/earth.html?view=orbit`, shot `31-earth-orbit.jpg`.

- One globe, radius-based low-poly land with vertex colors, a soft water shell, a
  fresnel atmosphere, drifting clouds, stars behind.
- **Sections are data.** Each continent comes from `content/sections/<id>.json`
  (center lat/lon, radius, color, landmark models, status). Adding a section = adding a
  file. Made-up continents, not real geography.
- From orbit each continent shows **one landmark set** (Nature: volcano, mountain,
  rainbow, forest). Full detail loads only after diving in.
- **Locked sections** (status `soon`) sit under soft clouds with a "soon" label.
  Unclaimed areas show "❓ Not explored yet". Shipping a section clears its clouds.
- **Space objects** (Moon, space station) float outside Earth with "soon" labels in v1.
- **Controls:** drag spins the globe like a turntable (yaw free, tilt clamped to ±25°).
  Tap a continent or its label, or pinch/scroll in over it, to dive.
- **Explorer passport** panel: one stamp per place visited.
- **Day and night:** the sun lights one side. The night side shows soft city lights.
  (Cosmetic only; time-of-day controls live on the island.)

## 7. Section island (Nature)

Prototype: `docs/prototypes/iso.html`, shots `24-iso-day.jpg`, `25-iso-rain.jpg`,
`27-iso-night.jpg`, `16-island-crystal.jpg`.

- **Isometric diorama** (orthographic camera): a rounded tile with rock, soil and sea
  layers; an organic island with sand and grass; a river; a home dock; the 10 things;
  trees, bushes and flowers.
- **Rotate:** drag turns freely; ⟲ ⟳ buttons turn 90° with easing. A compass shows north.
  Labels re-run de-overlap after every turn.
- **Weather:** sun / rain / snow. Rain = grey clouds, falling drops, ripples, puddles.
  Snow = flakes, white-tinted land and trees, a snowman by the dock.
- **Time of day:** morning / day / sunset / night, chosen on an arc control. Each sets
  sky gradient, hemisphere light and sun. Night adds stars, moon, a glowing crystal,
  glowing mushroom spots, a dock lantern and fireflies.
- **Living island (Part 3c):** every thing has a small idle motion (smoke, a circling bird, a shimmer, swaying, a butterfly, a flowing river, a bobbing whale), decor sways in the wind, Ola breathes, blinks and bounces on landing, and weather or time changes ease over 1.5 s. All of it stops with reduced motion.
- **Labels** float over each thing. Discovered things show a ★ and a soft yellow label.
- **Quests and golden feathers:** Ola gives a small quest card ("Find 3 things that
  change in the rain"). Golden feathers hide on the island and are also earned from
  quizzes.

### Travel on the island

Shots `14-ola-boat.jpg`, `16-island-crystal.jpg`.

- Vehicle: the **leaf boat** (`docs/prototypes/boat.js`). Ola rides standing.
- River things: sail the river to that thing's dock.
- Off-river things: sail the river or coast to the nearest dock, then Ola flies the last
  bit in an arc. The boat waits at that dock.
- Short hops: Ola flies directly.
- Other labels fade during a trip. Ola says "Wheee! To the Crystal!".

## 8. Thing page

Prototype: `docs/prototypes/volcano3.html?mode=play|inside`, shots `33-volcano-play.jpg`,
`34-volcano-inside.jpg`.

**Layout:** header (logo, breadcrumb `🌍 Earth › 🌿 Nature › Volcano`, Passport pill,
green "↩ Back to Nature"). Left 55 %: the 3D stage. Right 45 %: facts in HTML.

**3D stage:** the thing stands on a small piece of its section island (same sand,
grass, sea and soil layers), with Ola beside it. Drag to spin. Bottom buttons:
`↻ Spin` · main toy button · `🔍 Look inside`.

**Play view:** the signature toy (section 9). Finishing it once earns the thing's
**sticker**.

**Look inside:** the object is cut open. Three big numbered labels on the model match
three numbered steps in the facts column. Below them, a **quick quiz** (3 answers).
A correct answer earns a **golden feather**. Wrong answers get a gentle hint, never a
fail state.

**Facts column (HTML, always present):**
1. Section kicker, name, "say it" with a 🔊 button (Web Speech API).
2. Lead: 2–3 short sentences.
3. "Did you know?" box.
4. Three picture cards (emoji or icon + a few words; no big numbers).
5. Sticker status, then "Next to explore" chips (3 related things).
6. "For grown-ups" tip (small, dashed box).
7. Sources (small text, bottom).

In Look inside mode, items 2–4 are replaced by the three steps and the quiz. Play and
Look inside are in-page states of the same URL; the inside steps and quiz are also in
the HTML (collapsed), so they work without WebGL.

## 9. The 10 Nature things

| Thing | Toy (play) | Look inside |
|---|---|---|
| Volcano | Tap **Erupt!** fast to fill a pressure meter → eruption | Magma → pipe → lava |
| Mountain | Hold **Push!**: two land plates squeeze, the mountain rises, snow appears | Rock layers fold |
| Rainbow | Drag the sun behind you while it rains → rainbow appears | Light splits into colors in a raindrop |
| Tree | Give **sun** and **water** → it grows through the seasons | Rings show its age; roots drink |
| Mushroom | Tap to puff spores → baby mushrooms pop up | The hidden web underground |
| Crystal | Add salty water → the crystal grows face by face | Tiny pieces line up in a pattern |
| Rock | **Heat**, **press**, **break** → travel the rock cycle | Layers with a fossil |
| River | Tilt the land → water runs downhill and carves a valley | Spring → river → sea |
| Cloud | Puff warm vapor up → the cloud grows heavy → rain | Droplets join into raindrops |
| Ocean | Drag the wind to make waves, or dive down | Sunny → twilight → deep dark zone |

Each toy must: work with one finger or the keyboard, finish in under ~20 seconds,
have a clear "done" moment (sound-free in v1, visual burst + sticker), and respect
reduced motion (shorter, calmer animation).

Part 4b notes: the Rainbow's sun moves with a slider under the stage (dragging the stage spins it). Push! also gives a small push for each press, so it works without holding. When a toy is played the wrong way, Ola gives a short hint (at most every 8 s).

Part 4c notes: the Rock's button walks the cycle (Break → Press → Heat) instead of three buttons, so the stage buttons fit a phone. The River tips a notch per Tilt! press. The Ocean's wind is held, not dragged (dragging spins the stage); diving down is its Look inside.

## 10. Navigation and trips

Shots `32-earth-descend.jpg`, `35-nav-hop.jpg`, `36-nav-launch.jpg`.

One camera, one canvas. Every move is a short trip, never a hard page jump.

| Move | Trip | Vehicle | v1 |
|---|---|---|---|
| Earth → Section | Earth turns the continent to face you, the camera dives through clouds, the curved land **unrolls** into the flat island | Ola flies ahead | ✅ |
| Section → Thing | Island travel rule (section 7), then the camera zooms in; the 3D stage slides to the left panel and the facts slide in | Leaf boat / Ola flight | ✅ |
| Section → Section | Rise to the sky, float over Earth's curve, land | Hot-air balloon | later |
| Earth ↔ Space | Lift off from a launch pad, fly to the Moon; it opens as its own island | Rocket (Ola in a glass bubble cockpit) | later |
| Back / breadcrumb | The same trip in reverse | same | ✅ |
| Search | Chains trips to the target | mixed | ✅ (Earth + Nature only) |

**Rules for every trip**
- ≤ 3 seconds. Tap or press any key to skip to the end.
- `prefers-reduced-motion` → a 300 ms crossfade instead of the flight.
- The **altitude bar** (Space / Earth / Sky / Land) shows where you are during trips.
- The URL updates (`history.pushState`). Browser Back plays the reverse trip.
- Loading a URL directly starts at that level with no trip.

Part 4d notes: search chains the trips (Earth → island → thing; a thing page goes back to its island first), each hop a history entry, so Back walks the path in reverse; Back during a search trip ends it. With reduced motion or without WebGL it goes straight there. Each thing has `keywords` for search; an empty search lists every thing; a place under the clouds makes Ola say it is coming soon. On narrow screens the island starts turned by `island.portraitTurn` (after a dive it lands unturned, then turns).

**The unroll.** The island is built ahead of the dive. During the last part of the
dive the continent's land mesh morphs from sphere to plane (a vertex-shader blend
`uFlat` 0→1), and the camera's field of view narrows while it pulls back (a dolly
zoom toward orthographic). At the end, the real isometric scene swaps in at the same
framing, so the cut is invisible.

## 11. Greeting and return visits

The approved greeting moves from the island to the new structure:

- **First visit to Earth:** the camera glides in from deep space. Ola waves beside Earth:
  "Hi, I'm Ola! Tap a place on Earth and we'll fly there!" The Nature continent glows.
- **First landing on the island:** Ola waits by the boat at the home dock: "Tap anything
  you want to explore." The Volcano glows as the first suggestion.
- **Return visits:** no intro. On Earth: "Welcome back! Where to next?" On the island,
  Ola stands by the last thing visited, with the boat parked nearby.

## 12. Progress

Stored in `localStorage` (no accounts, no server):

- **Stickers:** one per thing (earned by finishing its toy).
- **Golden feathers:** from quizzes and hidden island spots.
- **Passport stamps:** one per place visited.
- **Discovered things** (★ on labels), **last place**, **first-visit flags**, chosen
  weather and time.

If storage is unavailable, progress lives in memory for the session.

## 13. Content model

`content/sections/nature.json`

```json
{
  "id": "nature", "name": "Nature", "emoji": "🌿", "status": "open",
  "globe": { "lat": 28, "lon": -28, "radius": 0.46, "color": "#9fd486" },
  "things": ["volcano", "mountain", "rainbow", "tree", "mushroom",
             "crystal", "rock", "river", "cloud", "ocean"]
}
```

`content/things/volcano.json`

```json
{
  "slug": "volcano", "name": "Volcano", "section": "nature",
  "sayIt": "vol·CAY·no",
  "description": "A volcano is a mountain with a hole on top…",
  "lead": "A volcano is a mountain with a hole on top. …",
  "didYouKnow": "Under the ground it's called magma. When it comes out, it's lava.",
  "cards": [{ "icon": "🔥", "title": "Super hot", "text": "Lava is hotter than an oven" }],
  "toy": { "label": "Erupt!", "icon": "🌋" },
  "inside": [{ "title": "Magma", "text": "Deep underground, rock gets so hot it melts." }],
  "quiz": { "question": "Under the ground, melted rock is called…",
            "options": ["Magma", "Lava", "Sand"], "answer": 0,
            "hint": "It has the same name as the hot pool deep down." },
  "grownUps": "Ask “Where does the lava come from?” then tap Look inside together.",
  "next": ["mountain", "crystal", "rock"],
  "island": { "x": -1.6, "z": -1.4, "dock": "volcano-dock" },
  "sources": ["USGS Volcano Hazards Program"]
}
```

`description` is the meta description; `lead` is the on-page text.
A JSON schema validates every file at build time; the build fails on a missing field.
`cards` and `inside` must each have exactly 3 items.

## 14. Architecture

```
content/sections/*.json, content/things/*.json
src/
  main.js              boot: detect WebGL, read the level from the page, start the app
  router.js            URL ↔ level, pushState / popstate, swaps the HTML panel
  core/renderer.js     one WebGLRenderer, DPR ≤ 2, pauses when hidden or offscreen
  core/trip.js         trip timeline: eased camera + actor paths, skip, reduced motion
  earth/               globe.js (data-driven continents), clouds.js, atmosphere.js
  island/              diorama.js, weather.js, time.js, travel.js, quests.js
  things/<slug>.js     model + toy + inside for each thing (lazy-loaded)
  actors/              ola.js (from owl5.js), leaf-boat.js
  transitions/         dive.js (Earth → island unroll), zoom-to-thing.js
  ui/                  labels.js (de-overlap), bubble.js, altitude-bar.js,
                       passport.js, toast.js, quiz.js
  state/progress.js    localStorage store
  styles/tokens.css
scripts/build-pages.js  writes one HTML file per route from the content JSON
```

**Boot.** Every route's HTML contains the full facts text and a picture. `main.js`
checks WebGL. If it's available, it mounts the canvas under the content and loads only
what the current level needs: Earth on `/`, the island chunk on `/nature/`, the island
piece plus `things/<slug>.js` on a thing page.

**In-app navigation.** Links are normal `<a href>`. The router intercepts clicks, plays
the trip, fetches the target route's HTML, and swaps the facts panel. Without JS, links
work as plain page loads.

**Lazy loading.** Earth core loads first. The island and each thing module are separate
chunks, prefetched when a trip toward them starts.

**Performance budget.** ≤ 300 KB JS gzipped on first load of any route. ≤ 60 draw calls
on the island (merge static meshes, instance trees and particles). Textures ≤ 1024 px.
Target 60 fps on a mid-range tablet, never below 30.
Part 4d: the island is held to 60 draw calls (camera pass) by a unit test in all 12 skies (50–58 after Part 4d, from 109–133; 51–59 once the goggle lenses got their own glass look); plain colours are painted into vertex colours when merging; Ola is 8 draw calls. The shadow pass is not counted.

## 15. Screens, accessibility and fallback

- **Screen sizes:** desktop and tablet landscape use the layouts above. Below 900 px wide,
  the thing page stacks (3D stage on top, 50 % of the height; facts below), and Earth and
  island panels collapse into a bottom sheet. Touch targets ≥ 44 px.

- Canvas is `aria-hidden`. Every label on Earth and the island is a real `<button>` in
  the DOM, reachable by Tab. Enter starts the trip.
- Toys and quizzes work by keyboard.
- `/list/` lists every thing as plain links.
- **No WebGL, a lost context, or a failed chunk:** the page stays a complete HTML page
  with the thing's fallback picture (`public/fallback/<slug>.webp`, ≤ 1024 px,
  generated by a script that renders each model once and committed).
- Part 4c: `npm run pictures` (scripts/fallback-pictures.js) renders the island model on its plinth with Ola, 800 × 800 WebP; pictures load lazily, so WebGL visitors never fetch them.
- Ola's bubbles use `aria-live="polite"`.

## 16. Testing

- **Unit (Vitest):** content schema, router URL ↔ level mapping, progress store,
  label de-overlap, trip planner (which dock, fly or sail).
- **Build check:** every route file exists and contains its facts text with JS disabled.
- **Browser smoke (Playwright):** each route loads, the canvas renders, a trip completes,
  Back reverses it, reduced motion uses the fade, the fallback shows when WebGL is off.
- **Budget check in CI:** fail if first-load JS > 300 KB gzipped.
- **Visual review:** screenshots of Earth, the island (4 times × 3 weathers) and each
  thing page, reviewed by Murphy at each part's end.

## 17. Build parts

Each part gets its own implementation plan.

1. **Foundation:** Vite, content + schema, page generation, router shell, renderer,
   tokens, Ola and boat actors, WebGL fallback, Pages deploy, CI checks.
2. **Earth home:** globe, continents from data, clouds and locks, passport, labels,
   greeting, dive + unroll into the island.
3. **Nature island:** diorama, rotate, weather, time, travel rule, quests, feathers.
4. **Thing pages:** shared template, zoom-to-thing trip, Look inside, quiz, then the
   10 toys (Volcano first as the reference, then the other 9). Split into 4a (template, zoom, Look inside, quiz, stickers, Volcano), 4b (Mountain, Rainbow, Tree, Mushroom, Crystal) 4c (Rock, River, Cloud, Ocean, fallback pictures) and 4d (search, draw-call budget, island review, last fixes).
5. **Later (not v1):** balloon hop, rocket + Moon, more sections, search that flies to
   things in other sections, sound.

## 18. Out of scope for v1

Accounts or cloud sync · sound effects and music · real-world geography · free driving ·
other sections' content · the "Dig deeper" lab layer (designed, parked) · languages
other than English.

## 19. References

- Prototypes (reference only, not runnable as-is): `docs/prototypes/`
- Shots: `docs/prototypes/shots/`
- Project constraints: `HANDOFF.md`
