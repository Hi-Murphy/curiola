import { describe, it, expect } from 'vitest';
import { thingModel } from '../../src/island/models.js';
import { createIdle } from '../../src/island/idle.js';
import { seeded } from '../../src/core/random.js';

const partOf = (model, motion) => model.children.find((c) => c.userData.motion === motion);
const materialWith = (model, key) => {
  let found = null;
  model.traverse((o) => { if (o.isMesh && o.material.userData[key] !== undefined && !found) found = o.material; });
  return found;
};

describe('createIdle', () => {
  it('sways the tree crown a little', () => {
    const tree = thingModel('tree');
    const idle = createIdle([tree], { rand: seeded(1) });
    const crown = partOf(tree, 'sway');
    idle.update(1.3);
    expect(Math.abs(crown.rotation.z)).toBeGreaterThan(0);
    expect(Math.abs(crown.rotation.z)).toBeLessThanOrEqual(0.05);
  });

  it('lets the volcano smoke rise and start again every 3 s', () => {
    const volcano = thingModel('volcano');
    const idle = createIdle([volcano], { rand: seeded(1) });
    const puff = partOf(volcano, 'smoke');
    idle.update(0.3);
    const low = puff.position.y;
    idle.update(1.5);
    expect(puff.position.y).toBeGreaterThan(low);
    idle.update(3.3);
    expect(puff.position.y).toBeCloseTo(low);
  });

  it('circles the bird around the mountain top', () => {
    const mountain = thingModel('mountain');
    const idle = createIdle([mountain], { rand: seeded(1) });
    const bird = partOf(mountain, 'circle');
    const { center, radius } = bird.userData;
    for (const t of [0, 1, 2, 3]) {
      idle.update(t);
      expect(Math.hypot(bird.position.x - center[0], bird.position.z - center[2])).toBeCloseTo(radius);
    }
  });

  it('pulses the lava and shimmers the rainbow', () => {
    const volcano = thingModel('volcano');
    const rainbow = thingModel('rainbow');
    const idle = createIdle([volcano, rainbow], { rand: seeded(1) });
    const lava = materialWith(volcano, 'pulse');
    idle.update(0);
    const before = lava.emissiveIntensity;
    idle.update(0.8);
    expect(lava.emissiveIntensity).not.toBeCloseTo(before);
    const band = materialWith(rainbow, 'shimmer');
    expect(band.emissive.getHex()).toBe(band.color.getHex());
    idle.update(0.4);
    expect(band.emissiveIntensity).toBeGreaterThan(0);
  });

  it('bobs the whale and keeps the butterfly near its rock', () => {
    const ocean = thingModel('ocean');
    const rock = thingModel('rock');
    const idle = createIdle([ocean, rock], { rand: seeded(1) });
    const whale = partOf(ocean, 'surface');
    const fly = partOf(rock, 'flutter');
    const seen = new Set();
    for (let t = 0; t < 4; t += 0.5) {
      idle.update(t);
      seen.add(whale.position.y.toFixed(3));
      expect(Math.hypot(fly.position.x - fly.userData.center[0], fly.position.z - fly.userData.center[2])).toBeLessThanOrEqual(fly.userData.radius * 1.1);
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it('leaves things without moving parts alone', () => {
    expect(() => createIdle([thingModel('castle'), thingModel('river')]).update(1)).not.toThrow();
  });
});
