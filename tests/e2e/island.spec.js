import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const thingTag = (page, name) => page.locator('.tags a.tag', { hasText: name });
const SLUGS = ['volcano', 'mountain', 'rainbow', 'tree', 'mushroom', 'crystal', 'rock', 'river', 'cloud', 'ocean'];
// Skip the greetings so labels and the bubble are predictable.
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
}));

test('the island shows all ten things and turns', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(page.locator('.tags a.tag')).toHaveCount(10);
  await page.getByRole('button', { name: 'Turn the island right' }).click();
  await expect(page.locator('.compass i')).toHaveAttribute('style', /rotate\(90deg\)/);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('the island starts turned, so all ten things are in view', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('nature/');
    await expect(html(page)).toHaveAttribute('data-scene', 'section');
    await expect(page.locator('.compass i')).toHaveAttribute('style', /rotate\(90deg\)/);
    await expect(page.locator('.tags a.tag:not(.away)')).toHaveCount(10);
  });
});

test('tapping a thing travels there, then opens its page; it is starred afterwards', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await thingTag(page, 'Volcano').click();
  await expect(html(page)).toHaveAttribute('data-trip', 'travel');
  await expect(page.locator('.bubble')).toHaveText('Wheee! To the Volcano!');
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Volcano');
  await expect(html(page)).toHaveAttribute('data-arrive', 'travel');

  await page.goBack();
  await expect(html(page)).toHaveAttribute('data-last-trip', 'back');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(thingTag(page, 'Volcano')).toHaveClass(/found/);
  await expect(thingTag(page, 'Volcano')).toHaveText('★ 🌋 Volcano');
});

test('Ola greets on the first landing and asks where to next later', async ({ page }) => {
  await page.goto('nature/');
  await expect(page.locator('.bubble')).toHaveText('Tap anything you want to explore.');
  await expect(thingTag(page, 'Volcano')).toHaveClass(/glow/);
  await page.reload();
  await expect(page.locator('.bubble')).toHaveText('Where to next?');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('island to thing is a short fade', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('nature/');
    await thingTag(page, 'Crystal').click();
    await expect(html(page)).toHaveAttribute('data-last-trip', 'fade');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Crystal');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('every Nature thing has a page with its facts', async ({ page }) => {
    for (const slug of SLUGS) {
      const response = await page.goto(`things/${slug}/`);
      expect(response.status(), slug).toBe(200);
      await expect(page.getByText('Did you know?')).toBeVisible();
    }
  });

  test('the Nature page lists every thing', async ({ page }) => {
    await page.goto('nature/');
    await expect(page.locator('#panel .things a')).toHaveCount(10);
  });
});
