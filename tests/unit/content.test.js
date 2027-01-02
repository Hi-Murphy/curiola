import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';

const REAL = resolve('content');
const read = (file) => JSON.parse(readFileSync(join(REAL, file), 'utf8'));
const nature = () => ({ ...read('sections/nature.json'), things: ['volcano'], quests: [] });
const moon = () => read('sections/moon.json');
const volcano = () => ({ ...read('things/volcano.json'), next: [] });

let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'curiola-content-'));
  mkdirSync(join(dir, 'sections'));
  mkdirSync(join(dir, 'things'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const writeJson = (file, data) => writeFileSync(join(dir, file), JSON.stringify(data));
function write({ sections = [nature()], things = [volcano()] } = {}) {
  for (const s of sections) writeJson(`sections/${s.id}.json`, s);
  for (const t of things) writeJson(`things/${t.slug}.json`, t);
}

describe('loadContent', () => {
  it('loads the real content', () => {
    const content = loadContent(REAL);
    expect(Object.keys(content.sections)).toEqual(['animals', 'city', 'home', 'moon', 'nature', 'station']);
    expect(content.things.volcano.name).toBe('Volcano');
    expect(Object.keys(content.things)).toHaveLength(57);   // 10 Nature things, 47 animals
    expect(content.sections.nature.things).toHaveLength(10);
  });

  it('gives every thing a few search words, lower case and not its own name', () => {
    const { things } = loadContent(REAL);
    for (const t of Object.values(things)) {
      expect(t.keywords?.length, t.slug).toBeGreaterThanOrEqual(3);
      for (const k of t.keywords) {
        expect(k, t.slug).toBe(k.toLowerCase());
        expect(k, t.slug).not.toBe(t.name.toLowerCase());
      }
    }
  });

  it('gives every real toy a cheer and a sticker line', () => {
    const { things } = loadContent(REAL);
    for (const t of Object.values(things)) {
      expect(t.toy.cheer, t.slug).toBeTruthy();
      expect(t.toy.done, t.slug).toMatch(/^You /);
    }
    expect(things.volcano.toy.meter).toBe('Pressure');
  });

  it('accepts quests and feathers', () => {
    const content = loadContent(REAL);
    expect(content.sections.nature.quests.map((q) => q.id)).toEqual(['rocky', 'rain-rainbow', 'night-glow']);
    expect(content.sections.nature.feathers.map((f) => f.id)).toEqual(['snowman', 'lantern', 'summit']);
  });

  it('rejects a quest that asks for a thing the section does not have', () => {
    write({ sections: [{ ...nature(), quests: [{ id: 'q', text: 'Visit the Moon.', things: ['moon'] }] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: quest "q" lists "moon", which is not in this section/);
  });

  it('rejects a quest that needs more visits than it has things', () => {
    write({ sections: [{ ...nature(), quests: [{ id: 'q', text: 'Visit 2.', things: ['volcano'], count: 2 }] }] });
    expect(() => loadContent(dir)).toThrow(/quest "q" needs 2 visits but lists 1 thing/);
  });

  it('rejects a feather with an unknown weather or no condition', () => {
    write({ sections: [{ ...nature(), quests: [], feathers: [{ id: 'f', x: 0, y: 1, z: 0, when: { weather: 'fog' } }] }] });
    expect(() => loadContent(dir)).toThrow(/\/feathers\/0\/when\/weather must be equal to one of the allowed values \(sun, rain, snow\)/);
    write({ sections: [{ ...nature(), quests: [], feathers: [{ id: 'f', x: 0, y: 1, z: 0 }] }] });
    expect(() => loadContent(dir)).toThrow(/\/feathers\/0 must have required property 'when'/);
  });

  it('rejects duplicate quest or feather ids', () => {
    const q = { id: 'q', text: 'Visit the Volcano.', things: ['volcano'] };
    write({ sections: [{ ...nature(), quests: [q, q], feathers: [] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: quest "q" is listed twice/);
  });

  it('requires an island for open sections', () => {
    const s = nature();
    delete s.island;
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: open section "nature" needs an island/);
  });

  it('requires exactly one home dock', () => {
    const s = nature();
    s.island.docks = s.island.docks.map((d) => ({ ...d, home: undefined }));
    write({ sections: [JSON.parse(JSON.stringify(s))] });
    expect(() => loadContent(dir)).toThrow(/island needs exactly one home dock \(found 0\)/);
  });

  it('rejects a dock listed twice', () => {
    const s = nature();
    s.island.docks.push({ id: 'east', coast: 20 });
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: dock "east" is listed twice/);
  });

  it('rejects a dock that is neither on the coast nor on the river, or both', () => {
    const s = nature();
    s.island.docks.push({ id: 'nowhere' }, { id: 'both', coast: 10, river: 0.5 });
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/\/island\/docks\/6 must match exactly one schema in oneOf/);
  });

  it('rejects a thing that sails to a dock the island does not have', () => {
    write({ things: [{ ...volcano(), island: { x: -1.6, z: -1.4, dock: 'moon-dock' } }] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: dock "moon-dock" is not on the nature island/);
  });

  it('accepts a space place', () => {
    write({ sections: [nature(), moon()] });
    expect(loadContent(dir).sections.moon.body).toBe('moon');
  });

  it('requires a globe position and landmarks for places on Earth', () => {
    const s = nature();
    delete s.globe;
    write({ sections: [s] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: \/ must have required property 'globe'/);
  });

  it('rejects a globe position on a space place', () => {
    write({ sections: [nature(), { ...moon(), globe: nature().globe }] });
    expect(() => loadContent(dir)).toThrow(/sections\/moon\.json: \/globe boolean schema is false/);
  });

  it('rejects unknown landmarks', () => {
    write({ sections: [{ ...nature(), landmarks: ['volcano', 'castle'] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/nature\.json: unknown landmark "castle"/);
  });

  it('rejects two places on the same space body', () => {
    write({ sections: [nature(), moon(), { ...moon(), id: 'moonbase', name: 'Moon base' }] });
    expect(() => loadContent(dir)).toThrow(/sections\/moonbase\.json: body "moon" is already used by "moon"/);
  });

  it('accepts a valid copy', () => {
    write();
    expect(loadContent(dir).things.volcano.section).toBe('nature');
  });

  it('rejects a thing with a missing field', () => {
    const t = volcano();
    delete t.lead;
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/ must have required property 'lead'/);
  });

  it('rejects a thing without exactly 3 cards', () => {
    const t = volcano();
    t.cards = t.cards.slice(0, 2);
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/cards must NOT have fewer than 3 items/);
  });

  it('requires the toy’s cheer and sticker text', () => {
    const t = volcano();
    delete t.toy.done;
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/toy must have required property 'done'/);
  });

  it('checks the fields of a toy’s slider', () => {
    const t = volcano();
    t.toy.slider = { label: 'Sun', from: 'In front' };
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/toy\/slider must have required property 'to'/);
  });

  it('gives the Tree two buttons, the Rainbow a sun slider, and hints where a toy can be played wrong', () => {
    const { things } = loadContent(REAL);
    expect(things.tree.toy.second).toEqual({ label: 'Water', icon: '💧' });
    expect(things.rainbow.toy.slider).toEqual({ label: 'Sun', from: 'In front', to: 'Behind you' });
    for (const slug of ['mountain', 'tree', 'rainbow']) expect(things[slug].toy.hint, slug).toBeTruthy();
  });

  it('gives the Rock a button that moves round the cycle, and the River and Ocean their meters', () => {
    const { things } = loadContent(REAL);
    expect(things.rock.toy.stages).toEqual([
      { label: 'Break', icon: '🔨' },
      { label: 'Press', icon: '💪' },
      { label: 'Heat', icon: '🔥' },
    ]);
    expect(things.river.toy.meter).toBe('Valley');
    expect(things.ocean.toy.meter).toBe('Waves');
    expect(things.ocean.toy.hint).toBe('Hold Make waves down to keep the wind blowing! 💨');
  });

  it('checks a toy’s stages', () => {
    const t = volcano();
    t.toy.stages = [{ label: 'Break', icon: '🔨' }];
    write({ things: [t] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: \/toy\/stages must NOT have fewer than 2 items/);
  });

  it('rejects invalid JSON', () => {
    write({ things: [] });
    writeFileSync(join(dir, 'things', 'volcano.json'), '{ nope');
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: invalid JSON/);
  });

  it('rejects a file whose name does not match its slug', () => {
    write({ things: [] });
    writeJson('things/volcano.json', { ...volcano(), slug: 'lava' });
    expect(() => loadContent(dir)).toThrow(/file name must match slug "lava"/);
  });

  it('rejects a thing in an unknown section', () => {
    write({ things: [{ ...volcano(), section: 'space' }] });
    expect(() => loadContent(dir)).toThrow(/unknown section "space"/);
  });

  it('rejects a section that lists a missing thing', () => {
    write({ sections: [{ ...nature(), things: ['volcano', 'rainbow'] }] });
    expect(() => loadContent(dir)).toThrow(/lists unknown thing "rainbow"/);
  });

  it('rejects section ids that collide with fixed routes', () => {
    write({ sections: [nature(), { ...nature(), id: 'list', status: 'soon', things: [] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/list\.json: id "list" is reserved/);
    rmSync(join(dir, 'sections/list.json'));
    write({ sections: [nature(), { ...nature(), id: 'things', status: 'soon', things: [] }] });
    expect(() => loadContent(dir)).toThrow(/sections\/things\.json: id "things" is reserved/);
  });

  it('rejects a thing whose section is not open', () => {
    write({ sections: [{ ...nature(), status: 'soon' }] });
    expect(() => loadContent(dir)).toThrow(/things\/volcano\.json: section "nature" is not open yet/);
  });

  it('rejects next links to unknown things', () => {
    write({ things: [{ ...volcano(), next: ['mountain'] }] });
    expect(() => loadContent(dir)).toThrow(/next points to unknown thing "mountain"/);
  });

  it('rejects an open section with no things', () => {
    write({ sections: [{ ...nature(), things: [] }], things: [] });
    expect(() => loadContent(dir)).toThrow(/open section "nature" has no things/);
  });

  it('rejects missing sections and things folders', () => {
    const missing = join(dir, 'nope');
    expect(() => loadContent(missing)).toThrow(/sections\/: missing folder/);
    expect(() => loadContent(missing)).toThrow(/things\/: missing folder/);
  });

  it('names an unknown key', () => {
    write({ things: [{ ...volcano(), sayItt: 'oops' }] });
    expect(() => loadContent(dir)).toThrow(/must NOT have additional properties "sayItt"/);
  });

  it('reports every problem at once', () => {
    const t = volcano();
    delete t.lead;
    write({ sections: [{ ...nature(), things: ['volcano', 'rainbow'] }], things: [t] });
    let message = '';
    try { loadContent(dir); } catch (err) { message = err.message; }
    expect(message).toMatch(/'lead'/);
    expect(message).toMatch(/"rainbow"/);
  });
});

describe('habitats islands', () => {
  const zoo = (habitats, extra = {}) => ({
    ...nature(), id: 'zoo', order: 9, things: [],
    island: { kind: 'habitats', home: { habitat: habitats[0].id }, habitats },
    quests: [], feathers: [], ...extra,
  });
  const pond = (animals = ['duck']) => ({ id: 'pond', name: 'Pond', emoji: '🪷', at: [0, 0], about: 'Still water.', ground: '#82c06c', relief: 'bowl', animals });
  const duck = (slug = 'duck') => ({ slug, name: 'Duck', emoji: '🦆', group: 'bird', eats: 'plants', line: 'Quack.', body: { plan: 'bird', color: '#c9a878', size: 0.8 } });
  // An animal's page: a thing of the zoo section, with a toy kind and one Look inside step.
  const duckPage = (slug = 'duck', extra = {}) => ({
    ...volcano(), slug, name: 'Duck', emoji: '🦆', section: 'zoo', island: undefined, next: [],
    toy: { kind: 'feed', label: 'Feed it', icon: '🍽️', choices: [{ icon: '🌿', label: 'Weed', right: true }, { icon: '🍖', label: 'Meat' }, { icon: '🐟', label: 'Fish' }], cheer: 'Yum!', done: 'You fed the duck!' },
    inside: [{ title: 'Webbed feet', text: 'Paddles.', at: 'feet' }],
    ...extra,
  });
  function writeZoo(section, animals = [duck()], pages = animals.map((a) => duckPage(a.slug))) {
    write({ sections: [nature(), section] });
    mkdirSync(join(dir, 'things', 'animals'), { recursive: true });
    for (const p of pages) writeJson(`things/animals/${p.slug}.json`, p);
    mkdirSync(join(dir, 'animals'));
    for (const a of animals) writeJson(`animals/${a.slug}.json`, a);
    writeFileSync(join(dir, 'animal-groups.json'), readFileSync(join(REAL, 'animal-groups.json')));
  }

  it('loads a habitats island and its animals', () => {
    writeZoo(zoo([pond()]));
    const content = loadContent(dir);
    expect(content.animals.duck.name).toBe('Duck');
    expect(content.sections.zoo.island.habitats[0].id).toBe('pond');
  });

  it('loads the real Animals island: 14 habitats, every animal in one', () => {
    const { sections, animals } = loadContent(REAL);
    expect(sections.animals.island.habitats).toHaveLength(14);
    expect(sections.animals.island.habitats.flatMap((h) => h.animals).sort()).toEqual(Object.keys(animals).sort());
  });

  it('refuses unknown, doubled and homeless animals', () => {
    writeZoo(zoo([pond(['duck', 'swan'])]));
    expect(() => loadContent(dir)).toThrow('habitat "pond" lists unknown animal "swan"');
    rmSync(join(dir, 'animals'), { recursive: true });
    writeZoo(zoo([pond(), { ...pond(), id: 'lake' }]));
    expect(() => loadContent(dir)).toThrow('animal "duck" is in "pond" and "lake"');
    rmSync(join(dir, 'animals'), { recursive: true });
    writeZoo(zoo([pond()]), [duck(), duck('goose')]);
    expect(() => loadContent(dir)).toThrow('animals/goose.json: no habitat lists this animal');
  });

  it('refuses a habitat with the same id as an animal (quest steps would be ambiguous)', () => {
    writeZoo(zoo([{ ...pond(), id: 'duck' }]));
    expect(() => loadContent(dir)).toThrow('habitat "duck" has the same id as an animal');
  });

  it('does not call every animal homeless when no habitats island loaded', () => {
    const { relief, ...flat } = pond();
    writeZoo(zoo([flat]), [duck(), duck('goose')]);
    let message = '';
    try { loadContent(dir); } catch (err) { message = err.message; }
    expect(message).toMatch(/relief/);
    expect(message).not.toMatch(/no habitat lists/);
  });

  it('needs its home habitat on the island, and land habitats need ground and a shape', () => {
    writeZoo({ ...zoo([pond()]), island: { kind: 'habitats', home: { habitat: 'reef' }, habitats: [pond()] } });
    expect(() => loadContent(dir)).toThrow('home habitat "reef" is not on the island');
    rmSync(join(dir, 'animals'), { recursive: true });
    const { relief, ...flat } = pond();
    writeZoo(zoo([flat]));
    expect(() => loadContent(dir)).toThrow(/relief/);
  });

  it('lets quests count habitats and animals', () => {
    writeZoo(zoo([pond()], { quests: [{ id: 'visit', text: 'Visit the pond and meet the duck.', things: ['pond', 'duck'] }] }));
    expect(() => loadContent(dir)).not.toThrow();
  });
});

describe('animal pages', () => {
  const zoo = (animals = ['duck']) => ({
    ...nature(), id: 'zoo', order: 9, things: [], quests: [], feathers: [],
    island: { kind: 'habitats', home: { habitat: 'pond' }, habitats: [{ id: 'pond', name: 'Pond', emoji: '🪷', at: [0, 0], about: 'Still water.', ground: '#82c06c', relief: 'bowl', animals }] },
  });
  const duck = { slug: 'duck', name: 'Duck', emoji: '🦆', group: 'bird', eats: 'plants', line: 'Quack.', body: { plan: 'bird', color: '#c9a878', size: 0.8 } };
  const page = (extra = {}) => ({
    ...volcano(), slug: 'duck', name: 'Duck', emoji: '🦆', section: 'zoo', island: undefined, next: [],
    toy: { kind: 'feed', label: 'Feed it', icon: '🍽️', choices: [{ icon: '🌿', label: 'Weed', right: true }, { icon: '🍖', label: 'Meat' }, { icon: '🐟', label: 'Fish' }], cheer: 'Yum!', done: 'You fed the duck!' },
    inside: [{ title: 'Webbed feet', text: 'Paddles.', at: 'feet' }],
    ...extra,
  });
  function writeDuck(duckPage, { groups = true, folder = 'things/animals' } = {}) {
    write({ sections: [nature(), zoo()] });
    mkdirSync(join(dir, 'things', 'animals'), { recursive: true });
    if (duckPage) writeJson(`${folder}/duck.json`, duckPage);
    mkdirSync(join(dir, 'animals'));
    writeJson('animals/duck.json', duck);
    if (groups) writeFileSync(join(dir, 'animal-groups.json'), readFileSync(join(REAL, 'animal-groups.json')));
  }

  it('loads the real animal pages: every animal has one, with a toy kind and its own Look inside step', () => {
    const { things, animals, groups } = loadContent(REAL);
    for (const slug of Object.keys(animals)) {
      const t = things[slug];
      expect(t?.section, slug).toBe('animals');
      expect(t.inside, slug).toHaveLength(1);
      expect(['feed', 'move', 'hide', 'grow'], slug).toContain(t.toy.kind);
    }
    const kinds = Object.keys(animals).map((slug) => things[slug].toy.kind);
    expect(['feed', 'move', 'hide', 'grow'].map((k) => kinds.filter((x) => x === k).length)).toEqual([12, 15, 11, 9]);
    expect(Object.keys(groups)).toEqual(['mammal', 'bird', 'fish', 'reptile', 'amphibian', 'insect']);
  });

  it('loads an animal page without an island', () => {
    writeDuck(page());
    expect(loadContent(dir).things.duck.toy.kind).toBe('feed');
  });

  it('needs a page for every animal, and the animal groups', () => {
    writeDuck(null);
    expect(() => loadContent(dir)).toThrow('animals/duck.json: no page (things/animals/duck.json)');
    rmSync(dir, { recursive: true });
    mkdirSync(join(dir, 'sections'), { recursive: true });
    mkdirSync(join(dir, 'things'));
    writeDuck(page(), { groups: false });
    expect(() => loadContent(dir)).toThrow('animal-groups.json: missing');
  });

  it('keeps animals and Nature things apart: island, toy kind and Look inside steps', () => {
    writeDuck(page({ island: { x: 0, z: 0 } }));
    expect(() => loadContent(dir)).toThrow('things/animals/duck.json: an animal has no "island"');
    rmSync(join(dir, 'animals'), { recursive: true });
    writeDuck(page({ inside: [{ title: 'Feet', text: 'Paddles.' }] }));
    expect(() => loadContent(dir)).toThrow('an animal\'s Look inside has 1 step, with "at"');
    rmSync(join(dir, 'animals'), { recursive: true });
    write({ things: [{ ...volcano(), toy: { ...volcano().toy, kind: 'feed' } }] });
    expect(() => loadContent(dir)).toThrow('things/volcano.json: toy "kind" is only for animals');
    write({ things: [{ ...volcano(), inside: volcano().inside.slice(0, 1) }] });
    expect(() => loadContent(dir)).toThrow('things/volcano.json: Look inside needs 3 steps');
  });

  it('needs one right choice for feed and hide, a ground for every hide choice, a gait and stages', () => {
    const choices = (rights) => [0, 1, 2].map((i) => ({ icon: '🌿', label: `C${i}`, ...(i < rights ? { right: true } : {}) }));
    const cases = [
      [{ kind: 'feed', choices: choices(0) }, 'a feed toy needs exactly one right choice'],
      [{ kind: 'feed', choices: choices(2) }, 'a feed toy needs exactly one right choice'],
      [{ kind: 'hide', choices: choices(1) }, 'every choice of a hide toy needs a "ground"'],
      [{ kind: 'move' }, 'a move toy needs a "gait"'],
      [{ kind: 'grow' }, 'a grow toy needs "stages"'],
      [{ kind: undefined }, 'an animal\'s toy needs a "kind"'],
    ];
    for (const [toy, message] of cases) {
      rmSync(join(dir, 'animals'), { recursive: true, force: true });
      writeDuck(page({ toy: { label: 'Play', icon: '🎲', cheer: 'Yay!', done: 'You did it!', ...toy } }));
      expect(() => loadContent(dir), message).toThrow(message);
    }
  });

  it('keeps animal pages in things/animals/, and Nature things out of it', () => {
    writeDuck(page(), { folder: 'things' });
    expect(() => loadContent(dir)).toThrow('things/duck.json: animal pages go in things/animals/');
    rmSync(join(dir, 'animals'), { recursive: true });
    rmSync(join(dir, 'things', 'duck.json'));
    writeDuck(page());
    writeJson('things/animals/volcano.json', volcano());
    rmSync(join(dir, 'things', 'volcano.json'));
    expect(() => loadContent(dir)).toThrow('things/animals/volcano.json: only animal pages go in things/animals/');
  });

  it('rejects an unknown Look inside spot or hide ground', () => {
    writeDuck(page({ inside: [{ title: 'Feet', text: 'Paddles.', at: 'wheels' }] }));
    expect(() => loadContent(dir)).toThrow(/\/inside\/0\/at must be equal to one of the allowed values/);
    rmSync(join(dir, 'animals'), { recursive: true });
    const places = [{ icon: '🌋', label: 'Lava', ground: 'lava', right: true }, { icon: '🌿', label: 'Grass', ground: 'grass' }, { icon: '🏜️', label: 'Sand', ground: 'sand' }];
    writeDuck(page({ toy: { kind: 'hide', label: 'Hide it', icon: '🫥', choices: places, cheer: 'Where is it?', done: 'You hid the duck!' } }));
    expect(() => loadContent(dir)).toThrow(/\/toy\/choices\/0\/ground must be equal to one of the allowed values/);
  });

  it('says a habitats island lists its animals in habitats, not "things"', () => {
    writeDuck(page());
    write({ sections: [nature(), { ...zoo(), things: ['duck'] }] });
    expect(() => loadContent(dir)).toThrow('sections/zoo.json: a habitats island lists its animals in habitats, not "things"');
  });
});
