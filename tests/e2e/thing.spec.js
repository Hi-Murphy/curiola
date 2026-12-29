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
  await expect(page.locator('.sticker')).toContainText('Play with the Volcano to earn its sticker.');
});
