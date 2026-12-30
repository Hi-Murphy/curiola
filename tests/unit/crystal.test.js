import { describe, it, expect, vi } from 'vitest';
import { createThing, STEPS, DROP_SECONDS, SIDES, SEED } from '../../src/things/crystal.js';
import { loadThing } from '../../src/things/index.js';
import { REST_SECONDS } from '../../src/things/parts.js';

const make = (opts = {}) => {
  const onDone = vi.fn();
  const crystal = createThing({ rand: () => 0.5, reduceMotion: () => false, onDone, ...opts });
  const get = (name) => crystal.model.getObjectByName(name);
  const falling = () => crystal.model.children.filter((c) => c.name === 'Drop' && c.visible).length;
  return { crystal, onDone, get, falling };
};
const run = (toy, seconds, dt = 0.05) => { for (let t = 0; t < seconds; t += dt) toy.update(dt, t); };
const land = (crystal) => run(crystal, DROP_SECONDS + 0.1);

describe('crystal toy', () => {
  it('starts as a small seed crystal in a dish of salty water', () => {
    const { crystal, get } = make();
    expect(crystal.model.name).toBe('Thing:crystal');
    expect(get('Dish')).toBeTruthy();
    expect(get('Point:0').scale.y).toBeCloseTo(SEED);
    for (let i = 1; i <= SIDES.length; i++) expect(get(`Point:${i}`).visible).toBe(false);
    expect(crystal.meter).toBe(0);
    expect(crystal.size.height).toBeGreaterThan(1.1);   // fully grown, for the stage
  });

  it('drops water that falls into the dish, and grows one step when it lands', () => {
    const { crystal, falling } = make();
    expect(crystal.press()).toBe(true);
    expect(falling()).toBe(1);
    expect(crystal.meter).toBe(0);
    land(crystal);
    expect(falling()).toBe(0);
    expect(crystal.meter).toBeCloseTo(1 / STEPS);
  });

  it('grows a new face with each drop from the second on', () => {
    const { crystal, get } = make();
    crystal.press();
    land(crystal);
    expect(get('Point:1').visible).toBe(false);
    crystal.press();
    land(crystal);
    expect(get('Point:1').visible).toBe(true);
    run(crystal, 1);
    expect(get('Point:1').scale.y).toBeCloseTo(1);
    expect(get('Point:0').scale.y).toBeGreaterThan(0.5);
  });

  it('is done after six drops, even quick ones: it flares and sparkles, once', () => {
    const { crystal, onDone, get } = make();
    for (let i = 0; i < STEPS; i++) expect(crystal.press()).toBe(true);
    expect(crystal.press()).toBe(false);           // six drops are falling already
    land(crystal);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(crystal.meter).toBe(1);
    expect(get('Sparkle').visible).toBe(true);
    expect(get('Point:0').children[0].material.emissiveIntensity).toBeGreaterThan(0.6);
    for (let i = 1; i <= SIDES.length; i++) expect(get(`Point:${i}`).visible).toBe(true);
  });

  it('starts over with the next drop once it is grown', () => {
    const { crystal, get } = make();
    for (let i = 0; i < STEPS; i++) crystal.press();
    land(crystal);
    run(crystal, REST_SECONDS);
    crystal.press();
    expect(crystal.meter).toBe(0);
    expect(get('Point:1').visible).toBe(false);
    land(crystal);
    expect(crystal.meter).toBeCloseTo(1 / STEPS);
  });

  it('ignores a drop in the short rest after it is grown, and starts over after it', () => {
    const { crystal } = make();
    for (let i = 0; i < STEPS; i++) crystal.press();
    land(crystal);
    expect(crystal.press()).toBe(false);
    expect(crystal.meter).toBe(1);
    run(crystal, REST_SECONDS);
    expect(crystal.press()).toBe(true);
    expect(crystal.meter).toBe(0);
  });

  it('gives all six drops one shared shape and one softened material that casts shadows', () => {
    const { crystal } = make();
    const drops = crystal.model.children.filter((c) => c.name === 'Drop');
    expect(drops).toHaveLength(STEPS);
    expect(new Set(drops.map((d) => d.geometry)).size).toBe(1);
    expect(new Set(drops.map((d) => d.material)).size).toBe(1);
    expect(drops.every((d) => d.castShadow)).toBe(true);
    expect(drops[0].material.color.getHexString()).not.toBe('9fd3f0');   // the palette pass ran
  });

  it('shares one stick shape across the whole lattice', () => {
    const { crystal } = make();
    const shapes = new Set();
    crystal.inside.group.traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.02) shapes.add(o.geometry); });
    expect(shapes.size).toBe(1);
  });

  it('with reduced motion grows at once, without a falling drop', () => {
    const { crystal, falling, get } = make({ reduceMotion: () => true });
    crystal.press();
    expect(falling()).toBe(0);
    expect(crystal.meter).toBeCloseTo(1 / STEPS);
    crystal.press();
    crystal.update(0.016, 0);
    expect(get('Point:1').scale.y).toBe(1);
    expect(get('Point:0').scale.y).toBeCloseTo(SEED + (1 - SEED) * (2 / STEPS));
  });

  it('has a cut-away: a lattice of tiny pieces, with one more joining at the top', () => {
    const { crystal } = make();
    const { group, steps, olaSpot } = crystal.inside;
    expect(group.name).toBe('CrystalInside');
    const atoms = [];
    group.traverse((o) => { if (o.name === 'Atom') atoms.push(o); });
    expect(atoms).toHaveLength(27);
    const [piece, lineUp, faces] = steps;
    expect(piece.y).toBeLessThan(lineUp.y);
    expect(lineUp.y).toBeLessThan(faces.y);
    expect(olaSpot.z).toBeLessThan(0);
  });

  it('flies the joining piece in, and holds it still with reduced motion', () => {
    for (const [reduce, moves] of [[false, true], [true, false]]) {
      const { crystal } = make({ reduceMotion: () => reduce });
      crystal.inside.group.visible = true;
      const piece = crystal.inside.group.getObjectByName('JoiningPiece').children[0];
      crystal.update(0.016, 0);
      const y = piece.position.y;
      crystal.update(0.016, 1);
      expect(piece.position.y !== y).toBe(moves);
    }
  });

  it('is loaded as its own module', async () => {
    expect(typeof (await loadThing('crystal')).createThing).toBe('function');
  });
});
