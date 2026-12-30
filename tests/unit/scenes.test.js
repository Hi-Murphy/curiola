import { describe, it, expect, vi } from 'vitest';
import { loadScene } from '../../src/scenes/index.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

describe('loadScene', () => {
  it('has no scene for the list and not-found pages', async () => {
    expect(await loadScene('list')).toBeNull();
    expect(await loadScene('not-found')).toBeNull();
  });

  it('loads the thing scene for a thing, with its module when it has one', async () => {
    const create = await loadScene('thing', { level: 'thing', section: 'nature', slug: 'tree' });
    const view = create({ width: 800, height: 600, level: 'thing', slug: 'tree' });
    expect(view.scene.getObjectByName('ThingStage')).toBeTruthy();
    expect(view.scene.getObjectByName('Thing:tree')).toBeTruthy();
    view.resize(400, 400);
    expect(view.camera.aspect).toBe(1);
    expect(() => view.update(0.016)).not.toThrow();
    view.dispose();
  });

  it('can load a thing scene without its toy, for the fallback pictures (?shot)', async () => {
    const create = await loadScene('thing', { level: 'thing', section: 'nature', slug: 'tree' }, { toys: false });
    const view = create({ width: 800, height: 600, level: 'thing', slug: 'tree' });
    expect(view.hasToy).toBe(false);
    expect(view.scene.getObjectByName('Thing:tree')).toBeTruthy();   // the island tree, full grown
    view.dispose();
  });

  it('loads the island for a section', async () => {
    const create = await loadScene('section');
    const view = create({ width: 800, height: 600, level: 'section', section: 'nature' });
    expect(view.scene.getObjectByName('Island')).toBeTruthy();
    view.dispose();
  });

  it('loads the Earth scene for earth', async () => {
    const create = await loadScene('earth');
    const view = create({ width: 800, height: 600, level: 'earth' });
    expect(view.scene.getObjectByName('Globe')).toBeTruthy();
    expect(typeof view.dive).toBe('function');
    view.dispose();
  });
});
