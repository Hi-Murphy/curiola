// What Ola says on the Animals island (spec Animals §4.3–4.6). Pure: section data + progress + sky.
import { matchesWhen } from './quests.js';

/** Who is in a habitat right now: how many are hiding, who waits for night or rain, who came out because of the sky. */
export function habitatState(habitat, animals, { found, sky }) {
  const here = habitat.animals.map((slug) => ({ slug, ...animals[slug] }));
  const out = (a) => matchesWhen(a.when, sky);
  return {
    hiding: here.filter((a) => out(a) && a.hidden && !found.includes(a.slug)).length,
    waiting: here.filter((a) => !out(a)).map((a) => a.when),
    out: here.filter((a) => out(a) && a.when).map((a) => a.slug),
  };
}

/** "the Savanna", but "Antarctica" (a habitat with `the: false`). */
export const place = (h) => (h.the === false ? h.name : `the ${h.name}`);

/** Ola's hello on arriving in a habitat. */
export function habitatGreeting(habitat, { hiding, waiting }) {
  const parts = [`Welcome to ${place(habitat)}! ${habitat.about}`];
  if (hiding === 1) parts.push('1 animal is hiding. Can you find it?');
  if (hiding > 1) parts.push(`${hiding} animals are hiding. Can you find them?`);
  if (waiting.some((w) => w?.time === 'night')) parts.push('🌙 Someone only comes out at night.');
  if (waiting.some((w) => w?.weather === 'rain')) parts.push('🌧️ Someone only comes out in the rain.');
  return parts.join(' ');
}

/** Tapping an animal: its one-line fact. */
export const meetText = (animal) => `${animal.emoji} ${animal.line}`;

/** Finding a hidden animal: how it hides. */
export const foundText = (animal) => `You found the ${animal.name}! ${animal.hidden.hint}`;

/** The sky changed and animals came out (the emoji is what brought them out). */
export const cameOutText = (animals) =>
  `${animals.some((a) => a.when?.weather === 'rain') ? '🌧️' : animals.some((a) => a.when?.time === 'night') ? '🌙' : '👀'} Look who came out: the ${animals.map((a) => a.name).join(' and the ')}!`;

/** A clue for an animal not met yet (the Field guide). */
export function clueFor(animal, habitat) {
  if (animal.when?.time === 'night') return 'Comes out at night';
  if (animal.when?.weather === 'rain') return 'Comes out in the rain';
  if (animal.hidden) return `Hiding in ${place(habitat)}`;
  return `Lives in ${place(habitat)}`;
}

/** The Field guide (spec Animals §4.7): a row per habitat, a tile per animal, and the count. */
export function fieldGuide(section, animals, { met, stickers }) {
  const habitats = section?.island?.kind === 'habitats' ? section.island.habitats : [];
  const rows = habitats.map((h) => ({
    id: h.id,
    name: h.name,
    emoji: h.emoji,
    animals: h.animals.map((slug) => {
      const a = animals[slug];
      return { slug, name: a.name, emoji: a.emoji, met: met.includes(slug), sticker: stickers.includes(slug), clue: clueFor(a, h) };
    }),
  }));
  const all = rows.flatMap((r) => r.animals);
  return { rows, met: all.filter((a) => a.met).length, total: all.length };
}
