// Owns the 3D stage and decides how each page change looks (spec §10).
import { fadeSwap } from '../router.js';

const COVER_MS = 250;
const REDUCED_COVER_MS = 150;

export const sceneKey = (route) => `${route.level}|${route.section ?? ''}|${route.slug ?? ''}`;

const onIsland = (route) => route.level === 'section' || route.level === 'habitat';

/** Which trip a page change gets. */
export function tripKind(from, to, { reduce, canDive = false, canTravel = false, canGlide = false }) {
  if (reduce) return 'fade';
  if (onIsland(from) && onIsland(to) && from.section === to.section && canGlide) return 'glide';
  if (from.level === 'earth' && to.level === 'section' && canDive) return 'dive';
  if (onIsland(from) && to.level === 'earth') return 'rise';
  if (onIsland(from) && to.level === 'thing' && to.section === from.section && canTravel) return 'travel';
  if (from.level === 'thing' && onIsland(to) && to.section === from.section) return 'back';   // an animal goes back to its habitat
  return 'fade';
}

/**
 * @param stage the WebGL stage, or null without WebGL
 * @param loadScene level → scene factory (or null)
 * @param world the .world element (the cover goes inside it)
 * @param sceneOptions route → extra options for the scene factory
 * @param onScene called after a scene is mounted: (route, view|null)
 * @param onFail called when a scene cannot be built
 */
