import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createOla, OLA_POSES } from '../../src/actors/ola.js';
import { createLeafBoat } from '../../src/actors/leaf-boat.js';

const sizeOf = (obj) => new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());

describe('createOla', () => {
  it.each(OLA_POSES)('builds Ola in the %s pose at her usual height', (pose) => {
    const ola = createOla({ pose });
    expect(ola).toBeInstanceOf(THREE.Group);
    expect(ola.name).toBe('Ola');
    expect(ola.userData.pose).toBe(pose);
    const { y } = sizeOf(ola);
    expect(y).toBeGreaterThan(1.0);
    expect(y).toBeLessThan(1.3);
  });

  it('has the four approved poses', () => {
    expect(OLA_POSES).toEqual(['idle', 'wave', 'fly', 'rest']);
  });

  it('defaults to idle', () => {
    expect(createOla().userData.pose).toBe('idle');
  });

  it('gives open and closed eyes different shader cache keys', () => {
    const eyeKey = (pose) => {
      let key;
      createOla({ pose }).traverse((o) => {
        const k = o.isMesh && o.material.customProgramCacheKey?.();
        if (typeof k === 'string' && k.startsWith('ola-eye')) key = k;
      });
      return key;
    };
    const rest = eyeKey('rest');
    const idle = eyeKey('idle');
    expect(rest).toBeDefined();
    expect(idle).toBeDefined();
    expect(rest).not.toBe(idle);
  });

  it('rejects unknown poses', () => {
    expect(() => createOla({ pose: 'dance' })).toThrow(/Unknown Ola pose "dance"/);
  });
});

describe('createLeafBoat', () => {
  it('builds a boat that is longer than it is wide, with a mast and pennant', () => {
    const boat = createLeafBoat();
    expect(boat.name).toBe('LeafBoat');
    const size = sizeOf(boat);
    expect(size.z).toBeGreaterThan(size.x);
    const types = [];
    boat.traverse((o) => o.isMesh && types.push(o.geometry.type));
    expect(types).toContain('CylinderGeometry');
    expect(types).toContain('ShapeGeometry');
  });
});
