import { expect, test, type Page } from '@playwright/test';
import { ratKingPuzzles } from '../../src/content/cellar';
import { cellarDoor, cellarQuest, winemaker } from '../../src/content/cellar-quest';
import { clockQuest } from '../../src/content/clock-quest';
import { enterCity } from './city';
import { answer, readToEnd, talk } from './quest';
import { walkTo } from './route';

test.use({ trace: { mode: 'retain-on-failure', screenshots: false } });

const besideWit = { x: winemaker.x, y: winemaker.y + 1, facing: 'up' };
const besideHatch = { x: cellarDoor.x, y: cellarDoor.y + 1, facing: 'up' };

/** Continues a game after the first quest and this many steps of the second one. */
async function continueAfter(
  page: Page,
  steps: number,
  rest: Record<string, unknown> = {},
  progress = 0,
): Promise<void> {
  await enterCity(page);
  const done = [...clockQuest, ...cellarQuest.slice(0, steps)].map(({ id }) => id);
  const quest = { level: 'easy', done, visited: [], progress };
  await page.evaluate(
    (changes) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, ...changes }));
    },
    { quest, ...rest },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
}

const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });

/** Runs around throwing toys and answers the puzzles until the goal changes to this one. */
async function fightUntil(page: Page, goal: string): Promise<void> {
  const deadline = Date.now() + 100_000;
  const ways = ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowLeft'];
  let turn = 0;
  await page.keyboard.down('Space');
  while (!(await task(page).textContent())?.includes(goal)) {
    if (Date.now() > deadline) throw new Error(`The fight before "${goal}" takes too long`);
    const titles = await page.getByRole('dialog').getByRole('heading').allTextContents();
    const puzzle = ratKingPuzzles.find(({ easy }) => titles.includes(easy.title))?.easy;
    const back = page.getByRole('button', { name: cellarDoor.action });
    if (puzzle?.kind === 'one') {
      await page.keyboard.up('Space');
      await answer(
        page,
        puzzle.options.filter(({ right }) => right).map(({ text }) => text),
      );
      await page.getByRole('button', { name: 'Dalej' }).click();
      await expect(page.locator('dialog')).toHaveCount(0);
      await page.keyboard.down('Space');
    } else if (await back.isVisible()) {
      await page.keyboard.up('Space');
      // The fight may have been won since the goal was read. Only a lost one is played again.
      if ((await task(page).textContent())?.includes(goal)) return;
      await talk(page, cellarDoor.action);
      await page.keyboard.down('Space');
    } else {
      await page.keyboard.press(ways[turn % ways.length] ?? 'ArrowUp', { delay: 200 });
      await page.keyboard.press('KeyG');
      turn += 1;
    }
  }
  await page.keyboard.up('Space');
}

test('the whole second quest can be played from the market square to the end', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'Playing takes a minute; once is enough');
  test.setTimeout(240_000);
  page.setDefaultTimeout(15_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await continueAfter(page, 0);
  await expect(task(page)).toContainText('Pan Wit');

  await walkTo(page, besideWit.x, besideWit.y);
  await talk(page, winemaker.action);
  await page.getByLabel('Liczba szczurów').fill('4');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(task(page)).toContainText('wypędź duchy');

  await walkTo(page, besideHatch.x, besideHatch.y);
  await talk(page, cellarDoor.action);
  await fightUntil(page, 'Ktoś jeszcze chrupie');
  await fightUntil(page, 'W piwnicy jest cicho');
  await expect(page.getByText('Koronę mam z papieru')).toBeVisible();
  await readToEnd(page);
  await page.getByRole('button', { name: 'Zamknij' }).click();

  await walkTo(page, besideWit.x, besideWit.y);
  await talk(page, winemaker.action);
  await expect(task(page)).toContainText('mają spokój');
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(page.getByRole('button', { name: 'Papierowa korona' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('the stairs lead out of the cellar at any time', async ({ page }) => {
  await continueAfter(page, 1, { place: besideHatch });
  await talk(page, cellarDoor.action);
  await expect(page.getByRole('button', { name: cellarDoor.action })).toBeHidden();
  await expect(page.locator('#game')).not.toHaveAttribute('data-player');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await page.keyboard.up('ArrowDown');
  await expect(task(page)).toContainText('wypędź duchy');
});

test('the quest ends when all royal things were already off', async ({ page }) => {
  await continueAfter(page, 2, { place: besideHatch }, ratKingPuzzles.length);
  await talk(page, cellarDoor.action);
  await expect(page.getByText('Koronę mam z papieru')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(task(page)).toContainText('Powiedz o tym panu Witowi');
});
