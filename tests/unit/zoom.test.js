import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { zoomFrame, ZOOM_IN, ZOOM_SECONDS } from '../../src/transitions/zoom-to-thing.js';
import { createScene } from '../../src/scenes/island.js';
import { MAX_TRIP_SECONDS } from '../../src/island/travel.js';

vi.stubGlobal('matchMedia', () => ({ matches: false }));

const make = (opts = {}) => createScene({ width: 800, height: 600, reduceMotion: () => false, ...opts });
const run = (view, seconds) => { for (let t = 0; t < seconds; t += 0.05) view.update(0.05); };

describe('zoomFrame', () => {
  it('eases from the whole island to close on the thing', () => {
    const from = new THREE.Vector3(0, 0, 0);
    const to = new THREE.Vector3(2, 1, -2);
    expect(zoomFrame(0, { from, to })).toMatchObject({ zoom: 1 });
    expect(zoomFrame(0, { from, to }).look.equals(from)).toBe(true);
    const end = zoomFrame(1, { from, to });
    expect(end.zoom).toBe(ZOOM_IN);
    expect(end.look.equals(to)).toBe(true);
    expect(zoomFrame(0.5, { from, to }).zoom).toBeGreaterThan(1);
  });

  it('keeps travel plus zoom within the 3 s trip rule', () => {
    expect(MAX_TRIP_SECONDS + ZOOM_SECONDS + 0.25).toBeLessThanOrEqual(3);
  });
});

describe('island zoom', () => {
  it('zooms in on a thing, so the thing ends up in the middle of the view', async () => {
    const view = make();
    const trip = view.zoomTo('volcano');
    run(view, ZOOM_SECONDS + 0.2);
    await trip.done;
    expect(view.camera.zoom).toBeCloseTo(ZOOM_IN);
    const volcano = view.scene.getObjectByName('Thing:volcano');
    const p = new THREE.Box3().setFromObject(volcano).getCenter(new THREE.Vector3()).project(view.camera);
    expect(Math.abs(p.x)).toBeLessThan(0.1);
    expect(Math.abs(p.y)).toBeLessThan(0.1);
  });

  it('zooms toward where the thing is after the island turned', async () => {
    const view = make();
    view.rotateBy(90);
    run(view, 1.5);
    const trip = view.zoomTo('ocean');
    run(view, ZOOM_SECONDS + 0.2);
    await trip.done;
    const ocean = view.scene.getObjectByName('Thing:ocean');
    const p = new THREE.Box3().setFromObject(ocean).getCenter(new THREE.Vector3()).project(view.camera);
    expect(Math.abs(p.x)).toBeLessThan(0.15);
  });

  it('can start zoomed on a thing and zoom back out to the whole island', async () => {
    const view = make({ at: 'volcano', start: { from: 'volcano' } });
    expect(view.camera.zoom).toBeCloseTo(ZOOM_IN);
    const trip = view.zoomOut('volcano');
    run(view, ZOOM_SECONDS + 0.2);
    await trip.done;
    expect(view.camera.zoom).toBe(1);
  });

  it('reset() puts the whole island back in view', () => {
    const view = make();
    view.zoomTo('volcano');
    run(view, 0.3);
    view.reset();
    expect(view.camera.zoom).toBe(1);
  });

  it('a new trip cuts a zoom-in short and the camera is back to the whole island', () => {
    const view = make();
    view.zoomTo('volcano');
    run(view, 0.3);
    expect(view.camera.zoom).toBeGreaterThan(1);
    view.travelTo('crystal');
    expect(view.camera.zoom).toBe(1);
  });

  it('a zoom-out started mid zoom-in starts where the camera is and ends at zoom 1', async () => {
    const view = make();
    view.zoomTo('volcano');
    run(view, 0.3);
    const before = view.camera.zoom;
    const trip = view.zoomOut('volcano');
    expect(Math.abs(view.camera.zoom - before)).toBeLessThan(1e-6);   // no jump at its first frame
    run(view, ZOOM_SECONDS + 0.2);
    await trip.done;
    expect(view.camera.zoom).toBe(1);
  });

  it('lands a button turn that is still easing before it zooms', () => {
    const view = make();
    view.rotateBy(90);
    view.update(0.016);
    expect(view.turning).toBe(true);
    view.zoomTo('volcano');
    expect(view.turning).toBe(false);
  });

  it('reset() skips a trip without a landing bounce', () => {
    const view = make();
    view.travelTo('volcano');
    view.update(0.3);
    view.reset();
    expect(view.camera.zoom).toBe(1);
  });

  it('returns null for things the island does not have', () => {
    const view = make();
    expect(view.zoomTo('nowhere')).toBeNull();
    expect(view.zoomOut('nowhere')).toBeNull();
  });
});
