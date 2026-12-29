import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createRiverFlow } from '../../src/island/water.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

describe('createRiverFlow', () => {
  const ways = buildWaterways(SECTIONS.nature.island);
  const flow = createRiverFlow(ways.river, { rand: seeded(2) });
  const m = new THREE.Matrix4();
  const positions = () => Array.from({ length: flow.mesh.count }, (_, i) => {
    flow.mesh.getMatrixAt(i, m);
    return new THREE.Vector3().setFromMatrixPosition(m);
  });

  it('is one instanced mesh of foam flecks', () => {
    expect(flow.mesh.name).toBe('RiverFlow');
    expect(flow.mesh.isInstancedMesh).toBe(true);
  });

  it('drifts the flecks downstream, toward the sea', () => {
    const [a, b] = [ways.river.getPointAt(0), ways.river.getPointAt(1)];
    const mouth = a.length() > b.length() ? a : b;    // the end farther from the middle meets the sea
    flow.update(0);
    const before = positions();
    flow.update(1);
    const after = positions();
    const closer = after.filter((p, i) => p.distanceTo(mouth) < before[i].distanceTo(mouth)).length;
    expect(closer).toBeGreaterThan(flow.mesh.count * 0.7);
  });
});
