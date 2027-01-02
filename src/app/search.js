// Search (spec §10): what can be found, how well it fits a query, and the pages a search trip passes through.
import { thingsOf } from '../content/order.js';

const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const words = (text) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** The page for a route: Earth, a section's island or a thing. */
export function hrefFor(route, base) {
  if (route.level === 'thing') return `${base}things/${route.slug}/`;
  if (route.level === 'section') return `${base}${route.section}/`;
  if (route.level === 'habitat') return `${base}${route.section}/${route.slug}/`;
  return base;
}

/**
 * Everything search can find: the things of open sections (in section order), then every place.
 * @param sections in display order (sectionsInOrder)
 * @param things by slug, with keywords (THINGS)
 */
export function searchItems(sections, things, base) {
  const items = [];
  for (const s of sections) {
    if (s.status !== 'open') continue;
    for (const slug of thingsOf(s)) {
      const t = things[slug];
      if (!t) continue;
      items.push({
        kind: 'thing', id: t.slug, section: s.id, name: t.name, emoji: t.emoji, keywords: t.keywords ?? [],
        note: s.name, href: hrefFor({ level: 'thing', slug: t.slug }, base),
      });
    }
  }
  for (const s of sections) {
    const open = s.status === 'open';
    items.push({
      kind: 'place', id: s.id, section: s.id, name: s.name, emoji: s.emoji, keywords: [], open,
      note: open ? 'Place' : 'Soon', href: open ? hrefFor({ level: 'section', section: s.id }, base) : null,
    });
  }
  return items;
}

/** How well `query` fits an item: 0 the name starts with it, 1 a word in the name does, 2 a search word does; null when nothing does. */
export function matchScore(item, query) {
  const q = fold(query);
  if (!q) return null;
  if (fold(item.name).startsWith(q)) return 0;
  if (words(item.name).some((w) => w.startsWith(q))) return 1;
  if (item.keywords.some((k) => words(k).some((w) => w.startsWith(q)) || fold(k).startsWith(q))) return 2;
  return null;
}

/** Items that fit `query`, best first (ties keep their order). An empty query lists every thing, for browsing. */
export function findMatches(items, query) {
  if (!fold(query)) return items.filter((i) => i.kind === 'thing');
  return items
    .map((item, index) => ({ item, index, score: matchScore(item, query) }))
    .filter((m) => m.score !== null)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .map((m) => m.item);
}

const same = (a, b) => a.level === b.level && a.section === b.section && a.slug === b.slug;

/**
 * The pages a search trip passes through to reach `target`, each one a trip the app already plays:
 * out to the thing's island, up to Earth when the section changes, down to the island, on to the thing.
 * Empty when already there. From a page without trips (the list, 404), straight to the target.
 */
export function tripHops(from, target) {
  if (same(from, target)) return [];
  if (!['earth', 'section', 'habitat', 'thing'].includes(from.level)) return [target];
  const hops = [];
  let here = from;
  const go = (route) => {
    hops.push(route);
    here = route;
  };
  if (here.level === 'thing') go({ level: 'section', section: here.section });
  if (here.level === 'habitat' && target.level !== 'earth' && here.section === target.section) go({ level: 'section', section: here.section });
  if ((here.level === 'section' || here.level === 'habitat') && (target.level === 'earth' || here.section !== target.section)) go({ level: 'earth' });
  if (here.level === 'earth' && target.level !== 'earth') go({ level: 'section', section: target.section });
  if (target.level === 'thing') go(target);
  return hops;
}
