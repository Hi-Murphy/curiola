import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { tag, setSnow, setRainGrey, setNightGlow, amount, paintSnow } from '../../src/island/looks.js';
import { buildDiorama } from '../../src/island/diorama.js';
import { buildWaterways } from '../../src/island/waterways.js';
import { thingModel } from '../../src/island/models.js';
import { seeded } from '../../src/core/random.js';
import { SECTIONS } from '../../src/content/client.js';

const materialOf = (object) => [object.material].flat()[0];
const hex = (m) => m.color.getHexString();
const meshMaterials = (object) => {
  const list = [];
  object.traverse((o) => o.isMesh && list.push(o.material));
  return list;
};

describe('looks', () => {
  it('whitens tagged materials in snow and restores them exactly', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#9fd486' }), { snow: 0.8 });
    const plain = new THREE.MeshStandardMaterial({ color: '#7a4b2a' });
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(), m), new THREE.Mesh(new THREE.BoxGeometry(), plain));
    const before = hex(m);
    setSnow(group, true);
    expect(m.color.getHSL({}).l).toBeGreaterThan(new THREE.Color(`#${before}`).getHSL({}).l + 0.1);
    expect(hex(plain)).toBe('7a4b2a');
    setSnow(group, false);
    expect(hex(m)).toBe(before);
  });

  it('greys rain clouds and restores them', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#ffffff' }), { rainGrey: true });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setRainGrey(mesh, true);
    expect(hex(m)).not.toBe('ffffff');
    setRainGrey(mesh, false);
    expect(hex(m)).toBe('ffffff');
  });

  it('lights up glowing things at night and turns them back', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#9b7bff', emissive: '#3a1f99', emissiveIntensity: 0.35 }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setNightGlow(mesh, true);
    expect(m.emissive.getHexString()).toBe('8a6cff');
    expect(m.emissiveIntensity).toBe(0.9);
    setNightGlow(mesh, false);
    expect(m.emissive.getHexString()).toBe('3a1f99');
    expect(m.emissiveIntensity).toBe(0.35);
  });

  it('tags the island: grass and sand whiten, fluffy clouds grey, crystal and mushroom spots glow', () => {
    const diorama = buildDiorama(SECTIONS.nature.island, buildWaterways(SECTIONS.nature.island), { rand: seeded(5) });
    const grass = [diorama.getObjectByName('Grass').material].flat();
    expect(grass.every((m) => m.userData.snow === 0.82)).toBe(true);
    expect([diorama.getObjectByName('Sand').material].flat()[0].userData.snow).toBe(0.5);
    expect(materialOf(diorama.getObjectByName('Fluff').children[0]).userData.rainGrey).toBe(true);
    expect(diorama.getObjectByName('Decor').children.some((m) => m.material.userData.snow === 0.55)).toBe(true);
    expect(meshMaterials(thingModel('crystal')).some((m) => m.userData.nightGlow)).toBe(true);
    expect(meshMaterials(thingModel('mushroom')).some((m) => m.userData.nightGlow)).toBe(true);
    expect(meshMaterials(thingModel('cloud')).every((m) => m.userData.rainGrey)).toBe(true);
    expect(meshMaterials(thingModel('volcano')).some((m) => m.userData.snow === 0.35)).toBe(true);
  });

  it('can be part-way, for smooth sky changes', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#000000' }), { snow: 1 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setSnow(mesh, 1);
    const full = m.color.r;
    setSnow(mesh, 0.5);
    expect(m.color.r).toBeGreaterThan(0);
    expect(m.color.r).toBeLessThan(full);
    setSnow(mesh, 0);
    expect(m.color.getHexString()).toBe('000000');
  });

  it('fades the night glow part-way too', () => {
    const m = tag(new THREE.MeshStandardMaterial({ color: '#9b7bff', emissive: '#3a1f99', emissiveIntensity: 0.35 }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setNightGlow(mesh, 0.5);
    expect(m.emissiveIntensity).toBeCloseTo(0.625);
    setNightGlow(mesh, 0);
    expect(m.emissiveIntensity).toBe(0.35);
  });

  it('reads true and false as 1 and 0', () => {
    expect([amount(true), amount(false), amount(0.3)]).toEqual([1, 0, 0.3]);
  });

  it('keeps an amount between 0 and 1', () => {
    expect([amount(-0.2), amount(1.4), amount(0)]).toEqual([0, 1, 0]);
  });
});

describe('paintSnow', () => {
  it('whitens a vertex-coloured material through its shader, by strength × snow', () => {
    const m = paintSnow(new THREE.MeshStandardMaterial({ vertexColors: true }), 0.5);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), m);
    setSnow(mesh, 0.6);
    expect(m.userData.paintSnow.uniform.value).toBeCloseTo(0.3);
    const shader = { uniforms: {}, fragmentShader: '#include <common>\n#include <color_fragment>' };
    m.onBeforeCompile(shader);
    expect(shader.uniforms.uPaintSnow).toBe(m.userData.paintSnow.uniform);
    expect(shader.fragmentShader).toContain('mix(diffuseColor.rgb');
    expect(m.customProgramCacheKey()).toBe('paint-snow');
    // the fake shader above stands in for three's: these are the chunks paintSnow hooks into
    const real = THREE.ShaderLib.standard.fragmentShader;
    expect(real).toContain('#include <common>');
    expect(real).toContain('#include <color_fragment>');
  });
});
