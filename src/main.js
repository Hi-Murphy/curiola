import './styles/tokens.css';
import './styles/base.css';
import { hasWebGL } from './core/webgl.js';
import { createRouter, fadeSwap, routeOf } from './router.js';
import { wireSayIt } from './ui/say-it.js';
import { loadScene } from './scenes/index.js';
import { SECTIONS, THINGS, ANIMALS } from './content/client.js';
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
import { createFieldGuide } from './ui/field-guide.js';
import { habitatState, habitatGreeting, meetText, foundText, cameOutText, fieldGuide } from './app/animals.js';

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
    animals: ANIMALS,
  });

  const overlay = document.getElementById('overlay');
  const bubble = createBubble(overlay);
  const altitude = createAltitudeBar(overlay);
  const labels = createLabels(overlay, {
    onSoon: (id) => bubble.say(soonText(SECTIONS[id])),
    onFocus: (id) => director?.view?.focusPlace?.(id),
    onFeather: (id) => collect(id),
    onAnimal: (id) => pick(id),
  });
  const rotate = createRotateControl(overlay, { onTurn: (degrees) => director?.view?.rotateBy?.(degrees) });
  const skyControl = createSkyControl(overlay, { onChange: (sky) => changeSky(sky) });
  const questCard = createQuestCard(overlay);
  const guide = createFieldGuide(overlay, document, { base });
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
  // A newer search ends the search trip before it (a soon place only gets an answer); so does any other page change
  // (router.navigate resolves false when overtaken).
  let searchRun = 0;
  let searching = false;   // a search trip is on its way
  createSearch({
    link: document.querySelector('.search-link'),
    button: document.querySelector('.search-btn'),
    panel: document.getElementById('search'),
    items: searchItems(sections, THINGS, base),
    onPick: (item) => searchTo(item),
  });

  /** Ola says it where the 3D world shows; elsewhere (no WebGL, the list, 404) the search panel shows the text. */
  function tell(text) {
    if (director?.view) {
      bubble.say(text);
      return null;
    }
    return text;
  }

  /**
   * Start the trip to a search result. Returns what to tell the visitor when nothing happens
   * (a soon place, already there) and null when the panel can close.
   */
  function searchTo(item) {
    if (item.kind === 'place' && !item.open) {   // only Ola talks: a search trip on its way keeps going
      if (!searching) director?.view?.focusPlace?.(item.id);
      return tell(soonText(SECTIONS[item.id]));
    }
    const run = ++searchRun;
    searching = false;                       // this search ends the one before it
    const target = item.kind === 'thing'
      ? { level: 'thing', section: item.section, slug: item.id }
      : { level: 'section', section: item.id };
    const from = routeOf(document.body);
    // With the 3D stage the trips chain; with reduced motion or without it, one fade straight there.
    const chain = Boolean(director?.view) && !reduceMotion();
    const hops = chain ? tripHops(from, target) : sceneKey(from) === sceneKey(target) ? [] : [target];
    if (!hops.length) return tell(HERE_ALREADY);
    travelHops(hops, target, run);
    return null;
  }

  async function travelHops(hops, target, run) {
    if (!router) {                           // still starting up (the 3D code is loading): just open the page
      location.assign(hrefFor(target, base));
      return;
    }
    searching = true;
    for (const [i, hop] of hops.entries()) {
      const last = i === hops.length - 1;   // Ola keeps quiet at the stops, and says hello at the end
      const arrived = await router.navigate(hrefFor(hop, base), { quiet: !last, fallback: hrefFor(target, base) });
      if (run !== searchRun) return;        // a newer search took over
      if (!arrived) break;                  // something else took over
    }
    searching = false;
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
    let line = cameOut(before, sky) ?? skyLine(before, sky);
    const route = routeOf(document.body);
    if (route.level === 'habitat') {   // the new sky can make the habitat on screen count ("make it rain, then visit the Pond")
      const visit = recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky, progress });
      if (visit.step) showQuest(route.section);
      if (visit.completed) line = `${line} ${QUEST_DONE}`;
    }
    bubble.say(line);
  }

  /** In a habitat, a sky change can bring animals out: Ola names them. */
  function cameOut(before, sky) {
    const route = routeOf(document.body);
    if (route.level !== 'habitat') return null;
    const habitat = SECTIONS[route.section].island.habitats.find((h) => h.id === route.slug);
    if (!habitat) return null;   // old cached page, new script
    const { found } = progress.get();
    const was = habitatState(habitat, ANIMALS, { found, sky: before }).out;
    const fresh = habitatState(habitat, ANIMALS, { found, sky }).out.filter((slug) => !was.includes(slug));
    return fresh.length ? cameOutText(fresh.map((slug) => ANIMALS[slug])) : null;
  }

  /** The Field guide pill: on a habitats island only. */
  function showGuide(route) {
    const section = SECTIONS[route.section];
    const on = (route.level === 'section' || route.level === 'habitat') && section?.island?.kind === 'habitats';
    guide.show(on);
    if (on) guide.set(fieldGuide(section, ANIMALS, progress.get()));
  }

  /** A hidden animal was found on the island (its 👀 tapped): the Field guide and the quest count it. */
  function meetAnimal(slug, text) {
    const view = director?.view;
    const route = routeOf(document.body);
    progress.meet(slug);
    progress.find(slug);
    view?.meet?.(slug);
    const visit = recordVisit({ section: SECTIONS[route.section], slug, sky: progress.sky(), progress });
    if (view) labels.set(view.labelItems);
    showGuide(route);
    showQuest(route.section);
    bubble.say(visit.completed ? `${text} ${QUEST_DONE}` : text);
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
    const [kind, key] = id.split(':');
    if (kind === 'habitat') {
      router.navigate(`${base}${director.view.section}/${key}/`);
      return;
    }
    if (kind === 'animal') {             // its page (visiting it meets the animal)
      router.navigate(`${base}things/${key}/`);
      return;
    }
    if (kind === 'peek') {
      if (director?.view?.find?.(key)) meetAnimal(key, foundText(ANIMALS[key]));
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
        at: route.level === 'section' || route.level === 'habitat' ? progress.lastThingIn(route.section) : null,
        found: progress.get().things,
        met: progress.get().met,
        foundAnimals: progress.get().found,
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
        if (route.level === 'section' || route.level === 'habitat') showQuest(route.section);
        else questCard.show(null);
        showGuide(route);
      },
      onFail: fallBack,
    });
    stage.onFrame((view) => {
      thingPage.frame();
      if (!view.anchors || !stage) return;
      const points = view.anchors(stage.size());
      const ui = uiBoxes();
      bubble.place(points.find((p) => p.id === 'ola'), { avoid: ui });
      const bubbleBox = bubble.rect();
      labels.place(points, { avoid: bubbleBox ? [bubbleBox, ...ui] : ui });
      if (view.altitude) altitude.set(view.altitude);
      if (view.heading !== undefined) rotate.setHeading(view.heading);
    });
  }

  /** The cards and buttons over the stage ({ left, top, right, bottom } in stage pixels): labels and Ola's bubble keep off them. */
  function uiBoxes() {
    const boxes = [];
    const origin = overlay.getBoundingClientRect();
    for (const ui of [questCard, rotate, altitude, skyControl, thingControls, guide]) {
      if (ui.element.hidden) continue;
      const r = ui.element.getBoundingClientRect();
      if (!r.width) continue;
      boxes.push({ left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top });
    }
    return boxes;
  }

  /** Save what opening this page means. Runs before any 3D, so leaving early still counts. */
  function record(route) {
    if (route.level === 'thing') {
      progress.visit(route.slug, route.section);
      if (ANIMALS[route.slug]) progress.meet(route.slug);   // visiting an animal's page meets it (the Field guide)
      if (ANIMALS[route.slug]?.hidden && !progress.hasFound(route.slug)) return null;   // but a hidden one stays hidden, and off the quest, until its 👀 is tapped
      return recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky: progress.sky(), progress });
    }
    if (route.level === 'section' || route.level === 'habitat') {
      progress.stamp(route.section);
      progress.setLast(route.section);
    }
    if (route.level === 'habitat') {
      progress.setLastIn(route.section, route.slug);
      return recordVisit({ section: SECTIONS[route.section], slug: route.slug, sky: progress.sky(), progress });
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
    if (route.level === 'habitat') {
      const habitat = SECTIONS[route.section].island.habitats.find((h) => h.id === route.slug);
      if (!habitat) {
        bubble.hide();
        return;
      }
      if (visit?.step) showQuest(route.section);   // a glide or fade counted this visit after the card was drawn
      const hello = habitatGreeting(habitat, habitatState(habitat, ANIMALS, { found: progress.get().found, sky: progress.sky() }));
      bubble.say(visit?.completed ? `${hello} ${QUEST_DONE}` : hello);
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
      const animal = thing && ANIMALS[thing.slug];
      if (director && animal && trip.from.level === 'habitat' && !reduceMotion()) bubble.say(meetText(animal), { seconds: 3 });   // its fact while the camera zooms in
      else if (director && thing && trip.from.level === 'section' && !reduceMotion() && director.view?.olaAt?.thing !== trip.to.slug) bubble.say(travelText(thing), { seconds: 3 });
      return director ? director.travel(trip.from, trip.to, swap) : fadeSwap(document, swap);
    },
    onRoute: (route, { quiet } = {}) => arrive(route, { quiet }),
  });
  router.start();

  await director?.show(route);
  // A page change during boot has already arrived by itself.
  if (sceneKey(routeOf(document.body)) === sceneKey(route)) arrive(route, { firstLoad: true, visit });
}

boot();
