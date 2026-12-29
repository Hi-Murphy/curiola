// Trip timing (spec §10): every move is a short trip, ≤ 3 s, skippable.
export const MAX_TRIP_SECONDS = 3;
const MIN_LENGTH = 1e-6;

export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t) => 1 - (1 - t) ** 3;
/** Progress of `t` inside the window [a, b], as 0..1. */
export const span = (t, a, b) => clamp01((t - a) / (b - a));

const wallClock = () => globalThis.performance?.now() ?? Date.now();

/**
 * A trip driven by frame time. The scene calls advance(dt) every frame; onUpdate(t) gets
 * 0 at the start and exactly 1 at the end. Each step moves by dt or the wall time since the
 * last step, whichever is longer, so slow frames cannot stretch the trip. A timer ends the
 * trip if frames stop coming (hidden tab, paused stage), so navigation can never get stuck.
 * @param now clock in milliseconds
 */
export function createTrip({
  duration = 2.4,
  onUpdate = () => {},
  setTimer = setTimeout,
  clearTimer = clearTimeout,
  now = wallClock,
} = {}) {
  const length = Math.max(Math.min(duration, MAX_TRIP_SECONDS), MIN_LENGTH);
  let elapsed = 0;
  let last = now();
  let finished = false;
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  let timer = null;

  function finish() {
    if (finished) return;
    finished = true;
    clearTimer(timer);
    try {
      onUpdate(1);
    } catch (err) {
      console.error(err);
    } finally {
      resolve();
    }
  }

  onUpdate(0);
  timer = setTimer(finish, (length + 1.5) * 1000);

  return {
    done,
    get t() { return finished ? 1 : elapsed / length; },
    get finished() { return finished; },
    advance(dt) {
      if (finished) return;
      const at = now();
      elapsed += Math.max(dt, (at - last) / 1000);
      last = at;
      if (elapsed >= length || length <= MIN_LENGTH) finish();
      else onUpdate(elapsed / length);
    },
    skip: finish,
  };
}
