// Things with their own toy and cut-away (Parts 4a–4c), one lazy chunk each.
// Things not listed here get their island model and no toy.
// A module may animate its model's children and the model itself; the scene scales a wrapper.
const THING_MODULES = {
  volcano: () => import('./volcano.js'),
};

/** The thing's module ({ createThing }), or null. */
export async function loadThing(slug) {
  const load = THING_MODULES[slug];
  return load ? load() : null;
}
