import './styles/tokens.css';
import './styles/base.css';
import { hasWebGL } from './core/webgl.js';
import { createRouter, fadeSwap, routeOf } from './router.js';
import { wireSayIt } from './ui/say-it.js';
import { loadScene } from './scenes/index.js';
import { SECTIONS, THINGS } from './content/client.js';
import { sectionsInOrder } from './content/order.js';
import { createProgress } from './state/progress.js';
import { createDirector, sceneKey } from './app/director.js';
import { earthGreeting, islandGreeting, soonText, travelText, QUEST_DONE, FEATHER_FOUND, HERE_ALREADY } from './app/greeting.js';
import { activeQuest, questProgress, recordVisit, islandFeather } from './app/quests.js';
import { skyLine } from './island/sky.js';
import { createLabels } from './ui/labels.js';
import { createBubble } from './ui/bubble.js';
import { createAltitudeBar, altitudeFor } from './ui/altitude-bar.js';
import { createPassport } from './ui/passport.js';
import { createRotateControl } from './ui/rotate-control.js';
import { createSkyControl } from './ui/sky-control.js';
import { createQuestCard } from './ui/quest-card.js';
import { createThingPage } from './app/thing-page.js';
import { createThingControls } from './ui/thing-controls.js';
import { searchItems, tripHops, hrefFor } from './app/search.js';
import { createSearch } from './ui/search.js';

const root = document.documentElement;
const base = import.meta.env.BASE_URL;
const motionQuery = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const reduceMotion = () => motionQuery?.matches ?? false;

