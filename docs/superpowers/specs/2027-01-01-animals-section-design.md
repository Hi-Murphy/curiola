# Curiola: Animals section — Design

Date: 2027-01-01. Builds on the v1 spec (`2026-12-28-curiola-v1-design.md`); anything not
said here works as in v1.

## 1. Summary

The second section to open on Earth. Its island is a patchwork of **14 real habitats**
laid out like a tiny Earth: cold at the top and bottom, hot in the middle. Each habitat
holds 2–5 animals (47 to start). Children tap a habitat to zoom in, meet who lives
there, find hidden animals, see who comes out at night, and fill a **Field guide**.
Each animal has its own page, built from one shared template: a 3D close-up, one of
four shared toys, Look inside and a quiz.

Everything is data. Adding a habitat or an animal means adding content, not code.

Prototype: `docs/prototypes/animals-island.html` (placeholder animals, approved
island look, icon pins, zoom, hidden and night animals). Shots:
`40-animals-island.jpg`, `41-animals-savanna.jpg`, `42-animals-found.jpg`,
`43-animals-night.jpg`.

## 2. What children learn

- **Where animals live:** every animal sits in its real habitat, and habitats sit where
  they would on Earth (Arctic at the top, Antarctica at the bottom, rainforest in the
  warm middle).
- **What they eat** (Feed it), **how they move** (Make it move), **how they hide**
  (Hide it, hidden animals) and **how they grow up** (Grow up).
- **Animal groups:** mammal, bird, fish, reptile, amphibian, insect (Look inside).
- **Day and night animals** (night-only animals on the island).

## 3. Levels and URLs

| Level | URL | What it is |
|---|---|---|
| Section | `/animals/` | The Animals island (whole view) |
| Habitat | `/animals/<habitat>/` | The island, zoomed into one habitat |
| Animal | `/things/<slug>/` | The animal page (same route kind as Nature things) |

- Habitat is a new level between section and thing. It has its own HTML page: habitat
  name, one line about what it is like ("Hot and dry, with sand and rocks"), and its
  animals as links. Back from a habitat zooms out to the whole island.
- Animals are things with `section: "animals"`, so search, `/list/`, visits, stickers
  and quiz feathers work unchanged. `/list/` groups animals by habitat.
- Back from an animal page returns to its habitat, not to the whole island.
- The altitude bar is unchanged (the habitat counts as "Land").

## 4. The Animals island

### 4.1 Habitats

| Habitat | Emoji | Land shape | Props |
|---|---|---|---|
| Arctic | 🧊 | raised icy plateau | ice blocks |
| Snowy forest | 🌲 | rolling hills | snowy pines |
| Mountains | 🏔️ | one tall peak, snow on top | rocky peaks |
| Woodland | 🍂 | gentle hills | oaks in autumn colours |
| Bamboo forest | 🎋 | taller, rounder hills | bamboo clumps |
| Pond | 🪷 | a bowl holding water | reeds |
| Rainforest | 🌴 | small bumps | tall jungle trees |
| Savanna | 🌾 | flat plain | acacias |
| Mangrove | 🌿 | low, wet ground with puddles | mangrove trees on roots |
| Desert | 🏜️ | low dunes | cacti |
| Outback | 🪨 | flat red plain | gum trees, red rocks |
| Antarctica | 🐧 | raised icy plateau | ice blocks |
| Cold sea | 🐋 | open water off the north coast | floating ice |
| Coral reef | 🐠 | shallow water off the south-east coast | coral |

- **Placement:** each habitat has a centre in data, given as (north–south, west–east)
  on the island, so the tiny-Earth layout is kept when habitats are added.
- **Ground:** one smooth heightfield for the whole island. At each point every habitat
  has a weight that is 1 deep inside it and fades over about a unit near its borders,
  with a gentle wobble so borders curve. Ground colour and height are both blended by
  those weights, so habitats **melt into each other**; there are no paths or hard
  edges (Murphy rejected hard plots as "rigid"). Each habitat's land shape is a small
  named relief function (plateau, hills, peak, bowl, plain, dunes, wet lowland). The
  peak turns white above a height. Slight colour mottling keeps large areas alive.
  The ground uses smooth shading; props and animals stay low-poly and flat-shaded.
