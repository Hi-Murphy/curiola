import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createGlobe, SUN_DIRECTION } from '../../src/earth/globe.js';
import { addFlatten, createFlattenUniforms } from '../../src/earth/flatten.js';
import { createLandmark, buildContinentDecor } from '../../src/earth/landmarks.js';
import { LANDMARK_KINDS } from '../../src/earth/landmark-kinds.js';
import { toPlaces, earthPlaces, WILD_LANDS } from '../../src/earth/places.js';
import { SECTIONS } from '../../src/content/client.js';
import { EARTH_RADIUS } from '../../src/earth/geo.js';
import { seeded } from '../../src/core/random.js';

const places = earthPlaces(toPlaces(SECTIONS));
const nature = places.find((p) => p.id === 'nature');

describe('addFlatten', () => {
  it('adds the unroll code and shares the uniforms', () => {
    const uniforms = createFlattenUniforms(EARTH_RADIUS);
    const material = addFlatten(new THREE.MeshStandardMaterial(), uniforms, 'test');
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader };
    material.onBeforeCompile(shader);
    expect(shader.vertexShader).toContain('vec3 flattenPoint(vec3 p)');
    expect(shader.vertexShader).toContain('transformed = flattenPoint(transformed);');
    expect(shader.vertexShader).toContain('objectNormal = normalize(mix(objectNormal, uCenter, flatWeight(position)));');
    expect(shader.uniforms.uFlat).toBe(uniforms.uFlat);
    expect(material.customProgramCacheKey()).toBe('flatten-test');
  });
});

describe('createGlobe', () => {
  const globe = createGlobe([...places, ...WILD_LANDS]);

  it('builds ground, water, night lights and atmosphere', () => {
    for (const name of ['Ground', 'Water', 'NightLights', 'Atmosphere']) {
      expect(globe.group.getObjectByName(name), name).toBeTruthy();
    }
  });

  it('paints a continent in its own colour and raises it above the sea', () => {
    const pos = globe.ground.geometry.attributes.position;
    const col = globe.ground.geometry.attributes.color;
    const dir = new THREE.Vector3();
    let best = -1;
    let index = 0;
    for (let i = 0; i < pos.count; i++) {
      const d = dir.fromBufferAttribute(pos, i).normalize().dot(nature.center);
      if (d > best) { best = d; index = i; }
    }
    const color = new THREE.Color().fromBufferAttribute(col, index);
    expect(color.getHexString()).toBe(new THREE.Color(nature.color).getHexString());
    expect(dir.fromBufferAttribute(pos, index).length()).toBeGreaterThan(EARTH_RADIUS + 0.08);
  });

  it('shares one set of unroll uniforms between ground and water', () => {
    const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader };
    globe.group.getObjectByName('Water').material.onBeforeCompile(shader);
    expect(shader.uniforms.uFlat).toBe(globe.flatten.uFlat);
  });

  it('setExtras() fades the atmosphere and night lights', () => {
    globe.setExtras(0.25);
    expect(globe.group.getObjectByName('Atmosphere').material.uniforms.uOpacity.value).toBe(0.25);
    expect(globe.group.getObjectByName('NightLights').material.uniforms.uOpacity.value).toBe(0.25);
  });

  it('lights the globe from the front left', () => {
    expect(SUN_DIRECTION.length()).toBeCloseTo(1);
    expect(SUN_DIRECTION.x).toBeLessThan(0);
    expect(SUN_DIRECTION.z).toBeGreaterThan(0);
  });
});

describe('landmarks', () => {
  it.each(LANDMARK_KINDS)('builds a %s that stands on the ground', (kind) => {
    const model = createLandmark(kind, seeded(1));
    const box = new THREE.Box3().setFromObject(model);
    expect(box.min.y).toBeGreaterThanOrEqual(-0.001);
    expect(box.max.y).toBeGreaterThan(0.05);
    expect(box.max.y).toBeLessThan(1);
  });

  it('rejects unknown kinds', () => {
    expect(() => createLandmark('castle', seeded(1))).toThrow(/Unknown landmark "castle"/);
  });

  it('decorates a continent with a few merged meshes on that continent', () => {
    const decor = buildContinentDecor(nature, seeded(3));
    const meshes = decor.children.filter((c) => c.isMesh);
    expect(meshes.length).toBeGreaterThan(3);
    expect(meshes.length).toBeLessThanOrEqual(20);
    for (const mesh of meshes) {
      mesh.geometry.computeBoundingSphere();
      const angle = mesh.geometry.boundingSphere.center.angleTo(nature.center);
      expect(angle).toBeLessThan(nature.radius + 0.1);
    }
  });
});
