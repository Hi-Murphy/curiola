// One lazy chunk per level; a thing page also loads its thing's own module, when it has one.
import { loadThing } from '../things/index.js';
import { SECTIONS, ANIMALS } from '../content/client.js';

/** The island scene for a section: the habitats island (Animals) or the river island (Nature). */
const island = (route) => (SECTIONS[route.section]?.island?.kind === 'habitats'
  ? import('./habitats.js')
  : import('./island.js')).then((m) => m.createScene);

const LOADERS = {
  earth: () => import('./earth.js').then((m) => m.createScene),
  section: (route) => island(route),
  habitat: (route) => island(route),
  thing: async (route, { toys }) => {
    // An animal's stage is its model too, so it loads even without toys (its toy waits for the page to configure it).
    const [{ createScene }, thing] = await Promise.all([import('./thing.js'), toys || ANIMALS[route.slug] ? loadThing(route.slug) : null]);
    return (options) => createScene({ ...options, thing });
  },
};

/**
 * Resolve the scene factory for a level (and route), or null when the level has no 3D.
 * `toys: false` stands a thing's island model on the stage instead of its toy (for the fallback pictures).
 */
export async function loadScene(level, route = {}, { toys = true } = {}) {
  const load = LOADERS[level];
  return load ? load(route, { toys }) : null;
}
