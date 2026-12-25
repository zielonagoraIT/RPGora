import { expect, test, type Page } from '@playwright/test';
import { guide, leverHatch, leverQuest } from '../../src/content/lever-cellar';
import { fixtureActions, undergroundTexts } from '../../src/content/underground';
import type { FixtureSign } from '../../src/core/underground';
import { enterCity } from './city';
import { readToEnd, talk } from './quest';

const besideGuide = { x: guide.x, y: guide.y + 1, facing: 'up' };
const besideHatch = { x: leverHatch.x, y: leverHatch.y + 1, facing: 'up' };

/** Starts a game with this many steps of the quest done and these changes in the save. */
async function startWith(page: Page, steps: number, rest: object): Promise<void> {
  await enterCity(page);
  await continueWith(page, steps, rest);
}

async function continueWith(page: Page, steps: number, rest: object): Promise<void> {
  const done = leverQuest.slice(0, steps).map(({ id }) => id);
  await page.evaluate(
    (changes) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, ...changes }));
    },
    { quest: { level: 'easy', chosen: 'levers', done, visited: [] }, ...rest },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
}

const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });
const message = (page: Page) => page.getByRole('status');

/** Holds an arrow key until the hero is in this column or row of the cellar. */
async function hold(page: Page, key: string, until: { x?: number; y?: number }): Promise<void> {
  await page.evaluate(
    ({ key, until }) =>
      new Promise<void>((resolve, reject) => {
        const game = document.querySelector<HTMLElement>('#game');
        const send = (type: 'keydown' | 'keyup'): void => {
          document.body.dispatchEvent(new KeyboardEvent(type, { code: key, bubbles: true }));
        };
        const started = Date.now();
        const steer = (): void => {
          const [x, y] = (game?.dataset.underground ?? '').split(',').map(Number);
          const there = x === (until.x ?? x) && y === (until.y ?? y);
          if (!there && Date.now() - started < 20_000) {
            send('keydown');
            return;
          }
          clearInterval(repeat);
          observer.disconnect();
          send('keyup');
          if (there) resolve();
          else reject(new Error(`Stuck at ${String(x)},${String(y)}`));
        };
        const observer = new MutationObserver(steer);
        if (game) observer.observe(game, { attributeFilter: ['data-underground'] });
        const repeat = setInterval(steer, 100);
      }),
    { key, until },
  );
}

const press = (page: Page, sign: FixtureSign) =>
  page.getByRole('button', { name: fixtureActions[sign] }).click();

/** Endurance, because the test does not look where the rats are. */
const stats = { strength: 1, endurance: 4, energy: 1, intelligence: 1 };

test('the cellar with levers gives up its plan and its secret', async ({ page }) => {
  test.setTimeout(120_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await startWith(page, 1, { place: besideHatch, stats });
  await talk(page, leverHatch.action);
  await expect(message(page)).toContainText('Piwnica z dźwigniami');
  await hold(page, 'ArrowRight', { x: 12 });
  await press(page, 'n');
  await expect(page.getByRole('dialog')).toContainText('Dźwignia w sieni otwiera czerwoną kratę');
  await readToEnd(page);
  await page.getByRole('button', { name: 'Zamknij' }).click();

  await page.keyboard.down('Space');
  await hold(page, 'ArrowLeft', { x: 9 });
  await press(page, '1');
  await expect(message(page)).toContainText('czerwona krata się otwiera');
  await hold(page, 'ArrowUp', { y: 10 });
  await hold(page, 'ArrowLeft', { x: 3 });
  await hold(page, 'ArrowUp', { y: 7 });
  await press(page, '2');
  await expect(message(page)).toContainText('zielona krata się otwiera');
  await hold(page, 'ArrowUp', { y: 5 });
  await press(page, 'S');
  await expect(message(page)).toContainText('ukryty pokój');
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'c');
  await expect(message(page)).toContainText('Kufer otwarty');

  await hold(page, 'ArrowDown', { y: 10 });
  await hold(page, 'ArrowRight', { x: 20 });
  await hold(page, 'ArrowUp', { y: 7 });
  await press(page, '3');
  await expect(message(page)).toContainText('niebieska krata się otwiera');
  await hold(page, 'ArrowDown', { y: 10 });
  await hold(page, 'ArrowLeft', { x: 11 });
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'm');
  await expect(message(page)).toContainText('kawałek planu');
  await expect(task(page)).toContainText('Pokaż kawałek planu');

  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await page.keyboard.up('ArrowDown');
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: /^Kolekcje/ }).click();
  await expect(page.getByRole('dialog')).toContainText(undergroundTexts.pieces(1, 1));
  await expect(page.getByRole('dialog')).toContainText(undergroundTexts.secrets(1, 1));
  expect(problems).toEqual([]);
});

test('Pani Bogna opens the hatch, and gives a yo-yo for the plan', async ({ page }) => {
  await startWith(page, 0, { place: besideHatch });
  await talk(page, leverHatch.action);
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await continueWith(page, 0, { place: besideGuide });
  await talk(page, guide.action);
  await expect(task(page)).toContainText('piwnicy z dźwigniami');
  await continueWith(page, 2, { place: besideGuide });
  await talk(page, guide.action);
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(page.getByRole('button', { name: 'Jo-jo' })).toBeVisible();
});

test('what was opened stays open after leaving the cellar', async ({ page }) => {
  await startWith(page, 1, { place: besideHatch });
  await talk(page, leverHatch.action);
  await press(page, '1');
  await expect(message(page)).toContainText('czerwona krata się otwiera');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await page.keyboard.up('ArrowDown');
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await talk(page, leverHatch.action);
  await press(page, '1');
  await expect(message(page)).toContainText('czerwona krata się zamyka');
});