- **Coast:** the beach fades softly into the sea. The Animals island is a little smaller than Nature's
  (coast radius 5.25 against 5.85) so the two sea habitats have water around them. Sea habitats have no land; their
  animals swim in slow loops.
- **Props** stand only where their habitat's weight is high (well inside it), in the back
  half of the habitat as the camera first sees the island where they fit (else anywhere in
  it), and never in the strip just in front of any animal or Ola spot, of any habitat (as
  deep as the prop would hide, about 1.4 × its height, a little more for wide crowns), so
  no prop hides an animal or Ola. "First sees" follows the starting turn: narrow screens
  start the island turned, and their props and Ola spots are placed for that view. Each
  prop also keeps a small footprint clear of animals, Ola and golden feathers (smaller
  behind them), and wide trees keep a gap between their crowns, so a habitat holds only as
  many as fit (the Savanna 3 acacias; the Rainforest, which stands right in front of the
  Woodland, only 1 or 2 giant jungle trees, filled in with low ferns). Sea props stay
  0.6 inside the tile's edge, so none hangs over the slab or shadows its side.
- **Ola** stands beside a habitat's animals as the camera first sees them (to their
  right or left, not in front or behind), where she can with her own habitat in front of
  her so no neighbour's trees hide her. In a habitat her bubble opens away from the
  habitat's middle, over open ground, not over the animals; if that side runs into a
  card or button it opens the other way.

### 4.2 Labels: icon pins

- On the whole island each habitat shows a round **emoji pin** (≥ 44 px) with a small
  tail, standing over the habitat centre. The name slides out on hover and keyboard
  focus. The pin is a real `<a href="/animals/<habitat>/">` with the name as its
  accessible label.
- Pins run through the existing label de-overlap (`deoverlap` in `src/ui/labels.js`),
  so they never cover each other, Ola's bubble or the buttons.
- Inside a habitat, pins hide and the habitat's animals get **name tags**, also
  de-overlapped. Hidden animals show a 👀 tag instead (section 4.4).

### 4.3 Moving around

- **Whole island:** drag turns, ⟲ ⟳ turn 90°, as on Nature. Tap a pin or the ground of
  a habitat to go there.
- **Into a habitat:** one smooth trip (≤ 1.5 s): the camera glides to the habitat and
  zooms in (orthographic view height about a third of the whole-island view). Ola flies
  there in an arc (fly pose) and lands by the habitat centre. URL becomes
  `/animals/<habitat>/`. Ola says the habitat's greeting, for example "Welcome to the
  Savanna! It's hot and grassy. 1 animal is hiding. Can you find it?"
- **Habitat to habitat:** tap a neighbouring habitat's ground or use the habitat
  page's links; the camera glides across without zooming out.
- **Back / ↩ Whole island:** zooms out along the same path.
- Reduced motion: fades instead of glides, as everywhere.
- **No vehicle** on the Animals island for now: Ola flies. (A section vehicle can come
  later, like the leaf boat.)

### 4.4 Hidden animals

- About one animal per habitat is **hidden** (12 to start). It sits lower and half
  tucked into its habitat, and its tag is a bobbing 👀 instead of a name.
- Tapping 👀 **finds** it: it pops up with a small bounce, its tag becomes its name, and
  Ola says how it hides ("Its white coat hides it in the snow."). Found animals stay
  found (saved).

### 4.5 Animals that come and go

- An animal can have `when`, the same condition format as golden feathers:
  `{ "time": "night" }` or `{ "weather": "rain" }`. It is on the island only then; it
  scales in and out smoothly when the sky changes.
- To start: Wolf, Owl, Jaguar and Fennec fox come out **at night**; the Frog comes out
  **in the rain**.
