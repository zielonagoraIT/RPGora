import { expect, test, type Page } from '@playwright/test';
import { ratKingPuzzles } from '../../src/content/cellar';
import { cellarDoor, cellarQuest, winemaker } from '../../src/content/cellar-quest';
import { clockQuest } from '../../src/content/clock-quest';
import { statsTexts, statTexts } from '../../src/content/stats';
import { enterCity } from './city';
import { answer, readToEnd, talk } from './quest';
import { walkTo } from './route';

test.use({ trace: { mode: 'retain-on-failure', screenshots: false } });

/** Ghosts need a strong hero. */
const strong = { strength: 4, endurance: 1, energy: 1, intelligence: 1 };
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
    { quest, stats: strong, ...rest },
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
  // The rat tells it in the cellar. Only then does the hero come out.
  await expect(page.locator('#game')).not.toHaveAttribute('data-player');
  await readToEnd(page);
  await expect(page.locator('#game')).not.toHaveAttribute('data-player');
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);

  await walkTo(page, besideWit.x, besideWit.y);
  await talk(page, winemaker.action);
  // The arrow goes on to the next quest.
  await expect(task(page)).toContainText('Pan Bruno');
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(page.getByRole('button', { name: 'Papierowa korona' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a hero who is too weak learns how to get stronger, and gets stronger', async ({ page }) => {
  const weak = { strength: 3, endurance: 1, energy: 1, intelligence: 1 };
  await continueAfter(page, 1, { place: besideHatch, stats: weak });
  await talk(page, cellarDoor.action);
  await expect(page.locator('#game')).not.toHaveAttribute('data-player');
  // The ghosts notice the hero from a few steps away.
  await page.keyboard.press('ArrowUp', { delay: 500 });
  await page.keyboard.down('Space');
  await expect(page.getByText('Zabawka przeleciała przez ducha!')).toBeVisible({ timeout: 15_000 });
  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await page.keyboard.up('ArrowDown');

  await page.getByRole('button', { name: /^Plecak/ }).click();
  await page.getByRole('button', { name: /^Rozdaj punkty/ }).click();
  await page.getByRole('button', { name: statsTexts.add(statTexts.strength.name) }).click();
  await expect(page.getByRole('group', { name: 'Siła' })).toContainText(statsTexts.value(4, 5));
});

test('grapes from the cellar floor are a bait for the Rat King', async ({ page }) => {
  await continueAfter(page, 2, { place: besideHatch });
  await talk(page, cellarDoor.action);
  await expect(page.locator('#game')).not.toHaveAttribute('data-player');
  const message = page.getByRole('status');
  const lure = page.getByRole('button', { name: /^Połóż winogrona/ });
  await expect(lure).toBeHidden();
  // Along the wall to the corner and up to the grapes.
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2000);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowUp');
  await expect(message).toContainText('Winogrona schowane');
  await page.keyboard.up('ArrowUp');
  if (test.info().project.use.hasTouch) await lure.tap();
  else await page.keyboard.press('g');
  await expect(message).toContainText('Szczury mają teraz co innego na głowie');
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
