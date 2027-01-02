import { test, expect } from '@playwright/test';

// A returning visitor who has been to the Animals island, so no greeting covers anything.
const returning = () => {
  if (localStorage.getItem('curiola:progress')) return;
  localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature', 'animals'], seen: ['greet:earth', 'greet:nature', 'greet:animals'], things: [], lastThing: {}, last: 'animals',
  }));
};
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem('curiola:progress') ?? '{}')[k] ?? [], key);
const html = (page) => page.locator('html');

test('tapping an animal zooms in to its page, meets it, and Back returns to its habitat', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/savanna/');
  await page.locator('.tags a.tag.animal', { hasText: 'Lion' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/lion\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'travel');
  await expect(html(page)).toHaveAttribute('data-scene', 'thing');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lion');
  await expect(page.locator('.animal-facts')).toHaveText('🏠 Lives in: Savanna · 🍽️ Eats: meat · 🐾 Group: mammal');
  await expect.poll(() => saved(page, 'met')).toContain('lion');
  await page.getByRole('link', { name: '↩ Back to Savanna' }).click();
  await expect(page).toHaveURL(/\/curiola\/animals\/savanna\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'back');
  await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
  await expect(page.locator('.tags a.tag.animal', { hasText: '★ Lion' })).toBeVisible();
  await expect(page.locator('.guide-btn')).toHaveText(/Field guide 1\/47/);
});

test('Feed it: three right foods fill the tummy and earn the sticker; a wrong one gets a hint', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/lion/');
  const meat = page.locator('.toy-choices button', { hasText: 'Meat' });
  await expect(meat).toBeVisible();
  await page.locator('.toy-choices button', { hasText: 'Grass' }).click();
  await expect(page.locator('.bubble')).toHaveText('Lions hunt other animals.');
  const meter = page.locator('.meter');
  for (const full of ['33', '67', '100']) {
    await meat.click();
    await expect(meter).toHaveAttribute('aria-valuenow', full);   // eaten: the tummy fills a third (and the buttons shuffle)
  }
  await expect(page.locator('.sticker')).toContainText('New sticker! You fed the lion!');
  await expect(page.locator('.bubble')).toHaveText('Yum! 🦁');
  await expect.poll(() => saved(page, 'stickers')).toContain('lion');
});

test('Hide it: the right ground hides the animal and earns the sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/arctic-fox/');
  await page.locator('.toy-choices button', { hasText: 'Sand' }).click();
  await expect(page.locator('.bubble')).toHaveText('Look at its white coat. Where would white be hard to see?');
  await page.locator('.toy-choices button', { hasText: 'Snow' }).click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You hid the arctic fox!');
  await expect.poll(() => saved(page, 'stickers')).toContain('arctic-fox');
});

test('Look inside an animal: three numbered steps on it, and the quiz earns a feather', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/giraffe/');
  await page.getByRole('button', { name: 'Look inside' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'inside');
  await expect(page.locator('.steps li b')).toHaveText(['Backbone', 'Lungs and milk', 'Neck bones']);
  await expect(page.locator('.tag.step.number')).toHaveText(['1', '2', '3']);
  await page.getByRole('button', { name: '7', exact: true }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  await expect.poll(() => saved(page, 'feathers')).toContain('quiz:giraffe');
});

test('an animal whose toy comes later has no toy button yet, and no sticker line', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/kangaroo/');
  await expect(page.getByRole('button', { name: 'Look inside' })).toBeVisible();
  await expect(page.locator('.toy-choices')).toBeHidden();
  await expect(page.locator('.thing-controls [data-act="toy"]')).toBeHidden();
  await expect(page.locator('.sticker')).toBeHidden();
});

test('an animal from the Field guide: a met animal links to its page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature', 'animals'], seen: ['greet:earth', 'greet:nature', 'greet:animals'], things: [], lastThing: {}, last: 'animals', met: ['walrus'],
  })));
  await page.goto('animals/');
  await page.locator('.guide-btn').click();
  await page.locator('.guide-panel a', { hasText: 'Walrus' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/walrus\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Walrus');
});

test.describe('without a 3D world', () => {
  test('an animal page shows its emoji, its facts and a working quiz', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('things/camel/?nowebgl');
    await expect(page.locator('.fallback-art')).toHaveAttribute('aria-label', 'Camel');
    await page.locator('#panel').getByText('🔍 Look inside').click();
    await expect(page.locator('.steps li b')).toHaveText(['Backbone', 'Lungs and milk', 'Fat hump']);
    await page.getByRole('button', { name: 'Fat' }).click();
    await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  });

  test('habitat pages link to their animals', async ({ page }) => {
    await page.goto('animals/reef/?nowebgl');
    await page.locator('.things').getByRole('link', { name: 'Shark' }).click();
    await expect(page).toHaveURL(/\/curiola\/things\/shark\/$/);
  });
});
