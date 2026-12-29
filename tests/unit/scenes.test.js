import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { loadScene } from '../../src/scenes/index.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

describe('loadScene', () => {
  it('has no scene for the list and not-found pages', async () => {
    expect(await loadScene('list')).toBeNull();
    expect(await loadScene('not-found')).toBeNull();
  });

  it.each(['earth', 'section', 'thing'])('loads a scene factory for %s', async (level) => {
    const create = await loadScene(level);
    const view = create({ width: 800, height: 600, level });
    expect(view.scene).toBeInstanceOf(THREE.Scene);
    expect(view.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(view.scene.getObjectByName('Ola')).toBeTruthy();
    expect(view.scene.getObjectByName('LeafBoat')).toBeTruthy();
    view.resize(400, 400);
    expect(view.camera.aspect).toBe(1);
    expect(() => view.update(0.016)).not.toThrow();
    view.dispose();
  });

  it('Ola waves on Earth and stands idle elsewhere', async () => {
    const create = await loadScene('earth');
    expect(create({ width: 1, height: 1, level: 'earth' }).scene.getObjectByName('Ola').userData.pose).toBe('wave');
    expect(create({ width: 1, height: 1, level: 'thing' }).scene.getObjectByName('Ola').userData.pose).toBe('idle');
  });
});
