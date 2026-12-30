// A golden feather (spec §7: hidden on the island, earned from quests and quizzes).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowSprite } from './night.js';

export function createFeather() {
  const group = new THREE.Group();
  group.name = 'Feather';
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.13, 0.12, 0.07, 0.42);
  shape.quadraticCurveTo(0.02, 0.48, 0, 0.5);
  shape.quadraticCurveTo(-0.02, 0.48, -0.07, 0.42);
  shape.quadraticCurveTo(-0.13, 0.12, 0, 0);
  const gold = new THREE.MeshStandardMaterial({
    color: '#f6c35a', emissive: '#e8a93a', emissiveIntensity: 0.45, metalness: 0.3, roughness: 0.35, side: THREE.DoubleSide,
  });
  // the quill is part of the vane's mesh (in the vane's space), so the feather is one gold mesh and its glow
  const quill = new THREE.CylinderGeometry(0.008, 0.012, 0.56, 6).toNonIndexed().translate(0, 0.24, 0.0075);
  const vane = new THREE.Mesh(mergeGeometries([new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false }), quill]), gold);
  vane.name = 'Vane';
  vane.position.set(0, 0.04, -0.0075);
  const glow = glowSprite('#ffd77a', 0.7);
  glow.position.y = 0.3;
  group.add(vane, glow);
  group.rotation.z = 0.35;
  return group;
}
