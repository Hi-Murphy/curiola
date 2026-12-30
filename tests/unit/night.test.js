import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { glowTexture, glowSprite, createLantern, createNight } from '../../src/island/night.js';
import { createFeather } from '../../src/island/feather.js';
import { drawCalls } from '../../src/core/draw-calls.js';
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

  it('can be part-lit while the sky changes', () => {
    const lantern = createLantern({ x: 0, z: 0 });
    lantern.setLit(0.5);
    expect(lantern.group.getObjectByName('Lamp').material.emissiveIntensity).toBeCloseTo(0.8);
    expect(lantern.group.getObjectByName('Glow').material.opacity).toBe(0.5);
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
    night.setAmount(1, 0);
    expect(flies.visible).toBe(false);
    night.setAmount(0.5);
    expect(flies.material.opacity).toBe(0.5);
    expect(night.group.getObjectByName('CrystalGlow').material.opacity).toBe(0.5);
    expect(night.group.visible).toBe(true);
    night.setAmount(0);
    expect(night.group.visible).toBe(false);
  });
});

describe('createFeather', () => {
  it('draws a feather in two calls: the gold vane with its quill, and the glow', () => {
    expect(drawCalls(createFeather())).toBe(2);
  });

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

describe('night life', () => {
  it('flickers the lantern only while lit', () => {
    const lantern = createLantern({ x: 0, z: 0 });
    const glow = lantern.group.getObjectByName('Glow');
    lantern.update(0.2);
    expect(glow.scale.x).toBeCloseTo(0.9);
    lantern.setLit(true);
    lantern.update(0.2);
    expect(glow.scale.x).not.toBeCloseTo(0.9, 3);
  });

  it('pulses the crystal glow', () => {
    const night = createNight({ rand: seeded(3), crystalAt: new THREE.Vector3(0, 0.6, 0) });
    const glow = night.group.getObjectByName('CrystalGlow');
    night.update(0.1, 1);
    expect(glow.scale.x).not.toBeCloseTo(2.2, 3);
  });
});
