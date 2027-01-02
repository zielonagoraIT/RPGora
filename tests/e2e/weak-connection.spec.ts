import { expect, test } from '@playwright/test';
import { questTexts } from '../../src/content/pl';
import { createHero } from './city';

test('houses that could not be loaded during a walk are asked for again', async ({ page }) => {
  let requests = 0;
  // West of the start, so the hero comes closer to it.
  await page.route('**/city/houses/old-town/2-12.png?*', async (route) => {
    requests += 1;
    if (requests === 1) await route.fulfill({ status: 503, body: '' });
    else await route.continue();
  });
  await page.goto('/graj.html');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await createHero(page, 'Łucja');
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');
  await page.keyboard.down('ArrowLeft');
  await expect.poll(() => requests, { timeout: 20_000 }).toBe(2);
  await page.keyboard.up('ArrowLeft');
  await expect(page.getByText(questTexts.weakConnection)).toBeHidden();
});

test('the city opens after a lost connection and a busy server', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  let mapRequests = 0;
  await page.route('**/city/old-town.json?*', async (route) => {
    mapRequests += 1;
    // More than Phaser itself retries.
    if (mapRequests <= 7) await route.abort('connectionreset');
    else await route.continue();
  });
  let spriteRequests = 0;
  await page.route('**/city/sprites.json?*', async (route) => {
    spriteRequests += 1;
    if (spriteRequests <= 2) await route.fulfill({ status: 503, body: '' });
    else await route.continue();
  });

  await page.goto('/graj.html');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await createHero(page, 'Łucja');
  await expect(page.getByText(questTexts.weakConnection)).toBeVisible();
  // Seven lost requests and the pauses between them take over five seconds.
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33', { timeout: 15_000 });
  expect(problems).toEqual([]);
});
