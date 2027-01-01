import { esc, crumbTrail } from '../html.js';
import { place } from '../../app/animals.js';

/** A habitat on a habitats island (spec Animals §3): what it is like, and who lives there. */
export function habitatView(route, content, base) {
  const s = content.sections[route.section];
  const h = s.island.habitats.find((item) => item.id === route.slug);
  const sectionHref = `${base}${s.id}/`;
  const animals = h.animals
    .map((slug) => content.animals[slug])
    .map((a) => `<li class="thing-link"><span aria-hidden="true">${esc(a.emoji)}</span> ${esc(a.name)}</li>`)
    .join('');
  return {
    title: `${h.name} · ${s.name} · Curiola`,
    description: `${h.about} Meet the animals that live in ${place(h)}.`,
    crumbs: crumbTrail([
      { icon: '🌍', label: 'Earth', href: base },
      { icon: s.emoji, label: s.name, href: sectionHref },
      { icon: h.emoji, label: h.name },
    ]),
    actions: `<a class="pill back" href="${esc(sectionHref)}">↩ Whole island</a>`,
    body: `<span class="kicker">${esc(s.emoji)} ${esc(s.name)}</span>
<h1><span aria-hidden="true">${esc(h.emoji)}</span> ${esc(h.name)}</h1>
<p class="lead">${esc(h.about)}</p>
<h2 class="things-title">Who lives here</h2>
<ul class="things">${animals}</ul>`,
  };
}
