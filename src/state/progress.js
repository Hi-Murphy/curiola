// Explorer progress (spec §12), kept in localStorage. No accounts, no server.
import { DEFAULT_SKY, isSky } from '../island/sky.js';

export const PROGRESS_KEY = 'curiola:progress';
const VERSION = 1;

const empty = () => ({
  v: VERSION, stamps: [], seen: [], things: [], lastThing: {}, quests: {}, feathers: [], stickers: [], met: [], found: [], sky: { ...DEFAULT_SKY }, last: null,
});

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);

function valid(data) {
  return data?.v === VERSION
    && Array.isArray(data.stamps)
    && Array.isArray(data.seen)
    && (data.things === undefined || Array.isArray(data.things))
    && (data.lastThing === undefined || isPlainObject(data.lastThing))
    && (data.quests === undefined || (isPlainObject(data.quests) && Object.values(data.quests).every(Array.isArray)))
    && (data.feathers === undefined || Array.isArray(data.feathers))
    && (data.stickers === undefined || Array.isArray(data.stickers))
    && (data.met === undefined || Array.isArray(data.met))
    && (data.found === undefined || Array.isArray(data.found));
}

/** localStorage if it works (it can throw in private modes), else null. */
export function browserStorage(win = globalThis) {
  try {
    const storage = win.localStorage;
    storage.setItem('curiola:probe', '1');
    storage.removeItem('curiola:probe');
    return storage;
  } catch {
    return null;
  }
}

function load(storage) {
  try {
    const data = JSON.parse(storage?.getItem(PROGRESS_KEY) ?? 'null');
    if (valid(data)) {
      const state = { ...empty(), ...data };
      if (data.found === undefined) state.found = [...state.met];   // before animal pages, meeting one meant finding it
      if (!isSky(state.sky)) state.sky = { ...DEFAULT_SKY };
      return state;
    }
  } catch {
    // broken data: start fresh
  }
  return empty();
}

/**
 * @param {{ storage?: Storage | null }} [options] storage to use; null keeps progress in memory.
 */
export function createProgress({ storage = browserStorage() } = {}) {
  const state = load(storage);
  const listeners = new Set();
  const snapshot = () => structuredClone(state);

  function save() {
    try {
      storage?.setItem(PROGRESS_KEY, JSON.stringify(state));
    } catch {
      // storage full or blocked: keep going in memory
    }
    for (const listener of listeners) listener(snapshot());
  }

  function addOnce(list, value) {
    if (list.includes(value)) return false;
    list.push(value);
    save();
    return true;
  }

  return {
    get: snapshot,
    /** Add a passport stamp. True when it is new. */
    stamp: (placeId) => addOnce(state.stamps, placeId),
    hasStamp: (placeId) => state.stamps.includes(placeId),
    /** A thing page was opened. True the first time (it is now discovered). */
    visit(slug, section) {
      const isNew = !state.things.includes(slug);
      if (isNew) state.things.push(slug);
      state.lastThing[section] = slug;
      save();
      return isNew;
    },
    hasThing: (slug) => state.things.includes(slug),
    lastThingIn: (section) => (Object.hasOwn(state.lastThing, section) ? state.lastThing[section] : null),
    /** Remember where Ola was on a section's island (a habitat), without visiting a thing. */
    setLastIn(section, id) {
      state.lastThing[section] = id;
      save();
    },
    /** An animal was met (its page opened, or found or tapped on the island). True the first time (it joins the Field guide). */
    meet: (slug) => addOnce(state.met, slug),
    hasMet: (slug) => state.met.includes(slug),
    /** A hidden animal was spotted on the island (its 👀 tapped). True the first time. Visiting its page only meets it. */
    find: (slug) => addOnce(state.found, slug),
    hasFound: (slug) => state.found.includes(slug),
    sky: () => ({ ...state.sky }),
    setSky(next) {
      if (!isSky(next)) return;
      state.sky = { weather: next.weather, time: next.time };
      save();
    },
    questSteps: (id) => (Object.hasOwn(state.quests, id) ? [...state.quests[id]] : []),
    /** Count a thing toward a quest. True the first time. */
    questStep(id, slug) {
      if (!Object.hasOwn(state.quests, id)) state.quests[id] = [];
      return addOnce(state.quests[id], slug);
    },
    addFeather: (id) => addOnce(state.feathers, id),
    hasFeather: (id) => state.feathers.includes(id),
    /** A toy was finished. True the first time (its sticker is new). */
    addSticker: (slug) => addOnce(state.stickers, slug),
    hasSticker: (slug) => state.stickers.includes(slug),
    /** True the first time it is called for `key`, then false forever. */
    firstTime: (key) => addOnce(state.seen, key),
    setLast(place) {
      state.last = place;
      save();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
