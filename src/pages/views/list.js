import { esc, crumbTrail } from '../html.js';
import { sectionsInOrder } from '../../content/order.js';
import { thingLinks } from './section.js';

export function listView(route, content, base) {
  const groups = sectionsInOrder(content.sections)
    .filter((s) => s.status === 'open')
    .map((s) => {
      const title = `<h2><span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}</h2>`;
      if (s.island?.kind !== 'habitats') return `<section class="list-section">${title}<ul class="things">${thingLinks(s.things, content, base)}</ul></section>`;
      // A habitats island lists its animals by habitat.
      const habitats = s.island.habitats
        .map((h) => `<h3 class="list-habitat"><a href="${esc(base)}${esc(s.id)}/${esc(h.id)}/"><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</a></h3>
<ul class="things">${thingLinks(h.animals, content, base)}</ul>`)
        .join('');
      return `<section class="list-section">${title}${habitats}</section>`;
    })
    .join('');
  return {
    title: 'All things · Curiola',
    description: 'Every thing in Curiola, in one simple list.',
    crumbs: crumbTrail([{ icon: '🌍', label: 'Earth', href: base }, { label: 'All things' }]),
    body: `<h1>All things</h1>${groups}`,
  };
}
