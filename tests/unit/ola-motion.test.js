import { describe, it, expect } from 'vitest';
import { createOla } from '../../src/actors/ola.js';
import { createOlaMotion } from '../../src/actors/ola-motion.js';
import { seeded } from '../../src/core/random.js';

const setup = (pose) => {
  const ola = createOla({ pose });
  return { ola, motion: createOlaMotion(ola, { rand: seeded(1) }), rig: ola.getObjectByName('OlaRig') };
};

describe('createOlaMotion', () => {
  it('has a rig, two named wings and two eyes to move', () => {
    const { ola } = setup('idle');
    expect(ola.children).toEqual([ola.getObjectByName('OlaRig')]);
    expect(ola.getObjectByName('WingL')).toBeTruthy();
    expect(ola.getObjectByName('WingR')).toBeTruthy();
    const eyes = [];
    ola.traverse((o) => o.name === 'Eye' && eyes.push(o));
    expect(eyes).toHaveLength(2);
  });

  it('breathes', () => {
    const { motion, rig } = setup('idle');
    const seen = new Set();
    for (let i = 0; i < 20; i++) {
      motion.update(0.1);
      seen.add(rig.scale.y.toFixed(4));
      expect(Math.abs(rig.scale.y - 1)).toBeLessThan(0.05);
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it('blinks briefly every few seconds', () => {
    const { ola, motion } = setup('idle');
    const eye = ola.getObjectByName('Eye');
    const open = eye.scale.y;
    let closed = 0;
    for (let i = 0; i < 300; i++) {          // 6 s
      motion.update(0.02);
      if (eye.scale.y < open / 2) closed++;
    }
    expect(closed).toBeGreaterThan(0);
    expect(closed).toBeLessThan(40);
  });

  it('keeps the eyes shut while resting', () => {
    const { ola, motion } = setup('rest');
    const eye = ola.getObjectByName('Eye');
    const shut = eye.scale.y;
    for (let i = 0; i < 300; i++) motion.update(0.02);
    expect(eye.scale.y).toBe(shut);
  });

  it('flaps both wings, mirrored, when flying', () => {
    const { ola, motion } = setup('fly');
    const right = ola.getObjectByName('WingR');
    const left = ola.getObjectByName('WingL');
    const base = right.rotation.z;
    motion.update(0.05);
    expect(right.rotation.z).not.toBeCloseTo(base, 3);
    expect(left.rotation.z + base).toBeCloseTo(-(right.rotation.z - base));
  });

  it('waves the raised wing', () => {
    const { ola, motion } = setup('wave');
    const right = ola.getObjectByName('WingR');
    const base = right.rotation.z;
    motion.update(0.2);
    expect(right.rotation.z).not.toBeCloseTo(base, 3);
  });

  it('squashes on landing, then settles', () => {
    const { motion, rig } = setup('rest');
    motion.squash();
    motion.update(0.09);
    expect(rig.scale.y).toBeLessThan(0.97);
    motion.update(0.5);
    expect(Math.abs(rig.scale.y - 1)).toBeLessThan(0.04);
  });

  it('goes back to rest: rig, eyes and wings as built, squash and blink cleared', () => {
    const { ola, motion, rig } = setup('fly');
    const eye = ola.getObjectByName('Eye');
    const wing = ola.getObjectByName('WingR');
    const open = eye.scale.y;
    const base = wing.rotation.z;
    const leftBase = ola.getObjectByName('WingL').rotation.z;
    for (let i = 0; i < 100; i++) motion.update(0.02);
    motion.squash();
    motion.update(0.09);
    motion.rest();
    expect(rig.scale.toArray()).toEqual([1, 1, 1]);
    expect(eye.scale.y).toBe(open);
    expect(wing.rotation.z).toBe(base);
    expect(ola.getObjectByName('WingL').rotation.z).toBe(leftBase);
    motion.update(0);                       // nothing left over from the squash
    expect(Math.abs(rig.scale.y - 1)).toBeLessThan(0.03);
  });
});
