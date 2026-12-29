import * as THREE from 'three';
import { createLoop } from './loop.js';

/**
 * The single WebGL stage. Scenes are objects with
 * { scene, camera, resize(w, h), update(dt), dispose() }.
 */
export function createStage(container, { onContextLost = () => {} } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);

  const loop = createLoop();
  let current = null;

  const size = () => ({ width: container.clientWidth || 1, height: container.clientHeight || 1 });
  const resize = () => {
    const { width, height } = size();
    renderer.setSize(width, height, false);
    current?.resize(width, height);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const visibilityObserver = new IntersectionObserver(([entry]) =>
    entry.isIntersecting ? loop.resume('offscreen') : loop.pause('offscreen'),
  );
  visibilityObserver.observe(container);
  const onVisibility = () => (document.hidden ? loop.pause('hidden') : loop.resume('hidden'));
  document.addEventListener('visibilitychange', onVisibility);
  const onLost = (event) => {
    event.preventDefault();
    loop.stop();
    onContextLost();
  };
  renderer.domElement.addEventListener('webglcontextlost', onLost);

  loop.add((dt) => {
    if (!current) return;
    current.update(dt);
    renderer.render(current.scene, current.camera);
  });

  return {
    size,
    setScene(next) {
      current?.dispose();
      current = next;
      if (current) {
        resize();
        loop.start();
      } else {
        loop.stop();
        renderer.clear();
      }
    },
    destroy() {
      loop.stop();
      current?.dispose();
      current = null;
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
