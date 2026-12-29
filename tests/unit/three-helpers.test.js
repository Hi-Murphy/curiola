import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { soften } from '../../src/core/soften.js';
import { disposeObject } from '../../src/core/dispose.js';

const hsl = (color) => color.getHSL({});

describe('soften', () => {
  it('lowers saturation by 20% and lifts lightness by 8% of the remaining room', () => {
    const material = new THREE.MeshStandardMaterial({ color: 0xee8a5e });
    const before = hsl(material.color);
    soften(new THREE.Mesh(new THREE.BoxGeometry(), material));
    const after = hsl(material.color);
    expect(after.s).toBeCloseTo(before.s * 0.8, 4);
    expect(after.l).toBeCloseTo(before.l + (1 - before.l) * 0.08, 4);
  });

  it('leaves glowing materials alone', () => {
    const material = new THREE.MeshStandardMaterial({ color: 0xf08a4b, emissive: 0xe8692e });
    const before = material.color.getHex();
    soften(new THREE.Mesh(new THREE.BoxGeometry(), material));
    expect(material.color.getHex()).toBe(before);
  });

  it('softens a shared material only once', () => {
    const material = new THREE.MeshStandardMaterial({ color: 0x5fae7a });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), material), new THREE.Mesh(new THREE.BoxGeometry(), material));
    const before = hsl(material.color);
    soften(group);
    expect(hsl(material.color).s).toBeCloseTo(before.s * 0.8, 4);
  });

  it('handles material arrays and returns the root', () => {
    const a = new THREE.MeshStandardMaterial({ color: 0x9fd486 });
    const b = new THREE.MeshStandardMaterial({ color: 0x88b86f });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), [a, b]);
    expect(soften(mesh)).toBe(mesh);
    expect(a.color.getHex()).not.toBe(0x9fd486);
    expect(b.color.getHex()).not.toBe(0x88b86f);
  });
});

describe('disposeObject', () => {
  it('disposes geometries, materials and textures once each', () => {
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const geometry = new THREE.BoxGeometry();
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geometry, material), new THREE.Mesh(geometry, material));
    const spies = [vi.spyOn(geometry, 'dispose'), vi.spyOn(material, 'dispose'), vi.spyOn(texture, 'dispose')];
    disposeObject(group);
    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1);
  });

  it('frees instanced meshes right away', () => {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 4);
    const group = new THREE.Group();
    group.add(mesh);
    const spy = vi.spyOn(mesh, 'dispose');
    disposeObject(group);
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('disposes light shadow maps', () => {
    const light = new THREE.DirectionalLight();
    light.castShadow = true;
    const group = new THREE.Group();
    group.add(light);
    const spy = vi.spyOn(light, 'dispose');
    const shadowSpy = vi.spyOn(light.shadow, 'dispose');
    disposeObject(group);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(shadowSpy).toHaveBeenCalledTimes(1);
  });
});
