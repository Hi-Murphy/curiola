import { describe, it, expect } from 'vitest';
import { createLoop } from '../../src/core/loop.js';

function fakeFrames() {
  let queue = [];
  let nextId = 0;
  return {
    raf: (cb) => { queue.push({ id: ++nextId, cb }); return nextId; },
    caf: (id) => { queue = queue.filter((f) => f.id !== id); },
    step(time) { const run = queue; queue = []; run.forEach((f) => f.cb(time)); },
    get pending() { return queue.length; },
  };
}

describe('createLoop', () => {
  it('calls frame callbacks with the time since the last frame in seconds', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    const deltas = [];
    loop.add((dt) => deltas.push(dt));
    loop.start();
    frames.step(1000);
    frames.step(1016);
    expect(deltas[0]).toBe(0);
    expect(deltas[1]).toBeCloseTo(0.016);
  });

  it('caps a long gap at 0.1 s', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    const deltas = [];
    loop.add((dt) => deltas.push(dt));
    loop.start();
    frames.step(1000);
    frames.step(5000);
    expect(deltas[1]).toBe(0.1);
  });

  it('does nothing until started', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    loop.resume('hidden');
    expect(frames.pending).toBe(0);
    expect(loop.running).toBe(false);
  });

  it('stays paused until every pause reason is cleared', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    loop.start();
    loop.pause('hidden');
    loop.pause('offscreen');
    expect(frames.pending).toBe(0);
    loop.resume('hidden');
    expect(frames.pending).toBe(0);
    loop.resume('offscreen');
    expect(frames.pending).toBe(1);
  });

  it('restarts with a zero delta after a pause', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    const deltas = [];
    loop.add((dt) => deltas.push(dt));
    loop.start();
    frames.step(1000);
    loop.pause('hidden');
    loop.resume('hidden');
    frames.step(9000);
    expect(deltas).toEqual([0, 0]);
  });

  it('stops calling a callback after it is removed', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    let calls = 0;
    const remove = loop.add(() => { calls += 1; });
    loop.start();
    frames.step(0);
    remove();
    frames.step(16);
    expect(calls).toBe(1);
  });

  it('stop() cancels the pending frame', () => {
    const frames = fakeFrames();
    const loop = createLoop(frames);
    loop.start();
    loop.stop();
    expect(frames.pending).toBe(0);
    expect(loop.running).toBe(false);
  });
});
