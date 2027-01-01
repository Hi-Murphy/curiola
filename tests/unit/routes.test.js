import { describe, it, expect } from 'vitest';
import { listRoutes, routeFromPath, routeFile, NOT_FOUND } from '../../src/pages/routes.js';

const content = {
  sections: {
    animals: { id: 'animals', status: 'soon', things: [] },
    nature: { id: 'nature', status: 'open', things: ['volcano'] },
  },
  things: { volcano: { slug: 'volcano', section: 'nature' } },
};
const routes = listRoutes(content);

describe('listRoutes', () => {
  it('lists Earth, open sections, things and the list page', () => {
    expect(routes).toEqual([
      { kind: 'earth', path: '/' },
      { kind: 'section', path: '/nature/', section: 'nature' },
      { kind: 'thing', path: '/things/volcano/', section: 'nature', slug: 'volcano' },
      { kind: 'list', path: '/list/' },
    ]);
  });
});

describe('listRoutes with a habitats island', () => {
  it('adds a page per habitat after its section', () => {
    const habitats = {
      sections: {
        zoo: { id: 'zoo', status: 'open', things: [], island: { kind: 'habitats', habitats: [{ id: 'pond' }, { id: 'reef' }] } },
      },
      things: {},
    };
    expect(listRoutes(habitats)).toEqual([
      { kind: 'earth', path: '/' },
      { kind: 'section', path: '/zoo/', section: 'zoo' },
      { kind: 'habitat', path: '/zoo/pond/', section: 'zoo', slug: 'pond' },
      { kind: 'habitat', path: '/zoo/reef/', section: 'zoo', slug: 'reef' },
      { kind: 'list', path: '/list/' },
    ]);
  });
});

describe('routeFromPath', () => {
  const at = (p, base = '/curiola/') => routeFromPath(p, routes, base);

  it('finds routes under the base path', () => {
    expect(at('/curiola/')).toEqual(routes[0]);
    expect(at('/curiola/nature/').section).toBe('nature');
    expect(at('/curiola/things/volcano/').slug).toBe('volcano');
  });

  it('accepts a missing trailing slash and index.html', () => {
    expect(at('/curiola').kind).toBe('earth');
    expect(at('/curiola/nature').section).toBe('nature');
    expect(at('/curiola/things/volcano/index.html').slug).toBe('volcano');
  });

  it('returns null for unknown or "soon" paths and paths outside the base', () => {
    expect(at('/curiola/animals/')).toBeNull();
    expect(at('/curiola/things/rainbow/')).toBeNull();
    expect(at('/elsewhere/')).toBeNull();
    expect(at('/curiola/things/volcanoindex.html')).toBeNull();
  });

  it('works with the root base', () => {
    expect(at('/list/', '/').kind).toBe('list');
  });
});

describe('routeFile', () => {
  it('maps routes to output files', () => {
    expect(routeFile(routes[0])).toBe('index.html');
    expect(routeFile(routes[2])).toBe('things/volcano/index.html');
    expect(routeFile(NOT_FOUND)).toBe('404.html');
  });
});
