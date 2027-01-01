// Content JSON bundled for the browser (validated at build time by src/content/load.js).
const sectionFiles = import.meta.glob('../../content/sections/*.json', { eager: true, import: 'default' });

// A thing needs only six fields here. Named JSON exports let Vite drop the cards, quiz and sources.
const slugs = import.meta.glob('../../content/things/*.json', { eager: true, import: 'slug' });
const names = import.meta.glob('../../content/things/*.json', { eager: true, import: 'name' });
const emojis = import.meta.glob('../../content/things/*.json', { eager: true, import: 'emoji' });
const sections = import.meta.glob('../../content/things/*.json', { eager: true, import: 'section' });
const islands = import.meta.glob('../../content/things/*.json', { eager: true, import: 'island' });
const keywords = import.meta.glob('../../content/things/*.json', { eager: true, import: 'keywords' });

const animalFiles = import.meta.glob('../../content/animals/*.json', { eager: true, import: 'default' });

/** Every animal on a habitats island (island data only; small files), keyed by slug. */
export const ANIMALS = Object.freeze(Object.fromEntries(Object.values(animalFiles).map((a) => [a.slug, a])));

/** Every section, keyed by id. */
export const SECTIONS = Object.freeze(Object.fromEntries(Object.values(sectionFiles).map((s) => [s.id, s])));

/** Every thing (slug, name, emoji, section, island, keywords), keyed by slug. */
export const THINGS = Object.freeze(Object.fromEntries(Object.keys(slugs).map((file) => [
  slugs[file],
  { slug: slugs[file], name: names[file], emoji: emojis[file], section: sections[file], island: islands[file], keywords: keywords[file] ?? [] },
])));
