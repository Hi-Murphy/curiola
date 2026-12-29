import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { loadScene } from '../../src/scenes/index.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

describe('loadScene', () => {
  it('has no scene for the list and not-found pages', async () => {
    expect(await loadScene('list')).toBeNull();
    expect(await loadScene('not-found')).toBeNull();
  });

  it.each(['thing'])('loads the preview scene for %s', async (level) => {
    const create = await loadScene(level);
    const view = create({ width: 800, height: 600, level });
    expect(view.scene).toBeInstanceOf(THREE.Scene);
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.scene.getObjectByName('Ola').userData.pose).toBe('idle');
    expect(view.scene.getObjectByName('LeafBoat')).toBeTruthy();
    view.resize(400, 400);
    expect(view.camera.aspect).toBe(1);
    expect(() => view.update(0.016)).not.toThrow();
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
