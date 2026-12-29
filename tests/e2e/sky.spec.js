import { test, expect } from '@playwright/test';

const body = (page) => page.locator('body');
// A full page load saves the visit once the app has booted, so wait for it before leaving.
const visit = async (page, slug) => {
  await page.goto(`things/${slug}/`);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('curiola:progress')).things)).toContain(slug);
};
// A returning visitor. addInitScript runs on every page load, so only write when nothing is saved yet.
const returning = () => {
  if (localStorage.getItem('curiola:progress')) return;
  localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
  }));
};

test('changing the weather and time recolours the island and is remembered', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Rain' }).click();
  await expect(body(page)).toHaveAttribute('data-weather', 'rain');
  await expect(page.locator('.bubble')).toHaveText('Splash! Puddles everywhere 💧');
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(body(page)).toHaveAttribute('data-time', 'night');
  await page.reload();
  await expect(body(page)).toHaveAttribute('data-weather', 'rain');
  await expect(page.getByRole('button', { name: 'Night' })).toHaveAttribute('aria-pressed', 'true');
});

test('a hidden feather appears at night and can be collected', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(page.getByRole('button', { name: 'Golden feather' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Night' }).click();
  await page.getByRole('button', { name: 'Golden feather' }).click();
  await expect(page.locator('.bubble')).toHaveText('You found a golden feather! 🪶');
  await expect(page.getByRole('button', { name: 'Golden feather' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Passport' }).click();
  await expect(page.locator('#passport')).toContainText('1 golden feather');
});

test('Ola’s quest counts visits and celebrates', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(page.locator('.quest-card')).toContainText('Visit 3 things made of rock.');
  await expect(page.locator('.quest-count')).toHaveText('0 of 3');
  await visit(page, 'volcano');
  await visit(page, 'mountain');
  await visit(page, 'rock');
  await expect(page.locator('.bubble')).toHaveText('Quest done! You earned a golden feather 🪶');
  await page.goto('nature/');
  await expect(page.locator('.quest-card')).toContainText('Make it rain, then visit the Rainbow.');
});

test('a visit is saved even if the 3D scene is still loading', async ({ page }) => {
  await page.addInitScript(returning);
  await page.route('**/assets/preview-*.js', (route) => setTimeout(() => route.continue(), 3000));
  await page.goto('things/volcano/', { waitUntil: 'commit' });
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('curiola:progress') ?? '{}').things ?? []), { timeout: 2000 }).toContain('volcano');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('the sky control opens from one button', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('nature/');
    await expect(page.getByRole('button', { name: 'Rain' })).toBeHidden();
    await page.getByRole('button', { name: 'Weather and time' }).click();
    await page.getByRole('button', { name: 'Snow' }).click();
    await expect(body(page)).toHaveAttribute('data-weather', 'snow');
  });
});

const islandTop = (page) => page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--island-top').trim());

test('the sky colour eases to night', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(body(page)).toHaveAttribute('data-sky-ease', '');
  expect(await page.evaluate(() => getComputedStyle(document.body).transitionProperty)).toContain('--island-top');
  // A registered colour property computes to rgb(); unregistered it would stay '#27314f'.
  await expect.poll(() => islandTop(page)).toBe('rgb(39, 49, 79)');
});

test('the sky colour changes at once with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(body(page)).toHaveAttribute('data-time', 'night');
  expect(await islandTop(page)).toBe('rgb(39, 49, 79)');
});
