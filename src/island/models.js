// The 10 Nature things at island scale (approved prototype shapes, soft palette). Ground is y = 0.
import * as THREE from 'three';
import { SEA_Y } from './shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';
import { tag } from './looks.js';

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
const put = (mesh, x, y, z) => {
  mesh.position.set(x, y, z);
  return mesh;
};

function volcano() {
  const g = new THREE.Group();
  const body = new THREE.CylinderGeometry(0.5, 1.44, 1.62, 9, 3);
  const pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i)) < 0.76) {
      pos.setX(i, pos.getX(i) * (1 + Math.sin(i * 7.1) * 0.08));
      pos.setZ(i, pos.getZ(i) * (1 + Math.cos(i * 3.3) * 0.08));
    }
  }
  body.computeVertexNormals();
  g.add(put(new THREE.Mesh(body, tag(mat('#9c6f58'), { snow: 0.35 })), 0, 0.81, 0));
  const lava = mat('#f08a4b', { emissive: '#e8692e', emissiveIntensity: 0.6 });
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.07, 9), lava), 0, 1.62, 0));
  for (const a of [0.3, 2.4, 4.4]) {
    const stream = put(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.99, 0.045), lava), Math.cos(a) * 0.74, 1.12, Math.sin(a) * 0.74);
    stream.lookAt(0, 1.12, 0);
    stream.rotateX(-0.55);
    g.add(stream);
  }
  const smoke = mat('#d9d4cf');
  for (const [x, y, z, r] of [[0, 2.02, 0, 0.29], [0.22, 2.38, 0.09, 0.23], [0.05, 2.7, -0.09, 0.18]]) {
    g.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), smoke), x, y, z));
  }
  return g;
}

function mountain() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.99, 1.8, 6), tag(mat('#8593a3'), { snow: 0.35 })), 0, 0.9, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.68, 6), mat('#f6f3ee')), 0, 1.48, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.17, 6), tag(mat('#7a8899'), { snow: 0.35 })), 0.72, 0.585, 0.27));
  return g;
}

function rainbow() {
  const g = new THREE.Group();
  ['#e98a7e', '#f2b36b', '#f3d77a', '#8fcf8f', '#86b6e8', '#b39ce6'].forEach((color, i) => {
    g.add(put(new THREE.Mesh(new THREE.TorusGeometry(1.2 - i * 0.12, 0.06, 6, 28, Math.PI), mat(color, { roughness: 0.6 })), 0, 0.06, 0));
  });
  return g;
}

function tree() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.091, 0.13, 0.65, 6), mat('#8a5a3b')), 0, 0.325, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.546, 0.91, 7), tag(mat('#5fb874'), { snow: 0.55 })), 0, 0.975, 0));
  g.add(put(new THREE.Mesh(new THREE.ConeGeometry(0.416, 0.715, 7), tag(mat('#5fb874'), { snow: 0.55 })), 0, 1.43, 0));
  return g;
}

function mushroom() {
  const g = new THREE.Group();
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.169, 0.52, 8), mat('#f4ead8')), 0, 0.26, 0));
  g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.416, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), tag(mat('#e0705a'), { snow: 0.15 })), 0, 0.494, 0));
  const dot = tag(mat('#fff6e8'), { nightGlow: { color: '#bfffe0', intensity: 1.2 } });
  for (const [x, y, z] of [[0.156, 0.78, 0.195], [-0.195, 0.754, 0.065], [0.026, 0.858, -0.195], [0.26, 0.676, -0.13]]) {
    g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.0585, 6, 4), dot), x, y, z));
  }
  return g;
}

function crystal() {
  const g = new THREE.Group();
  const glass = tag(mat('#9b7bff', { roughness: 0.25, metalness: 0.1, emissive: '#3a1f99', emissiveIntensity: 0.35 }), { nightGlow: { color: '#8a6cff', intensity: 0.9 } });
  for (const [x, y, z, s, r] of [[0, 0.495, 0, 0.55, 0], [0.275, 0.33, 0.11, 0.352, 0.4], [-0.242, 0.308, 0.055, 0.33, -0.35]]) {
    const c = put(new THREE.Mesh(new THREE.OctahedronGeometry(s, 0), glass), x, y, z);
    c.scale.set(0.55, 1.4, 0.55);
    c.rotation.z = r;
    g.add(c);
  }
  return g;
}

function rock() {
  const g = new THREE.Group();
  const big = put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), tag(mat('#9a9590'), { snow: 0.35 })), 0, 0.28, 0);
  big.scale.set(1.2, 0.8, 1);
  g.add(big, put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), tag(mat('#b1aca6'), { snow: 0.35 })), 0.45, 0.15, 0.1));
  return g;
}

// River: a little wooden bridge over the island's river (it spans along x).
function river() {
  const g = new THREE.Group();
  const wood = mat('#b08158');
  const rail = mat('#8a5a3b');
  for (let i = 0; i < 8; i++) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.42), wood), -0.49 + i * 0.14, 0.1 + 0.08 * Math.sin((Math.PI * i) / 7), 0));
  }
  for (const z of [-0.2, 0.2]) {
    g.add(put(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.04), rail), 0, 0.34, z));
    for (const x of [-0.5, 0.5]) g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6), rail), x, 0.17, z));
  }
  return g;
}

function cloud() {
  const g = new THREE.Group();
  const puff = tag(mat('#ffffff', { roughness: 1 }), { rainGrey: true });
  for (const [x, y, z, r] of [[0, 0, 0, 0.42], [0.42, -0.06, 0, 0.32], [-0.42, -0.08, 0.05, 0.3], [0.15, 0.22, 0, 0.3]]) {
    g.add(put(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), puff), x, 2.3 + y, z));
  }
  return g;
}

// Ocean: a whale surfacing among little waves.
function ocean() {
  const g = new THREE.Group();
  const whale = mat('#6f8fc4');
  const back = put(new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), whale), 0, SEA_Y, 0);
  back.scale.set(1.6, 0.6, 0.8);
  const fluke = put(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.2), whale), 0.85, SEA_Y + 0.3, 0);
  fluke.rotation.z = 0.35;
  g.add(back, fluke);
  const foam = mat('#f4fbff', { roughness: 0.6 });
  for (const [x, y] of [[-0.05, 0.3], [0.05, 0.42], [-0.02, 0.54]]) {
    g.add(put(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), foam), x, SEA_Y + y, 0));
  }
  for (const [x, z] of [[-0.9, 0.5], [0.4, -0.7], [1.1, 0.6]]) {
    g.add(put(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 16, Math.PI), foam), x, SEA_Y, z));
  }
  return g;
}

// Any thing without its own model gets a little wooden sign.
function sign() {
  const g = new THREE.Group();
  const wood = mat('#b08158');
  g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.7, 6), wood), 0, 0.35, 0));
  g.add(put(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.32, 0.06), mat('#fff1dc')), 0, 0.62, 0.03));
  return g;
}

const MODELS = { volcano, mountain, rainbow, tree, mushroom, crystal, rock, river, cloud, ocean };

/** The island model for a thing (by slug), merged, softened and casting shadows. */
export function thingModel(slug) {
  const build = MODELS[slug] ?? sign;
  const model = mergeByMaterial(soften(build()), { shadows: true });
  model.name = `Thing:${slug}`;
  model.userData.slug = slug;
  return model;
}
