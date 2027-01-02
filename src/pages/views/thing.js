import { esc, crumbTrail } from '../html.js';

// What an animal eats, in words (`eats` in content/animals).
const EATS = { meat: 'meat', plants: 'plants', both: 'plants and meat', fish: 'fish', insects: 'insects', krill: 'krill' };

/**
 * The parts of an animal's page (spec Animals §6): its habitat, the Lives in · Eats · Group line, and Look inside
 * as two steps from its group (marked with the inner part they point at) and its own (marked with its spot on the body).
 */
function animalPage(t, s, content, base) {
  const habitat = s.island.habitats.find((h) => h.animals.includes(t.slug));
  const animal = content.animals[t.slug];
  const group = content.groups[animal.group];
  const [own] = t.inside;
  return {
    habitat,
    habitatHref: `${base}${s.id}/${habitat.id}/`,
    line: `<p class="animal-facts"><span aria-hidden="true">🏠</span> Lives in: ${esc(habitat.name)} · <span aria-hidden="true">🍽️</span> Eats: ${esc(EATS[animal.eats])} · <span aria-hidden="true">${esc(group.emoji)}</span> Group: ${esc(group.name)}</p>`,
    steps: [...group.steps.map((step) => ({ ...step, mark: ` data-part="${esc(step.part)}"` })), { ...own, mark: ` data-at="${esc(own.at)}"` }],
  };
}

export function thingView(route, content, base) {
  const t = content.things[route.slug];
  const s = content.sections[t.section];
  const sectionHref = `${base}${s.id}/`;
  const animal = s.island?.kind === 'habitats' ? animalPage(t, s, content, base) : null;

  const cards = t.cards
    .map(
      (c) =>
        `<li class="card"><span class="card-icon" aria-hidden="true">${esc(c.icon)}</span><b>${esc(c.title)}</b><span>${esc(c.text)}</span></li>`,
    )
    .join('');
  const steps = (animal?.steps ?? t.inside)
    .map((step, i) => `<li${step.mark ?? ''}><span class="step-n" aria-hidden="true">${i + 1}</span><span><b>${esc(step.title)}</b> ${esc(step.text)}</span></li>`)
    .join('');
  const options = t.quiz.options
    .map((o, i) => `<button type="button" class="quiz-option" data-option="${i}">${esc(o)}</button>`)
    .join('');
  const toyData = [
    ['toy-kind', t.toy.kind],
    ['toy-choices', t.toy.choices && JSON.stringify(t.toy.choices)],
    ['toy-label', t.toy.label],
    ['toy-icon', t.toy.icon],
    ['toy-second-label', t.toy.second?.label],
    ['toy-second-icon', t.toy.second?.icon],
    ['toy-slider-label', t.toy.slider?.label],
    ['toy-slider-from', t.toy.slider?.from],
    ['toy-slider-to', t.toy.slider?.to],
    ['toy-meter', t.toy.meter],
    ['toy-hint', t.toy.hint],
    ['toy-stages', t.toy.stages && JSON.stringify(t.toy.stages)],
    ['cheer', t.toy.cheer],
    ['done', t.toy.done],
  ].filter(([, value]) => value).map(([key, value]) => ` data-${key}="${esc(value)}"`).join('');
  const next = t.next
    .map((slug) => content.things[slug])
    .map(
      (n) =>
        `<li><a href="${esc(base)}things/${esc(n.slug)}/"><span aria-hidden="true">${esc(n.emoji)}</span> ${esc(n.name)}</a></li>`,
    )
    .join('');
  const sources = t.sources.map((src) => `<li><a href="${esc(src.url)}" rel="noopener">${esc(src.name)}</a></li>`).join('');

  // An animal goes back to its habitat; a Nature thing to its island.
  const home = animal ? { icon: animal.habitat.emoji, label: animal.habitat.name, href: animal.habitatHref } : { icon: s.emoji, label: s.name, href: sectionHref };
  // lazy: while WebGL works the figure is hidden, so the picture is never fetched. Animals show their emoji until Part 5c.
  const picture = animal
    ? `<span class="fallback-art" role="img" aria-label="${esc(t.name)}">${esc(t.emoji)}</span>`
    : `<img class="fallback-pic" src="${esc(base)}fallback/${esc(t.slug)}.webp" width="800" height="800" loading="lazy" alt="${esc(t.name)} on its little island, with Ola the owl">`;

  return {
    title: `${t.name} · ${s.name} · Curiola`,
    description: t.description,
    crumbs: crumbTrail([
      { icon: '🌍', label: 'Earth', href: base },
      { icon: s.emoji, label: s.name, href: sectionHref },
      ...(animal ? [home] : []),
      { label: t.name },
    ]),
    actions: `<a class="pill back" href="${esc(home.href)}">↩ Back to ${esc(home.label)}</a>`,
    body: `<figure class="fallback">${picture}</figure>
<article class="facts"${toyData}>
<span class="kicker">${esc(home.icon)} ${esc(home.label)}</span>
<h1>${esc(t.name)}</h1>
<p class="say">say it: <b>${esc(t.sayIt)}</b> <button type="button" class="say-btn" data-say="${esc(t.name)}" aria-label="Hear how to say ${esc(t.name)}" hidden>🔊</button></p>
<p class="lead">${esc(t.lead)}</p>
${animal?.line ?? ''}<aside class="dyk"><b>Did you know?</b> ${esc(t.didYouKnow)}</aside>
<ul class="cards">${cards}</ul>
<details class="inside">
<summary>🔍 Look inside</summary>
<p class="inside-intro">What’s inside? Follow the numbers!</p>
<ol class="steps">${steps}</ol>
<div class="quiz" data-answer="${t.quiz.answer}" data-hint="${esc(t.quiz.hint)}">
<p class="quiz-q"><span aria-hidden="true">🦉</span> Quick quiz: ${esc(t.quiz.question)}</p>
<div class="quiz-options">${options}</div>
<p class="quiz-note" aria-live="polite"></p>
<details class="quiz-answer"><summary>Show the answer</summary><p>${esc(t.quiz.options[t.quiz.answer])}</p></details>
</div>
</details>
<p class="sticker" data-sticker hidden><span class="sticker-icon" aria-hidden="true">${esc(t.emoji)}</span> <span class="sticker-text">Play with the ${esc(t.name)} to earn its sticker.</span></p>
${next ? `<nav class="next" aria-label="Next to explore"><b>Next to explore:</b><ul>${next}</ul></nav>` : ''}
<aside class="grown"><b>For grown-ups:</b> ${esc(t.grownUps)}</aside>
<footer class="sources"><b>Sources</b><ul>${sources}</ul></footer>
</article>`,
  };
}
