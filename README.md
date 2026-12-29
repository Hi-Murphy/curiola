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
