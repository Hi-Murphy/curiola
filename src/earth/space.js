import * as THREE from 'three';
import { soften } from '../core/soften.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function stars(rand) {
  const points = [];
  const dir = new THREE.Vector3();
  for (let i = 0; i < 700; i++) {
    dir.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize().multiplyScalar(160);
    points.push(dir.x, dir.y, dir.z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const mesh = new THREE.Points(geo, new THREE.PointsMaterial({
    color: '#fff4d6', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false,
  }));
  mesh.name = 'Stars';
  return mesh;
}

function moon(rand) {
  const g = new THREE.Group();
  g.name = 'Moon';
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.05, 48, 36), mat('#cfcadf')));
  const crater = mat('#b0aac8');
  for (let i = 0; i < 10; i++) {
    const dir = new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() * 0.9 + 0.1).normalize();
    const c = new THREE.Mesh(new THREE.CircleGeometry(0.08 + rand() * 0.12, 20), crater);
    c.position.copy(dir).multiplyScalar(1.054);
    c.lookAt(dir.clone().multiplyScalar(2));
    g.add(c);
  }
  const flagDir = new THREE.Vector3(-0.3, 0.8, 0.5).normalize();
  const flag = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), mat('#fffaf0'));
  pole.position.set(0, 0.15, 0);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.09), mat('#ee8a5e', { side: THREE.DoubleSide }));
  cloth.position.set(0.07, 0.26, 0);
  flag.add(pole, cloth);
  flag.position.copy(flagDir).multiplyScalar(1.05);
  flag.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), flagDir);
  g.add(flag);
  g.position.set(7.6, -1.6, -2.5);
  return g;
}

function station() {
  const g = new THREE.Group();
  g.name = 'Station';
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 16), mat('#fffaf0'));
  core.rotation.z = Math.PI / 2;
  g.add(core);
  for (const x of [-0.6, 0.6]) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.28), mat('#6f9fd8', { metalness: 0.3, roughness: 0.4 }));
    panel.position.x = x;
    g.add(panel);
  }
  g.rotation.set(0.4, 0.3, 0.2);
  g.position.set(5.2, 3.4, 0.5);
  return g;
}

const BODIES = {
  moon: { build: moon, label: new THREE.Vector3(0, 1.6, 0) },
  station: { build: station, label: new THREE.Vector3(0, 0.55, 0) },
};

/**
 * Stars plus the space places in the content.
 * @param bodies body names from section data, e.g. ['moon', 'station']
 * @returns {{ group, objects: Map<string, THREE.Object3D>, anchors: Map<string, THREE.Vector3>, update(dt) }}
 *   objects are the body models (for picking); anchors are world points for their labels.
 */
export function createSpace(bodies, rand) {
  const group = new THREE.Group();
  group.name = 'Space';
  group.add(stars(rand));
  const objects = new Map();
  const anchors = new Map();
  const spinning = [];
  for (const name of bodies) {
    const body = BODIES[name];
    if (!body) continue;
    const object = body.build(rand);
    soften(object);
    group.add(object);
    spinning.push(object);
    objects.set(name, object);
    anchors.set(name, object.position.clone().add(body.label));
  }
  return {
    group,
    objects,
    anchors,
    update(dt) {
      for (const object of spinning) object.rotation.y += dt * 0.05;
    },
  };
}
