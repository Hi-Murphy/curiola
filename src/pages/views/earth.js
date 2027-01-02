import { esc, crumbTrail } from '../html.js';
import { sectionsInOrder, thingsOf } from '../../content/order.js';

function placeItem(s, base) {
  const label = `<span aria-hidden="true">${esc(s.emoji)}</span> ${esc(s.name)}`;
  if (s.status !== 'open') return `<li><span class="place soon">${label}<small>soon</small></span></li>`;
  const n = thingsOf(s).length;
  const count = `${n} ${s.island?.kind === 'habitats' ? 'animal' : 'thing'}${n === 1 ? '' : 's'}`;
  return `<li><a class="place" href="${esc(base)}${esc(s.id)}/">${label}<small>${count}</small></a></li>`;
}

export function earthView(route, content, base) {
  const places = (realm) =>
    sectionsInOrder(content.sections)
      .filter((s) => s.realm === realm)
      .map((s) => placeItem(s, base))
      .join('');
  return {
    title: 'Curiola · An adventurer’s encyclopedia',
    description:
      'Spin the Earth, fly down with Ola the owl and explore volcanoes, rainbows and more. A 3D encyclopedia for kids.',
    crumbs: crumbTrail([{ icon: '🌍', label: 'Earth' }]),
    body: `<figure class="fallback"><span class="fallback-art" role="img" aria-label="Earth">🌍</span></figure>
<h1>Explore the world with Ola</h1>
<p class="lead">Pick a place on Earth and we’ll fly there!</p>
<h2 class="places-title">On Earth</h2>
<ul class="places">${places('earth')}</ul>
<h2 class="places-title">In space</h2>
<ul class="places">${places('space')}</ul>`,
  };
}
