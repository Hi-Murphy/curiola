import * as THREE from 'three';

export const TILT_LIMIT = THREE.MathUtils.degToRad(25);
const SPIN_PER_PX = Math.PI / 700;
const DRAG_THRESHOLD = 6;      // px a press may wobble and still be a tap
const ZOOM_COOLDOWN = 0.8;     // s between two zoom-ins
const IDLE_BEFORE_SPIN = 5;    // s
const FLING_WINDOW = 80;       // ms: a release later than this after the last move does not fling

/** Globe angles after dragging by dx, dy pixels. Tilt stays within ±tiltLimit (25° by default). */
export function dragTo({ yaw, tilt }, dx, dy, tiltLimit = TILT_LIMIT) {
  return {
    yaw: yaw + dx * SPIN_PER_PX,
    tilt: THREE.MathUtils.clamp(tilt + dy * SPIN_PER_PX, -tiltLimit, tiltLimit),
  };
}

/**
 * Pointer controls on `element` that change `state` ({ yaw, tilt }) in place.
 * onTap / onZoomIn get client coordinates; the scene works out what is there.
 */
export function createTurntable(element, state, {
  onTap = () => {},
  onZoomIn = () => {},
  reduceMotion = () => false,
  idleSpin = 0.05,
  tiltLimit = TILT_LIMIT,
  wheel = true,               // false leaves the wheel to the page (it can scroll past the stage)
} = {}) {
  const pointers = new Map();
  let drag = null;
  let pinch = null;
  let velocity = 0;
  let idle = 0;
  let clock = 0;
  let lastZoom = -Infinity;
  let enabled = true;
  let held = false;

  const distance = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const midpoint = () => {
    const [a, b] = [...pointers.values()];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  function zoom(x, y) {
    if (clock - lastZoom < ZOOM_COOLDOWN) return false;
    lastZoom = clock;
    onZoomIn(x, y);
    return true;
  }

  function onDown(e) {
    if (!enabled || e.button > 0) return;
    try { element.setPointerCapture?.(e.pointerId); } catch { /* pointer already gone */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    idle = 0;
    velocity = 0;
    if (pointers.size === 1) {
      drag = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false, lastDx: 0, lastMove: e.timeStamp };
    } else if (pointers.size === 2) {
      drag = null;
      pinch = distance();
    }
  }

  function onMove(e) {
    if (!enabled || !pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    idle = 0;
    if (pinch !== null && pointers.size === 2) {
      if (distance() > pinch * 1.4) {
        const { x, y } = midpoint();
        if (zoom(x, y)) pinch = null;   // during the cooldown, keep the pinch so it can fire later
      }
      return;
    }
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < DRAG_THRESHOLD) return;
    drag.moved = true;
    const dx = e.clientX - drag.x;
    Object.assign(state, dragTo(state, dx, e.clientY - drag.y, tiltLimit));
    drag.lastDx = dx;
    drag.lastMove = e.timeStamp;
    drag.x = e.clientX;
    drag.y = e.clientY;
  }

  function onUp(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (drag && !drag.moved && e.type === 'pointerup') onTap(e.clientX, e.clientY);
    else if (drag?.moved) {
      const held = e.timeStamp - drag.lastMove > FLING_WINDOW;   // held still before letting go
      velocity = held ? 0 : drag.lastDx * SPIN_PER_PX * 60;
    }
    drag = null;
    if (pointers.size < 2) pinch = null;
  }

  function onWheel(e) {
    if (!enabled) return;
    e.preventDefault();
    idle = 0;
    if (e.deltaY < 0) zoom(e.clientX, e.clientY);
  }

  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onUp);
  if (wheel) element.addEventListener('wheel', onWheel, { passive: false });

  return {
    update(dt) {
      clock += dt;
      if (!enabled) return;
      if (held) idle = 0;
      else idle += dt;
      if (Math.abs(velocity) > 1e-4) {
        state.yaw += velocity * dt;
        velocity *= Math.exp(-4 * dt);
      } else if (idle > IDLE_BEFORE_SPIN && !reduceMotion()) {
        state.yaw += idleSpin * dt;
      }
    },
    /** End a fling at once (a button takes over the turning). */
    stop() {
      velocity = 0;
    },
    /** While held (a label has keyboard focus), the globe does not spin by itself. */
    hold(on) {
      held = on;
      idle = 0;
    },
    get enabled() { return enabled; },
    set enabled(value) {
      enabled = value;
      idle = 0;
      if (!value) {
        pointers.clear();
        drag = null;
        pinch = null;
        velocity = 0;
      }
    },
    detach() {
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
      if (wheel) element.removeEventListener('wheel', onWheel);
    },
  };
}
