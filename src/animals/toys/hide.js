// Hide it (spec Animals §6.1): three ground buttons. The plinth's ground and props change to that place.
// On the right one the animal blends in (its colours match; a 👀 and a dashed ring show where it is): done.
// On a wrong one it stands out with a little hop, and Ola gives a hint.
import * as THREE from 'three';
import { plinthProps } from '../../things/plinth.js';
import { PROP_KINDS } from '../../habitats/props.js';
import { SEA_Y } from '../../island/shape.js';
import { soften, softenColor } from '../../core/soften.js';
import { mergeByMaterial } from '../../core/merge.js';
import { emojiSprite } from './emoji.js';

// What each ground looks like: the grass colour and the props on land, the props at sea (none for open water or sand).
export const GROUNDS = {
  snow: { color: '#f4f8fb', props: 'ice' },
  rocks: { color: '#a9a49c', props: 'rock' },
  grass: { color: '#9fd486', props: 'reeds' },
  leaves: { color: '#c98d52', props: 'oak' },
  forest: { color: '#5f8c50', props: 'jungle' },
  sand: { color: '#e6cf98', props: 'cactus', seaProps: null },
  water: { color: '#74bfdc', props: 'reeds', seaProps: null },
  anemone: { color: '#c77fb0', props: 'anemone', seaProps: 'anemone', around: true },
};
const HIDDEN_OPACITY = 0.45;            // the animal on the right ground: hard to see, not gone
const MATCH = 0.45;                     // the right ground takes on this much of the animal's colour
const HOP_SECONDS = 0.45;

/** A dashed ring on the ground (eight arcs), in the model's space: where the hidden animal is. */
function dashedRing(radius) {
  const ring = new THREE.Group();
  ring.name = 'HideRing';
  const material = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const arc = new THREE.Mesh(new THREE.RingGeometry(radius * 0.92, radius, 12, 1, (i / 8) * Math.PI * 2, Math.PI / 6), material);
    arc.rotation.x = -Math.PI / 2;
    ring.add(arc);
  }
  return ring;
}

/** A big anemone round the animal (the clownfish hides right inside it), in the stage's space. */
function anemoneAround(rand) {
  const loose = new THREE.Group();
  const prop = new THREE.Group();
  PROP_KINDS.anemone(prop, rand);
  prop.scale.setScalar(4);
  prop.position.y = SEA_Y - 0.55;
  loose.add(prop);
  return mergeByMaterial(soften(loose), { paint: true });
}

/**
 * @param stage { model, body (the animal's mesh), plinth, sea, scale, floor (ground height in model space), radius (model space), color (the animal's colour) }
 * @param choices [{ icon, label, ground, right? }] from the page
 */
export function createHide({ stage, choices, rand = Math.random, reduceMotion = () => false, onDone = () => {}, onHint = () => {} }) {
  const grass = stage.plinth.getObjectByName('Grass');
  const animalColor = softenColor(new THREE.Color(stage.color));
  let hidden = false;
  let opacity = 1;
  let hop = null;                        // seconds into a wrong-ground hop
  let time = 0;
  const ring = dashedRing(stage.radius * 1.25);
  ring.position.y = stage.floor + 0.02 / stage.scale;
  ring.visible = false;
  stage.model.add(ring);
  const peek = emojiSprite('👀', { name: 'Peek', color: '#ffffff' });
  peek.scale.setScalar(0.5 / stage.scale);
  peek.visible = false;
  stage.model.add(peek);
  const peekY = stage.top + 0.45 / stage.scale;

  function setGround(key, right) {
    const look = GROUNDS[key];
    if (grass) {
      const top = softenColor(new THREE.Color(look.color));
      if (right) top.lerp(animalColor, MATCH);
      grass.material[0].color.copy(top);
      grass.material[1].color.copy(top).multiplyScalar(0.85);
    }
    const old = stage.plinth.getObjectByName('Props');
    if (old) {
      stage.plinth.remove(old);
      old.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    }
    const kind = stage.sea ? look.seaProps : look.props;
    if (!kind) return;
    const props = plinthProps(kind, { sea: stage.sea });
    if (look.around && stage.sea) props.add(anemoneAround(rand));
    stage.plinth.add(props);
  }

  return {
    kind: 'choices',
    meter: null,
    order: [0, 1, 2],
    get hidden() { return hidden; },
    /** Press the ground button in place `place` (0–2). */
    press(place) {
      const choice = choices[place];
      if (!choice || (hidden && choice.right)) return false;             // already hidden there
      setGround(choice.ground, Boolean(choice.right));
      hidden = Boolean(choice.right);
      ring.visible = hidden;
      peek.visible = hidden;
      if (hidden) onDone();
      else {
        hop = reduceMotion() ? null : 0;
        onHint();
      }
      return true;
    },
    motion: { dy: 0, yaw: 0, lean: 0, sy: 1 },
    update(dt) {
      time += dt;
      const calm = reduceMotion();
      const goal = hidden ? HIDDEN_OPACITY : 1;
      opacity = calm ? goal : opacity + (goal - opacity) * (1 - Math.exp(-6 * dt));
      if (Math.abs(goal - opacity) < 0.005) opacity = goal;            // land, so the body is solid again
      const material = stage.body.material;
      const see = opacity < 0.999;
      if (material.transparent !== see) {
        material.transparent = see;
        material.needsUpdate = true;                                  // Three builds solid bodies a shader that ignores opacity
      }
      material.opacity = opacity;                                     // depthWrite stays on: it is one mesh, so its parts don't show through each other
      peek.position.set(0, peekY + (calm ? 0 : Math.sin(time * 3) * 0.06 / stage.scale), 0);
      this.motion.dy = 0;
      if (hop === null) return;
      hop += dt;
      this.motion.dy = Math.sin(Math.min(1, hop / HOP_SECONDS) * Math.PI) * (0.12 / stage.scale);
      if (hop >= HOP_SECONDS) hop = null;
    },
  };
}
