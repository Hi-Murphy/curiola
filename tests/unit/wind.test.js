import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { wind, sway } from '../../src/island/wind.js';
import { buildDiorama } from '../../src/island/diorama.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

describe('wind', () => {
  it('bends a tagged material in its vertex shader, on a shared clock', () => {
    const m = sway(new THREE.MeshStandardMaterial(), 0.03);
    expect(m.userData.sway).toBe(0.03);
    const shader = { uniforms: {}, vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}' };
    m.onBeforeCompile(shader);
    expect(shader.uniforms.uWind).toBe(wind);
    expect(shader.vertexShader).toContain('uniform float uWind;');
    expect(shader.vertexShader).toContain('transformed.x +=');
    expect(m.customProgramCacheKey()).toBe('sway:0.03');
  });

  it('moves the decor trees and bushes', () => {
    const layout = SECTIONS.nature.island;
    const diorama = buildDiorama(layout, buildWaterways(layout), { rand: seeded(5) });
    const swaying = diorama.getObjectByName('Decor').children.filter((m) => m.material.userData.sway);
    expect(swaying.length).toBeGreaterThanOrEqual(2);
  });
});
