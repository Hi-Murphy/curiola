import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { drawCalls } from '../../src/core/draw-calls.js';
import { createScene } from '../../src/scenes/island.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const std = () => new THREE.MeshStandardMaterial();

describe('drawCalls', () => {
  it('counts visible meshes, points and sprites, one per material group that has a material', () => {
    const scene = new THREE.Scene();
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), std()));
    const hidden = new THREE.Mesh(new THREE.BoxGeometry(), std());
    hidden.visible = false;
    scene.add(hidden);
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), [std(), std()]));   // a box has 6 groups; 2 have a material
    scene.add(new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial()));
    scene.add(new THREE.Sprite(new THREE.SpriteMaterial()));
    const group = new THREE.Group();
    group.visible = false;
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), std()));             // hidden with its parent
    scene.add(group);
    expect(drawCalls(scene)).toBe(5);
  });
});

const SKIES = ['morning', 'day', 'sunset', 'night'].flatMap((time) => ['sun', 'rain', 'snow'].map((weather) => [time, weather]));

describe('the island (spec §14: at most 60 draw calls)', () => {
  it.each(SKIES)('stays within budget at %s in %s', (time, weather) => {
    const view = createScene({ width: 1280, height: 800, section: 'nature', base: '/curiola/', sky: { time, weather } });
    view.update(0);
    view.update(2);
    expect(drawCalls(view.scene)).toBeLessThanOrEqual(60);
    view.dispose();
  });
});
