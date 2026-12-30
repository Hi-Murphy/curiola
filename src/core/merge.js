import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Material tags something changes later (looks.js, wind.js, idle.js).
const LOOKS = ['snow', 'rainGrey', 'nightGlow', 'sway', 'pulse', 'shimmer'];

const materialKey = (m) =>
  [m.type, m.color?.getHexString(), m.emissive?.getHexString(), m.emissiveIntensity, m.flatShading, m.transparent, m.opacity, m.side, JSON.stringify({ s: m.userData.snow, r: m.userData.rainGrey, n: m.userData.nightGlow, w: m.userData.sway, p: m.userData.pulse, h: typeof m.userData.shimmer === 'object' ? 'bands' : m.userData.shimmer })].join('|');

/** A material whose look is just its colour, and nothing changes it later: no look tags, glow, see-through or own shader. */
export function isPlain(m) {
  return Boolean(m?.isMeshStandardMaterial) && !m.transparent && !m.map && m.emissive.getHex() === 0
    && !Object.hasOwn(m, 'onBeforeCompile') && LOOKS.every((tag) => m.userData[tag] === undefined);
}

// Plain materials that differ only in colour share a mesh: the colour moves into the vertices.
const paintKey = (m) => ['paint', m.type, m.roughness, m.metalness, m.flatShading, m.side].join('|');

/** Write the material's colour into every vertex (times the vertex colours it already uses). */
function paintVertices(geo, material) {
  const old = material.vertexColors ? geo.getAttribute('color') : null;
  const { r, g, b } = material.color;
  const count = geo.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = r * (old ? old.getX(i) : 1);
    colors[i * 3 + 1] = g * (old ? old.getY(i) : 1);
    colors[i * 3 + 2] = b * (old ? old.getZ(i) : 1);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** Painted geometries share a mesh, so they must all have the same attributes: keep position, normal and colour. */
function trimToPainted(geo) {
  for (const name of Object.keys(geo.attributes)) {
    if (!['position', 'normal', 'color'].includes(name)) geo.deleteAttribute(name);
  }
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  geo.morphAttributes = {};
  geo.clearGroups();
}

/** The material of a painted mesh: the same look in white, coloured by its vertices. */
function paintedLook(material) {
  const look = material.clone();
  look.color.set('#ffffff');
  look.vertexColors = true;
  return look;
}

/**
 * Merge every mesh under `group` into one mesh per material look, so a cluster of small
 * models costs a few draw calls. Geometry is baked in the group's own space.
 * With `paint`, plain materials (see isPlain) that differ only in colour merge too. Soften the group
 * first if it needs it: soften() cannot reach colours once they are in the vertices.
 */
export function mergeByMaterial(group, { shadows = false, paint = false } = {}) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((object) => {
    if (!object.isMesh) return;
    const painted = paint && isPlain(object.material);
    const key = painted ? paintKey(object.material) : materialKey(object.material);
    let geo = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geo.deleteAttribute('uv');
    if (painted) {
      paintVertices(geo, object.material);
      trimToPainted(geo);
    }
    geo = geo.applyMatrix4(object.matrixWorld);
    if (!buckets.has(key)) buckets.set(key, { material: painted ? paintedLook(object.material) : object.material, geometries: [] });
    buckets.get(key).geometries.push(geo);
  });
  const merged = new THREE.Group();
  for (const [key, { material, geometries }] of buckets) {
    const geometry = mergeGeometries(geometries);
    if (!geometry) throw new Error(`mergeByMaterial: the meshes for "${key}" have different attributes`);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    merged.add(mesh);
    for (const geo of geometries) geo.dispose();
  }
  return merged;
}
