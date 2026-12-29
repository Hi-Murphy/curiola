import './styles/tokens.css';
import './styles/base.css';
import { hasWebGL } from './core/webgl.js';
import { createRouter } from './router.js';
import { wireSayIt } from './ui/say-it.js';
import { loadScene } from './scenes/index.js';

const root = document.documentElement;

async function boot() {
  const sayIt = wireSayIt(document);
  const forceFallback = new URLSearchParams(location.search).has('nowebgl');
  let stage = null;

  const fallBack = () => {
    root.classList.replace('webgl', 'no-webgl');
    stage?.destroy();
    stage = null;
    root.dataset.scene = 'none';
  };

  if (!forceFallback && hasWebGL(document)) {
    root.classList.add('webgl');
    try {
      const { createStage } = await import('./core/renderer.js');
      stage = createStage(document.getElementById('stage'), { onContextLost: fallBack });
    } catch (err) {
      console.error('Curiola: the 3D stage failed to start', err);
      fallBack();
    }
  } else {
    root.classList.remove('webgl');
    root.classList.add('no-webgl');
  }

  let request = 0;
  async function showScene(level) {
    if (!stage) return;
    const mine = ++request;
    try {
      const create = await loadScene(level);
      if (mine !== request || !stage) return;
      stage.setScene(create ? create({ ...stage.size(), level }) : null);
      root.dataset.scene = create ? level : 'none';
    } catch (err) {
      console.error(`Curiola: the ${level} scene failed to load`, err);
      if (mine === request) fallBack();
    }
  }

  createRouter({
    base: import.meta.env.BASE_URL,
    onRoute: (route) => {
      sayIt.reveal();
      showScene(route.level);
    },
  }).start();

  showScene(document.body.dataset.level);
}

boot();
