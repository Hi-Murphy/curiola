import { describe, it, expect, vi } from 'vitest';
import { resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';
import { THING_SLUGS, loadThing } from '../../src/things/index.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

describe('thing modules', () => {
  const { things } = loadContent(resolve('content'));

  it('are registered for real things only', () => {
    for (const slug of THING_SLUGS) expect(things[slug], slug).toBeTruthy();
  });

  it.each(THING_SLUGS)('%s matches its page: toy kind, buttons, slider, hint and meter', async (slug) => {
    const { createThing } = await loadThing(slug);
    const toy = createThing({ rand: () => 0.5 });
    const kind = toy.kind ?? 'tap';
    const text = things[slug].toy;
    expect(['tap', 'hold', 'two', 'slide']).toContain(kind);
    expect(typeof toy.press).toBe('function');
    expect(Boolean(text.second), 'second button').toBe(kind === 'two');
    expect(Boolean(text.slider), 'slider').toBe(kind === 'slide');
    if (kind === 'hold') expect(typeof toy.hold).toBe('function');
    if (kind === 'slide') expect(typeof toy.slide).toBe('function');
    if (kind !== 'tap') expect(text.hint, 'hint').toBeTruthy();
    expect('meter' in toy, 'meter').toBe(Boolean(text.meter));
    expect(toy.model.name).toBe(`Thing:${slug}`);
    expect(toy.inside.steps).toHaveLength(3);
    expect(typeof toy.stage === 'number', 'stages').toBe(Boolean(text.stages));
    if (text.stages) expect(toy.stage).toBe(0);
  });
});