export function createDirector({
  stage,
  loadScene,
  world,
  doc = document,
  root = doc.documentElement,
  reduceMotion = () => doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  sceneOptions = () => ({}),
  onScene = () => {},
  onFail = () => {},
  wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
}) {
  let activeStage = stage;
  let current = { key: null, view: null };
  let request = 0;
  let activeTrip = null;

  const cover = doc.createElement('div');
  cover.className = 'cover';
  cover.setAttribute('aria-hidden', 'true');
  world?.append(cover);

  async function setCover(on) {
    if (cover.classList.contains('on') === on) return;
    cover.classList.toggle('on', on);
    await wait(reduceMotion() ? REDUCED_COVER_MS : COVER_MS);
  }

  /** Load the scene code for a route. Never throws: resolves to { create } (null when the level has no 3D) or { error }. */
  async function load(route) {
    try {
      return { create: await loadScene(route.level, route) };
    } catch (error) {
      return { error };
    }
  }

  /** Build a route's scene from its loaded code. Never throws: returns { view } or { error }. */
  function make(route, { create, error }, extra = {}) {
    if (error) return { error };
    try {
      if (!create) return { view: null };
      const view = create({
        ...activeStage.size(),
        level: route.level,
        section: route.section,
        slug: route.slug,
        ...sceneOptions(route),
        ...extra,
      });
      return { view };
    } catch (failure) {
      return { error: failure };
    }
  }

  /** Load and build the scene for a route. Never throws: resolves to { view } or { error }. */
  const build = async (route, extra = {}) => make(route, await load(route), extra);

  const discard = (result) => result?.view?.dispose();

  function mount(route, result) {
    if (result.error) {
      console.error(`Curiola: the ${route.level} scene failed to load`, result.error);
      onFail(result.error);
      return;
    }
    activeStage.setScene(result.view);
    current = { key: sceneKey(route), view: result.view };
    root.dataset.scene = result.view ? route.level : 'none';
    onScene(route, result.view);
  }

  /** Run a trip; any tap or key press skips to its end. */
  async function play(trip, kind) {
    if (!trip) return;
    activeTrip = trip;
    root.dataset.trip = kind;
    const skip = () => trip.skip();
    doc.addEventListener('pointerdown', skip);
    doc.addEventListener('keydown', skip);
    try {
      await trip.done;
    } finally {
      doc.removeEventListener('pointerdown', skip);
      doc.removeEventListener('keydown', skip);
      if (activeTrip === trip) {
        activeTrip = null;
        delete root.dataset.trip;
      }
    }
  }

  async function dive(to, swap, stale) {
    const loading = load(to);   // the code loads during the dive; building waits for the cover, as a slow build would stutter it
    await play(current.view.dive(to.section), 'dive');
    if (stale()) return;
    await setCover(true);
    const loaded = await loading;
    if (stale()) return;
    const result = make(to, loaded, { start: { dive: true } });
    swap();
    mount(to, result);
  }

  async function rise(from, to, swap, stale) {
    await setCover(true);
    if (stale()) return;
    const result = await build(to, { start: { from: from.section } });
    if (stale()) return discard(result);
    swap();
    mount(to, result);
    if (result.error) return;
    setCover(false);
    await play(result.view?.rise?.(from.section), 'rise');
  }

  /** Island → thing: Nature's boat sails there (travelTo); then the camera zooms in on it, and the page fades in. */
  async function travelOnIsland(to, swap, stale) {
    const loading = build(to);   // start early so the load hides behind the trip
    await play(current.view.travelTo?.(to.slug), 'travel');
    if (stale()) return discard(await loading);
    await play(current.view.zoomTo?.(to.slug), 'travel');
    if (stale()) return discard(await loading);
    await fade(to, swap, stale, loading);
  }

  /** Whole island ↔ habitat on the same island: the scene stays; the camera glides and Ola flies. */
  async function glide(to, swap) {
    const trip = current.view.goTo(to.level === 'habitat' ? to.slug : null);
    swap();
    current = { key: sceneKey(to), view: current.view };
    root.dataset.scene = to.level;
    onScene(to, current.view);
    setCover(false);   // a glide can start under the cover (Back pressed during a rise or fade)
    await play(trip, 'glide');
  }

  /** Thing → its island: the island starts zoomed on the thing, then zooms out. */
  async function back(from, to, swap, stale) {
    await setCover(true);
    if (stale()) return;
    const result = await build(to, { start: { from: from.slug } });
    if (stale()) return discard(result);
    swap();
    mount(to, result);
    if (result.error) return;
    setCover(false);
    await play(result.view?.zoomOut?.(from.slug), 'back');
  }

  async function fade(to, swap, stale, loading = null) {
    if (sceneKey(to) === current.key) {
      if (loading) loading.then(discard);
      current.view?.reset?.();
      return fadeSwap(doc, swap);
    }
    loading ??= build(to);
    await Promise.all([setCover(true), fadeSwap(doc, swap)]);
    const result = await loading;
    if (stale()) return discard(result);
    mount(to, result);
  }

  return {
    get view() { return current.view; },

    /** Put the scene for `route` on stage with no trip (first load, or after a fade). */
    async show(route) {
      if (!activeStage || current.key === sceneKey(route)) return;
      const mine = ++request;
      const result = await build(route);
      if (mine !== request || !activeStage) return discard(result);
      mount(route, result);
    },

    /** Router transition: play the trip for from → to and call swap() once. */
    async travel(from, to, swap) {
      if (!activeStage) return fadeSwap(doc, swap);
      activeTrip?.skip();
      const mine = ++request;
      const stale = () => mine !== request || !activeStage;
      const kind = tripKind(from, to, {
        reduce: reduceMotion(),
        canDive: Boolean(current.view?.dive),
        canTravel: Boolean(current.view?.travelTo || current.view?.zoomTo),   // Nature's boat, or the Animals island's zoom
        canGlide: Boolean(current.view?.goTo),
      });
      root.dataset.arrive = kind;   // CSS slides the new layout in after a travel
      if (kind === 'dive') await dive(to, swap, stale);
      else if (kind === 'rise') await rise(from, to, swap, stale);
      else if (kind === 'back') await back(from, to, swap, stale);
      else if (kind === 'travel') await travelOnIsland(to, swap, stale);
      else if (kind === 'glide') await glide(to, swap);
      else await fade(to, swap, stale);
      if (stale()) return;
      await setCover(false);
      root.dataset.lastTrip = kind;
    },

    /** First-visit glide in from space (Earth only; skipped with reduced motion). */
    async intro() {
      if (!activeStage || reduceMotion() || !current.view?.intro) return;
      await play(current.view.intro(), 'intro');
    },

    /** Forget the stage (after a WebGL failure); later trips just swap the panel. */
    stop() {
      activeStage = null;
      current = { key: null, view: null };
      activeTrip?.skip();
      cover.classList.remove('on');
    },
  };
}
