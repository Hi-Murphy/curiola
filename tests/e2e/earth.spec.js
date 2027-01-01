import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const natureTag = (page) => page.locator('.tags a.tag', { hasText: 'Nature' });
const moonTag = (page) => page.locator('.tags button.tag', { hasText: 'Moon' });
// Skip the first-visit intro so labels hold still.
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({ v: 1, stamps: [], seen: ['greet:earth'], last: null }));

test('Earth shows the globe with places to tap', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await expect(html(page)).toHaveAttribute('data-scene', 'earth');
  await expect(natureTag(page)).toBeVisible();
  await expect(page.locator('.tags a.tag', { hasText: 'Animals' })).toBeVisible();
  await expect(page.locator('.alt [aria-current]')).toContainText('Earth');
  const box = await page.locator('#stage canvas').boundingBox();
  expect(box.height).toBeGreaterThan(400);
});

test('tapping Nature dives into it, and Back rises to Earth', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await natureTag(page).click();
  await expect(html(page)).toHaveAttribute('data-trip', 'dive');
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'dive');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nature');
  await expect(page.locator('.alt [aria-current]')).toContainText('Land');

  await page.goBack();
  await expect(html(page)).toHaveAttribute('data-last-trip', 'rise');
  await expect(html(page)).toHaveAttribute('data-scene', 'earth');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Explore the world with Ola');
});

test('a slow tap on a place dives on the first try', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await natureTag(page).click({ delay: 300 });   // held like a child's tap: Earth must not turn away under it
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
});

test('a key press skips the trip', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await natureTag(page).click();
  await expect(html(page)).toHaveAttribute('data-trip', 'dive');
  const start = Date.now();
  await page.keyboard.press('Shift');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  // a full dive takes ~3.3 s on software GL; skipping must beat that, even with 5 parallel workers
  expect(Date.now() - start).toBeLessThan(3000);
});

test('places can be reached with the keyboard', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await natureTag(page).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
});

test('a soon place says it is still under the clouds', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await moonTag(page).click();
  await expect(page.locator('.bubble')).toHaveText('Moon is still under the clouds. Coming soon!');
});

test('Ola greets first-time visitors and welcomes them back', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('.bubble')).toHaveText('Hi, I’m Ola! Tap a place on Earth and we’ll fly there!', { timeout: 8000 });
  await expect(natureTag(page)).toHaveClass(/glow/);
  await page.reload();
  await expect(page.locator('.bubble')).toHaveText('Welcome back! Where to next?');
});

test('visiting Nature stamps the passport', async ({ page }) => {
  await page.goto('nature/');
  await page.getByRole('button', { name: 'Passport' }).click();
  await expect(page.locator('#passport')).toBeVisible();
  await expect(page.locator('#passport .stamp.done')).toHaveCount(1);
  await expect(page.locator('#passport')).toContainText('1 of 6 places visited');
  await page.keyboard.press('Escape');
  await expect(page.locator('#passport')).toBeHidden();
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the dive becomes a short fade and there is no intro', async ({ page }) => {
    await page.goto('');
    await expect(page.locator('.bubble')).toHaveText(/Hi, I’m Ola!/);
    await natureTag(page).click();
    await expect(html(page)).toHaveAttribute('data-last-trip', 'fade');
    await expect(html(page)).toHaveAttribute('data-scene', 'section');
  });
});

test('without WebGL, Earth is a plain page with a picture and links', async ({ page }) => {
  await page.goto('?nowebgl');
  await expect(page.getByRole('img', { name: 'Earth' })).toBeVisible();
  await expect(page.locator('#panel').getByRole('link', { name: /Nature/ })).toBeVisible();
  await expect(page.locator('.tags .tag')).toHaveCount(0);
});

test('every place on Earth can be reached with Tab', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await expect(natureTag(page)).toBeVisible();
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press('Tab');
    const id = await page.evaluate(() => document.activeElement?.dataset?.id);
    if (id) seen.add(id);
  }
  for (const id of ['nature', 'animals', 'city', 'home', 'moon', 'station']) expect([...seen], id).toContain(id);

  await page.locator('.tags [data-id="city"]').focus();
  await expect(page.locator('.tags [data-id="city"]')).not.toHaveClass(/away/, { timeout: 3000 });
});
