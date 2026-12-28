import { esc, crumbTrail } from '../html.js';

export function notFoundView(route, content, base) {
  return {
    title: 'Page not found · Curiola',
    description: 'This page does not exist.',
    crumbs: crumbTrail([{ icon: '🌍', label: 'Earth', href: base }, { label: 'Lost' }]),
    body: `<h1>Oops! Ola got lost.</h1>
<p class="lead">We couldn’t find that page.</p>
<p><a class="pill" href="${esc(base)}">🌍 Back to Earth</a></p>`,
  };
}
