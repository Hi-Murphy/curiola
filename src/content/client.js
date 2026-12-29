// Section JSON bundled for the browser (validated at build time by src/content/load.js).
const files = import.meta.glob('../../content/sections/*.json', { eager: true, import: 'default' });

/** Every section, keyed by id. */
export const SECTIONS = Object.freeze(Object.fromEntries(Object.values(files).map((s) => [s.id, s])));
