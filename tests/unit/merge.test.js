import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mergeByMaterial, isPlain } from '../../src/core/merge.js';

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, ...extra });
const box = (material, x = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(), material);
  mesh.position.x = x;
  return mesh;
};

describe('isPlain', () => {
  it('is true only for a flat colour that nothing changes later', () => {
    expect(isPlain(std('#ff0000'))).toBe(true);
    expect(isPlain(std('#ff0000', { transparent: true }))).toBe(false);
    expect(isPlain(std('#ff0000', { emissive: '#ff0000' }))).toBe(false);
    const snowy = std('#ff0000');
    snowy.userData.snow = 0.5;
    expect(isPlain(snowy)).toBe(false);
    const shader = std('#ff0000');
    shader.onBeforeCompile = () => {};
    expect(isPlain(shader)).toBe(false);
    expect(isPlain(new THREE.MeshBasicMaterial())).toBe(false);
    expect(isPlain([std('#ff0000')])).toBe(false);
  });
});

describe('mergeByMaterial with paint', () => {
  it('merges plain colours with the same look into one mesh, colours in the vertices', () => {
    const group = new THREE.Group().add(box(std('#ff0000')), box(std('#0000ff'), 2), box(std('#00ff00', { roughness: 0.2 }), 4));
    const merged = mergeByMaterial(group, { paint: true });
    expect(merged.children).toHaveLength(2);                 // roughness 1, and roughness 0.2
    const [both] = merged.children;
    expect(both.material.vertexColors).toBe(true);
    expect(both.material.color.getHex()).toBe(0xffffff);
    const colors = both.geometry.getAttribute('color');
    const xs = both.geometry.getAttribute('position');
    const colorWhere = (test) => {
      for (let i = 0; i < xs.count; i++) if (test(xs.getX(i))) return [colors.getX(i), colors.getY(i), colors.getZ(i)];
      return null;
    };
    expect(colorWhere((x) => x < 1)).toEqual([1, 0, 0]);   // the red box
    expect(colorWhere((x) => x > 1)).toEqual([0, 0, 1]);   // the blue box
  });

  it('multiplies vertex colours a material already uses', () => {
    const geo = new THREE.BoxGeometry();
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count * 3).fill(0.5), 3));
    const merged = mergeByMaterial(new THREE.Group().add(new THREE.Mesh(geo, std('#ffffff', { vertexColors: true }))), { paint: true });
    expect(merged.children[0].geometry.getAttribute('color').getX(0)).toBeCloseTo(0.5);
  });

  it('leaves tagged and glowing materials in their own meshes', () => {
    const snowy = std('#ffffff');
    snowy.userData.snow = 0.5;
    const group = new THREE.Group().add(box(std('#ff0000')), box(snowy), box(std('#ff0000', { emissive: '#ff0000' })));
    const merged = mergeByMaterial(group, { paint: true });
    expect(merged.children).toHaveLength(3);
    expect(merged.children.some((m) => m.material === snowy)).toBe(true);
  });

  it('keeps colours apart without paint', () => {
    expect(mergeByMaterial(new THREE.Group().add(box(std('#ff0000')), box(std('#0000ff')))).children).toHaveLength(2);
  });
});

describe('mergeByMaterial with different attributes', () => {
  it('paints a box and a position-only triangle into one mesh with normals', () => {
    const triangle = new THREE.BufferGeometry();
    triangle.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    const group = new THREE.Group().add(box(std('#ff0000')), new THREE.Mesh(triangle, std('#0000ff')));
    const merged = mergeByMaterial(group, { paint: true });
    expect(merged.children).toHaveLength(1);
    const geo = merged.children[0].geometry;
    expect(geo.getAttribute('normal').count).toBe(geo.getAttribute('position').count);
    expect(geo.getAttribute('position').count).toBe(36 + 3);
  });

  it('says which material has meshes with different attributes', () => {
    const odd = box(std('#ff0000'), 2);
    odd.geometry.setAttribute('band', new THREE.BufferAttribute(new Float32Array(24), 1));
    const group = new THREE.Group().add(box(std('#ff0000')), odd);
    expect(() => mergeByMaterial(group)).toThrow(/different attributes/);
  });
});
