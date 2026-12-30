import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { cutBlock, flat, strip, createBurst, createRain, flowDots, pop, approach, castShadows, GROUND, OLA_ON_BLOCK } from '../../src/things/parts.js';
import { softenColor } from '../../src/core/soften.js';

const box = (object) => new THREE.Box3().setFromObject(object);
const instanceY = (mesh, i) => {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixPosition(m).y;
};

describe('toy parts', () => {
  it('cutBlock is grass over soil, cut at z = 0, with Ola’s spot on top behind the cut', () => {
    const b = box(cutBlock());
    expect(b.max.y).toBeCloseTo(GROUND);
    expect(b.min.y).toBeCloseTo(-1.35);
    expect(b.max.z).toBeCloseTo(0);
    expect(b.min.z).toBeCloseTo(-2.4);
    expect(b.max.x - b.min.x).toBeCloseTo(4.2);
    expect(OLA_ON_BLOCK.y).toBe(GROUND);
    expect(OLA_ON_BLOCK.z).toBeLessThan(0);
  });

  it('flat shapes and strips lie just in front of the cut face, facing out', () => {
    const shape = flat([[0, 0], [1, 0], [0, 1]], '#ffffff');
    expect(shape.geometry.attributes.normal.getZ(0)).toBeCloseTo(1);
    expect(shape.position.z).toBeGreaterThan(0);
    const s = box(strip([0, 0], [0, -1], 0.1, '#ffffff'));
    expect(s.max.x - s.min.x).toBeCloseTo(0.1);
    expect(s.min.y).toBeCloseTo(-1);
    expect(s.max.y).toBeCloseTo(0);
  });

  it('a strip from a point to itself is a hidden, empty mesh instead of NaN', () => {
    const s = strip([1, 1], [1, 1], 0.1, '#ffffff');
    expect(s.visible).toBe(false);
    expect(s.geometry.attributes.position).toBeUndefined();
  });

  it('a burst is hidden until it starts, flies up, stays above the ground and ends', () => {
    const burst = createBurst({ name: 'Test', count: 9, colors: ['#ffffff'], rise: 2, gravity: 3, seconds: 1, rand: () => 0.5 });
    expect(burst.mesh.name).toBe('Test');
    expect(burst.mesh.visible).toBe(false);
    burst.start(new THREE.Vector3(0, 1, 0));
    expect(burst.mesh.visible).toBe(true);
    expect(burst.mesh.count).toBe(9);
    burst.update(0.2);
    expect(instanceY(burst.mesh, 0)).toBeGreaterThan(1);
    for (let i = 0; i < 6; i++) burst.update(0.1);
    expect(instanceY(burst.mesh, 0)).toBeGreaterThanOrEqual(0.03);
    burst.update(0.5);
    expect(burst.mesh.visible).toBe(false);
    expect(burst.running).toBe(false);
  });

  it('a burst stops at its floor, which a cut-away can set to the ground', () => {
    const burst = createBurst({ name: 'Test', count: 3, colors: ['#ffffff'], gravity: 50, seconds: 2, floor: GROUND, rand: () => 0 });
    burst.start(new THREE.Vector3(0, 0.5, 0));
    burst.update(1);
    expect(instanceY(burst.mesh, 0)).toBeCloseTo(GROUND);
  });

  it('burst colours are softened like the models, unless the burst glows', () => {
    const colourOf = (mesh) => mesh.getColorAt(0, new THREE.Color());
    const plain = createBurst({ name: 'Plain', count: 2, colors: ['#e9a23b'] });
    const glowing = createBurst({ name: 'Glow', count: 2, colors: ['#e9a23b'], glow: true });
    expect(colourOf(plain.mesh).getHex()).toBe(softenColor(new THREE.Color('#e9a23b')).getHex());
    expect(colourOf(glowing.mesh).getHexString()).toBe('e9a23b');
  });

  it('a calm burst has a third of the pieces and ends sooner', () => {
    const burst = createBurst({ name: 'Test', count: 9, colors: ['#ffffff'], seconds: 1 });
    burst.start(new THREE.Vector3(), { calm: true });
    expect(burst.mesh.count).toBe(3);
    burst.update(0.65);
    expect(burst.running).toBe(false);
  });

  it('flow dots run along their path, and stand evenly spaced when still', () => {
    const flow = flowDots([[0, 0, 0], [0, 2, 0]], { count: 2, speed: 0.5 });
    const [a, b] = flow.group.children;
    expect(a.position.y).toBeCloseTo(0.5);           // placed still at once
    expect(b.position.y).toBeCloseTo(1.5);
    flow.update(0);
    expect(a.position.y).toBeCloseTo(0.5);           // moving from time 0 starts where still does: no jump
    expect(b.position.y).toBeCloseTo(1.5);
    flow.update(1);
    expect(a.position.y).toBeCloseTo(1.5);           // 1 × 0.5 + 0.25 = 0.75 along the path
    expect(b.position.y).toBeCloseTo(0.5);           // 0.5 + 0.75 = 1.25, wrapped to 0.25 along
  });

  it('flow dots never give NaN: negative time wraps, zero-length pieces and empty paths are skipped', () => {
    const ys = (flow) => flow.group.children.map((d) => d.position.y);
    const flow = flowDots([[0, 0, 0], [0, 0, 0], [0, 2, 0]], { count: 2, speed: 0.5 });
    flow.update(-3);
    ys(flow).forEach((y) => {
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(2);
    });
    const empty = flowDots([[1, 2, 3], [1, 2, 3]], { count: 2 });
    empty.update(1);
    empty.group.children.forEach((d) => expect(d.position.toArray()).toEqual([1, 2, 3]));
  });

  it('Ola’s block spot is frozen (it is shared), but can be cloned', () => {
    expect(Object.isFrozen(OLA_ON_BLOCK)).toBe(true);
    const mine = OLA_ON_BLOCK.clone();
    mine.x = 5;
    expect(mine.x).toBe(5);
    expect(OLA_ON_BLOCK.x).toBeCloseTo(-1.65);
  });

  it('pop overshoots a little and lands on 1; approach eases toward a target', () => {
    expect(pop(0)).toBeCloseTo(0);
    expect(pop(1)).toBeCloseTo(1);
    expect(pop(2)).toBeCloseTo(1);
    expect(Math.max(...[0.6, 0.7, 0.8].map(pop))).toBeGreaterThan(1);
    expect(approach(0, 1, 0.1, 8)).toBeCloseTo(1 - Math.exp(-0.8));
  });

  it('castShadows turns on shadows for every mesh', () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
    castShadows(g);
    expect(g.children[0].castShadow).toBe(true);
  });

  it('softenColor is the palette pass for one colour', () => {
    const material = new THREE.MeshStandardMaterial({ color: '#e9a23b' });
    const hsl = {};
    softenColor(material.color).getHSL(hsl);
    const raw = new THREE.Color('#e9a23b').getHSL({});
    expect(hsl.s).toBeCloseTo(raw.s * 0.8);
    expect(hsl.l).toBeCloseTo(raw.l + (1 - raw.l) * 0.08);
  });
});

