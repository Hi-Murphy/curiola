import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
}));
async function search(page, text) {
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByRole('searchbox', { name: 'Search Curiola' }).fill(text);
}

test('search chains the trips: from Earth, the dive, then the boat to the Volcano', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await expect(html(page)).toHaveAttribute('data-scene', 'earth');
  await search(page, 'lava');
  await page.locator('.search-result', { hasText: 'Volcano' }).click();
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');
  await page.goBack();
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
});

test('from a thing page, search goes back to the island and on to the next thing', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/rock/');
  await expect(html(page)).toHaveAttribute('data-scene', 'thing');
  await search(page, 'whale');
  await page.keyboard.press('Enter');
  // Two trips back to back (Rock to the island, then the boat to the Ocean): ~5.6s under software WebGL.
  await expect(page).toHaveURL(/\/curiola\/things\/ocean\/$/, { timeout: 10_000 });
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
});

test('Back during a search trip ends it: the trip does not carry on to the Ocean', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/rock/');
  await expect(html(page)).toHaveAttribute('data-scene', 'thing');
  await search(page, 'whale');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);   // the first stop; its zoom-out is still playing
  await page.goBack();
  await expect(page).toHaveURL(/\/curiola\/things\/rock\/$/);
  await page.waitForTimeout(4000);                            // long enough for the second hop to have started
  await expect(page).toHaveURL(/\/curiola\/things\/rock\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rock');
});

test('picking a soon place during a search trip only gets an answer: the trip carries on', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await expect(html(page)).toHaveAttribute('data-scene', 'earth');
  await search(page, 'lava');
  await page.keyboard.press('Enter');
  await search(page, 'anim');                                // while the first hop (the dive) plays
  await page.locator('.search-result', { hasText: 'Animals' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/, { timeout: 10_000 });
});

test('a place under the clouds: Ola says it is coming soon', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await search(page, 'anim');
  await page.locator('.search-result', { hasText: 'Animals' }).click();
  await expect(page.locator('.bubble')).toHaveText('Animals is still under the clouds. Coming soon!');
  await expect(page).toHaveURL(/\/curiola\/$/);
});

test('searching for where you are: Ola says so', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await search(page, 'nature');
  await page.keyboard.press('Enter');
  await expect(page.locator('.bubble')).toHaveText('We’re already here! 👋');
});

test.describe('without a 3D world', () => {
  test('a soon place is told in the panel, where Ola cannot be seen', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('?nowebgl');
    await search(page, 'anim');
    await page.locator('.search-result', { hasText: 'Animals' }).click();
    await expect(page.locator('.search-note')).toHaveText('Animals is still under the clouds. Coming soon!');
    await expect(page.locator('#search')).toBeVisible();
    await page.getByRole('searchbox', { name: 'Search Curiola' }).fill('earth');
    await expect(page.locator('.search-note')).toHaveText('');
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('search goes straight there', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('');
    await search(page, 'volcano');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
    await expect(html(page)).toHaveAttribute('data-last-trip', 'fade');
    await page.goBack();
    await expect(page).toHaveURL(/\/curiola\/$/);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the search pill is a link to the list of every thing', async ({ page }) => {
    await page.goto('');
    await expect(page.getByRole('link', { name: 'Search' })).toHaveAttribute('href', '/curiola/list/');
  });
});
