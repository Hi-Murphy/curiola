import { sectionsInOrder } from '../content/order.js';

export const NOT_FOUND = Object.freeze({ kind: 'not-found', path: '/404.html' });

/** Every page the site builds, in a stable order. "Soon" sections get no page. */
export function listRoutes(content) {
  const routes = [{ kind: 'earth', path: '/' }];
  for (const s of sectionsInOrder(content.sections)) {
    if (s.status !== 'open') continue;
    routes.push({ kind: 'section', path: `/${s.id}/`, section: s.id });
    if (s.island?.kind !== 'habitats') continue;
    for (const h of s.island.habitats) routes.push({ kind: 'habitat', path: `/${s.id}/${h.id}/`, section: s.id, slug: h.id });
  }
  for (const t of Object.values(content.things)) {
    routes.push({ kind: 'thing', path: `/things/${t.slug}/`, section: t.section, slug: t.slug });
  }
  routes.push({ kind: 'list', path: '/list/' });
  return routes;
}

/** Match a URL pathname (including the base path) to a route, or null. */
export function routeFromPath(pathname, routes, base = '/') {
  if (`${pathname}/` === base) return routes.find((r) => r.path === '/') ?? null;
  if (!pathname.startsWith(base)) return null;
  let path = `/${pathname.slice(base.length)}`.replace(/(^|\/)index\.html$/, '$1');
  if (!path.endsWith('/')) path += '/';
  return routes.find((r) => r.path === path) ?? null;
}

/** Output file for a route, relative to the build folder. */
export function routeFile(route) {
  return route.path.endsWith('.html') ? route.path.slice(1) : `${route.path.slice(1)}index.html`;
}
