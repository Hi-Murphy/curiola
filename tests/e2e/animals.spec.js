import { test, expect } from '@playwright/test';

const html = (page) => page.locator('html');
const pin = (page, name) => page.locator('.tags a.tag.pin', { has: page.locator('.pin-name', { hasText: name }) });
// Skip the greetings so the bubble is predictable.
const returning = () => localStorage.setItem('curiola:progress', JSON.stringify({
  v: 1, stamps: ['nature'], seen: ['greet:earth', 'greet:nature', 'greet:animals'], things: [], lastThing: {}, last: 'nature',
}));

test('the Animals island shows a pin for every habitat and the Field guide', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/');
  await expect(html(page)).toHaveAttribute('data-scene', 'section');
  await expect(page.locator('.tags a.tag.pin')).toHaveCount(14);
  await expect(page.locator('.guide-btn')).toHaveText(/Field guide 0\/47/);
  await expect(page.locator('.bubble')).toHaveText('Welcome back! Who will you meet today?');
});

test('tapping a pin glides into the habitat; Whole island glides back out', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/');
  await pin(page, 'Savanna').click();
  await expect(page).toHaveURL(/\/curiola\/animals\/savanna\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'glide');
  await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('🌾 Savanna');
  await expect(page.locator('.bubble')).toContainText('Welcome to the Savanna!');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Lion' })).toBeVisible();
  await page.getByRole('link', { name: '↩ Whole island' }).click();
  await expect(page).toHaveURL(/\/curiola\/animals\/$/);
  await expect(page.locator('.tags a.tag.pin')).toHaveCount(14);
});

test('finding a hidden animal: Ola says how it hides, and the Field guide counts it', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/savanna/');
  await expect(html(page)).toHaveAttribute('data-scene', 'habitat');
  await page.locator('.tags button.tag.peek').click({ force: true });   // it bobs
  await expect(page.locator('.bubble')).toHaveText('You found the Meerkat! It pops out of its burrow to look around.');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Meerkat' })).toBeVisible();
  await expect(page.locator('.guide-btn')).toHaveText(/Field guide 1\/47/);
  await expect(page.locator('.quest-count')).toHaveText('1 of 3');
});

test('tapping an animal tells its fact', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/savanna/');
  await page.locator('.tags button.tag.animal', { hasText: 'Lion' }).click();
  await expect(page.locator('.bubble')).toHaveText('🦁 Lions live in family groups called prides.');
  await expect(page.locator('.tags button.tag.animal', { hasText: '★ Lion' })).toBeVisible();
});

test('night brings the Owl out in the Woodland', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('animals/woodland/');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Owl' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Night' }).click();
  await expect(page.locator('.bubble')).toHaveText('🌙 Look who came out: the Owl!');
  await expect(page.locator('.tags button.tag.animal', { hasText: 'Owl' })).toBeVisible();
});

test('Earth dives into the Animals island', async ({ page }) => {
  await page.addInitScript(returning);
  await page.goto('');
  await page.locator('.tags a.tag', { hasText: 'Animals' }).click();
  await expect(page).toHaveURL(/\/curiola\/animals\/$/);
  await expect(html(page)).toHaveAttribute('data-last-trip', 'dive');
  await expect(page.locator('.tags a.tag.pin')).toHaveCount(14);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('every habitat pin is in view', async ({ page }) => {
    await page.addInitScript(returning);
    await page.goto('animals/');
    await expect(html(page)).toHaveAttribute('data-scene', 'section');
    await expect(page.locator('.tags a.tag.pin:not(.away)')).toHaveCount(14);
  });
});

test.describe('without a 3D world', () => {
  test('habitat pages list who lives there', async ({ page }) => {
    await page.goto('animals/reef/?nowebgl');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('🐠 Coral reef');
    await expect(page.locator('.things li')).toHaveText(['🐠 Clownfish', '🐢 Sea turtle', '🐴 Seahorse', '🦈 Shark']);
  });
});
