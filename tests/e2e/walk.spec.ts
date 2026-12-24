import { expect, test } from '@playwright/test';
import { enterCity, playerPosition } from './city';
import { joystickMiddle, touchScreen } from './touch';

test.describe('walk through the city', () => {
  test('goes with the keyboard and stops at the town hall wall', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => {
      if (!response.ok()) problems.push(`${String(response.status())} ${response.url()}`);
    });
    await enterCity(page);

    await page.keyboard.down('ArrowLeft');
    await expect.poll(async () => (await playerPosition(page)).x).toBeLessThan(1);
    // Released early: a few tiles further a tree would stop the hero instead of the wall.
    await page.keyboard.up('ArrowLeft');

    await page.keyboard.down('KeyW');
    // The wall ends at y = 26, so the closest free tile is 27 or 28 and nothing goes further.
    await expect.poll(async () => (await playerPosition(page)).y).toBeLessThan(30);
    await page.waitForTimeout(1500);
    await page.keyboard.up('KeyW');
    expect((await playerPosition(page)).y).toBeGreaterThan(26);
    expect(problems).toEqual([]);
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

    test('steps aside for the menu', async ({ page }) => {
      await enterCity(page);
      await page.getByRole('button', { name: 'Menu' }).tap();
      await expect(page.locator('.joystick')).toBeHidden();
      await page.getByRole('button', { name: 'Wróć do gry' }).tap();
      await expect(page.locator('.joystick')).toBeVisible();
    });
  });

  test('keeps the map credit visible', async ({ page }) => {
    await enterCity(page);
    await expect(page.getByRole('link', { name: /OpenStreetMap/ })).toBeInViewport();
  });
});
