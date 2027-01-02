import { expect, test } from '@playwright/test';
import { PNG } from 'pngjs';
import { enterCity, playerPosition } from './city';
import { walkTo } from './route';
import { joystickMiddle, touchScreen } from './touch';

/** Tells whether the picture consists of pairs of equal columns, as it does at zoom 2. */
function hasDoubledColumns({ width, height, data }: PNG): boolean {
  const pixels = Array.from({ length: width * height }, (_, index) => data.readUInt32BE(4 * index));
  return [0, 1].some((first) =>
    pixels.every((pixel, index) => {
      const column = index % width;
      const startsPair = column % 2 === first && column + 1 < width;
      return !startsPair || pixel === pixels[index + 1];
    }),
  );
}

test.describe('walk through the city', () => {
  test('goes with the keyboard and stops at the town hall wall', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => {
      if (!response.ok()) problems.push(`${String(response.status())} ${response.url()}`);
    });
    await enterCity(page);

    await page.keyboard.down('KeyW');
    // The wall ends at y = 26, so the closest free tile is 27 or 28 and nothing goes further.
    await expect.poll(async () => (await playerPosition(page)).y).toBeLessThan(30);
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyW');
    expect((await playerPosition(page)).y).toBeGreaterThan(26);

    // Along the wall the way is free, so it does not matter how late a slow computer lets go.
    await page.keyboard.down('ArrowLeft');
    await expect.poll(async () => (await playerPosition(page)).x).toBeLessThan(1);
    await page.keyboard.up('ArrowLeft');
    expect(problems).toEqual([]);
  });

  test('passes a resident and a figure without stopping or talking', async ({ page }) => {
    await enterCity(page);
    // Pani Halina stands at 3, 29 and a figure of Bacchus at 5, 28.
    for (const row of [28, 29]) {
      await walkTo(page, 1, row);
      await page.keyboard.down('ArrowRight');
      await expect.poll(async () => (await playerPosition(page)).x).toBeGreaterThan(8);
      await page.keyboard.up('ArrowRight');
      await expect(page.locator('dialog')).toHaveCount(0);
    }
  });

  test('takes one step for a key let go at once', async ({ page }) => {
    await enterCity(page);
    await page.evaluate(() => {
      // Both in the same moment, as when a slow computer draws no frame in between.
      for (const type of ['keydown', 'keyup']) {
        document.body.dispatchEvent(new KeyboardEvent(type, { code: 'ArrowLeft', bubbles: true }));
      }
    });
    await expect.poll(() => playerPosition(page)).toEqual({ x: 1, y: 33 });
    await page.waitForTimeout(500);
    expect(await playerPosition(page)).toEqual({ x: 1, y: 33 });
  });

  test('keeps its pace on a computer that draws ten frames a second', async ({ page }) => {
    await page.addInitScript(() => {
      window.requestAnimationFrame = (draw) =>
        window.setTimeout(() => {
          draw(performance.now());
        }, 100);
    });
    await enterCity(page);
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(2000);
    await page.keyboard.up('ArrowDown');
    // Six tiles a second at first and then ten would give 18; slow motion gave two.
    expect((await playerPosition(page)).y).toBeGreaterThan(33 + 8);
  });

  test('goes towards a held mouse button', async ({ page }) => {
    await enterCity(page);
    const size = page.viewportSize();
    if (!size) throw new Error('The test needs a screen size');
    await page.mouse.move(size.width / 2, size.height * 0.9);
    await page.mouse.down();
    await expect.poll(async () => (await playerPosition(page)).y).toBeGreaterThan(36);
    await page.mouse.up();
  });

  test('shows no joystick to a mouse', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'Needs a screen without touch');
    await enterCity(page);
    await expect(page.locator('.joystick')).toBeHidden();
  });

  test.describe('with the joystick', () => {
    test.skip(({ hasTouch }) => !hasTouch, 'Needs a touch screen');

    test('goes where the knob is pushed and stops when it is let go', async ({ page }) => {
      await enterCity(page);
      const { x, y } = await joystickMiddle(page);
      const fingers = await touchScreen(page);
      await fingers.touch({ x, y });
      await page.waitForTimeout(400);
      expect(await playerPosition(page)).toEqual({ x: 2, y: 33 });

      await fingers.touch({ x, y: y + 35 });
      await expect.poll(async () => (await playerPosition(page)).y).toBeGreaterThan(36);
      await fingers.touch({ x: x + 35, y });
      await expect.poll(async () => (await playerPosition(page)).x).toBeGreaterThan(4);

      await fingers.touch();
      // The step that has begun still ends.
      await page.waitForTimeout(400);
      const stopped = await playerPosition(page);
      await page.waitForTimeout(400);
      expect(await playerPosition(page)).toEqual(stopped);
    });

    test('passes a resident without stopping', async ({ page }) => {
      await enterCity(page);
      await walkTo(page, 1, 29);
      const { x, y } = await joystickMiddle(page);
      const fingers = await touchScreen(page);
      await fingers.touch({ x, y });
      await fingers.touch({ x: x + 35, y });
      await expect.poll(async () => (await playerPosition(page)).x).toBeGreaterThan(8);
      await fingers.touch();
      await expect(page.locator('dialog')).toHaveCount(0);
    });

    test('works under a finger put down anywhere on the map', async ({ page }) => {
      await enterCity(page);
      const resting = await joystickMiddle(page);
      const fingers = await touchScreen(page);
      // Above the hero: only the way the finger moves counts, not the place it points at.
      await fingers.touch({ x: 300, y: 300 });
      expect(await joystickMiddle(page)).toEqual({ x: 300, y: 300 });
      await fingers.touch({ x: 300, y: 335 });
      await expect.poll(async () => (await playerPosition(page)).y).toBeGreaterThan(36);
      await fingers.touch();
      expect(await joystickMiddle(page)).toEqual(resting);
    });

    test('does not steer behind the backpack', async ({ page }) => {
      await enterCity(page);
      const { x, y } = await joystickMiddle(page);
      await page.getByRole('button', { name: /^Plecak/ }).tap();
      const before = await playerPosition(page);
      const fingers = await touchScreen(page);
      await fingers.touch({ x, y });
      await fingers.touch({ x: x + 35, y });
      await page.waitForTimeout(600);
      await fingers.touch();
      expect(await playerPosition(page)).toEqual(before);
      await expect(page.getByRole('button', { name: 'Wróć do gry' })).toBeVisible();
    });
  });

  test('keeps the map credit visible', async ({ page }) => {
    await enterCity(page);
    await expect(page.getByRole('link', { name: /OpenStreetMap/ })).toBeInViewport();
  });
});

test.describe('the city on a phone', () => {
  // The size left by the address bar, at a density that keeps every pixel of the canvas countable.
  test.use({ viewport: { width: 412, height: 800 }, deviceScaleFactor: 1 });

  test('is drawn twice as large as its pictures', async ({ page }) => {
    await enterCity(page);
    // Ground below the hero without panels or people, who have twice as many pixels.
    const clip = { x: 0, y: 440, width: 270, height: 120 };
    await expect
      .poll(async () => hasDoubledColumns(PNG.sync.read(await page.screenshot({ clip }))))
      .toBe(true);
  });
});
