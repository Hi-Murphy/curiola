import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EARTH_RADIUS as R, latLon } from './geo.js';

const UP = new THREE.Vector3(0, 1, 0);
const PUFFS = [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]];

/** One cloud (four soft lumps), placed at `dir` on a shell of `radius`. */
function cloud(dir, radius, scale, spin) {
  const parts = PUFFS.map(([x, y, z, r]) =>
    new THREE.IcosahedronGeometry(r * scale, 1).translate(x * scale, y * scale, z * scale));
  const geo = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  const rotation = new THREE.Quaternion().setFromUnitVectors(UP, dir)
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, spin));
  return geo.applyMatrix4(new THREE.Matrix4().compose(dir.clone().multiplyScalar(radius), rotation, new THREE.Vector3(1, 1, 1)));
}

function layer(name, geometries, color, opacity) {
  const material = new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true, transparent: true, opacity });
  const mesh = new THREE.Mesh(mergeGeometries(geometries), material);
  for (const g of geometries) g.dispose();
  mesh.name = name;
  mesh.userData.baseOpacity = opacity;
  return mesh;
}

function around(land, rand, spread) {
  const offset = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(land.radius * spread * 2);
  return land.center.clone().add(offset).normalize();
}

/**
 * @param places places on Earth (soon ones get lock clouds)
 * @param wildLands unexplored lands (the ones with `fog` get fog clouds; the poles get caps)
 */
export function createClouds(places, wildLands, rand) {
  const drift = [];
  for (let i = 0; i < 16; i++) {
    drift.push(cloud(latLon(-60 + rand() * 120, rand() * 360 - 180), R + 0.55 + rand() * 0.3, 0.35 + rand() * 0.25, rand() * 6));
  }
  const locks = [];
  for (const place of places.filter((p) => p.status !== 'open')) {
    for (let i = 0; i < 14; i++) locks.push(cloud(around(place, rand, 0.35), R + 0.2 + rand() * 0.06, 0.36 + rand() * 0.18, rand() * 6));
  }
  const fog = [];
  for (const land of wildLands.filter((l) => l.fog)) {
    for (let i = 0; i < 9; i++) fog.push(cloud(around(land, rand, 0.6), R + 0.34 + rand() * 0.1, 0.36 + rand() * 0.2, rand() * 6));
  }
  for (let i = 0; i < 22; i++) {
    const lat = (i % 2 ? -1 : 1) * (68 + rand() * 22);
    fog.push(cloud(latLon(lat, rand() * 360 - 180), R + 0.33, 0.42 + rand() * 0.25, rand() * 6));
  }

  const group = new THREE.Group();
  group.name = 'Clouds';
  const driftMesh = layer('DriftClouds', drift, '#ffffff', 0.95);
  group.add(driftMesh, layer('LockClouds', locks, '#eef0f7', 1), layer('FogClouds', fog, '#e9ecf6', 1));

  return {
    group,
    update(dt) {
      driftMesh.rotation.y += dt * 0.012;
    },
    setOpacity(opacity) {
      for (const mesh of group.children) {
        mesh.material.opacity = mesh.userData.baseOpacity * opacity;
        mesh.visible = opacity > 0.01;
      }
    },
  };
}
