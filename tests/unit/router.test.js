// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { applyPage, isInternalLink, createRouter, routeOf } from '../../src/router.js';

const page = ({ title, level, slug = '', crumbs, actions = '', panel }) => `<!doctype html><html><head>
<title>${title}</title><meta name="description" content="${title} description"></head>
<body data-level="${level}"${slug ? ` data-slug="${slug}"` : ''}>
<header class="bar"><nav class="crumbs">${crumbs}</nav><div class="bar-actions">${actions}</div></header>
<div id="stage"></div><main id="panel" tabindex="-1">${panel}</main></body></html>`;

const EARTH = page({ title: 'Earth', level: 'earth', crumbs: 'Earth', panel: '<h1>Earth</h1><a id="go" href="/curiola/nature/">Nature</a>' });
const NATURE = page({ title: 'Nature', level: 'section', crumbs: 'Earth › Nature', actions: '<a href="/curiola/">Home</a>', panel: '<h1>Nature</h1>' });
const VOLCANO = page({ title: 'Volcano', level: 'thing', slug: 'volcano', crumbs: '… › Volcano', panel: '<h1>Volcano</h1>' });

const ok = (html) => vi.fn(async (href) => ({ html, url: href }));
const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
function show(html) {
  const next = parse(html);
  document.head.innerHTML = next.head.innerHTML;
  document.body.innerHTML = next.body.innerHTML;
  for (const key of Object.keys(document.body.dataset)) delete document.body.dataset[key];
  Object.assign(document.body.dataset, next.body.dataset);
}

let router;
beforeEach(() => {
  window.history.replaceState({}, '', '/curiola/');
  show(EARTH);
});
afterEach(() => router?.stop());

const makeRouter = (overrides = {}) => {
  router = createRouter({
    base: '/curiola/',
    fetchPage: ok(NATURE),
    transition: (swap) => swap(),
    assign: vi.fn(),
    onRoute: vi.fn(),
    ...overrides,
  });
  return router;
};

describe('applyPage', () => {
  it('swaps title, description, crumbs, actions, panel and level', () => {
    const route = applyPage(document, parse(NATURE));
    expect(document.title).toBe('Nature');
    expect(document.querySelector('meta[name="description"]').content).toBe('Nature description');
    expect(document.querySelector('.crumbs').textContent).toBe('Earth › Nature');
    expect(document.querySelector('.bar-actions').innerHTML).toBe('<a href="/curiola/">Home</a>');
    expect(document.querySelector('#panel h1').textContent).toBe('Nature');
    expect(route).toEqual({ level: 'section', section: undefined, slug: undefined });
  });

  it('resets the panel scroll position', () => {
    const panel = document.getElementById('panel');
    let top = 120;
    Object.defineProperty(panel, 'scrollTop', { get: () => top, set: (v) => { top = v; } });
    applyPage(document, parse(NATURE));
    expect(top).toBe(0);
  });

  it('removes data attributes the next page does not have', () => {
    show(VOLCANO);
    applyPage(document, parse(EARTH));
    expect(document.body.dataset.slug).toBeUndefined();
    expect(document.body.dataset.level).toBe('earth');
  });
});

describe('isInternalLink', () => {
  const link = (href, attrs = {}) => {
    const a = document.createElement('a');
    a.href = href;
    for (const [k, v] of Object.entries(attrs)) a.setAttribute(k, v);
    return a;
  };
  const internal = (a) => isInternalLink(a, '/curiola/', window.location);

  it('accepts pages under the base path', () => {
    expect(internal(link('/curiola/nature/'))).toBe(true);
    expect(internal(link('/curiola/404.html'))).toBe(true);
  });

  it('rejects other sites, other paths, files, new tabs and downloads', () => {
    expect(internal(link('https://example.com/curiola/'))).toBe(false);
    expect(internal(link('/elsewhere/'))).toBe(false);
    expect(internal(link('/curiola/favicon.svg'))).toBe(false);
    expect(internal(link('/curiola/nature/', { target: '_blank' }))).toBe(false);
    expect(internal(link('/curiola/nature/', { download: '' }))).toBe(false);
  });

  it('rejects same-page anchors and missing links', () => {
    expect(internal(link('/curiola/#panel'))).toBe(false);
    expect(internal(null)).toBe(false);
  });
});

