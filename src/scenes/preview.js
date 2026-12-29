// Part 1 placeholder scene for every level: a small island with Ola and the leaf boat.
// Parts 2–4 replace it with the Earth, island and thing scenes.
import * as THREE from 'three';
import { createOla } from '../actors/ola.js';
import { createLeafBoat } from '../actors/leaf-boat.js';
import { soften } from '../core/soften.js';
import { disposeObject } from '../core/dispose.js';

const material = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function disc(radiusTop, radiusBottom, height, color, y, extra) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 48), material(color, extra));
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

export function createScene({ width, height, level }) {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfe0cf, 1.3));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.2);
  sun.position.set(6, 10, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 });
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const world = new THREE.Group();
  world.add(
    disc(3.2, 3.2, 0.3, 0x7ccbe2, -0.3, { roughness: 0.25 }),
    disc(2.0, 2.15, 0.22, 0xf1dcae, -0.12),
    disc(1.75, 1.85, 0.16, 0x9fd486, 0),
  );
  const ola = createOla({ pose: level === 'earth' ? 'wave' : 'idle' });
  ola.position.set(0.3, 0.08, 0.2);
  const boat = createLeafBoat();
  boat.scale.setScalar(0.5);
  boat.position.set(2.55, -0.15, 0.6);
  boat.rotation.y = -0.4;
  world.add(ola, boat);
  soften(world);
  scene.add(world);

  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 100);
  camera.position.set(4.5, 3.6, 7.5);
  camera.lookAt(0.3, 0.5, 0);

  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let time = 0;

  return {
    scene,
    camera,
    resize(w, h) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    },
    update(dt) {
      if (motion?.matches) return;
      time += dt;
      boat.position.y = -0.15 + Math.sin(time * 1.6) * 0.03;
      boat.rotation.z = Math.sin(time * 1.3) * 0.04;
      ola.rotation.y = Math.sin(time * 0.6) * 0.15;
    },
    dispose() {
      disposeObject(scene);
    },
  };
}
