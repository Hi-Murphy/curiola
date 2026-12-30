import { test, expect } from '@playwright/test';

// A returning visitor, so no greeting covers anything.
const returning = () => {
  if (localStorage.getItem('curiola:progress')) return;
  localStorage.setItem('curiola:progress', JSON.stringify({
    v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature'], things: [], lastThing: {}, last: 'nature',
  }));
};
const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem('curiola:progress') ?? '{}')[k] ?? [], key);

test('without WebGL the quiz still works and earns a feather', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/volcano/?nowebgl');
  await page.locator('#panel').getByText('🔍 Look inside').click();
  await page.getByRole('button', { name: 'Lava' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Not quite, Lava isn’t it. It starts with the letter M.');
  await page.getByRole('button', { name: 'Magma' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  await expect.poll(() => saved(page, 'feathers')).toContain('quiz:volcano');
  await expect(page.locator('.sticker')).toBeHidden();
});

test('tapping a thing zooms in and opens its page with the toy', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.locator('.tags a.tag', { hasText: 'Volcano' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-arrive', 'travel');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'thing');
  await expect(page.getByRole('button', { name: 'Erupt!' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Spin' })).toBeVisible();
});

test('erupting the Volcano earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/volcano/');
  const erupt = page.getByRole('button', { name: 'Erupt!' });
  await expect(erupt).toBeVisible();
  await erupt.click({ clickCount: 6 });   // one quick burst: slow frames on a busy machine must not drain the pressure
  await expect(page.locator('.sticker')).toContainText('New sticker! You made it erupt.');
  await expect(page.locator('.bubble')).toHaveText('Whoa! Hot lava! 🔥');
  await expect.poll(() => saved(page, 'stickers')).toContain('volcano');
});

test('Look inside shows the steps and the quiz, and a right answer earns a feather', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/volcano/');
  const inside = page.getByRole('button', { name: 'Look inside' });
  await inside.click();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'inside');
  await expect(page.locator('.steps')).toBeVisible();
  await expect(page.locator('#panel .lead')).toBeHidden();
  await expect(page.locator('.tag.step')).toHaveCount(3);
  await page.getByRole('button', { name: 'Lava' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Not quite, Lava isn’t it. It starts with the letter M.');
  await page.getByRole('button', { name: 'Magma' }).click();
  await expect(page.locator('.quiz-note')).toHaveText('Yes! You earned a golden feather 🪶');
  await expect.poll(() => saved(page, 'feathers')).toContain('quiz:volcano');
  await inside.click();
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'play');
  await expect(page.locator('#panel .lead')).toBeVisible();
});

test('Back to Nature zooms out to the island', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('nature/');
  await page.locator('.tags a.tag', { hasText: 'Volcano' }).click();
  await expect(page).toHaveURL(/\/curiola\/things\/volcano\/$/);
  await page.getByRole('link', { name: '↩ Back to Nature' }).click();
  await expect(page).toHaveURL(/\/curiola\/nature\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-last-trip', 'back');
  await expect(page.locator('html')).toHaveAttribute('data-scene', 'section');
});

test('holding Push! raises the Mountain and earns its sticker', async ({ page }) => {
  test.setTimeout(150_000);                      // the hold runs on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/mountain/');
  const push = page.getByRole('button', { name: 'Push!' });
  await expect(push).toBeVisible();
  await push.hover();
  await page.mouse.down();
  await expect(page.locator('.sticker')).toContainText('New sticker! You pushed up a mountain.', { timeout: 120_000 });
  await page.mouse.up();
  await expect.poll(() => saved(page, 'stickers')).toContain('mountain');
});

test('puffing the Mushroom pops up babies and earns its sticker', async ({ page }) => {
  test.setTimeout(90_000);                       // its 45 s wait for the sticker needs room in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/mushroom/');
  const puff = page.getByRole('button', { name: 'Puff!' });
  await expect(puff).toBeVisible();
  for (let i = 0; i < 5; i++) await puff.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You spread the spores.', { timeout: 45_000 });
});

test('adding water grows the Crystal and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/crystal/');
  const add = page.getByRole('button', { name: 'Add water' });
  await expect(add).toBeVisible();
  for (let i = 0; i < 6; i++) await add.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You grew a crystal.', { timeout: 45_000 });
});

test('rain with the sun behind you makes the Rainbow and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/rainbow/');
  const rain = page.getByRole('button', { name: 'Make rain' });
  await expect(rain).toBeVisible();
  await rain.click();
  await page.getByRole('slider', { name: 'Sun' }).fill('100');
  await expect(page.locator('.sticker')).toContainText('New sticker! You made a rainbow.', { timeout: 45_000 });
  await expect(page.locator('.bubble')).toHaveText('Look! A rainbow! 🌈');
});

