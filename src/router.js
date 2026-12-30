const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const SWAPPED = ['.crumbs', '.bar-actions', '#panel'];
const ROUTE_KEYS = ['level', 'section', 'slug'];

/** The route a page describes, from its <body data-level/section/slug>. */
export function routeOf(body) {
  const { level, section, slug } = body.dataset;
  return { level, section, slug };
}

/** Should a click on this <a> be handled inside the app? */
export function isInternalLink(a, base, loc) {
  if (!a || !a.href) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download')) return false;
  const url = new URL(a.href, loc.href);
  if (url.origin !== loc.origin) return false;
  if (!url.pathname.startsWith(base)) return false;
  if (/\.[a-z0-9]+$/i.test(url.pathname) && !url.pathname.endsWith('.html')) return false;
  if (url.hash && url.pathname === loc.pathname && url.search === loc.search) return false;
  return true;
}

/** Copy the changing parts of `next` (a parsed page) into `doc`. Returns the new route. */
export function applyPage(doc, next) {
  doc.title = next.title;
  const description = next.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
  doc.querySelector('meta[name="description"]')?.setAttribute('content', description);
  for (const selector of SWAPPED) {
    const from = next.querySelector(selector);
    const to = doc.querySelector(selector);
    if (from && to) to.innerHTML = from.innerHTML;
  }
  const panel = doc.querySelector('#panel');
  if (panel) panel.scrollTop = 0;
  for (const key of ROUTE_KEYS) {
    const value = next.body.dataset[key];
    if (value) doc.body.dataset[key] = value;
    else delete doc.body.dataset[key];
  }
  return routeOf(doc.body);
}

/** Short fade of the panel around the swap; instant with reduced motion. */
export async function fadeSwap(doc, swap) {
  const panel = doc.getElementById('panel');
  const reduce = doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!panel || reduce) return swap();
  panel.classList.add('is-leaving');
  await wait(150);
  swap();
  panel.classList.remove('is-leaving');
}

async function fetchHtml(href) {
  const res = await fetch(href, { headers: { Accept: 'text/html' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { html: await res.text(), url: res.url || href };
}

const pageKey = (loc) => loc.pathname + loc.search;

/** transition(swap, { from, to }) must call swap() once; it decides how the change looks. */
export function createRouter({
  base,
  onRoute = () => {},
  doc = document,
  win = window,
  fetchPage = fetchHtml,
  transition = (swap) => fadeSwap(doc, swap),
  assign = (url) => win.location.assign(url),
}) {
  let latest = null;
  let current = pageKey(win.location);

  /**
   * Go to `href`. Resolves true once this navigation's own page change finished and its own onRoute ran;
   * false when a newer navigation overtook it or it failed (then `fallback`, default `href`, is loaded for real).
   * `quiet` is passed on to onRoute: the page is a stop on the way somewhere else.
   */
  async function navigate(href, { push = true, quiet = false, fallback = href } = {}) {
    const ticket = Symbol('navigation');
    latest = ticket;
    try {
      const { html, url } = await fetchPage(href);
      if (latest !== ticket) return false;
      const next = new win.DOMParser().parseFromString(html, 'text/html');
      if (!next.querySelector('#panel')) throw new Error('Page has no #panel');
      const trip = { from: routeOf(doc.body), to: routeOf(next.body) };
      let route;
      // The URL changes with the page, so Back works even while the trip is still finishing.
      await transition(() => {
        if (latest !== ticket) return;
        route = applyPage(doc, next);
        if (push) {
          win.history.pushState({ curiola: true }, '', url);
          win.scrollTo?.(0, 0);
        }
        current = pageKey(win.location);
      }, trip);
      if (latest !== ticket) return false;
      if (!route) throw new Error('The page change never ran');
      doc.getElementById('panel')?.focus({ preventScroll: true });
      onRoute(route, { quiet });
      return true;
    } catch {
      if (latest === ticket) assign(fallback);
      return false;
    }
  }

  function onClick(event) {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a = event.target.closest?.('a');
    if (!isInternalLink(a, base, win.location)) return;
    event.preventDefault();
    navigate(a.href);
  }

  function onPopState() {
    if (pageKey(win.location) === current) return;
    navigate(win.location.href, { push: false });
  }

  return {
    navigate,
    start() {
      doc.addEventListener('click', onClick);
      win.addEventListener('popstate', onPopState);
    },
    stop() {
      doc.removeEventListener('click', onClick);
      win.removeEventListener('popstate', onPopState);
    },
  };
}
