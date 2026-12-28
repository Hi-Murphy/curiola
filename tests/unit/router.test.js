// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { applyPage, isInternalLink, createRouter } from '../../src/router.js';

const page = ({ title, level, slug = '', crumbs, actions = '', panel }) => `<!doctype html><html><head>
<title>${title}</title><meta name="description" content="${title} description"></head>
<body data-level="${level}"${slug ? ` data-slug="${slug}"` : ''}>
<header class="bar"><nav class="crumbs">${crumbs}</nav><div class="bar-actions">${actions}</div></header>
<div id="stage"></div><main id="panel" tabindex="-1">${panel}</main></body></html>`;

const EARTH = page({ title: 'Earth', level: 'earth', crumbs: 'Earth', panel: '<h1>Earth</h1><a id="go" href="/curiola/nature/">Nature</a>' });
const NATURE = page({ title: 'Nature', level: 'section', crumbs: 'Earth › Nature', actions: '<a href="/curiola/">Home</a>', panel: '<h1>Nature</h1>' });
const VOLCANO = page({ title: 'Volcano', level: 'thing', slug: 'volcano', crumbs: '… › Volcano', panel: '<h1>Volcano</h1>' });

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
    fetchPage: vi.fn(async () => NATURE),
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
    expect(onRoute).toHaveBeenCalledWith({ level: 'section', section: undefined, slug: undefined });
  });

  it('intercepts clicks on internal links', async () => {
    const fetchPage = vi.fn(async () => NATURE);
    const onRoute = vi.fn();
    makeRouter({ fetchPage, onRoute }).start();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    document.getElementById('go').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalled());
    expect(fetchPage).toHaveBeenCalledWith('http://localhost:3000/curiola/nature/');
  });

  it('leaves modified clicks alone', () => {
    const fetchPage = vi.fn(async () => NATURE);
    makeRouter({ fetchPage }).start();
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, metaKey: true });
    document.getElementById('go').dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('falls back to a full page load when fetching fails', async () => {
    const assign = vi.fn();
    const r = makeRouter({ fetchPage: vi.fn(async () => { throw new Error('offline'); }), assign });
    await r.navigate('/curiola/nature/');
    expect(assign).toHaveBeenCalledWith('/curiola/nature/');
    expect(document.querySelector('#panel h1').textContent).toBe('Earth');
  });

  it('handles Back without pushing a new history entry', async () => {
    const fetchPage = vi.fn(async () => EARTH);
    const onRoute = vi.fn();
    makeRouter({ fetchPage, onRoute }).start();
    const push = vi.spyOn(window.history, 'pushState');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await vi.waitFor(() => expect(onRoute).toHaveBeenCalled());
    expect(fetchPage).toHaveBeenCalledWith(window.location.href);
    expect(push).not.toHaveBeenCalled();
    push.mockRestore();
  });
});
