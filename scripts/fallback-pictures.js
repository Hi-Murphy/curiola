// Renders each thing's fallback picture (spec §15): its island model on the plinth with Ola, 800 × 800 WebP,
// into public/fallback/. Run `npm run pictures` (it builds first) where Chromium can draw WebGL, then commit the pictures.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4179;
const BASE = `http://127.0.0.1:${PORT}/curiola/`;
const SIZE = 800;
const OUT = resolve('public/fallback');
const slugs = readdirSync(resolve('content/things')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort();
// the GPU on a Mac; software WebGL elsewhere (as in CI)
const args = process.platform === 'darwin'
  ? ['--use-angle=metal', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
// a returning visitor, so no greeting covers the stage
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
}));

async function waitForServer(url) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url)).ok) return;
    } catch { /* not up yet */ }
    await new Promise((done) => setTimeout(done, 500));
  }
  throw new Error(`the preview did not start at ${url}`);
}

/** In the page: crop the middle square of a PNG, scale it to SIZE and encode it as WebP. */
async function toWebp({ png, size }) {
  const img = new Image();
  img.src = `data:image/png;base64,${png}`;
  await img.decode();
  const side = Math.min(img.width, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  return canvas.toDataURL('image/webp', 0.82).split(',')[1];
}

// An older preview on this port would answer for the new one, which then fails on --strictPort.
const taken = await fetch(BASE).then(() => true, () => false);
if (taken) throw new Error(`port ${PORT} is already in use`);

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore' });
// If the server quits (say, the port is taken), stop: the pictures must not be taken from some other, older build.
const serverQuit = new Promise((_, reject) => {
  server.once('exit', (code) => reject(new Error(`the preview server quit (code ${code}): is port ${PORT} already in use?`)));
  server.once('error', reject);
});
let browser;

async function shoot() {
  await waitForServer(BASE);
  mkdirSync(OUT, { recursive: true });
  browser = await chromium.launch({ args });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await context.addInitScript(returning);
  const page = await context.newPage();
  for (const slug of slugs) {
    await page.goto(`${BASE}things/${slug}/?shot`);
    await page.waitForSelector('html[data-scene="thing"]');
    // no buttons, labels or bubble; and square corners, the page rounds the picture itself
    await page.addStyleTag({ content: '#overlay { visibility: hidden !important; } .world { border-radius: 0 !important; }' });
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));   // two frames drawn
    await page.waitForTimeout(800);                                                                              // the stage settles
    const png = (await page.locator('.world').screenshot()).toString('base64');
    const webp = await page.evaluate(toWebp, { png, size: SIZE });
    writeFileSync(resolve(OUT, `${slug}.webp`), Buffer.from(webp, 'base64'));
    console.log(`public/fallback/${slug}.webp`);
  }
}

try {
  await Promise.race([shoot(), serverQuit]);
} finally {
  await browser?.close();
  server.kill();
}
