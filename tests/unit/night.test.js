import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { glowTexture, glowSprite, createLantern, createNight } from '../../src/island/night.js';
import { createFeather } from '../../src/island/feather.js';
import { seeded } from '../../src/core/random.js';

describe('glow', () => {
  it('makes a soft round texture once and reuses it', () => {
    const texture = glowTexture();
    expect(texture.image.width).toBe(32);
    expect(glowTexture()).toBe(texture);
    expect(texture.magFilter).toBe(THREE.LinearFilter);
    expect(texture.minFilter).toBe(THREE.LinearFilter);
    const sprite = glowSprite('#ffbe6e', 0.9);
    expect(sprite.scale.x).toBeCloseTo(0.9);
    expect(sprite.material.blending).toBe(THREE.AdditiveBlending);
  });
});

describe('createLantern', () => {
  it('lights up at night and goes dark by day', () => {
    const lantern = createLantern({ x: 1.55, z: 5.5 });
    expect(lantern.group.position.x).toBeCloseTo(1.55);
    lantern.setLit(true);
    expect(lantern.group.getObjectByName('Glow').visible).toBe(true);
    const lamp = lantern.group.getObjectByName('Lamp');
    expect(lamp.material.emissiveIntensity).toBeGreaterThan(1);
    lantern.setLit(false);
    expect(lantern.group.getObjectByName('Glow').visible).toBe(false);
    expect(lamp.material.emissiveIntensity).toBe(0);
  });
});

describe('createNight', () => {
  it('has fireflies that wander and a glow at the crystal', () => {
    const night = createNight({ rand: seeded(3), crystalAt: new THREE.Vector3(3.2, 0.6, 0.9) });
    const flies = night.group.getObjectByName('Fireflies');
    expect(flies.geometry.attributes.position.count).toBe(30);
    expect(flies.material.sizeAttenuation).toBe(false);   // the island camera is orthographic
    expect(flies.material.size).toBe(12);
    const before = flies.geometry.attributes.position.getX(0);
    night.update(0.1, 2);
    expect(flies.geometry.attributes.position.getX(0)).not.toBe(before);
    expect(night.group.getObjectByName('CrystalGlow').position.x).toBeCloseTo(3.2);
    night.setFireflies(false);
    expect(flies.visible).toBe(false);
  });
});

describe('createFeather', () => {
  it('builds a small golden feather that glows', () => {
    const feather = createFeather();
    const box = new THREE.Box3();
    feather.updateMatrixWorld(true);
    feather.traverse((o) => o.isMesh && box.union(new THREE.Box3().setFromObject(o)));   // the glow sprite is not part of its size
    expect(box.max.y - box.min.y).toBeGreaterThan(0.3);
    expect(box.max.y - box.min.y).toBeLessThan(0.8);
    const gold = feather.getObjectByName('Vane').material;
    expect(gold.emissiveIntensity).toBeGreaterThan(0);
  });
});
