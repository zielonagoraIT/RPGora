import { expect, test, type Page } from '@playwright/test';
import { enterCity } from './city';

/** From now on the server answers the game's own question with the page of another release. */
async function release(page: Page): Promise<void> {
  await page.route('**/graj.html', async (route) => {
    if (route.request().resourceType() !== 'fetch') {
      await route.continue();
      return;
    }
    const response = await route.fetch();
    const body = (await response.text()).replace(/assets\/graj-[\w-]+\.js/, 'assets/graj-new.js');
    await route.fulfill({ response, body });
  });
}

const comeBack = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('a tab left open moves to the new release and goes on with the game', async ({ page }) => {
  await enterCity(page);
  let loads = 0;
  page.on('load', () => (loads += 1));
  await comeBack(page);
  await page.waitForTimeout(500);
  expect(loads).toBe(0);

  await release(page);
  await comeBack(page);
  await expect.poll(() => loads).toBe(1);
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');

  // The server keeps sending another page here, and still the game never reloads in circles.
  await comeBack(page);
  await page.waitForTimeout(500);
  expect(loads).toBe(1);
});

test('an old page from the cache is replaced at the start', async ({ page }) => {
  await release(page);
  let loads = 0;
  page.on('load', () => (loads += 1));
  await page.goto('/graj.html');
  await expect.poll(() => loads).toBe(2);
  await expect(page.getByRole('button', { name: 'Nowa gra' })).toBeVisible();
});
