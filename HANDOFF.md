# Curiola — Handoff

_Last updated: 2026-12-27_

## What this is

A website that holds many things from the world, presented in 3D. Audience:
children's education. **Three.js is the core of the experience.**

## Decisions already made

| Decision | Value |
|---|---|
| Name | **Curiola** (repo, package, site title) |
| Tagline | "An adventurer's encyclopedia of things in this world." |
| Stack | Vanilla Three.js + Vite. Static site, no server runtime. |
| Hosting | GitHub Pages, deployed by GitHub Actions on push to `main` |
| Repo visibility | public (Pages needs it without a paid plan) |

Don't reach for React Three Fiber unless there is a concrete reason — vanilla
Three.js is the simplest thing that can work.

## Deploy strategy (GitHub Actions)

Two jobs, triggered on push to `main` (and `workflow_dispatch`):

1. `build` — `npm ci` → `npm run build` → `actions/upload-pages-artifact` with `path: dist`
2. `deploy` — `actions/deploy-pages` (needs `pages: write`, `id-token: write`, environment `github-pages`)

Pitfalls:

- Vite `base` must match where Pages serves it. Default Pages URL is
  `https://hi-murphy.github.io/curiola/`, so set `base: '/curiola/'` in
  `vite.config.*`. With a custom domain, change it to `'/'`.
- Pages source must be set to **GitHub Workflow** in the repo settings (API:
  `build_type: workflow`) — with `deploy-pages` that is the only valid source.
- No SPA rewrite rule exists on Pages. Every route must be a real HTML file
  (see the next section) — that is a feature here, not a limitation.

## Constraint: Three.js is the enhancement layer, not the content store

Three.js draws into a `<canvas>`. Search engines, screen readers and text
selection cannot see anything inside it. So:

1. **Content lives in HTML.** Every "thing" (name, image, facts) must be real DOM
   text that renders without the canvas. No facts stored only inside a
   `.glb`/`.gltf`.
2. **One canonical URL per thing** (e.g. `/things/volcano`) with its own `<title>`
   and meta description, so it is linkable and indexable.
3. **WebGL fallback.** If WebGL is missing or slow, render the plain HTML page
   (image + text) — never a blank box.
4. **Performance budget for cheap school tablets:** ≤ ~300 KB JS gzipped;
   textures ≤ 1024 px and compressed; few models per scene;
   `devicePixelRatio` capped at 2; pause rendering when offscreen
   (`IntersectionObserver`).
5. **Accessibility.** Canvas is `aria-hidden` with a text alternative;
   keyboard-navigable facts; respect `prefers-reduced-motion`.
6. **Static only.** Content is JSON/MD compiled at build time (Vite) — no server
   runtime, because it ships on GitHub Pages.

## Suggested shape (not prescriptive)

```
content/things/<slug>.json   # source of truth, one file per thing
src/scenes/                  # Three.js scenes
src/render/                  # HTML page generation per thing
.github/workflows/deploy.yml # build + deploy-pages
```

## Open questions

1. What fields describe a "thing"? (name, image, short fact, longer description, category, 3D asset?)
2. Are 3D assets authored models, or is the 3D layer procedural at first (primitives/code, no `.glb`)?
3. How many things ship in v1, and under which categories?

## What the agent needs from Murphy

1. Vite + vanilla Three.js vs React Three Fiber — **default: vanilla**.
2. Content source of truth: JSON in the repo vs Markdown notes — **default: JSON in repo**.
3. v1 scope: how many things, which categories — **default: 10 things, 1 category**.
4. 3D assets: authored models vs procedural-only for v1 — **default: procedural first**.

## What Murphy should validate

1. `https://github.com/Hi-Murphy/curiola` exists, public.
2. First push to `main` runs the Actions workflow green and the site loads at
   `https://hi-murphy.github.io/curiola/`.
3. View-source of a thing page shows its text as real HTML (the SEO/a11y rule), not
   an empty `<canvas>`.
