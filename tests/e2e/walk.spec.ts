import { expect, test, type Page } from '@playwright/test';

async function enterCity(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Wyjdź na deptak' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');
}

async function playerPosition(page: Page): Promise<{ x: number; y: number }> {
  const [x, y] = ((await page.locator('#game').getAttribute('data-player')) ?? '').split(',');
  return { x: Number(x), y: Number(y) };
}

test.describe('walk through the city', () => {
  test('goes with the keyboard and stops at the town hall wall', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => {
      if (!response.ok()) problems.push(`${String(response.status())} ${response.url()}`);
    });
    await enterCity(page);

    await page.keyboard.down('ArrowLeft');
    await expect.poll(async () => (await playerPosition(page)).x).toBeLessThan(-1);
    await page.keyboard.up('ArrowLeft');

    await page.keyboard.down('KeyW');
    // The wall ends at y = 26, so the closest free tile is 27 or 28 and nothing goes further.
    await expect.poll(async () => (await playerPosition(page)).y).toBeLessThan(30);
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyW');
    expect((await playerPosition(page)).y).toBeGreaterThan(26);
    expect(problems).toEqual([]);
  });

  test('goes towards a held finger or mouse button', async ({ page }) => {
    await enterCity(page);
    const size = page.viewportSize();
    if (!size) throw new Error('The test needs a screen size');
    await page.mouse.move(size.width / 2, size.height * 0.9);
    await page.mouse.down();
    await expect.poll(async () => (await playerPosition(page)).y).toBeGreaterThan(36);
    await page.mouse.up();
  });

  test('keeps the map credit visible', async ({ page }) => {
    await enterCity(page);
    await expect(page.getByRole('link', { name: /OpenStreetMap/ })).toBeInViewport();
  });
});
