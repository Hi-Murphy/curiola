// Node-only: reads content/**/*.json, validates it and checks cross-references.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import Ajv from 'ajv';
import { LANDMARK_KINDS } from '../earth/landmark-kinds.js';
import { thingsOf } from './order.js';

const readSchema = (name) =>
  JSON.parse(readFileSync(new URL(`./schemas/${name}.schema.json`, import.meta.url), 'utf8'));

const ajv = new Ajv({ allErrors: true });
const validateSection = ajv.compile(readSchema('section'));
const validateThing = ajv.compile(readSchema('thing'));
const validateAnimal = ajv.compile(readSchema('animal'));
const validateGroups = ajv.compile(readSchema('animal-groups'));

// Section ids that would collide with fixed routes (/things/..., /list/).
const RESERVED_IDS = ['things', 'list'];

function describeError(e) {
  let text = `${e.instancePath || '/'} ${e.message}`;
  if (e.params.additionalProperty) text += ` "${e.params.additionalProperty}"`;
  if (e.params.allowedValues) text += ` (${e.params.allowedValues.join(', ')})`;
  return text;
}

function readFolder(root, folder, validate, key, errors, { optional = false } = {}) {
  const out = {};
  const dir = join(root, folder);
  if (!existsSync(dir)) {
    if (!optional) errors.push(`${folder}/: missing folder`);
    return out;
  }
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const file = `${folder}/${name}`;
    let data;
    try {
      data = JSON.parse(readFileSync(join(dir, name), 'utf8'));
    } catch (err) {
      errors.push(`${file}: invalid JSON (${err.message})`);
      continue;
    }
    if (!validate(data)) {
      for (const e of validate.errors) errors.push(`${file}: ${describeError(e)}`);
      continue;
    }
    if (data[key] !== basename(name, '.json')) {
      errors.push(`${file}: file name must match ${key} "${data[key]}"`);
      continue;
    }
    out[data[key]] = data;
  }
  return out;
}

/** content/animal-groups.json: the six animal groups and their shared Look inside steps. */
function readGroups(root, errors) {
  const file = 'animal-groups.json';
  if (!existsSync(join(root, file))) {
    errors.push(`${file}: missing`);
    return {};
  }
  let data;
  try {
    data = JSON.parse(readFileSync(join(root, file), 'utf8'));
  } catch (err) {
    errors.push(`${file}: invalid JSON (${err.message})`);
    return {};
  }
  if (validateGroups(data)) return data;
  for (const e of validateGroups.errors) errors.push(`${file}: ${describeError(e)}`);
  return {};
}

/**
 * Rules for a thing that depend on its section: a Nature thing stands on the river island; an animal has a habitat.
 * Animal pages live in things/animals/, as the browser bundle reads Nature's `island` from every file in things/.
 */
function checkThingKind(t, s, errors, file) {
  const animal = s.island?.kind === 'habitats';
  if (animal !== file.startsWith('things/animals/')) errors.push(`${file}: ${animal ? 'animal pages go in things/animals/' : 'only animal pages go in things/animals/'}`);
  if (!animal) {
    if (!t.island) errors.push(`${file}: a thing on the ${s.id} island needs "island"`);
    if (t.inside.length !== 3) errors.push(`${file}: Look inside needs 3 steps`);
    if (t.toy.kind) errors.push(`${file}: toy "kind" is only for animals`);
    return;
  }
  if (t.island) errors.push(`${file}: an animal has no "island" (its habitat places it)`);
  if (t.inside.length !== 1 || !t.inside[0].at) errors.push(`${file}: an animal's Look inside has 1 step, with "at"`);
  const { kind, choices, gait, stages } = t.toy;
  if (!kind) errors.push(`${file}: an animal's toy needs a "kind"`);
  if (kind === 'feed' || kind === 'hide') {
    if (!choices) errors.push(`${file}: a ${kind} toy needs 3 choices`);
    else if (choices.filter((c) => c.right).length !== 1) errors.push(`${file}: a ${kind} toy needs exactly one right choice`);
    if (kind === 'hide' && choices?.some((c) => !c.ground)) errors.push(`${file}: every choice of a hide toy needs a "ground"`);
  }
  if (kind === 'move' && !gait) errors.push(`${file}: a move toy needs a "gait"`);
  if (kind === 'grow' && !stages) errors.push(`${file}: a grow toy needs "stages"`);
}

/**
 * Load and validate all content under `root`.
 * @returns {{ sections: Record<string, object>, things: Record<string, object>, animals: Record<string, object>, groups: Record<string, object> }}
 * @throws {Error} listing every problem found.
 */
