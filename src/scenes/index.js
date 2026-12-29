// One lazy chunk per level; a thing page also loads its thing's own module, when it has one.
import { loadThing } from '../things/index.js';

const LOADERS = {
  earth: () => import('./earth.js').then((m) => m.createScene),
  section: () => import('./island.js').then((m) => m.createScene),
  thing: async (route) => {
    const [{ createScene }, thing] = await Promise.all([import('./thing.js'), loadThing(route.slug)]);
    return (options) => createScene({ ...options, thing });
  },
};

/** Resolve the scene factory for a level (and route), or null when the level has no 3D. */
export async function loadScene(level, route = {}) {
  const load = LOADERS[level];
  return load ? load(route) : null;
}
