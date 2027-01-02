// The small piece of island a thing stands on (spec §8): the same sea, soil, sand and grass as the island.
import * as THREE from 'three';
import { SAND_R, GRASS_R, SEA_Y, islandShape } from '../island/shape.js';
import { mergeByMaterial } from '../core/merge.js';
import { soften } from '../core/soften.js';
import { seeded } from '../core/random.js';
import { PROP_KINDS } from '../habitats/props.js';

const RADIUS = 3.1;                // the round sea tile: round, so no corner is cut off when it turns
const SHRINK = 2.75 / SAND_R;      // the island outline, shrunk to a plinth (sand radius about 2.75)
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

function disc(r, h, color, y, extra) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), mat(color, extra));
  mesh.position.y = y;
  return mesh;
}

/** A low, rounded sand bank with its top at y = 0, for Ola when the thing is out at sea. */
function sandBank(at) {
  // a mound, bottom to top so its faces point outward
  const profile = [[0, -0.5], [0.66, -0.5], [0.62, -0.39], [0.53, -0.24], [0.41, -0.09], [0.26, 0], [0, 0]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const mesh = new THREE.Mesh(new THREE.LatheGeometry(profile, 32), mat('#f1dcae'));
  mesh.position.set(at.x, 0, at.z);
  mesh.name = 'SandBank';
  return mesh;
}

/** Same extruded layers as the island (see diorama.js), shrunk around the middle. */
function layer(name, base, depth, top, side, y) {
  const geo = new THREE.ExtrudeGeometry(islandShape(base), {
    depth, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.14, bevelSegments: 4,
  });
  geo.rotateX(-Math.PI / 2);
  geo.scale(SHRINK, 1, SHRINK);
  const mesh = new THREE.Mesh(geo, top === side ? top : [top, side]);
  mesh.position.y = y;
  mesh.name = name;
  return mesh;
}

function tree(x, z, scale) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.2, 6), mat('#8a6047', { flatShading: true }));
  trunk.position.y = 0.1;
  const crown = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 7), mat('#5fae7a', { flatShading: true }));
  crown.position.y = 0.42;
  g.add(trunk, crown);
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function bush(x, z) {
  const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 1), mat('#7cc283', { flatShading: true }));
  mesh.position.set(x, 0.1, z);
  mesh.scale.y = 0.8;
  return mesh;
}

// Trees and bushes near the grass edge, clear of the thing (radius < 1.8) and of Ola's spot (front right).
const TREES = [[150, 1.0], [200, 1.2], [245, 0.9], [300, 1.1]];
const BUSHES = [75, 105];
const around = (deg, r) => [Math.cos(THREE.MathUtils.degToRad(deg)) * r, -Math.sin(THREE.MathUtils.degToRad(deg)) * r];

// A habitat's props on an animal's plinth (spec Animals §6): three, clear of the animal and of Ola. On land they stand
// round the back, so a tall tree never stands in front of the animal: the camera looks from 315° (from 270° in Look
// inside, where the stage turns), so they keep between 45° and 180°.
const PROP_SPOTS = { land: [[65, 2.15], [120, 2.2], [170, 2.2]], sea: [[135, 2.45], [195, 2.6], [255, 2.45]] };
const PROP_SCALE = 1.6;   // the island's props are sized for the small island animals

/** Three props of a habitat's kind (see PROP_KINDS), merged, named 'Props'. Sea props float or poke out of the water. */
export function plinthProps(kind, { sea = false } = {}) {
  const loose = new THREE.Group();
  const rand = seeded(3);
  for (const [deg, r] of PROP_SPOTS[sea ? 'sea' : 'land']) {
    const prop = new THREE.Group();
    PROP_KINDS[kind](prop, rand);
    const [x, z] = around(deg, r);
    prop.position.set(x, sea ? SEA_Y + (kind === 'floe' ? 0.02 : -0.05) : 0, z);   // coral pokes out of the water
    prop.rotation.y = rand() * Math.PI * 2;
    prop.scale.setScalar(PROP_SCALE);
    loose.add(prop);
  }
  const props = mergeByMaterial(soften(loose), { shadows: true, paint: true });
  props.name = 'Props';
  return props;
}

/**
 * The plinth, ground at y = 0. Slabs and decor are merged by material; the two-material layers stay whole.
 * @param land false for a thing out at sea: only the sea, and a sand bank for Ola at `bank`
 * @param ground the grass colour (an animal's habitat; Nature's grass by default)
 * @param props a habitat's prop kind: three of those instead of the trees and bushes
 */
export function buildPlinth({ land = true, bank = null, ground = null, props = null } = {}) {
  const g = new THREE.Group();
  g.add(
    disc(RADIUS - 0.02, 0.55, '#b89574', -0.95),
    disc(RADIUS, 0.42, '#7ccbe2', SEA_Y - 0.21, { roughness: 0.25, transparent: true, opacity: 0.94 }),
  );
  if (land && !props) {
    for (const [deg, scale] of TREES) g.add(tree(...around(deg, 2.15), scale));
    for (const deg of BUSHES) g.add(bush(...around(deg, 2.2)));
  }
  const plinth = mergeByMaterial(soften(g), { shadows: true });
  if (land) {
    // mergeByMaterial keys on one material per mesh, so the [top, side] layers are added as they are
    const sand = mat('#f1dcae');
    const top = ground ? new THREE.Color(ground) : new THREE.Color('#9fd486');
    const side = ground ? top.clone().multiplyScalar(0.85) : new THREE.Color('#88b86f');
    plinth.add(soften(layer('Sand', SAND_R, 0.2, sand, sand, -0.62)));
    plinth.add(soften(layer('Grass', GRASS_R, 0.3, mat(top), mat(side), -0.44)));
  } else if (bank) {
    plinth.add(soften(sandBank(bank)));
  }
  if (props) plinth.add(plinthProps(props, { sea: !land }));
  plinth.name = 'Plinth';
  plinth.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  return plinth;
}

// Water a thing needs but only its toy brings: a stream under the River's bridge, a pond under the Cloud.
// Sizes are [across, along] in world units; the stream is as wide as the bridge (which is scaled to fit).
const PONDS = { river: (scale) => [0.42 * scale, 1.4], cloud: (scale) => [Math.min(0.6 * scale, 1.4), Math.min(0.6 * scale, 1.4)] };

/** Water for a thing with no toy (the fallback pictures), or null. `scale` is the model's fit scale. */
export function scenery(slug, scale) {
  const size = PONDS[slug]?.(scale);
  if (!size) return null;
  const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 40), mat('#6cc0e4', { roughness: 0.2 }));   // the island river's blue
  pond.rotation.x = -Math.PI / 2;
  pond.scale.set(size[0], size[1], 1);
  pond.position.y = 0.012;
  pond.receiveShadow = true;
  const group = new THREE.Group();
  group.name = 'Scenery';
  group.add(pond);
  return soften(group);
}
