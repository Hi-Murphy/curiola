import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createOla, OLA_POSES } from '../../src/actors/ola.js';
import { createLeafBoat } from '../../src/actors/leaf-boat.js';
import { drawCalls } from '../../src/core/draw-calls.js';

const sizeOf = (obj) => new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());

describe('createOla', () => {
  it.each(OLA_POSES)('builds Ola in the %s pose at the usual height', (pose) => {
    const ola = createOla({ pose });
    expect(ola).toBeInstanceOf(THREE.Group);
    expect(ola.name).toBe('Ola');
    expect(ola.userData.pose).toBe(pose);
    const { y } = sizeOf(ola);
    expect(y).toBeGreaterThan(1.0);
    expect(y).toBeLessThan(1.3);
  });

  it.each(OLA_POSES)('draws the %s pose in 8 calls: body, two eyes, two wings, and the kit in three looks', (pose) => {
    expect(drawCalls(createOla({ pose }))).toBe(8);
  });

  it('keeps the eyes and wings apart, so they can blink and flap', () => {
    const ola = createOla({ pose: 'wave' });
    const eyes = [];
    ola.traverse((o) => { if (o.name === 'Eye') eyes.push(o); });
    expect(eyes).toHaveLength(2);
    expect(ola.getObjectByName('WingL')).toBeTruthy();
    expect(ola.getObjectByName('WingR')).toBeTruthy();
  });

  it('keeps the beak and goggles in front of the face', () => {
    const ola = createOla();
    ola.updateMatrixWorld(true);
    const rig = ola.getObjectByName('OlaRig');
    const body = rig.children[0].children[0];            // the core's first child is the feather body
    const bodyFront = new THREE.Box3().setFromObject(body).max.z;
    const kitFront = new THREE.Box3().setFromObject(rig.getObjectByName('Kit')).max.z;
    expect(kitFront).toBeGreaterThan(bodyFront);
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
  it('builds a boat that is longer than it is wide and as tall as its mast, in one mesh', () => {
    const boat = createLeafBoat();
    expect(boat.name).toBe('LeafBoat');
    const size = sizeOf(boat);
    expect(size.z).toBeGreaterThan(size.x);
    expect(size.y).toBeGreaterThan(1.2);                  // the mast and pennant are there
    expect(drawCalls(boat)).toBe(1);
  });
});
