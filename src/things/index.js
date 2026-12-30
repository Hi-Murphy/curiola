// Things with their own toy and cut-away (Parts 4a–4c), one lazy chunk each.
// Things not listed here get their island model and no toy.
//
// A module's createThing({ rand, reduceMotion, onDone, onHint }) returns
//   { model, inside: { group, steps, olaSpot }, press(which), update(dt, time), meter?, kind?, hold?(on), slide?(value), size?, stage? }
// kind: 'tap' (default), 'hold' (the toy button is held: hold(on)), 'two' (a second button: press('second'))
// or 'slide' (a slider: slide(0..1)). size: { height, radius, bottom } of the full-grown thing, for a toy
// that starts small or adds pieces later. stage: for a toy whose button walks through the page's toy stages
// (the Rock's Break, Press, Heat), the stage it is at now: 0, 1, …. A module may animate its model; the scene scales a wrapper.
const THING_MODULES = {
  volcano: () => import('./volcano.js'),
  mountain: () => import('./mountain.js'),
  tree: () => import('./tree.js'),
  mushroom: () => import('./mushroom.js'),
  crystal: () => import('./crystal.js'),
  rainbow: () => import('./rainbow.js'),
  rock: () => import('./rock.js'),
  river: () => import('./river.js'),
  cloud: () => import('./cloud.js'),
  ocean: () => import('./ocean.js'),
};

export const THING_SLUGS = Object.keys(THING_MODULES);

/** The thing's module ({ createThing }), or null. */
export async function loadThing(slug) {
  const load = THING_MODULES[slug];
  return load ? load() : null;
}
