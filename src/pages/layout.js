import { esc } from './html.js';

/** The HTML shell shared by every page. `body`, `crumbs` and `actions` are trusted HTML. */
export function layout({ title, description, base, scripts, styles, data, crumbs, actions = '', body }) {
  const dataAttrs = Object.entries(data)
    .filter(([, value]) => value)
    .map(([key, value]) => ` data-${key}="${esc(value)}"`)
    .join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="icon" href="${esc(base)}favicon.svg" type="image/svg+xml">
<script>document.documentElement.classList.add('js');if(!/[?&]nowebgl/.test(location.search))document.documentElement.classList.add('webgl')</script>
${styles.map((href) => `<link rel="stylesheet" href="${esc(href)}">`).join('\n')}
${scripts.map((src) => `<script type="module" src="${esc(src)}"></script>`).join('\n')}
</head>
<body${dataAttrs}>
<a class="skip" href="#panel">Skip to content</a>
<header class="bar">
  <a class="logo" href="${esc(base)}"><span class="logo-mark" aria-hidden="true">C</span><span class="logo-text">Curiola</span></a>
  <nav class="crumbs" aria-label="Breadcrumb">${crumbs}</nav>
  <div class="bar-actions">${actions}</div>
  <a class="pill search-link" href="${esc(base)}list/"><span aria-hidden="true">🔍</span> <span class="pill-text">Search</span></a>
  <button type="button" class="pill search-btn" aria-expanded="false" aria-controls="search" hidden><span aria-hidden="true">🔍</span> <span class="pill-text">Search</span></button>
  <button type="button" class="pill passport-btn" aria-expanded="false" aria-controls="passport" hidden><span aria-hidden="true">🛂</span> <span class="pill-text">Passport</span></button>
</header>
<section id="passport" class="passport" aria-label="Explorer passport" hidden></section>
<div id="search" class="search-panel" hidden></div>
<div class="world">
  <div id="stage" aria-hidden="true"></div>
  <div id="overlay"></div>
</div>
<main id="panel" tabindex="-1">${body}</main>
</body>
</html>
`;
}
