/**
 * requestAnimationFrame loop that can be paused for several reasons at once
 * (tab hidden, canvas offscreen, …). Runs only when started and not paused.
 */
export function createLoop({
  raf = (cb) => requestAnimationFrame(cb),
  caf = (id) => cancelAnimationFrame(id),
} = {}) {
  const callbacks = new Set();
  const pauseReasons = new Set();
  let wanted = false;
  let frameId = null;
  let last = null;

  const tick = (time) => {
    frameId = raf(tick);
    const dt = last === null ? 0 : Math.min((time - last) / 1000, 0.1);
    last = time;
    for (const cb of callbacks) cb(dt, time);
  };

  const sync = () => {
    const shouldRun = wanted && pauseReasons.size === 0;
    if (shouldRun && frameId === null) {
      last = null;
      frameId = raf(tick);
    } else if (!shouldRun && frameId !== null) {
      caf(frameId);
      frameId = null;
    }
  };

  return {
    add(cb) {
      callbacks.add(cb);
      return () => callbacks.delete(cb);
    },
    start() { wanted = true; sync(); },
    stop() { wanted = false; sync(); },
    pause(reason) { pauseReasons.add(reason); sync(); },
    resume(reason) { pauseReasons.delete(reason); sync(); },
    get running() { return frameId !== null; },
  };
}
