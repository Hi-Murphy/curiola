import { layout } from './layout.js';
import { earthView } from './views/earth.js';
import { sectionView } from './views/section.js';
import { habitatView } from './views/habitat.js';
import { thingView } from './views/thing.js';
import { listView } from './views/list.js';
import { notFoundView } from './views/not-found.js';

const VIEWS = {
  earth: earthView,
  section: sectionView,
  habitat: habitatView,
  thing: thingView,
  list: listView,
  'not-found': notFoundView,
};

/** Render a full HTML document for a route. */
export function renderPage(route, content, { base, scripts, styles }) {
  const view = VIEWS[route.kind];
  if (!view) throw new Error(`No view for route kind "${route.kind}"`);
  return layout({
    ...view(route, content, base),
    base,
    scripts,
    styles,
    data: { level: route.kind, section: route.section, slug: route.slug },
  });
}
