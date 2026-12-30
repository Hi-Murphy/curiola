import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { cutBlock, flat, strip, createBurst, flowDots, pop, approach, castShadows, GROUND, OLA_ON_BLOCK } from '../../src/things/parts.js';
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
    flow.update(1);
    expect(a.position.y).toBeCloseTo(1);             // (1 × 0.5 + 0) % 1 = halfway
    expect(b.position.y).toBeCloseTo(0);             // (0.5 + 0.5) % 1 = the start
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