- When the sky changes while zoomed into a habitat, Ola names who appeared ("🌙 Look
  who came out: the Owl!"). If a habitat has someone waiting for night or rain, its
  greeting says so ("🌙 Someone only comes out at night.").
- The island keeps the v1 weather and time-of-day controls. Night, rain and snow look
  as on Nature (stars, drops, white-tinted land), adapted to the new ground.

### 4.6 Tapping an animal

- Tapping an animal's name tag (or the animal) starts the existing zoom-to-thing trip
  to its page: the camera closes in on the animal while Ola says its one-line fact, then
  the page fades in. Back zooms out from the animal to its habitat. Name tags are links.
- Meeting an animal, by finding it, tapping it or visiting its page, adds it to the
  Field guide.

### 4.7 Field guide

- A **📖 Field guide n/47** pill on the Animals island and its habitats.
- It opens a panel (it closes with Escape, the pill again, or a tap outside it): one
  row per habitat, one tile per animal. Met animals show their emoji and name (linked to their page from Part 5b); not-yet-met animals show a round
  "?" badge and a clue ("Comes out at night", "Hiding in the Arctic", "Lives in the Savanna").
- On narrow screens (under 900 px) the 3D name tags hide while the panel is open; it
  covers most of the stage, and the tags would crowd up under the buttons.
- Sticker stars show on tiles whose toy was finished.
- The Explorer passport shows the Field guide count next to stickers and feathers.

### 4.8 Quests and golden feathers

Same system as Nature, section-scoped ids (`quest:animals:…`, `island:animals:…`).

- Quests (one at a time, in Ola's quest card):
  - "Find 3 hidden animals."
  - "At night, meet 2 animals that only come out in the dark."
  - "Make it rain, then visit the Pond."
  - "Meet 3 animals that live where it is cold."
- Changing the sky while you are in a habitat counts that habitat for a quest with a
  `when` straight away, so making it rain at the Pond
  finishes "Make it rain, then visit the Pond." without leaving and coming back.
- Island feathers (appear only in one sky):
  - on the mountain peak, in snow;
  - under an acacia on the Savanna, at sunset;
  - by the Desert cacti, at night.
- Quiz feathers: one per animal (`quiz:<slug>`), as on Nature.

### 4.9 Ola on the island

- Ola waits on the beach by the Savanna on the first visit, waves, and says "Animals
  live all over the world. Tap a place to see who lives there!"
- Return visits: Ola stands in the last habitat visited: "Welcome back! Who will you
  meet today?"

## 5. The animals

Groups: M mammal, B bird, F fish, R reptile, A amphibian, I insect.
Toys: Feed = Feed it, Move = Make it move (gait in brackets), Hide = Hide it,
Grow = Grow up. 🫣 hidden, 🌙 night only, 🌧️ rain only.

| Habitat | Animal | Group | Toy | |
|---|---|---|---|---|
| Arctic | Polar bear | M | Feed | |
| | Arctic fox | M | Hide | 🫣 |
| | Walrus | M | Move (flop and swim) | |
| Snowy forest | Moose | M | Feed | |
| | Wolf | M | Move (run) | 🌙 |
| | Lynx | M | Hide | 🫣 |
| Mountains | Mountain goat | M | Move (climb) | |
| | Snow leopard | M | Hide | 🫣 |
| | Golden eagle | B | Move (fly) | |
| Woodland | Deer | M | Grow (fawn → deer) | |
| | Red fox | M | Feed | |
| | Hedgehog | M | Hide | 🫣 |
| | Owl | B | Grow (egg → owlet → owl) | 🌙 |
| Bamboo forest | Giant panda | M | Feed | |
| | Red panda | M | Hide | 🫣 |
| Pond | Duck | B | Grow (egg → duckling → duck) | |
| | Frog | A | Grow (eggs → tadpole → froglet → frog) | 🌧️ |
| | Turtle | R | Move (swim) | |
| | Dragonfly | I | Move (fly) | |
| Rainforest | Monkey | M | Move (swing) | |
| | Toucan | B | Feed | |
| | Sloth | M | Hide | 🫣 |
| | Jaguar | M | Move (swim) | 🌙 |
| | Butterfly | I | Grow (egg → caterpillar → chrysalis → butterfly) | |
| Savanna | Lion | M | Feed | |
| | Giraffe | M | Feed | |
| | Elephant | M | Grow (calf → elephant) | |
| | Zebra | M | Move (run) | |
| | Meerkat | M | Hide | 🫣 |
| Mangrove | Crocodile | R | Hide | 🫣 |
| | Mudskipper | F | Move (skip) | |
| | Kingfisher | B | Feed | |
| Desert | Camel | M | Move (walk) | |
| | Fennec fox | M | Feed | 🌙 |
| | Lizard | R | Hide | 🫣 |
| Outback | Kangaroo | M | Move (hop) | |
| | Koala | M | Feed | 🫣 |
| | Emu | B | Grow (egg → chick → emu) | |
| Antarctica | Emperor penguin | B | Grow (egg → chick → penguin) | |
| | Seal | M | Feed | |
| | Snow petrel | B | Hide | 🫣 |
| Cold sea | Blue whale | M | Feed | |
| | Narwhal | M | Move (swim) | 🫣 |
| Coral reef | Clownfish | F | Hide | |
| | Sea turtle | R | Move (swim) | |
| | Seahorse | F | Grow (dad carries the eggs → babies → seahorse) | |
| | Shark | F | Move (swim) | |

47 animals: 12 Feed, 15 Move, 11 Hide, 9 Grow; 12 hidden, 4 night, 1 rain.
This list is a starting point; facts writing in Parts 5b/5c may swap an animal if a
fact or toy does not work for children.

### 5.1 Animal models

- Built in code, low-poly and flat-shaded, in the soft Curiola palette (no neon, no
  pure red or white). Quality bar: as close to Ola as the size allows (clear
  silhouette, friendly face with eyes that have a highlight), not the prototype's
  placeholder shapes.
- 13 shared **body plans** (quad, bird, primate, hopper, seal, whale, fish, seahorse,
  reptile, turtle, frog, hedgehog, insect; birds include flying and penguin shapes), each with
  parameters (length, leg length, neck, head, ears, tail, patterns, extras such as
  antlers, mane, trunk, tusk, beak colour). Each animal is data: body plan +
  parameters + colours. This keeps 47 animals small in JS.
- Each animal has a small idle motion (breathing, a head turn, an ear flick, a tail
  swish; fliers circle, swimmers loop). Fliers and swimmers face the way they travel.
  It stops with reduced motion.
- The same model is used on the island (small) and on the animal page (close-up).

## 6. Animal page

Same layout and behaviour as a Nature thing page (v1 §8): 3D stage with Ola, HTML
facts, say-it, Did you know, three picture cards, sticker, Next to explore, grown-ups
tip, sources.

- **Stage:** the animal on a small round piece of its habitat (that habitat's ground
  colour and three of its props round the back, so none stands in front of the animal;
  the top stays flat, so the animal stands level). Sea
  animals get a sea plinth with a sand bank for Ola, as the Ocean thing does. Every
  animal is scaled to the stage (about 1.8 tall or 2.7 long, whichever comes first) and
  stands three-quarters on, looking left, away from Ola; fliers hover over the plinth
  and swimmers float at the water line.
- **Facts additions:** a line with "🏠 Lives in: Savanna · 🍽️ Eats: meat ·
  🐾 Group: mammal". "Next to explore" suggests animals from the same habitat or
  with the same toy idea.
- **Breadcrumb:** `🌍 Earth › 🐾 Animals › 🌾 Savanna › Lion`; the green button says
  "↩ Back to Savanna".

### 6.1 The four shared toys

Every toy works with one finger or the keyboard, finishes in under ~20 s, has a clear
done moment (visual burst + sticker) and a calmer version for reduced motion. Wrong
moves get a gentle Ola hint (at most every 8 s), never a fail state. The toy's choices
are buttons under the stage (dragging the stage still spins it).

- The three choices of Feed it and Hide it get their own row of buttons above Spin and
  Look inside.
- **🍽️ Feed it.** Three food buttons (emoji + word), one right, two wrong (for
  example Lion: 🍖 meat ✓, 🌿 grass, 🍌 fruit). Right: the food flies to the animal,
  it munches, the tummy meter fills a third. Wrong: it sniffs and turns away, Ola
  hints ("Lions hunt other animals."). Three right feeds = full = done. The choices
  reshuffle after each feed.
- **🏃 Make it move.** One button named for the gait ("Hop!", "Swim!", "Fly!"). Each
  press, or holding it, moves the animal along a short curved track on its plinth in
  its own way (the body plan knows hop, run, walk, climb, swing, fly, swim, skip,
  flop). A meter shows how far it is; at the flag = done, and it does a happy move.
- **🫥 Hide it.** Three ground buttons (for example ❄️ snow, 🌿 grass, 🪨 rocks). The
  plinth ground and props change to that place. On the right one the animal blends in
  (its colours match; it is hard to see, and a 👀 outline shows where it is) = done.
  On a wrong one it stands out and Ola hints ("Look at its fur colour.").
- **🐣 Grow up.** One button, "Grow!", steps through the life-cycle stages in data
  (2–4 stages, for example egg → chick → penguin). Each stage is a model: an egg (shared),
  a baby (the adult's body plan with a bigger head, shorter legs and softer colours) or
  a special shape (tadpole, caterpillar, chrysalis). The last stage = done.

### 6.2 Look inside

The animal turns see-through (glass look, like Ola's goggle lenses), and simple inner
parts show: a backbone or outer shell, and the breathing parts (lungs, gills, skin).

- **Steps 1–2 come from its group** (shared text and inner parts, one set per group):

| Group | Step 1 | Step 2 |
|---|---|---|
| Mammal | A backbone holds it up inside. | Warm blood and lungs; babies drink milk. |
| Bird | It has light bones, a backbone and a beak with no teeth. | Feathers keep it warm, and it lays eggs. |
| Fish | Gills take air from the water. | Fins and a backbone help it swim. |
| Reptile | Dry, scaly skin keeps water in. | It warms up in the sun; lungs breathe air. |
| Amphibian | It starts life in water. | It can breathe through its wet skin. |
| Insect | Six legs and three body parts. | A hard shell outside, no bones inside. |

- **Step 3 is its own special thing** (in the animal's data, with a marker on the
  model), for example Giraffe: "Its long neck has 7 bones, just like yours!"; Camel:
  "Its hump stores fat for long trips."
- Then the quick quiz (3 answers, gentle hint) and a golden feather, as on Nature.
- The bird steps do not say "hollow bones help it fly": penguins and emus cannot fly.
- The glass animal stays on its plinth and shows 1.5 times bigger, so its parts spread
  out (Ola steps back to make room; the widest fliers, such as the eagle, butterfly and
  dragonfly, show about 1.25 times bigger so they stay clear of her); on the stage the three steps are numbered dots (the words are in the numbered list
  beside it). The own step's spot is named, not given as coordinates: `"at": "neck"`
  (head, eyes, ears, nose, beak, neck, back, belly, legs, feet, tail, wings, fins, shell,
  hump, trunk, tusks, antlers, mane, spikes); every body plan names those parts.

## 7. Content model

### 7.1 Section

`content/sections/animals.json` (status `open`). The `island` block gains a `kind`:

```json
{
  "id": "animals", "name": "Animals", "emoji": "🐾", "status": "open",
  "island": {
    "kind": "habitats",
    "portraitTurn": 90,
    "home": { "habitat": "savanna" },
    "habitats": [
      {
        "id": "savanna", "name": "Savanna", "emoji": "🌾",
        "at": [0.9, 1.9], "ground": "#dcc66c", "relief": "plain", "props": "acacia",
        "about": "Hot and grassy, with a few tall trees."
      },
      { "id": "reef", "name": "Coral reef", "emoji": "🐠", "at": [4.8, 7.4], "sea": true, "props": "coral", "about": "…" }
    ]
  },
  "quests": [ … ], "feathers": [ … ],
  "things": ["polar-bear", "arctic-fox", "…"]
}
```

Nature's island gets `"kind": "river"` (the default when missing), so it is unchanged.

A habitat may set `"the": false` when its name takes no "the": Ola says "Welcome to
Antarctica!", not "the Antarctica" (Antarctica is the only one so far). Clues in the
Field guide follow the same rule.

### 7.2 Animal

Refined in the Part 5b plan: the page files live in `content/things/animals/<slug>.json`
(Nature's stay in `content/things/`), because the browser bundle reads each Nature thing's
`island` from every file in `content/things/`. The page's toy (kind and choices) and its own
Look inside spot reach the 3D stage through the page's HTML, like the quiz answer and toy
labels do, so no page text is bundled.

Refined in the Part 5a plan: the island data (name, emoji, group, eats, the one-line fact,
body, `hidden`, `when`, `moves`) lives in `content/animals/<slug>.json`, and each habitat
lists its animals (`habitats[].animals`); an animal belongs to exactly one habitat. Part 5b
adds the page text as `content/things/<slug>.json` with the same slug. The shape below
shows all the fields of one animal together, as the page sees them:

`content/things/<slug>.json`: the v1 thing fields, with `habitat` and `animal`
instead of `island`, a `toy` with a `kind`, and only the special step in `inside`:

```json
{
  "slug": "lion", "name": "Lion", "emoji": "🦁", "section": "animals",
  "keywords": ["lion", "big cat", "pride"],
  "sayIt": "LY·un", "description": "…", "lead": "…", "didYouKnow": "…",
  "cards": [ …3… ],
  "habitat": "savanna",
  "animal": {
    "group": "mammal", "eats": "meat",
    "line": "Lions live in family groups called prides.",
    "body": { "plan": "quad", "color": "#d9a24e", "size": 1.15, "mane": "#9a5a2a" },
    "hidden": { "hint": "…" },
    "when": { "time": "night" }
  },
  "toy": {
    "kind": "feed", "label": "Feed it", "icon": "🍽️",
    "choices": [
      { "icon": "🍖", "label": "Meat", "right": true },
      { "icon": "🌿", "label": "Grass" },
      { "icon": "🍌", "label": "Fruit" }
    ],
    "hint": "Lions hunt other animals.", "cheer": "Yum!", "done": "You fed the lion!"
  },
  "inside": [{ "title": "Big paws", "text": "…", "at": [0.3, 0.1, 0] }],
  "quiz": { … }, "grownUps": "…", "next": ["giraffe", "zebra", "meerkat"], "sources": ["…"]
}
```

- A hide choice names its `ground`: `snow`, `rocks`, `grass`, `leaves`, `forest`, `sand`,
  `water` or `anemone`. On the right one the ground takes on some of the animal's colour,
  the animal turns see-through, and a dashed ring and a 👀 show where it is.
- `toy.kind` is `feed` (3 `choices`, one `right`), `move` (`gait`), `hide`
  (3 `choices` naming grounds, one `right`) or `grow` (2–4 `stages`).
- `hidden` and `when` are optional.
- `content/animal-groups.json` holds the six groups: name, emoji, the two shared
  inside steps, and which inner parts to show.
- Schema rules (build fails otherwise): `habitat` exists in the section; a `feed` or
  `hide` toy has exactly one right choice; Nature things still need `island`; animals
  need `habitat` and `animal`; `inside` has 1 item for animals and 3 for Nature things.

## 8. Architecture

```
src/
  scenes/index.js         picks the island scene from the section's island kind
  habitats/               the Animals island (new)
    land.js               habitat centres, weights, relief functions, heights
    ground.js             the blended heightfield mesh + colours
    props.js              habitat props, merged into few meshes
    layout.js             animal spots, Ola's spot
  scenes/habitats.js      the Animals island scene: pins, glide to a habitat, Ola's flight
  app/animals.js          what Ola says in habitats, and the Field guide rows
  animals/                shared by the island and the animal page (new)
    plans.js              body plans (quad, bird, fish, …) → one painted geometry per animal
    motion.js             idle poses (stand, hop, fly, swim)
    herd.js               all island animals in one BatchedMesh
    toys/feed.js, move.js, hide.js, grow.js
    inside.js             glass look + group inner parts + special marker
  ui/field-guide.js       the Field guide panel
content/sections/animals.json, content/animals/<animal>.json (5a), content/things/<animal>.json and
content/animal-groups.json (5b)
```

- The Nature island code (river, boat, docks) stays as it is and runs only for
  `kind: "river"`. The two kinds share the tile, sea, sky (weather and time of day),
  labels, bubble, quest card, rotate control, Ola and feathers.
- Animal pages reuse `scenes/thing.js`; for `section: "animals"` it builds the animal
  model, the habitat plinth, the toy from `toy.kind` and Look inside from the group.
- Progress adds `met: []` (animal slugs): tapping an animal or finding a hidden one
  meets it. Old saves stay valid (missing = empty). Quests on a habitats island may list
  habitats (counted when visited) and animals (counted when met).
  `found: []` (hidden animals spotted on the island, by tapping their 👀): visiting a
  hidden animal's page meets it but does not find it, so it stays hidden on the island
  and does not count toward a quest until its 👀 is tapped. A save without `found`
  starts it from its `met` list.
- **Lazy loading:** the habitats chunk loads on `/animals/…`; animal toys load with the
  animal page.
- **Performance:** ≤ 300 KB first-load JS (gzip). Island ≤ 60 draw calls in all skies
  (camera pass; shadows not counted). To fit 47 animals: all props are merged into a
  few vertex-coloured meshes, and every animal is one instance of a single `BatchedMesh`
  (one draw call) with its own pose each frame (breathing, looking around, hopping,
  flying, swimming); taps find the animal by its batch id. Measured in the Part 5a
  plan: 13–19 draw calls in all skies, 243.6 KB first-load JS. A unit test holds the
  budget, as on Nature.
- **Earth:** Animals loses its clouds and gets its landmarks (giraffe, acacia) from
  the new models; the dive unrolls into the Animals island.

## 9. Screens, accessibility and fallback

- Phones: the island starts turned by `portraitTurn`; the habitat zoom fits the
  habitat to the narrow side; tags and pins stay ≥ 44 px.
- Pins, name tags and 👀 tags are real buttons or links in the DOM, reachable by Tab;
  Enter does what a tap does. Toys and quizzes work by keyboard.
- Without WebGL or JS: `/animals/` lists the habitats, each habitat page lists its
  animals, each animal page is complete HTML with a fallback picture
  (`public/fallback/<slug>.webp`, made by `npm run pictures`).
- Ola's bubbles stay `aria-live="polite"`. Colour never carries meaning alone (hidden
  tags use 👀, met tiles use the name).

## 10. Testing

- **Unit:** schemas (section kinds, animal fields, toy rules, one right choice);
  habitat weights sum to 1 and each habitat centre is its own (weight ≥ 0.9); every
  animal spot is inside its habitat (weight ≥ 0.7), on land (or in the sea for sea
  habitats) and clear of props; props are well inside their habitat; `when` filtering;
  `met` and Field guide counts; toy logic for all four kinds (right/wrong, done,
  reshuffle, stage order); draw calls ≤ 60 in all skies.
- **Build check:** every habitat and animal route exists and has its text with JS off;
  `/list/` has every animal under its habitat.
- **Browser (Playwright):** Earth → Animals dive; tap a pin → habitat URL, Back →
  whole island; find a hidden animal; night brings the Owl; an animal page for each toy
  kind reaches done; Look inside shows 3 steps; reduced motion uses fades; fallback
  without WebGL.
- **Visual review** by Murphy at each part's end: island in 4 times × 3 weathers, a
  few habitats up close, one page per toy kind, phone and desktop.

## 11. Build parts

Each part gets its own plan, branch and PR.

- **5a Animals island.** Section kind `habitats`; blended ground, relief and props;
  icon pins; habitat zoom, habitat routes and pages; Ola's flights; all 47 animal
  models with idle motion; hidden and `when` animals; tapping an animal shows its
  fact line; `met` + Field guide panel; quests and island feathers; Earth opens
  Animals; draw-call budget.
- **5b Animal pages.** The animal page (habitat plinth, facts additions, breadcrumb,
  back to habitat); Look inside with the six group sets and the special marker; quiz;
  the Feed it and Hide it toys; facts, quizzes and Look inside content for all 47
  animals (animals with Move or Grow show no toy button yet); tapping an animal on the
  island opens its page.
- **5c Finish.** The Make it move and Grow up toys (gaits, baby and special stage
  models); fallback pictures; habitats in search results (animals are searchable from
  5b, through their `keywords`); final visual pass. Search cannot target a habitat
  yet: when habitats join the results, `tripHops` in `src/app/search.js` needs an
  `if (target.level === 'habitat')` branch (section first, then the glide).

## 12. Out of scope

- Sounds and animal calls (the Sound task comes later; a "Hear it" toy can join then).
- A vehicle for the Animals island; the balloon hop between sections (trips between
  sections still go through Earth).
- More habitats and animals beyond this list (the data model allows them).
- Dig deeper / grown-up layers.