async function boot() {
  const sayIt = wireSayIt(document);
  const progress = createProgress();
  // Save this page's visit first, before any 3D loads, so leaving early still counts.
  const route = routeOf(document.body);
  const visit = record(route);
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
    onFeather: (id) => collect(id),
  });
  const rotate = createRotateControl(overlay, { onTurn: (degrees) => director?.view?.rotateBy?.(degrees) });
  const skyControl = createSkyControl(overlay, { onChange: (sky) => changeSky(sky) });
  const questCard = createQuestCard(overlay);
  let thingPage = null;
  const thingControls = createThingControls(overlay, {
    onSpin: () => thingPage.spin(),
    onToy: (which) => thingPage.press(which),
    onHold: (on) => thingPage.hold(on),
    onSlide: (value) => thingPage.slide(value),
    onInside: () => thingPage.toggleInside(),
  });
  thingPage = createThingPage({ progress, controls: thingControls, labels, bubble, reduceMotion });

  const forceFallback = new URLSearchParams(location.search).has('nowebgl');
  // ?shot is for that script only: read once at boot, and it sticks through in-app navigation, like ?nowebgl
  const shot = new URLSearchParams(location.search).has('shot');   // island models only, for scripts/fallback-pictures.js
  let stage = null;
  let director = null;
  let router = null;

  // Search (spec §10): each hop is a trip the app already plays, so Back walks the same path in reverse.
  let searchRun = 0;        // a newer search ends the search trip before it; so does any other page change (checked after each hop)
  let stopOver = false;     // the page being arrived at is a stop on the way: Ola keeps quiet there
  createSearch({
    link: document.querySelector('.search-link'),
    button: document.querySelector('.search-btn'),
    panel: document.getElementById('search'),
    items: searchItems(sections, THINGS, base),
    onPick: (item) => searchTo(item),
  });

  async function searchTo(item) {
    const run = ++searchRun;
    if (item.kind === 'place' && !item.open) {
      director?.view?.focusPlace?.(item.id);
      bubble.say(soonText(SECTIONS[item.id]));
      return;
    }
    const target = item.kind === 'thing'
      ? { level: 'thing', section: item.section, slug: item.id }
      : { level: 'section', section: item.id };
    const from = routeOf(document.body);
    // With the 3D stage the trips chain; with reduced motion or without it, one fade straight there.
    const chain = Boolean(director?.view) && !reduceMotion();
    const hops = chain ? tripHops(from, target) : sceneKey(from) === sceneKey(target) ? [] : [target];
    if (!hops.length) {
      bubble.say(HERE_ALREADY);
      return;
    }
    for (const [i, hop] of hops.entries()) {
      stopOver = i < hops.length - 1;
      await router.navigate(hrefFor(hop, base));
      stopOver = false;
      if (run !== searchRun || sceneKey(routeOf(document.body)) !== sceneKey(hop)) return;   // something else took over
    }
  }

  const fallBack = () => {
    root.classList.replace('webgl', 'no-webgl');
    director?.stop();
    thingPage.dropStage({ lost: true });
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

  // The island's sky colours the page behind the canvas (and turns the header light at night).
  // `ease` blends the colours (only when the visitor changes the sky, never on arrival).
  function paintSky(view, { ease = false } = {}) {
    const body = document.body;
    body.toggleAttribute('data-sky-ease', ease);
    if (view?.setSky) {
      const { top, bottom } = view.skyColors;
      body.style.setProperty('--island-top', top);
      body.style.setProperty('--island-bottom', bottom);
      body.dataset.time = view.sky.time;
      body.dataset.weather = view.sky.weather;
    } else {
      body.style.removeProperty('--island-top');
      body.style.removeProperty('--island-bottom');
      delete body.dataset.time;
      delete body.dataset.weather;
    }
  }

  function changeSky(sky) {
    const before = progress.sky();
    progress.setSky(sky);
    skyControl.set(sky);
    const view = director?.view;
    if (view?.setSky) {
      view.setSky(sky);
      labels.set(view.labelItems);
      paintSky(view, { ease: true });
    }
    bubble.say(skyLine(before, sky));
  }

  function collect(labelId) {
    const id = labelId.replace(/^feather:/, '');
    const view = director?.view;
    if (!view?.collectFeather?.(id)) return;
    progress.addFeather(islandFeather(SECTIONS[view.section], { id }));
    labels.set(view.labelItems);
    bubble.say(FEATHER_FOUND);
  }

  function showQuest(sectionId) {
    const section = SECTIONS[sectionId];
    if (!section?.quests?.length) {
      questCard.show(null);
      return;
    }
    const quest = activeQuest(section, progress);
    questCard.show(quest ? { text: quest.text, ...questProgress(section, quest, progress) } : { allDone: true });
  }

  // Tapping something in 3D: a thing opens its page; open places start the dive; soon places explain.
  const pick = (id) => {
    if (id.startsWith('feather:')) {
      collect(id);
      return;
    }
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
      loadScene: shot ? (level, route) => loadScene(level, route, { toys: false }) : loadScene,
      world: document.querySelector('.world'),
      reduceMotion,
      sceneOptions: (route) => ({
        base,
        onPick: pick,
        onToyDone: (slug) => thingPage.toyDone(slug),
        onToyHint: (slug) => thingPage.toyHint(slug),
        reduceMotion,
        at: route.level === 'section' ? progress.lastThingIn(route.section) : null,
        found: progress.get().things,
        sky: progress.sky(),
        feathersFound: progress.get().feathers,
      }),
      onScene: (route, view) => {
        thingPage.dropStage();
        labels.set(view?.labelItems ?? []);
        bubble.place(null);
        altitude.set(altitudeFor(route.level));
        rotate.show(Boolean(view?.rotateBy));
        skyControl.show(Boolean(view?.setSky));
        skyControl.set(progress.sky());
        paintSky(view);
        if (route.level === 'section') showQuest(route.section);
        else questCard.show(null);
      },
      onFail: fallBack,
    });
    stage.onFrame((view) => {
      thingPage.frame();
      if (!view.anchors || !stage) return;
      const points = view.anchors(stage.size());
      bubble.place(points.find((p) => p.id === 'ola'));
      const bubbleBox = bubble.rect();
      labels.place(points, { avoid: bubbleBox ? [bubbleBox] : [] });
      if (view.altitude) altitude.set(view.altitude);
      if (view.heading !== undefined) rotate.setHeading(view.heading);
    });
  }

  /** Save what opening this page means. Runs before any 3D, so leaving early still counts. */
  function record(route) {
    if (route.level === 'thing') {
      progress.visit(route.slug, route.section);
      return recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky: progress.sky(), progress });
    }
    if (route.level === 'section') {
      progress.stamp(route.section);
      progress.setLast(route.section);
    }
    return null;
  }

  async function arrive(route, { firstLoad = false, visit = record(route), quiet = false } = {}) {
    sayIt.reveal();
    if (route.level === 'thing') {
      thingPage.enter(route, director?.view ?? null);
      if (visit?.completed) bubble.say(QUEST_DONE);
      else bubble.hide();
      return;
    }
    thingPage.leave();
    if (quiet) {             // a stop on a search trip: no hello until the end
      bubble.hide();
      return;
    }
    if (route.level === 'section') {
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
    onRoute: (route) => arrive(route, { quiet: stopOver }),
  });
  router.start();

  await director?.show(route);
  // A page change during boot has already arrived by itself.
  if (sceneKey(routeOf(document.body)) === sceneKey(route)) arrive(route, { firstLoad: true, visit });
}

boot();
