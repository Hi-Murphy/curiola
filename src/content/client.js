// Content JSON bundled for the browser (validated at build time by src/content/load.js).
const sectionFiles = import.meta.glob('../../content/sections/*.json', { eager: true, import: 'default' });
const thingFiles = import.meta.glob('../../content/things/*.json', { eager: true, import: 'default' });

/** Every section, keyed by id. */
export const SECTIONS = Object.freeze(Object.fromEntries(Object.values(sectionFiles).map((s) => [s.id, s])));

/** Every thing, keyed by slug. */
export const THINGS = Object.freeze(Object.fromEntries(Object.values(thingFiles).map((t) => [t.slug, t])));