test('taking the Rock round the cycle earns its sticker', async ({ page }) => {
  test.setTimeout(150_000);                      // each step plays on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/rock/');
  for (const name of ['Break', 'Press', 'Heat']) {
    // the button takes the next step's name once the step before has finished
    await page.getByRole('button', { name, exact: true }).click({ timeout: 60_000 });
  }
  await expect(page.locator('.sticker')).toContainText('New sticker! You went round the rock cycle.', { timeout: 60_000 });
  await expect(page.getByRole('button', { name: 'Break', exact: true })).toBeVisible({ timeout: 60_000 });
});

test('tilting the River carves a valley and earns its sticker', async ({ page }) => {
  test.setTimeout(150_000);                      // the water runs on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/river/');
  const tilt = page.getByRole('button', { name: 'Tilt!' });
  await expect(tilt).toBeVisible();
  for (let i = 0; i < 3; i++) await tilt.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You carved a valley.', { timeout: 120_000 });
});

test('puffing the Cloud makes it rain and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/cloud/');
  const puff = page.getByRole('button', { name: 'Puff!' });
  await expect(puff).toBeVisible();
  for (let i = 0; i < 6; i++) await puff.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You made it rain.', { timeout: 45_000 });
  await expect(page.locator('.bubble')).toHaveText('Plip, plop! Rain! 🌧️');
});

test('holding Make waves makes the whale leap and earns the Ocean’s sticker', async ({ page }) => {
  test.setTimeout(150_000);                      // the wind blows on frame time, slow in CI's software WebGL
  await page.addInitScript(returning);
  await page.goto('things/ocean/');
  const blow = page.getByRole('button', { name: 'Make waves' });
  await expect(blow).toBeVisible();
  await blow.hover();
  await page.mouse.down();
  await expect(page.locator('.sticker')).toContainText('New sticker! You made waves.', { timeout: 120_000 });
  await page.mouse.up();
  await expect.poll(() => saved(page, 'stickers')).toContain('ocean');
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('the toy still works', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('things/volcano/');
    const erupt = page.getByRole('button', { name: 'Erupt!' });
    await erupt.click({ clickCount: 6 });
    await expect(page.locator('.sticker')).toContainText('New sticker!');
  });
  test('Push! can be held with the keyboard', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('things/mountain/');
    const push = page.getByRole('button', { name: 'Push!' });
    await expect(push).toBeVisible();
    await push.focus();
    await page.keyboard.down('Space');
    await expect.poll(async () => Number(await page.locator('.meter').getAttribute('aria-valuenow'))).toBeGreaterThan(10);
    await page.keyboard.up('Space');
  });
});

test('giving the Tree sun and water grows it and earns its sticker', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('things/tree/');
  const sun = page.getByRole('button', { name: 'Sun', exact: true });
  const water = page.getByRole('button', { name: 'Water', exact: true });
  await expect(sun).toBeVisible();
  await sun.click();
  await sun.click();
  await expect(page.locator('.bubble')).toHaveText('Trees need sun and water! ☀️💧');
  for (let i = 0; i < 4; i++) await water.click();
  await sun.click();
  await sun.click();
  await expect(page.locator('.sticker')).toContainText('New sticker! You grew a tree.');
  await expect(page.locator('.bubble')).toHaveText('Look how tall it grew! 🌳');
});
