import { test, expect } from '@playwright/test';

const WEBGL = /(^|\s)webgl(\s|$)/;
const PAGES = [
  ['', 'Explore the world with Ola'],
  ['nature/', 'Nature'],
  ['things/volcano/', 'Volcano'],
  ['list/', 'All things'],
];

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  for (const [path, heading] of PAGES) {
    test(`/${path} shows its text`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    });
  }

  test('the thing page shows its facts and picture', async ({ page }) => {
    await page.goto('things/volcano/');
    await expect(page.getByText('Did you know?')).toBeVisible();
    await expect(page.getByRole('img', { name: 'Volcano' })).toBeVisible();
  });
});

test('WebGL draws the 3D stage', async ({ page }) => {
  await page.goto('things/volcano/');
  await expect(page.locator('html')).toHaveClass(WEBGL);
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');
  const box = await page.locator('#stage canvas').boundingBox();
  expect(box.width).toBeGreaterThan(100);
  expect(box.height).toBeGreaterThan(100);
  await expect(page.getByRole('img', { name: 'Volcano' })).toBeHidden();
});

test('?nowebgl falls back to the picture', async ({ page }) => {
  await page.goto('things/volcano/?nowebgl');
  await expect(page.locator('html')).toHaveClass(/no-webgl/);
  await expect(page.locator('#stage canvas')).toHaveCount(0);
  const picture = page.getByRole('img', { name: 'Volcano' });
  await expect(picture).toBeVisible();
  await expect.poll(() => picture.evaluate((img) => img.naturalWidth)).toBe(800);
});

test('?shot shows the island model with no toy, for the picture script', async ({ page }) => {
  await page.goto('things/volcano/?shot');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');
  await expect(page.getByRole('button', { name: 'Spin' })).toBeVisible();
  await expect(page.locator('[data-act="toy"]')).toBeHidden();
});

test('links travel inside the app and Back returns', async ({ page }) => {
  await page.goto('');
  await page.evaluate(() => { window.__sameDocument = true; });
  // A first visit plays an intro during which labels ignore the pointer.
  await page.waitForFunction(() => !document.documentElement.dataset.trip && document.querySelector('.tags a.tag'));
  await page.locator('.tags a.tag', { hasText: 'Nature' }).click();
  // The dive is frame-driven and software WebGL renders slowly, so allow more than 5 s.
  await expect(page).toHaveURL(/\/curiola\/nature\/$/, { timeout: 10_000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nature');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'section');
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true);

  await page.locator('.tags a.tag', { hasText: 'Volcano' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');
  await expect(page).toHaveTitle('Volcano · Nature · Curiola');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');
  // The URL is pushed once the cover has faded; go Back only after that.
  await expect(page).toHaveURL(/\/things\/volcano\/$/);

  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nature');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'section');
  expect(await page.evaluate(() => window.__sameDocument)).toBe(true);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('navigation still works', async ({ page }) => {
    await page.goto('nature/');
    await page.locator('.tags a.tag', { hasText: 'Volcano' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');
  });
});

test('the 404 page helps you home', async ({ page }) => {
  await page.goto('404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Oops! Ola got lost.');
  await expect(page.getByRole('link', { name: /Back to Earth/ })).toHaveAttribute('href', '/curiola/');
});
