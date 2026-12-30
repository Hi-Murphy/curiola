import { describe, it, expect } from 'vitest';
import { reachableFiles } from '../../scripts/check-budget.js';

const manifest = {
  'src/main.js': { file: 'assets/main.js', isEntry: true, imports: ['_shared.js'], dynamicImports: ['src/core/renderer.js'], css: ['assets/main.css'] },
  '_shared.js': { file: 'assets/shared.js' },
  'src/core/renderer.js': { file: 'assets/renderer.js', isDynamicEntry: true, imports: ['_shared.js'], dynamicImports: ['src/scenes/thing.js'] },
  'src/scenes/thing.js': { file: 'assets/thing.js', isDynamicEntry: true },
  'src/unused.js': { file: 'assets/unused.js' },
};

describe('reachableFiles', () => {
  it('follows static and dynamic imports once each, JS only', () => {
    expect(reachableFiles(manifest, 'src/main.js')).toEqual([
      'assets/main.js',
      'assets/shared.js',
      'assets/renderer.js',
      'assets/thing.js',
    ]);
  });

  it('throws for an unknown entry', () => {
    expect(() => reachableFiles(manifest, 'src/nope.js')).toThrow(/no entry "src\/nope.js"/);
  });
});
