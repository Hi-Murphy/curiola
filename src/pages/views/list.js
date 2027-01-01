import { esc, crumbTrail } from '../html.js';
import { sectionsInOrder } from '../../content/order.js';
import { habitatLinks } from './section.js';

export function listView(route, content, base) {
  const groups = sectionsInOrder(content.sections)
    .filter((s) => s.status === 'open')
    .map((s) => {
      // A habitats island lists its habitats; other islands list their things.
      const items = s.island?.kind === 'habitats'
        ? habitatLinks(s, base)
        : s.things
          .map((slug) => content.things[slug])
          .map(
            (t) =>
              `<li><a class="thing-link" href="${esc(base)}things/${esc(t.slug)}/"><span aria-hidden="true">${esc(t.emoji)}</span> ${esc(t.name)}</a></li>`,
          )
          .join('');
      return `<section class="list-section"><h2><span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}</h2><ul class="things">${items}</ul></section>`;
    })
    .join('');
  return {
    title: 'All things · Curiola',
    description: 'Every thing in Curiola, in one simple list.',
    crumbs: crumbTrail([{ icon: '🌍', label: 'Earth', href: base }, { label: 'All things' }]),
    body: `<h1>All things</h1>${groups}`,
  };
}
