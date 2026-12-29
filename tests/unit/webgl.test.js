import { describe, it, expect, vi } from 'vitest';
import { hasWebGL } from '../../src/core/webgl.js';

const docWith = (getContext) => ({ createElement: () => ({ getContext }) });

describe('hasWebGL', () => {
  it('is true when WebGL2 is available', () => {
    expect(hasWebGL(docWith((kind) => (kind === 'webgl2' ? {} : null)))).toBe(true);
  });

  it('falls back to WebGL1', () => {
    expect(hasWebGL(docWith((kind) => (kind === 'webgl' ? {} : null)))).toBe(true);
  });

  it('is false when neither is available', () => {
    expect(hasWebGL(docWith(() => null))).toBe(false);
  });

  it('is false when getContext throws', () => {
    expect(hasWebGL(docWith(() => { throw new Error('blocked'); }))).toBe(false);
  });

  it('releases the probe context so it does not count against the browser limit', () => {
    const loseContext = vi.fn();
    const gl = { getExtension: (name) => (name === 'WEBGL_lose_context' ? { loseContext } : null) };
    expect(hasWebGL(docWith((kind) => (kind === 'webgl2' ? gl : null)))).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
  });
});
