import './styles/tokens.css';
import './styles/base.css';
import { hasWebGL } from './core/webgl.js';
import { createRouter, fadeSwap, routeOf } from './router.js';
import { wireSayIt } from './ui/say-it.js';
import { loadScene } from './scenes/index.js';
import { SECTIONS, THINGS } from './content/client.js';
import { sectionsInOrder } from './content/order.js';
import { createProgress } from './state/progress.js';
import { createDirector } from './app/director.js';
import { earthGreeting, islandGreeting, soonText, travelText } from './app/greeting.js';
import { createLabels } from './ui/labels.js';
import { createBubble } from './ui/bubble.js';
import { createAltitudeBar, altitudeFor } from './ui/altitude-bar.js';
import { createPassport } from './ui/passport.js';
import { createRotateControl } from './ui/rotate-control.js';

const root = document.documentElement;
const base = import.meta.env.BASE_URL;
const motionQuery = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const reduceMotion = () => motionQuery?.matches ?? false;

async function boot() {
  const sayIt = wireSayIt(document);
  const progress = createProgress();
  const sections = sectionsInOrder(SECTIONS);
  createPassport({
    button: document.querySelector('.passport-btn'),
    panel: document.getElementById('passport'),
    sections,
    progress,
  });

  const overlay = document.getElementById('overlay');
  const bubble = createBubble(overlay);
  const altitude = createAltitudeBar(overlay);
  const labels = createLabels(overlay, {
    onSoon: (id) => bubble.say(soonText(SECTIONS[id])),
    onFocus: (id) => director?.view?.focusPlace?.(id),
  });
  const rotate = createRotateControl(overlay, { onTurn: (degrees) => director?.view?.rotateBy?.(degrees) });

  const forceFallback = new URLSearchParams(location.search).has('nowebgl');
  let stage = null;
  let director = null;
  let router = null;

  const fallBack = () => {
    root.classList.replace('webgl', 'no-webgl');
    director?.stop();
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

  // Tapping something in 3D: a thing opens its page; open places start the dive; soon places explain.
  const pick = (id) => {
    if (THINGS[id]) {
      router.navigate(`${base}things/${id}/`);
      return;
    }
    const section = SECTIONS[id];
    if (!section) return;
    if (section.status === 'open') router.navigate(`${base}${id}/`);
    else bubble.say(soonText(section));
  };

  if (stage) {
    director = createDirector({
      stage,
      loadScene,
      world: document.querySelector('.world'),
      reduceMotion,
      sceneOptions: (route) => ({
        base,
        onPick: pick,
        reduceMotion,
        at: route.level === 'section' ? progress.lastThingIn(route.section) : null,
        found: progress.get().things,
      }),
      onScene: (route, view) => {
        labels.set(view?.labelItems ?? []);
        bubble.place(null);
        altitude.set(altitudeFor(route.level));
        rotate.show(Boolean(view?.rotateBy));
      },
      onFail: fallBack,
    });
    stage.onFrame((view) => {
      if (!view.anchors || !stage) return;
      const points = view.anchors(stage.size());
      labels.place(points);
      bubble.place(points.find((p) => p.id === 'ola'));
      if (view.altitude) altitude.set(view.altitude);
      if (view.heading !== undefined) rotate.setHeading(view.heading);
    });
  }

  async function arrive(route, { firstLoad = false } = {}) {
    sayIt.reveal();
    if (route.level === 'thing') progress.visit(route.slug, route.section);
    if (route.level === 'section') {
      progress.stamp(route.section);
      progress.setLast(route.section);
      const hello = islandGreeting(progress, SECTIONS[route.section]);
      if (hello.glow) labels.glow(hello.glow);
      bubble.say(hello.text);
      return;
    }
    if (route.level !== 'earth') {
      bubble.hide();
      return;
    }
    const hello = earthGreeting(progress, sections);
    if (hello.intro && firstLoad) await director?.intro();
    if (hello.glow) labels.glow(hello.glow);
    bubble.say(hello.text);
  }

  router = createRouter({
    base,
    transition: (swap, trip) => {
      bubble.hide();
      const thing = trip.to.level === 'thing' ? THINGS[trip.to.slug] : null;
      if (director && thing && trip.from.level === 'section' && !reduceMotion() && director.view?.olaAt?.thing !== trip.to.slug) bubble.say(travelText(thing), { seconds: 3 });
      return director ? director.travel(trip.from, trip.to, swap) : fadeSwap(document, swap);
    },
    onRoute: (route) => arrive(route),
  });
  router.start();

  const route = routeOf(document.body);
  await director?.show(route);
  arrive(route, { firstLoad: true });
}

boot();
