// The Animals island ground mesh: one smooth heightfield over the tile, coloured by the blended habitats.
import * as THREE from 'three';
import { TILE } from '../island/shape.js';
import { softenColor } from '../core/soften.js';
import { paintSnow } from '../island/looks.js';
import { smooth } from './land.js';

const SEGMENTS = 160;
const SAND = new THREE.Color('#f1dcae');
const SEABED = new THREE.Color('#d8c99c');
const SNOW = new THREE.Color('#f7f9fb');

/** The ground for `land` (see createLand): vertex colours, smooth shading, whitens in snow. */
export function buildGround(land) {
  const geo = new THREE.PlaneGeometry(TILE, TILE, SEGMENTS, SEGMENTS).rotateX(-Math.PI / 2);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const tints = land.land.map((h) => softenColor(new THREE.Color(h.ground)));
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const e = land.inland(x, z);
    const ws = e > 0 ? land.weights(x, z) : null;
    const y = land.heightAt(x, z, ws);
    pos.setY(i, y);
    if (e <= 0) {
      c.copy(SAND).lerp(SEABED, smooth(0, -1.2, e));
    } else {
      c.setRGB(0, 0, 0);
      ws.forEach((w, k) => { if (w > 0.002) c.r += tints[k].r * w, c.g += tints[k].g * w, c.b += tints[k].b * w; });
      c.lerp(SNOW, smooth(0.85, 1.1, y));                                          // the peak's snowy top
      c.multiplyScalar(1 + 0.04 * Math.sin(x * 7 + z * 4.1) * Math.sin(z * 6.3 - x * 3.1));   // a little mottling
      c.lerp(SAND, 1 - smooth(0.15, 0.55, e));                                     // the beach
    }
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, paintSnow(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.82));
  mesh.name = 'HabitatGround';
  mesh.receiveShadow = true;
  return mesh;
}
