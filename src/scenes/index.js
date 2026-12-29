// One lazy chunk per level. Parts 3–4 point section and thing at their real scenes.
const LOADERS = {
  earth: () => import('./earth.js'),
  section: () => import('./preview.js'),
  thing: () => import('./preview.js'),
};

/** Resolve the scene factory for a level, or null when the level has no 3D. */
export async function loadScene(level) {
  const load = LOADERS[level];
  if (!load) return null;
  const module = await load();
  return module.createScene;
}
