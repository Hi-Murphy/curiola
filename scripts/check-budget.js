// Fails when the JS a first visit can load is over budget (spec §14: ≤ 300 KB gzipped).
// Part 1 counts everything reachable from the entry. Later parts exclude per-thing chunks.
import { existsSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const LIMIT_BYTES = 300 * 1024;

/** JS files reachable from `entryKey` through static and dynamic imports. */
export function reachableFiles(manifest, entryKey) {
  const seen = new Set();
  const files = [];
  const visit = (key) => {
    if (seen.has(key)) return;
    seen.add(key);
    const chunk = manifest[key];
    if (!chunk) throw new Error(`Manifest has no entry "${key}"`);
    if (chunk.file.endsWith('.js')) files.push(chunk.file);
    for (const next of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) visit(next);
  };
  visit(entryKey);
  return files;
}

function main() {
  const dist = 'dist';
  const manifestPath = join(dist, '.vite', 'manifest.json');
  if (!existsSync(manifestPath)) {
    console.error('No build manifest found. Run `npm run build` first.');
    process.exit(1);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  let total = 0;
  for (const file of reachableFiles(manifest, 'src/main.js')) {
    const bytes = gzipSync(readFileSync(join(dist, file))).length;
    total += bytes;
    console.log(`${(bytes / 1024).toFixed(1).padStart(8)} KB  ${file}`);
  }
  console.log(`${(total / 1024).toFixed(1).padStart(8)} KB  total gzipped (limit ${LIMIT_BYTES / 1024} KB)`);
  if (total > LIMIT_BYTES) {
    console.error('Over the JS budget.');
    process.exit(1);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
