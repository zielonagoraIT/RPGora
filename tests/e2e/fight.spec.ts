import { expect, test, type Page } from '@playwright/test';
import { cityOpponents } from '../../src/content/combat';
import { enterCity, playerPosition } from './city';

/** Starts with a saved hero standing a few steps from the first opponent of this kind. */
async function meet(page: Page, kind: 'pigeon' | 'spam'): Promise<void> {
  const post = cityOpponents.find((opponent) => opponent.kind === kind);
  if (!post) throw new Error(`There is no ${kind} in the city`);
  await enterCity(page);
  await page.evaluate(
    (place) => {
      for (const [key, text] of Object.entries(localStorage)) {
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(String(text)), place }));
      }
    },
    { x: post.x + 4, y: post.y, facing: 'left' },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.getByRole('img', { name: /^Siły/ })).toBeVisible();
}

test.describe('make-believe combat', () => {
  test('is out of sight during a quiet walk', async ({ page }) => {
    await enterCity(page);
    await expect(page.getByRole('button', { name: 'Bańka!' })).toBeHidden();
  });

  test('ends with a pigeon flying away from bubbles', async ({ page }) => {
    await meet(page, 'pigeon');
    await page.keyboard.down('Space');
    await expect(page.getByRole('status')).toHaveText('Gołąb obraził się i odleciał.');
    await page.keyboard.up('Space');
    // Strength comes back in peace, and then the panel leaves the screen.
    await expect(page.getByRole('button', { name: 'Bańka!' })).toBeHidden({ timeout: 15_000 });
  });

  test('works with the button on the screen', async ({ page }) => {
    await meet(page, 'spam');
    const button = page.getByRole('button', { name: 'Bańka!' });
    const message = page.getByRole('status');
    await expect(async () => {
      if (await button.isVisible()) await button.dispatchEvent('pointerdown');
      await expect(message).toContainText('papierowy samolocik', { timeout: 100 });
    }).toPass({ timeout: 15_000 });
  });

  for (const [key, name, shout] of [
    ['2', 'Bumerang', 'Bumerang!'],
    ['3', 'Piankowiec', 'Pianka!'],
  ] as const) {
    test(`can be won with another toy: ${name}`, async ({ page }) => {
      await meet(page, 'spam');
      if (test.info().project.use.hasTouch) await page.getByRole('button', { name }).tap();
      else await page.keyboard.press(key);
      await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      await expect(page.getByRole('button', { name: shout })).toBeVisible();
      await page.keyboard.down('Space');
      await expect(page.getByRole('status')).toContainText('papierowy samolocik', {
        timeout: 15_000,
      });
      await page.keyboard.up('Space');

      // The choice is still there on the next visit.
      const saved = await page.evaluate(() => localStorage.getItem('rpgora.save'));
      expect(saved).toContain(key === '2' ? '"toy": "boomerang"' : '"toy": "darts"');
    });
  }

  test('sends a tired hero to rest by the town hall', async ({ page }) => {
    await meet(page, 'pigeon');
    await expect(page.getByRole('status')).toContainText('Brak sił!', { timeout: 20_000 });
    expect(await playerPosition(page)).toEqual({ x: 2, y: 33 });
  });

  test('waits while the menu is open', async ({ page }) => {
    await meet(page, 'pigeon');
    await page.getByRole('button', { name: 'Menu' }).click();
    const strength = page.getByRole('img', { name: /^Siły/ });
    const before = await strength.getAttribute('aria-label');
    await page.waitForTimeout(3000);
    expect(await strength.getAttribute('aria-label')).toBe(before);
    // Space presses the button on the panel instead of throwing.
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    await expect(strength).not.toHaveAttribute('aria-label', before ?? '');
  });
});

test('one finger leads the hero while another holds the bubble button', async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, 'Needs a touch screen');
  await meet(page, 'spam');
  const box = await page.getByRole('button', { name: 'Bańka!' }).boundingBox();
  const size = page.viewportSize();
  if (!box || !size) throw new Error('The button is not on the screen');
  const from = await playerPosition(page);
  const finger = await page.context().newCDPSession(page);
  const thumb = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  const leading = { x: size.width * 0.95, y: size.height / 2, id: 2 };
  await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb] });
  await finger.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [thumb, leading],
  });
  await expect.poll(async () => (await playerPosition(page)).x).toBeGreaterThan(from.x + 2);
  await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
});