export function loadContent(root) {
  const errors = [];
  const sections = readFolder(root, 'sections', validateSection, 'id', errors);
  const files = new Map();                                    // thing slug → its file, for messages
  const nature = readFolder(root, 'things', validateThing, 'slug', errors);
  const animalPages = readFolder(root, 'things/animals', validateThing, 'slug', errors, { optional: true });
  for (const slug of Object.keys(nature)) files.set(slug, `things/${slug}.json`);
  for (const slug of Object.keys(animalPages)) {
    if (files.has(slug)) errors.push(`things/animals/${slug}.json: "${slug}" is also things/${slug}.json`);
    files.set(slug, `things/animals/${slug}.json`);
  }
  const things = { ...nature, ...animalPages };
  const animals = readFolder(root, 'animals', validateAnimal, 'slug', errors, { optional: true });
  const homeOf = new Map();   // animal slug → the habitat that lists it

  const bodies = new Map();
  for (const s of Object.values(sections)) {
    const file = `sections/${s.id}.json`;
    if (RESERVED_IDS.includes(s.id)) errors.push(`${file}: id "${s.id}" is reserved`);
    const habitats = s.island?.kind === 'habitats' ? s.island.habitats : [];
    if (s.status === 'open' && s.things.length === 0 && habitats.length === 0) errors.push(`${file}: open section "${s.id}" has no things`);
    if (s.status === 'open' && !s.island) errors.push(`${file}: open section "${s.id}" needs an island`);
    if (habitats.length) {
      if (s.things.length) errors.push(`${file}: a habitats island lists its animals in habitats, not "things"`);
      const ids = habitats.map((h) => h.id);
      const again = ids.find((id, i) => ids.indexOf(id) !== i);
      if (again) errors.push(`${file}: habitat "${again}" is listed twice`);
      if (!ids.includes(s.island.home.habitat)) errors.push(`${file}: home habitat "${s.island.home.habitat}" is not on the island`);
      for (const h of habitats) {
        if (animals[h.id]) errors.push(`${file}: habitat "${h.id}" has the same id as an animal`);   // quest steps name both
        for (const slug of h.animals) {
          if (!animals[slug]) errors.push(`${file}: habitat "${h.id}" lists unknown animal "${slug}"`);
          else if (homeOf.has(slug)) errors.push(`${file}: animal "${slug}" is in "${homeOf.get(slug)}" and "${h.id}"`);
          else homeOf.set(slug, h.id);
        }
      }
    } else if (s.island) {
      const ids = s.island.docks.map((d) => d.id);
      const twice = ids.find((id, i) => ids.indexOf(id) !== i);
      if (twice) errors.push(`${file}: dock "${twice}" is listed twice`);
      const homes = s.island.docks.filter((d) => d.home).length;
      if (homes !== 1) errors.push(`${file}: island needs exactly one home dock (found ${homes})`);
    }
    const twice = (list, what) => {
      const ids = (list ?? []).map((item) => item.id);
      const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
      if (repeated) errors.push(`${file}: ${what} "${repeated}" is listed twice`);
    };
    twice(s.quests, 'quest');
    twice(s.feathers, 'feather');
    // A quest counts things; on a habitats island also habitats (visited) and animals (met).
    const countable = new Set([...s.things, ...habitats.flatMap((h) => [h.id, ...h.animals])]);
    for (const quest of s.quests ?? []) {
      for (const slug of quest.things) {
        if (!countable.has(slug)) errors.push(`${file}: quest "${quest.id}" lists "${slug}", which is not in this section`);
      }
      const need = quest.count ?? quest.things.length;
      if (need > quest.things.length) {
        errors.push(`${file}: quest "${quest.id}" needs ${need} visits but lists ${quest.things.length} thing${quest.things.length === 1 ? '' : 's'}`);
      }
    }
    for (const kind of s.landmarks ?? []) {
      if (!LANDMARK_KINDS.includes(kind)) errors.push(`${file}: unknown landmark "${kind}" (${LANDMARK_KINDS.join(', ')})`);
    }
    if (s.body) {
      if (bodies.has(s.body)) errors.push(`${file}: body "${s.body}" is already used by "${bodies.get(s.body)}"`);
      else bodies.set(s.body, s.id);
    }
    for (const slug of s.things) {
      const t = things[slug];
      if (!t) errors.push(`${file}: lists unknown thing "${slug}"`);
      else if (t.section !== s.id) errors.push(`${file}: lists "${slug}", but that thing belongs to "${t.section}"`);
    }
  }

  for (const t of Object.values(things)) {
    const file = files.get(t.slug);
    const s = sections[t.section];
    if (!s) errors.push(`${file}: unknown section "${t.section}"`);
    else if (s.status !== 'open') errors.push(`${file}: section "${s.id}" is not open yet`);
    else if (!thingsOf(s).includes(t.slug)) errors.push(`${file}: section "${s.id}" does not list this thing`);
    else checkThingKind(t, s, errors, file);
    if (s?.island?.docks && t.island?.dock && !s.island.docks.some((d) => d.id === t.island.dock)) {
      errors.push(`${file}: dock "${t.island.dock}" is not on the ${s.id} island`);
    }
    for (const n of t.next) {
      if (n === t.slug) errors.push(`${file}: next cannot point to itself`);
      else if (!things[n]) errors.push(`${file}: next points to unknown thing "${n}"`);
    }
  }

  // Without a loaded habitats island (one broken file) every animal would look homeless.
  const anyIsland = Object.values(sections).some((s) => s.island?.kind === 'habitats');
  for (const slug of anyIsland ? Object.keys(animals) : []) {
    if (!homeOf.has(slug)) errors.push(`animals/${slug}.json: no habitat lists this animal`);
  }
  // Every animal of an open Animals island has its page.
  for (const s of Object.values(sections)) {
    if (s.status !== 'open' || s.island?.kind !== 'habitats') continue;
    for (const slug of thingsOf(s)) {
      if (animals[slug] && !things[slug]) errors.push(`animals/${slug}.json: no page (things/animals/${slug}.json)`);
    }
  }
  const groups = anyIsland ? readGroups(root, errors) : {};

  if (errors.length) throw new Error(`Content is invalid:\n- ${errors.join('\n- ')}`);
  return { sections, things, animals, groups };
}
