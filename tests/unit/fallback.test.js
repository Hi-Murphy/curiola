import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadContent } from '../../src/content/load.js';

/** A WebP picture's width and height, from its header (simple lossy, lossless or extended). */
function webpSize(bytes) {
  const chunk = bytes.toString('ascii', 12, 16);
  if (chunk === 'VP8 ') return { width: bytes.readUInt16LE(26) & 0x3fff, height: bytes.readUInt16LE(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const bits = bytes.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === 'VP8X') return { width: 1 + bytes.readUIntLE(24, 3), height: 1 + bytes.readUIntLE(27, 3) };
  throw new Error(`not a WebP picture (${chunk})`);
}

describe('fallback pictures', () => {
  const { things } = loadContent(resolve('content'));
  // Animal pictures come with Part 5c; until then an animal page without WebGL shows its emoji.
  const pictured = Object.values(things).filter((t) => t.section !== 'animals').map((t) => t.slug);

  it.each(pictured)('%s has its picture: WebP, 800 × 800, and small', (slug) => {
    const file = resolve(`public/fallback/${slug}.webp`);
    expect(existsSync(file), `${file} (run npm run pictures)`).toBe(true);
    const bytes = readFileSync(file);
    expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
    expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
    expect(webpSize(bytes)).toEqual({ width: 800, height: 800 });
    expect(statSync(file).size).toBeLessThan(150_000);
  });
});