describe('createRain', () => {
  it('drops fall from the top to the floor over the area, again and again', () => {
    const rain = createRain({ count: 5, area: [-1, 1, -0.5, 0.5], top: 2, rand: () => 0.5 });
    expect(rain.mesh.name).toBe('Rain');
    expect(rain.mesh.visible).toBe(false);
    const m = new THREE.Matrix4();
    const at = (time) => {
      rain.pose(time);
      rain.mesh.getMatrixAt(0, m);
      return new THREE.Vector3().setFromMatrixPosition(m);
    };
    const first = at(0);
    expect(first.x).toBeCloseTo(0);
    expect(first.z).toBeCloseTo(0);
    expect(first.y).toBeLessThanOrEqual(2);
    expect(first.y).toBeGreaterThanOrEqual(0.03);
    expect(at(0.1).y).toBeLessThan(first.y);          // falling
    expect(at(0.1 + 1 / 1.1).y).toBeCloseTo(at(0.1).y);   // round again: this drop falls the whole way in 1 / 1.1 s
  });

  it('a drop’s foot lands on the floor, not below it', () => {
    const rain = createRain({ count: 1, top: 2, floor: 0.03, rand: () => 0.5 });
    rain.pose(1 / 1.1 - 1e-6);                        // the end of the fall
    const drop = new THREE.Matrix4();
    rain.mesh.getMatrixAt(0, drop);
    const foot = new THREE.Box3().setFromBufferAttribute(rain.mesh.geometry.attributes.position).applyMatrix4(drop);
    expect(foot.min.y).toBeGreaterThanOrEqual(0.03 - 1e-6);
  });

  it('falls slower with a smaller pace', () => {
    const rain = createRain({ count: 1, top: 2, rand: () => 0.5 });
    const m = new THREE.Matrix4();
    const drop = (time, pace) => {
      rain.pose(time, pace);
      rain.mesh.getMatrixAt(0, m);
      return new THREE.Vector3().setFromMatrixPosition(m).y;
    };
    const start = drop(0, 1);
    expect(start - drop(0.1, 0.5)).toBeLessThan(start - drop(0.1, 1));
  });
});
