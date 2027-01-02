import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';
import { buildPageFiles, entryAssets } from '../../src/pages/emit.js';

describe('buildPageFiles', () => {
  it('builds one HTML file per route plus 404.html', () => {
    const content = loadContent(resolve('content'));
    const files = buildPageFiles(content, { base: '/curiola/', scripts: [], styles: [] });
    expect(files.map((f) => f.fileName)).toEqual([
      'index.html',
      'nature/index.html',
      'animals/index.html',
      ...['arctic', 'taiga', 'mountains', 'woodland', 'bamboo', 'pond', 'rainforest', 'savanna', 'mangrove', 'desert', 'outback', 'antarctica', 'polarsea', 'reef']
        .map((id) => `animals/${id}/index.html`),
      ...Object.keys(content.things).map((slug) => `things/${slug}/index.html`),   // 10 Nature things and 47 animals
      'list/index.html',
      '404.html',
    ]);
    expect(files.find((f) => f.fileName === 'things/volcano/index.html').source).toContain('<h1>Volcano</h1>');
    expect(files.find((f) => f.fileName === 'things/lion/index.html').source).toContain('<h1>Lion</h1>');
    expect(files.filter((f) => f.fileName.startsWith('things/'))).toHaveLength(57);
  });
});

describe('entryAssets', () => {
  it('uses the CSS imported by the entry chunk', () => {
    const bundle = {
      'assets/main-1.js': { type: 'chunk', isEntry: true, fileName: 'assets/main-1.js', viteMetadata: { importedCss: new Set(['assets/main-2.css']) } },
      'assets/other.css': { type: 'asset', fileName: 'assets/other.css' },
    };
    expect(entryAssets(bundle, '/curiola/')).toEqual({
      scripts: ['/curiola/assets/main-1.js'],
      styles: ['/curiola/assets/main-2.css'],
    });
  });

  it('falls back to every CSS asset when the chunk has no CSS metadata', () => {
    const bundle = {
      'assets/main-1.js': { type: 'chunk', isEntry: true, fileName: 'assets/main-1.js' },
      'assets/main-2.css': { type: 'asset', fileName: 'assets/main-2.css' },
    };
    expect(entryAssets(bundle, '/').styles).toEqual(['/assets/main-2.css']);
  });

  it('throws when there is no entry chunk', () => {
    expect(() => entryAssets({}, '/')).toThrow(/no entry chunk/);
  });
});
