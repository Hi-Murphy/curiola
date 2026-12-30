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

Sections describe a place on the Earth home: `realm` is `earth` (with a `globe` position, size and colour, plus `landmarks` shown from orbit) or `space` (with a `body`: `moon` or `station`). `order` sets the order in lists and the passport. Places with `"status": "soon"` sit under clouds until they open.

Open sections also have an `island`: `river` is a list of `[x, z]` points from the mouth to the spring, and `docks` are either `{ "coast": <angle in degrees> }` (0 = east, 90 = south toward the viewer) or `{ "river": <0..1 along the river> }`, with exactly one `"home": true`. A thing's `island` is `{ x, z }` on that island (the tile runs from −6.8 to 6.8), plus optional `dock` (sail to this dock), `stand` (`{ x, z }` where Ola stands, for things in the sea or the air) and `turn` (model rotation in degrees).

A section can also have `quests` (`{ id, text, things, count?, when? }`: open `count` of the listed things — all of them by default — while the weather and time match `when`, e.g. `{ "weather": "rain" }` or `{ "time": "night" }`) and hidden `feathers` (`{ id, x, y, z, when }`, shown only in that weather or time). The island's `props` place the snowman (`snowman: { x, z }`) and the dock lantern (`lantern: { x, z }`).

Island motion: a thing model's moving pieces are `part`s in `src/island/models.js` (`motion` names a loop in `src/island/idle.js`); decor foliage sways via `sway()` in `src/island/wind.js`; Ola's idle motion is `src/actors/ola-motion.js`. Sky changes ease over 1.5 s (`src/island/sky-blend.js`). With `prefers-reduced-motion`, nothing idles and sky changes are instant.

Thing pages: `src/scenes/thing.js` stands a thing on a plinth (`src/things/plinth.js`) with Ola. Each thing is scaled to fit the stage (`fitModel`, using `restingSize` from `src/island/models.js`, which leaves out the bird and butterfly that roam around a thing; a toy that starts small reports its full `size`); a thing out at sea gets a round sea plinth and a small sand bank for Ola instead of grass. A thing with its own toy has a lazy module in `src/things/` (registered in `src/things/index.js`, which also describes the module contract); pieces the toys share are in `src/things/parts.js`; the others use their island model. A toy is tapped, held (`hold`), played with two buttons (`two`) or with a slider (`slide`), can walk its button through stages (`stage`, the Rock's Break, Press, Heat) and can ask Ola for a hint. Toy words, hints, step titles and the quiz live in the page HTML (`src/pages/views/thing.js`); `src/app/thing-page.js` wires the stage buttons (`src/ui/thing-controls.js`), Look inside, the quiz feather and the sticker. The quiz and the sticker line work without WebGL. Without WebGL a thing page shows its picture from `public/fallback/<slug>.webp`. `npm run pictures` makes them again: it opens each thing page with `?shot` (the island model, no toy) in Chromium and saves the stage; commit the results.

Search: `src/app/search.js` finds things by name or by their `keywords` (in the content) and plans the hops of a search trip (out to the island, up to Earth, down, on to the thing); `src/ui/search.js` is the header panel; `main.js` walks the hops with the router, so each hop is a trip the app already plays, and a Back press ends the trip (`router.navigate` resolves `false` when overtaken). With reduced motion or without the 3D stage it goes straight there. Without JavaScript the 🔍 pill links to `/list/`.

Draw calls: `drawCalls()` (`src/core/draw-calls.js`) counts what the camera draws, and `tests/unit/draw-calls.test.js` holds the island to 60 in all 12 skies. To stay inside it, `mergeByMaterial(group, { paint: true })` (`src/core/merge.js`) puts plain colours into vertex colours so pieces that differ only in colour become one mesh (soften the group first). On narrow screens the island starts turned by its section's `island.portraitTurn`.
