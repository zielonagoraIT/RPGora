import { expect, test, type Page } from '@playwright/test';
import { streetScenes, type StreetSceneId } from '../../src/content/street';
import { enterCity, playerPosition } from './city';
import { answer, readToEnd } from './quest';

/** On the promenade, 20 steps north of the spot where the next scene comes. */
const NORTH_OF_SPOT = { x: 16, y: -90, facing: 'down' };

/** So many tiles from the dog the hero begins to go step by step. */
const NEAR = 10;

/** Continues a game in which only this scene has not happened yet. */
async function meet(page: Page, id: StreetSceneId): Promise<void> {
  await enterCity(page);
  await page.evaluate(
    (changes) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, ...changes }));
    },
    {
      place: NORTH_OF_SPOT,
      helped: streetScenes.map((scene) => scene.id).filter((other) => other !== id),
    },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', '16,-90');
}

test('a busker calls the hero, asks a riddle and is thankful once', async ({ page }) => {
  // On a slow machine the hero walks slowly too.
  test.slow();
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await meet(page, 'busker-riddle');
  const listen = page.getByRole('button', { name: 'Posłuchaj grajka' });
  await expect(listen).toHaveCount(0);
  const message = page.locator('.fight-message');
  let heard = '';
  // Step by step, because a running hero would pass the busker by.
  await expect(async () => {
    await page.keyboard.press('ArrowDown', { delay: 100 });
    // The call is gone after a few seconds, so it is noted on the way.
    heard += (await message.textContent()) ?? '';
    expect(await listen.isVisible()).toBe(true);
  }).toPass({ intervals: [50] });
  expect(heard).toContain('Ignacy śpiewa');

  // Leaving early costs nothing.
  await listen.click();
  await page.keyboard.press('Escape');
  await listen.click();
  await readToEnd(page);
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await answer(page, ['Echo']);
  await expect(page.getByRole('dialog')).toContainText('Jeszcze nie.');
  await answer(page, ['Cień']);
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByRole('status')).toContainText('5 punktów za pomoc!');
  await expect(page.getByRole('status')).toContainText('14 z 14');
  await expect(listen).toHaveCount(0);

  const helped = await page.evaluate(
    () => (JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as { helped: string[] }).helped,
  );
  expect(helped).toContain('busker-riddle');
  expect(problems).toEqual([]);
});

test('a runaway dog is caught after three escapes', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The rules are the same, and the keyboard steers the hero more exactly.');
  test.slow();
  await meet(page, 'dog');
  // An empty message is hidden, and reading it by its role would wait for the next one.
  const status = page.locator('.fight-message');
  let held: string | undefined;
  let stuck = 0;
  let last = { x: 0, y: 0 };
  const hold = async (key: string | undefined): Promise<void> => {
    if (key === held) return;
    if (held) await page.keyboard.up(held);
    if (key) await page.keyboard.down(key);
    held = key;
  };
  await expect(async () => {
    const [x = 0, y = 0] = (
      (await page.locator('canvas').first().getAttribute('data-runaway')) ?? ''
    )
      .split(',')
      .map(Number);
    const hero = await playerPosition(page);
    const [dx, dy] = [x - hero.x, y - hero.y];
    stuck = hero.x === last.x && hero.y === last.y ? stuck + 1 : 0;
    last = hero;
    // Something stands in the straight way, such as a flower box, so the other one gets a try.
    const goesAround = stuck % 20 > 10;
    const isSideways = Math.abs(dx) > Math.abs(dy) !== goesAround;
    const key = isSideways
      ? dx > 0
        ? 'ArrowRight'
        : 'ArrowLeft'
      : dy > 0
        ? 'ArrowDown'
        : 'ArrowUp';
    if (Math.abs(isSideways ? dx : dy) > NEAR) {
      await hold(key);
    } else {
      // On a slow machine a running hero would pass a waiting dog by, again and again.
      await hold(undefined);
      await page.keyboard.press(key, { delay: 100 });
    }
    expect(await status.textContent()).toContain('Kluska złapana!');
  }).toPass({ intervals: [30], timeout: 75_000 });
  await hold(undefined);
  await expect(page.getByRole('button', { name: 'Porozmawiaj z panią Basią' })).toHaveCount(0);
});
