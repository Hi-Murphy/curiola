import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';
import { loadContent } from '../../src/content/load.js';
import { listRoutes, NOT_FOUND } from '../../src/pages/routes.js';
import { renderPage } from '../../src/pages/render.js';

const content = loadContent(resolve('content'));
const routes = listRoutes(content);
const route = (kind) => routes.find((r) => r.kind === kind && (kind !== 'thing' || r.slug === 'volcano'));
const opts = { base: '/curiola/', scripts: ['/curiola/assets/main.js'], styles: ['/curiola/assets/main.css'] };
const render = (r, c = content) => renderPage(r, c, opts);

describe('renderPage', () => {
  it('links the script and stylesheet on every page', () => {
    for (const r of [...routes, NOT_FOUND]) {
      const html = render(r);
      expect(html).toContain('<script type="module" src="/curiola/assets/main.js"></script>');
      expect(html).toContain('<link rel="stylesheet" href="/curiola/assets/main.css">');
      expect(html).toContain('<div id="stage" aria-hidden="true"></div>');
      expect(html).toContain(`data-level="${r.kind}"`);
    }
  });

  it('wraps the stage and the overlay in .world and adds the passport', () => {
    const html = render(route('earth'));
    expect(html).toContain('<div class="world">\n  <div id="stage" aria-hidden="true"></div>\n  <div id="overlay"></div>\n</div>');
    expect(html).toContain('class="pill passport-btn" aria-expanded="false" aria-controls="passport" hidden>');
    expect(html).toContain('<section id="passport" class="passport" aria-label="Explorer passport" hidden></section>');
    expect(html).toContain('<a class="pill search-link" href="/curiola/list/"><span aria-hidden="true">🔍</span> <span class="pill-text">Search</span></a>');
    expect(html).toContain('<button type="button" class="pill search-btn" aria-expanded="false" aria-controls="search" hidden>');
    expect(html).toContain('<div id="search" class="search-panel" hidden></div>');
  });

  it('marks the page as WebGL-capable before the stylesheet loads, so the layout does not jump', () => {
    const html = render(route('thing'));
    const script = html.indexOf("<script>document.documentElement.classList.add('js');if(!/[?&]nowebgl/.test(location.search))document.documentElement.classList.add('webgl')</script>");
    expect(script).toBeGreaterThan(-1);
    expect(script).toBeLessThan(html.indexOf('<link rel="stylesheet"'));
  });

  it('renders Earth with places on Earth and in space, in order', () => {
    const html = render(route('earth'));
    expect(html).toContain('<h1>Explore the world with Ola</h1>');
    expect(html).toContain('href="/curiola/nature/"');
    expect(html).toContain('href="/curiola/animals/"');
    expect(html).toContain('City<small>soon</small>');
    expect(html).not.toContain('href="/curiola/city/"');
    expect(html.indexOf('Nature')).toBeLessThan(html.indexOf('Animals'));
    expect(html).toContain('<h2 class="places-title">In space</h2>');
    expect(html).toContain('Moon<small>soon</small>');
    expect(html).toContain('role="img" aria-label="Earth"');
    expect(html).toContain('Animals<small>47 animals</small>');
    expect(html).toContain('Nature<small>10 things</small>');
    expect(html).toContain('<span aria-current="page"><span aria-hidden="true">🌍</span> Earth</span>');
  });

  it('renders a section with its things', () => {
    const html = render(route('section'));
    expect(html).toContain('<title>Nature · Curiola</title>');
    expect(html).toContain('<h1>Nature</h1>');
    expect(html).toContain('href="/curiola/things/volcano/"');
    expect(html).toContain('data-section="nature"');
  });

  it('renders a thing with its facts, crumbs and back link', () => {
    const html = render(route('thing'));
    expect(html).toContain('<title>Volcano · Nature · Curiola</title>');
    expect(html).toContain('<meta name="description" content="What is a volcano?');
    expect(html).toContain('<h1>Volcano</h1>');
    expect(html).toContain('<a href="/curiola/nature/"><span aria-hidden="true">🌿</span> Nature</a>');
    expect(html).toContain('<span aria-current="page">Volcano</span>');
    expect(html).toContain('↩ Back to Nature');
    expect(html).toContain('data-slug="volcano"');
    expect(html).toContain('Did you know?');
    expect(html).toContain('Super hot');
    for (const step of ['Magma', 'The pipe', 'Lava!']) expect(html).toContain(`<b>${step}</b>`);
    expect(html).toContain('Under the ground, melted rock is called…');
    expect(html).toContain('<img class="fallback-pic" src="/curiola/fallback/volcano.webp" width="800" height="800" loading="lazy" alt="Volcano on its little island, with Ola the owl">');
    expect(html).toContain('href="https://www.usgs.gov/programs/VHP"');
    expect(html).toContain('Next to explore');
    expect(html).toContain('href="/curiola/things/mountain/"');
  });

  it('gives a thing page its toy, sticker line, numbered steps and quiz buttons', () => {
    const html = render(route('thing'));
    expect(html).toContain('data-toy-label="Erupt!"');
    expect(html).toContain('data-toy-icon="🌋"');
    expect(html).toContain('data-toy-meter="Pressure"');
    expect(html).toContain('data-cheer="Whoa! Hot lava! 🔥"');
    expect(html).toContain('data-done="You made it erupt."');
    expect(html).toContain('<p class="sticker" data-sticker hidden>');
    expect(html).toContain('Play with the Volcano to earn its sticker.');
    expect(html).toContain('What’s inside? Follow the numbers!');
    expect(html).toContain('<span class="step-n" aria-hidden="true">1</span>');
    expect(html).toContain('<div class="quiz" data-answer="0" data-hint="It starts with the letter M.">');
    expect(html).toContain('<button type="button" class="quiz-option" data-option="1">Lava</button>');
    expect(html).toContain('<p class="quiz-note" aria-live="polite"></p>');
    expect(html).toContain('<details class="quiz-answer">');
  });

  it('gives a thing page its second toy button, slider and hint when the toy has them', () => {
    const page = (slug) => render(routes.find((r) => r.kind === 'thing' && r.slug === slug));
    const tree = page('tree');
    expect(tree).toContain('data-toy-label="Sun"');
    expect(tree).toContain('data-toy-second-label="Water"');
    expect(tree).toContain('data-toy-second-icon="💧"');
    expect(tree).toContain('data-toy-hint="Trees need sun and water! ☀️💧"');
    const rainbow = page('rainbow');
    expect(rainbow).toContain('data-toy-slider-label="Sun"');
    expect(rainbow).toContain('data-toy-slider-from="In front"');
    expect(rainbow).toContain('data-toy-slider-to="Behind you"');
    const volcano = render(route('thing'));
    expect(volcano).not.toContain('data-toy-second');
    expect(volcano).not.toContain('data-toy-hint');
  });

  it('gives a toy that moves through stages its stage words', () => {
    const rock = render(routes.find((r) => r.kind === 'thing' && r.slug === 'rock'));
    const facts = new JSDOM(rock).window.document.querySelector('.facts');
    expect(JSON.parse(facts.dataset.toyStages)).toEqual([
      { label: 'Break', icon: '🔨' },
      { label: 'Press', icon: '💪' },
      { label: 'Heat', icon: '🔥' },
    ]);
    expect(render(route('thing'))).not.toContain('data-toy-stages');
  });

  it('keeps the thing page balanced: inside, sticker and next sit directly in the facts', () => {
    const html = render(route('thing'));
    const doc = new JSDOM(html).window.document;
    expect(doc.querySelector('article.facts > details.inside')).not.toBeNull();
    expect(doc.querySelector('article.facts > p.sticker')).not.toBeNull();
    expect(doc.querySelector('article.facts > nav.next')).not.toBeNull();
    expect(html.match(/<details/g).length).toBe(html.match(/<\/details>/g).length);
    expect(html.match(/<div/g).length).toBe(html.match(/<\/div>/g).length);
  });

  it('marks pages that run JavaScript', () => {
    expect(render(route('thing'))).toContain("document.documentElement.classList.add('js')");
  });

  it('renders the list page with every thing', () => {
    const html = render(route('list'));
    expect(html).toContain('<h1>All things</h1>');
    expect(html).toContain('href="/curiola/things/volcano/"');
  });

  it('lists the Animals island by habitat on the list page, every animal under its habitat', () => {
    const doc = new JSDOM(render(route('list'))).window.document;
    const group = [...doc.querySelectorAll('.list-section')].find((g) => g.querySelector('h2').textContent.includes('Animals'));
    const habitats = [...group.querySelectorAll('h3 a')];
    expect(habitats).toHaveLength(14);
    expect(habitats[7].getAttribute('href')).toBe('/curiola/animals/savanna/');
    expect(habitats[7].textContent.trim()).toBe('🌾 Savanna');
    const savanna = habitats[7].closest('h3').nextElementSibling;
    expect([...savanna.querySelectorAll('a')].map((a) => a.textContent.trim())).toEqual(['🦁 Lion', '🦒 Giraffe', '🐘 Elephant', '🦓 Zebra', '🐾 Meerkat']);
    expect(group.querySelectorAll('ul.things a')).toHaveLength(47);
    expect(group.querySelector('a[href="/curiola/things/lion/"]')).not.toBeNull();
  });

  it('escapes habitat names on the list page', () => {
    const c = structuredClone(content);
    c.sections.animals.island.habitats[0].name = '<b>x</b>';
    expect(render(route('list'), c)).toContain('&lt;b&gt;x&lt;/b&gt;');
  });

  it('renders the not-found page with a link home', () => {
    const html = render(NOT_FOUND);
    expect(html).toContain('<h1>Oops! Ola got lost.</h1>');
    expect(html).toContain('href="/curiola/"');
  });

  it('escapes content text', () => {
    const c = structuredClone(content);
    c.things.volcano.lead = '<script>alert(1)</script>';
    expect(render(route('thing'), c)).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('throws for an unknown route kind', () => {
    expect(() => render({ kind: 'moon', path: '/moon/' })).toThrow(/No view for route kind "moon"/);
  });
});

describe('habitat pages', () => {
  const savanna = routes.find((r) => r.kind === 'habitat' && r.slug === 'savanna');

  it('describe the habitat and who lives there, with the trail and a way back', () => {
    const html = render(savanna);
    const doc = new JSDOM(html).window.document;
    expect(doc.title).toBe('Savanna · Animals · Curiola');
    expect(doc.body.dataset).toMatchObject({ level: 'habitat', section: 'animals', slug: 'savanna' });
    expect(doc.querySelector('h1').textContent).toBe('🌾 Savanna');
    expect(doc.querySelector('.lead').textContent).toBe('Hot and grassy, with a few tall trees.');
    expect([...doc.querySelectorAll('.things li')].map((li) => li.textContent.trim())).toEqual(['🦁 Lion', '🦒 Giraffe', '🐘 Elephant', '🦓 Zebra', '🐾 Meerkat']);
    expect(doc.querySelector('.things a').getAttribute('href')).toBe('/curiola/things/lion/');
    expect(doc.querySelector('.crumbs').textContent).toContain('Animals');
    expect(doc.querySelector('.bar-actions a.back').getAttribute('href')).toBe('/curiola/animals/');
  });

  it('say "Antarctica", not "the Antarctica", in the description', () => {
    const html = render(routes.find((r) => r.kind === 'habitat' && r.slug === 'antarctica'));
    expect(html).toContain('Meet the animals that live in Antarctica.');
    expect(html).not.toContain('the Antarctica');
    expect(render(savanna)).toContain('Meet the animals that live in the Savanna.');
  });

  it('list the habitats on the Animals island page', () => {
    const html = render(routes.find((r) => r.kind === 'section' && r.section === 'animals'));
    expect(html).toContain('href="/curiola/animals/savanna/"');
    expect(html).toContain('href="/curiola/animals/reef/"');
  });
});

describe('animal pages', () => {
  const animal = (slug) => new JSDOM(render(routes.find((r) => r.kind === 'thing' && r.slug === slug))).window.document;

  it('lead back through the habitat: trail, kicker and the Back button', () => {
    const doc = animal('lion');
    expect(doc.title).toBe('Lion · Animals · Curiola');
    expect(doc.body.dataset).toMatchObject({ level: 'thing', section: 'animals', slug: 'lion' });
    expect([...doc.querySelectorAll('.crumbs a')].map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['🌍 Earth', '/curiola/'], ['🐾 Animals', '/curiola/animals/'], ['🌾 Savanna', '/curiola/animals/savanna/'],
    ]);
    expect(doc.querySelector('.crumbs [aria-current]').textContent).toBe('Lion');
    const back = doc.querySelector('.bar-actions a.back');
    expect([back.textContent, back.getAttribute('href')]).toEqual(['↩ Back to Savanna', '/curiola/animals/savanna/']);
    expect(doc.querySelector('.kicker').textContent).toBe('🌾 Savanna');
  });

  it('say where it lives, what it eats and its group', () => {
    expect(animal('lion').querySelector('.animal-facts').textContent).toBe('🏠 Lives in: Savanna · 🍽️ Eats: meat · 🐾 Group: mammal');
    expect(animal('red-fox').querySelector('.animal-facts').textContent).toBe('🏠 Lives in: Woodland · 🍽️ Eats: plants and meat · 🐾 Group: mammal');
    expect(animal('duck').querySelector('.animal-facts').textContent).toContain('🪶 Group: bird');
    const icons = [...animal('lion').querySelectorAll('.animal-facts [aria-hidden="true"]')].map((e) => e.textContent);
    expect(icons).toEqual(['🏠', '🍽️', '🐾']);                          // screen readers hear the words, not the pictures
  });

  it('look inside with two steps from its group, then its own, each marked for the stage', () => {
    const steps = [...animal('giraffe').querySelectorAll('.steps li')];
    expect(steps.map((li) => li.querySelector('b').textContent)).toEqual(['Backbone', 'Lungs and milk', 'Neck bones']);
    expect(steps.map((li) => li.dataset.part ?? li.dataset.at)).toEqual(['backbone', 'lungs', 'neck']);
    expect(animal('clownfish').querySelector('.steps li b').textContent).toBe('Gills');
  });

  it('give the stage the toy kind, and the choices of a feed or hide toy', () => {
    const lion = animal('lion').querySelector('.facts').dataset;
    expect(lion.toyKind).toBe('feed');
    expect(JSON.parse(lion.toyChoices)).toEqual([
      { icon: '🍖', label: 'Meat', right: true }, { icon: '🌿', label: 'Grass' }, { icon: '🍌', label: 'Fruit' },
    ]);
    expect(lion.toyHint).toBe('Lions hunt other animals.');
    expect(JSON.parse(animal('arctic-fox').querySelector('.facts').dataset.toyChoices)[0]).toEqual({ icon: '❄️', label: 'Snow', right: true, ground: 'snow' });
    const kangaroo = animal('kangaroo').querySelector('.facts').dataset;
    expect(kangaroo.toyKind).toBe('move');
    expect(kangaroo.toyChoices).toBeUndefined();
  });

  it('show the animal’s emoji without WebGL (its picture comes in Part 5c)', () => {
    const doc = animal('lion');
    expect(doc.querySelector('.fallback .fallback-art').getAttribute('aria-label')).toBe('Lion');
    expect(doc.querySelector('.fallback-pic')).toBeNull();
  });

  it('suggest animals to visit next', () => {
    expect([...animal('lion').querySelectorAll('.next a')].map((a) => a.getAttribute('href'))).toEqual(['/curiola/things/giraffe/', '/curiola/things/zebra/', '/curiola/things/elephant/']);
  });
});