describe('createRouter', () => {
  it('navigate() fetches the page, swaps it in, pushes history and reports the route', async () => {
    const r = makeRouter();
    await r.navigate('/curiola/nature/');
    expect(document.querySelector('#panel h1').textContent).toBe('Nature');
    expect(window.location.pathname).toBe('/curiola/nature/');
    expect(document.activeElement).toBe(document.getElementById('panel'));
  });

  it('calls onRoute with the new level', async () => {
    const onRoute = vi.fn();
    const r = makeRouter({ onRoute });
    await r.navigate('/curiola/nature/');
    expect(onRoute).toHaveBeenCalledWith({ level: 'section', section: undefined, slug: undefined }, { quiet: false });
  });

  it('navigate() resolves true when its own page change completed', async () => {
    const r = makeRouter();
    expect(await r.navigate('/curiola/nature/')).toBe(true);
  });

  it('navigate() resolves false when a newer navigation overtook it, and the newer one true', async () => {
    let openA;
    const gates = [new Promise((res) => { openA = res; }), Promise.resolve()];
    const onRoute = vi.fn();
    const assign = vi.fn();
    const fetchPage = vi.fn(async (href) => ({ html: href.includes('nature') ? NATURE : VOLCANO, url: href }));
    const r = makeRouter({ fetchPage, onRoute, assign, transition: (swap) => gates.shift().then(swap) });
    const a = r.navigate('/curiola/nature/');
    await vi.waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(1));
    const b = await r.navigate('/curiola/volcano/');
    openA();
    expect(await a).toBe(false);
    expect(b).toBe(true);
    expect(onRoute).toHaveBeenCalledTimes(1);
    expect(assign).not.toHaveBeenCalled();
  });

  it('navigate() resolves false when it fails, and loads the fallback page for real', async () => {
    const assign = vi.fn();
    const r = makeRouter({ fetchPage: vi.fn(async () => { throw new Error('offline'); }), assign });
    expect(await r.navigate('/curiola/nature/', { fallback: '/curiola/things/volcano/' })).toBe(false);
    expect(assign).toHaveBeenCalledWith('/curiola/things/volcano/');
  });

  it('passes quiet on to onRoute', async () => {
    const onRoute = vi.fn();
    const r = makeRouter({ onRoute });
    await r.navigate('/curiola/nature/', { quiet: true });
    expect(onRoute).toHaveBeenCalledWith(expect.objectContaining({ level: 'section' }), { quiet: true });
  });

  it('intercepts clicks on internal links', async () => {
    const fetchPage = ok(NATURE);
    const onRoute = vi.fn();
    makeRouter({ fetchPage, onRoute }).start();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    document.getElementById('go').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalled());
    expect(fetchPage).toHaveBeenCalledWith('http://localhost:3000/curiola/nature/');
  });

  it('leaves modified clicks alone', () => {
    const fetchPage = ok(NATURE);
    makeRouter({ fetchPage }).start();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true });
    document.getElementById('go').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('falls back to a full page load when the transition never swaps the page', async () => {
    const assign = vi.fn();
    const onRoute = vi.fn();
    const r = makeRouter({ transition: async () => {}, assign, onRoute });
    await r.navigate('/curiola/nature/');
    expect(assign).toHaveBeenCalledWith('/curiola/nature/');
    expect(onRoute).not.toHaveBeenCalled();
  });

  it('falls back to a full page load when fetching fails', async () => {
    const assign = vi.fn();
    const r = makeRouter({ fetchPage: vi.fn(async () => { throw new Error('offline'); }), assign });
    await r.navigate('/curiola/nature/');
    expect(assign).toHaveBeenCalledWith('/curiola/nature/');
    expect(document.querySelector('#panel h1').textContent).toBe('Earth');
  });

  it('handles Back without pushing a new history entry', async () => {
    const fetchPage = ok(EARTH);
    const onRoute = vi.fn();
    const r = makeRouter({ fetchPage, onRoute });
    r.start();
    await r.navigate('/curiola/nature/');
    fetchPage.mockClear();
    onRoute.mockClear();
    window.history.replaceState({}, '', '/curiola/');
    const push = vi.spyOn(window.history, 'pushState');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalled());
    expect(fetchPage).toHaveBeenCalledWith(window.location.href);
    expect(push).not.toHaveBeenCalled();
    push.mockRestore();
  });

  it('ignores hash-only popstate (skip link) without fetching', async () => {
    const fetchPage = ok(EARTH);
    makeRouter({ fetchPage }).start();
    window.history.replaceState({}, '', '/curiola/#panel');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await new Promise((r) => setTimeout(r, 10));
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('does not redirect when a stale navigation fails', async () => {
    const assign = vi.fn();
    let failA;
    const fetchPage = vi.fn((href) => (href.includes('nature')
      ? new Promise((_, reject) => { failA = () => reject(new Error('offline')); })
      : Promise.resolve({ html: VOLCANO, url: href })));
    const r = makeRouter({ fetchPage, assign });
    const a = r.navigate('/curiola/nature/');
    await r.navigate('/curiola/volcano/');
    failA();
    await a;
    expect(assign).not.toHaveBeenCalled();
    expect(document.querySelector('#panel h1').textContent).toBe('Volcano');
  });

  it('drops a navigation that was superseded during the transition', async () => {
    let openA;
    const gates = [new Promise((res) => { openA = res; }), Promise.resolve()];
    const transition = vi.fn((swap) => gates.shift().then(swap));
    const fetchPage = vi.fn(async (href) => ({ html: href.includes('nature') ? NATURE : VOLCANO, url: href }));
    const r = makeRouter({ fetchPage, transition });
    const push = vi.spyOn(window.history, 'pushState');
    const a = r.navigate('/curiola/nature/');
    await vi.waitFor(() => expect(transition).toHaveBeenCalledTimes(1));
    await r.navigate('/curiola/volcano/');
    openA();
    await a;
    expect(document.querySelector('#panel h1').textContent).toBe('Volcano');
    expect(push).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe('/curiola/volcano/');
    push.mockRestore();
  });

  it('pushes and tracks the final URL after a redirect', async () => {
    const fetchPage = vi.fn(async () => ({ html: NATURE, url: 'http://localhost:3000/curiola/nature/' }));
    const r = makeRouter({ fetchPage });
    await r.navigate('/curiola/old-nature/');
    expect(window.location.pathname).toBe('/curiola/nature/');
  });

  it('falls back to a full page load when the page has no panel', async () => {
    const assign = vi.fn();
    const r = makeRouter({ fetchPage: ok('<!doctype html><html><body><p>oops</p></body></html>'), assign });
    await r.navigate('/curiola/nature/');
    expect(assign).toHaveBeenCalledWith('/curiola/nature/');
    expect(document.querySelector('#panel h1').textContent).toBe('Earth');
  });

  it('falls back to a full page load when something throws after fetching', async () => {
    const assign = vi.fn();
    const r = makeRouter({ assign, transition: () => { throw new Error('boom'); } });
    await r.navigate('/curiola/nature/');
    expect(assign).toHaveBeenCalledWith('/curiola/nature/');
  });

  it('tells the transition where the trip starts and ends', async () => {
    const transition = vi.fn((swap) => swap());
    const r = makeRouter({ transition });
    await r.navigate('/curiola/nature/');
    expect(transition).toHaveBeenCalledWith(expect.any(Function), {
      from: { level: 'earth', section: undefined, slug: undefined },
      to: { level: 'section', section: undefined, slug: undefined },
    });
  });

  it('updates the URL as soon as the page is swapped, before the transition ends', async () => {
    let seen;
    const transition = async (swap) => {
      swap();
      seen = window.location.pathname;
      await Promise.resolve();
    };
    const onRoute = vi.fn();
    const r = makeRouter({ transition, onRoute });
    await r.navigate('/curiola/nature/');
    expect(seen).toBe('/curiola/nature/');
    expect(onRoute).toHaveBeenCalledOnce();
  });

  it('scrolls to the top for new pages but not on Back', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const onRoute = vi.fn();
    const r = makeRouter({ onRoute, fetchPage: ok(NATURE) });
    r.start();
    await r.navigate('/curiola/nature/');
    expect(scrollTo).toHaveBeenCalledTimes(1);
    window.history.replaceState({}, '', '/curiola/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalledTimes(2));
    expect(scrollTo).toHaveBeenCalledTimes(1);
    scrollTo.mockRestore();
  });
});

describe('routeOf', () => {
  it('reads the route from a body element', () => {
    show(VOLCANO);
    expect(routeOf(document.body)).toEqual({ level: 'thing', section: undefined, slug: 'volcano' });
  });
});
