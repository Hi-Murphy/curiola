import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { drawCalls } from '../../src/core/draw-calls.js';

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
