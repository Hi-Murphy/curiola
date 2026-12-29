import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const materialKey = (m) =>
  [m.type, m.color?.getHexString(), m.emissive?.getHexString(), m.emissiveIntensity, m.flatShading, m.transparent, m.opacity, m.side, JSON.stringify({ s: m.userData.snow, r: m.userData.rainGrey, n: m.userData.nightGlow, w: m.userData.sway, p: m.userData.pulse, h: m.userData.shimmer })].join('|');

/**
 * Merge every mesh under `group` into one mesh per material look, so a cluster of small
 * models costs a few draw calls. Geometry is baked in the group's own space.
 */
export function mergeByMaterial(group, { shadows = false } = {}) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((object) => {
    if (!object.isMesh) return;
    const key = materialKey(object.material);
    let geo = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone();
    geo.deleteAttribute('uv');
    geo = geo.applyMatrix4(object.matrixWorld);
    if (!buckets.has(key)) buckets.set(key, { material: object.material, geometries: [] });
    buckets.get(key).geometries.push(geo);
  });
  const merged = new THREE.Group();
  for (const { material, geometries } of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    merged.add(mesh);
    for (const geo of geometries) geo.dispose();
  }
  return merged;
}
