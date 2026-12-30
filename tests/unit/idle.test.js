import * as THREE from 'three';
import { describe, it, expect } from 'vitest';
import { thingModel } from '../../src/island/models.js';
import { createIdle, shimmerBands } from '../../src/island/idle.js';
import { seeded } from '../../src/core/random.js';
import { SEA_Y } from '../../src/island/shape.js';
import { standSpot } from '../../src/island/travel.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { SECTIONS, THINGS } from '../../src/content/client.js';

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
    const band = materialWith(rainbow, 'shimmer');
    expect(band.userData.shimmer.uShimmerOn.value).toBe(0);
    idle.update(0);
    const before = lava.emissiveIntensity;
    idle.update(0.8);
    expect(lava.emissiveIntensity).not.toBeCloseTo(before);
    idle.update(0.4);
    expect(band.userData.shimmer.uShimmerOn.value).toBe(1);
    expect(band.userData.shimmer.uShimmerTime.value).toBe(0.4);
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

  it('keeps the whale rim in the sea and the spout on the whale', () => {
    const ocean = thingModel('ocean');
    const idle = createIdle([ocean], { rand: seeded(1) });
    const whale = partOf(ocean, 'surface');
    const spout = partOf(ocean, 'spout');
    for (let t = 0; t < 8; t += 0.1) {
      idle.update(t);
      expect(whale.position.y).toBeLessThanOrEqual(SEA_Y + 1e-9);
      expect(spout.position.y - whale.position.y).toBeCloseTo(0.3);
    }
  });

  it('starts the smoke in the crater', () => {
    const volcano = thingModel('volcano');
    const idle = createIdle([volcano], { rand: seeded(1) });
    const lows = [];
    for (const t of [0, 1, 2]) {
      idle.update(t);
      for (const p of volcano.children.filter((c) => c.userData.motion === 'smoke')) lows.push(p.position.y);
    }
    expect(Math.min(...lows)).toBeGreaterThanOrEqual(1.65);
  });

  it('never flattens the bird wings to nothing', () => {
    const mountain = thingModel('mountain');
    const idle = createIdle([mountain], { rand: seeded(1) });
    const bird = partOf(mountain, 'circle');
    for (let t = 0; t < 6; t += 0.01) {
      idle.update(t);
      expect(Math.abs(bird.scale.y)).toBeGreaterThanOrEqual(0.05);
    }
  });

  it('keeps the butterfly away from where Ola stands at the rock', () => {
    const rock = thingModel('rock');
    const idle = createIdle([rock], { rand: seeded(1) });
    const fly = partOf(rock, 'flutter');
    const { island } = THINGS.rock;
    const turn = ((island.turn ?? 0) * Math.PI) / 180;
    const ola = standSpot(THINGS.rock, buildWaterways(SECTIONS.nature.island));
    let nearest = Infinity;
    for (let a = 0; a < Math.PI * 2; a += 0.01) {
      idle.update((a - fly.userData.seed) / fly.userData.speed);
      const { x, z } = fly.position;
      const wx = island.x + x * Math.cos(turn) + z * Math.sin(turn);
      const wz = island.z - x * Math.sin(turn) + z * Math.cos(turn);
      nearest = Math.min(nearest, Math.hypot(wx - ola.x, wz - ola.z));
    }
    expect(nearest).toBeGreaterThanOrEqual(0.45);
  });

  it('puts every moving part and glow back as built with reset()', () => {
    const volcano = thingModel('volcano');
    const rainbow = thingModel('rainbow');
    const tree = thingModel('tree');
    const roots = [volcano, rainbow, tree];
    const poses = () => roots.flatMap((r) => r.children.filter((c) => c.userData.motion))
      .map((p) => [...p.position.toArray(), ...p.quaternion.toArray(), ...p.scale.toArray()]);
    const lava = materialWith(volcano, 'pulse');
    const band = materialWith(rainbow, 'shimmer');
    const idle = createIdle(roots, { rand: seeded(1) });
    const before = poses();
    const glow = lava.emissiveIntensity;
    idle.update(0.8);
    expect(poses()).not.toEqual(before);
    expect(lava.emissiveIntensity).not.toBeCloseTo(glow);
    idle.reset();
    expect(poses()).toEqual(before);
    expect(lava.emissiveIntensity).toBe(glow);
    expect(band.userData.shimmer.uShimmerOn.value).toBe(0);
  });

  it('leaves things without moving parts alone', () => {
    expect(() => createIdle([thingModel('castle'), thingModel('river')]).update(1)).not.toThrow();
  });

  it('copes with a mesh that has one material per face group, and still animates their glow', () => {
    const plain = new THREE.MeshStandardMaterial();
    const pulse = new THREE.MeshStandardMaterial({ emissive: '#ff4400', emissiveIntensity: 0.5 });
    pulse.userData.pulse = { min: 0.2, max: 1, speed: 2 };
    const shimmer = shimmerBands(new THREE.MeshStandardMaterial({ color: '#ff0000' }));
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [plain, pulse, shimmer]));
    const idle = createIdle([group]);
    expect(shimmer.userData.shimmer.uShimmerOn.value).toBe(0);
    idle.update(0.5);
    expect(pulse.emissiveIntensity).toBeCloseTo(0.2 + 0.8 * (0.5 + 0.5 * Math.sin(1)));
    expect(shimmer.userData.shimmer.uShimmerOn.value).toBe(1);
    expect(plain.emissiveIntensity).toBe(1);          // a plain material is left alone
    idle.reset();
    expect(pulse.emissiveIntensity).toBe(0.5);
    expect(shimmer.userData.shimmer.uShimmerOn.value).toBe(0);
  });
});

describe('shimmerBands', () => {
  it('patches the standard shader so the rainbow compiles (vColor is a vec4)', () => {
    const material = shimmerBands(new THREE.MeshStandardMaterial());
    expect(material.vertexColors).toBe(true);
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
    material.onBeforeCompile(shader);
    expect(shader.vertexShader).toContain('attribute float band');
    expect(shader.vertexShader).toContain('vBand = band');
    expect(shader.fragmentShader).toContain('uniform float uShimmerTime');
    expect(shader.fragmentShader).toContain('varying float vBand');
    expect(shader.fragmentShader).toContain('vColor.rgb * uShimmerOn');
    expect(shader.uniforms.uShimmerTime).toBe(material.userData.shimmer.uShimmerTime);
  });
});
