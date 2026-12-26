import { expect, test, type Locator, type Page } from '@playwright/test';

/** Counts colours in what is really on screen, so a blank canvas cannot pass. */
async function countColours(page: Page, target: Locator): Promise<number> {
  const png = (await target.screenshot()).toString('base64');
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    // The top strip shows only the game; the title panel is centred below it.
    canvas.height = 60;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D canvas is unavailable');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    return new Set(new Uint32Array(pixels.buffer)).size;
  }, png);
}

test.describe('title screen', () => {
  test('opens without errors and draws the game', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });
    page.on('response', (response) => {
      if (!response.ok()) problems.push(`${String(response.status())} ${response.url()}`);
    });

    await page.goto('/graj.html');

    await expect(page.getByRole('heading', { name: 'RPGóra' })).toBeVisible();
    const canvas = page.locator('#game canvas');
    await expect(canvas).toHaveCount(1);
    await expect.poll(() => countColours(page, canvas)).toBeGreaterThanOrEqual(3);
    expect(problems).toEqual([]);
  });

  test('fits the screen and follows a change of its size', async ({ page }) => {
    await page.goto('/graj.html');
    const canvas = page.locator('#game canvas');
    const panel = page.locator('.panel');

    for (const size of [
      { width: 360, height: 640 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(size);
      await expect
        .poll(() => canvas.boundingBox())
        .toEqual({ x: 0, y: 0, width: size.width, height: size.height });
      await expect(panel).toBeInViewport({ ratio: 1 });
    }
  });
});
