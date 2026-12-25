import { expect, test, type Locator, type Page } from '@playwright/test';
import { cityOpponents } from '../../src/content/combat';
import { cityFood } from '../../src/content/food';
import { enterCity, playerPosition } from './city';
import { joystickMiddle, touchScreen } from './touch';

/** Starts with a saved hero standing on this tile. */
async function begin(page: Page, x: number, y: number): Promise<void> {
  await enterCity(page);
  await page.evaluate(
    (place) => {
      for (const [key, text] of Object.entries(localStorage)) {
        localStorage.setItem(key, JSON.stringify({ ...JSON.parse(String(text)), place }));
      }
    },
    { x, y, facing: 'left' },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
}

/** Starts with a saved hero standing a few steps from the first opponent of this kind. */
async function meet(page: Page, kind: 'pigeon' | 'spam' | 'rat'): Promise<void> {
  const post = cityOpponents.find((opponent) => opponent.kind === kind);
  if (!post) throw new Error(`There is no ${kind} in the city`);
  await begin(page, post.x + 4, post.y);
  await expect(page.getByRole('progressbar', { name: /^Życie/ })).toBeVisible();
}

const valueOf = (bar: Locator): Promise<number> =>
  bar.evaluate((element) => (element as HTMLProgressElement).value);

test.describe('make-believe combat', () => {
  test('keeps the toys within reach during a quiet walk', async ({ page }) => {
    await enterCity(page);
    await expect(page.getByRole('button', { name: 'Bańka!' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Bumerang' })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('progressbar', { name: /^Życie/ })).toBeHidden();
  });

  test('ends with a pigeon flying away from bubbles', async ({ page }) => {
    await meet(page, 'pigeon');
    await page.keyboard.down('Space');
    await expect(page.getByRole('status')).toHaveText(
      'Gołąb obraził się i odleciał. Pierwsza taka wygrana: 5 punktów!',
    );
    await page.keyboard.up('Space');
    // Life comes back in peace, and then only the toys stay on the screen.
    await expect(page.getByRole('progressbar', { name: /^Życie/ })).toBeHidden({ timeout: 15_000 });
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
    await expect(page.getByRole('status')).toContainText('Pora na odpoczynek!', {
      timeout: 20_000,
    });
    expect(await playerPosition(page)).toEqual({ x: 2, y: 33 });
  });

  test('waits while the menu is open', async ({ page }) => {
    await meet(page, 'pigeon');
    await page.getByRole('button', { name: 'Menu' }).click();
    const life = page.getByRole('progressbar', { name: /^Życie/ });
    const before = await valueOf(life);
    await page.waitForTimeout(3000);
    expect(await valueOf(life)).toBe(before);
    // Space presses the button on the panel instead of throwing.
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
    await expect(life).not.toHaveJSProperty('value', before);
  });
});

test('one thumb leads the hero while the other holds the bubble button', async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, 'Needs a touch screen');
  await meet(page, 'spam');
  const box = await page.getByRole('button', { name: 'Bańka!' }).boundingBox();
  if (!box) throw new Error('The button is not on the screen');
  const from = await playerPosition(page);
  const fingers = await touchScreen(page);
  const stick = await joystickMiddle(page);
  const thumb = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await fingers.touch(thumb);
  await fingers.touch(thumb, stick);
  await fingers.touch(thumb, { x: stick.x + 35, y: stick.y });
  await expect.poll(async () => (await playerPosition(page)).x).toBeGreaterThan(from.x + 2);
  await fingers.touch();
});

const foodPlace = (kind: 'candy' | 'grapes') => {
  const post = cityFood.find((food) => food.kind === kind);
  if (!post) throw new Error(`There is no ${kind} in the city`);
  return post;
};

test('sweets give energy for a moment and cost life', async ({ page }) => {
  const { x, y } = foodPlace('candy');
  await begin(page, x, y);
  await expect(page.getByRole('status')).toContainText('Cukierek daje przypływ energii');
  const life = page.getByRole('progressbar', { name: /^Życie/ });
  await expect(life).toBeVisible();
  expect(await valueOf(life)).toBeLessThan(100);
  await expect(page.getByRole('progressbar', { name: 'Przypływ energii' })).toBeVisible();
  // Both pass: the energy is used up, and life comes back in peace.
  await expect(page.getByRole('progressbar', { name: 'Przypływ energii' })).toBeHidden({
    timeout: 20_000,
  });
  await expect(life).toBeHidden({ timeout: 20_000 });
});

test('grapes from the ground keep a pack of rats busy', async ({ page }) => {
  const { x, y } = foodPlace('grapes');
  await begin(page, x, y);
  const message = page.getByRole('status');
  await expect(message).toContainText('Winogrona schowane');
  const lure = page.getByRole('button', { name: /^Połóż winogrona/ });
  await page.keyboard.down('ArrowLeft');
  await expect(lure).toBeVisible({ timeout: 15_000 });
  await page.keyboard.up('ArrowLeft');
  if (test.info().project.use.hasTouch) await lure.tap();
  else await page.keyboard.press('g');
  await expect(message).toContainText('Szczury mają teraz co innego na głowie');
  await page.keyboard.down('Space');
  await expect(message).toContainText('Szczur uciekł', { timeout: 15_000 });
  await page.keyboard.up('Space');
});
