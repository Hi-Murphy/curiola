// An island's golden feathers (spec §7): each shows in its own sky until collected, turns and bobs, and pops in.
import * as THREE from 'three';
import { createFeather } from './feather.js';
import { visibleFeathers, islandFeather } from '../app/quests.js';
import { easeOut } from '../core/trip.js';

const LABEL_LIFT = new THREE.Vector3(0, 0.45, 0);
const POP_SECONDS = 0.4;

/** The feathers of section `data`, added to `world`. `found` holds the feather keys already collected. */
export function createFeathers(data, world, found = []) {
  const models = new Map();
  for (const f of data.feathers ?? []) {
    const model = createFeather();
    model.position.set(f.x, f.y, f.z);
    model.userData.featherId = f.id;
    model.userData.baseY = f.y;
    model.visible = false;
    world.add(model);
    models.set(f.id, model);
  }
  const collected = new Set(found);
  const size = (model) => model.scale.setScalar(Math.max(easeOut(model.userData.grow ?? 1), 1e-3));
  const showing = () => [...models].filter(([, model]) => model.visible);

  return {
    /** The showing feathers' models, for taps. */
    get models() { return showing().map(([, model]) => model); },
    /** Show the feathers for `sky`; ones that appear pop in, unless `instant`. */
    show(sky, { instant = false } = {}) {
      const ids = new Set(visibleFeathers(data, sky, [...collected]).map((f) => f.id));
      for (const [id, model] of models) {
        if (ids.has(id) && !model.visible) {
          model.userData.grow = instant ? 1 : 0;
          size(model);
        }
        model.visible = ids.has(id);
      }
    },
    labelItems() {
      return showing().map(([id]) => ({ id: `feather:${id}`, kind: 'feather', text: '🪶', label: 'Golden feather' }));
    },
    /** Label points in `world`'s space. */
    points() {
      return showing().map(([id, model]) => ({ id: `feather:${id}`, position: model.position.clone().add(LABEL_LIFT), visible: true }));
    },
    /** Collect a showing feather. True the first time. */
    collect(id) {
      const model = models.get(id);
      const key = islandFeather(data, { id });
      if (!model || collected.has(key)) return false;
      collected.add(key);
      model.visible = false;
      return true;
    },
    /** Reduced motion came on: every feather at full size. */
    rest() {
      for (const model of models.values()) {
        model.userData.grow = 1;
        model.scale.setScalar(1);
      }
    },
    /** Turn and bob (unless `still`), and grow the ones popping in. */
    update(dt, time, still) {
      for (const [, model] of showing()) {
        if (!still) {
          model.rotation.y += dt * 1.2;
          model.position.y = model.userData.baseY + Math.sin(time * 2) * 0.05;
        }
        model.userData.grow = Math.min(1, (model.userData.grow ?? 1) + dt / POP_SECONDS);
        size(model);
      }
    },
  };
}
