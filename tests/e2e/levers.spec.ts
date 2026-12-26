import { expect, test, type Page } from '@playwright/test';
import { guide, leverHatch, leverQuest } from '../../src/content/lever-cellar';
import {
  cellarsWithPieces,
  cellarsWithSecrets,
  undergroundTexts,
} from '../../src/content/underground';
import { continueWith, expectMessage, hold, press, startWith } from './cellars';
import { readToEnd, talk } from './quest';

const besideGuide = { x: guide.x, y: guide.y + 1, facing: 'up' };
const besideHatch = { x: leverHatch.x, y: leverHatch.y + 1, facing: 'up' };

const after = (steps: number) => ({
  chosen: 'levers',
  done: leverQuest.slice(0, steps).map(({ id }) => id),
});
const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });

/** Endurance, because the test does not look where the rats are. */
const stats = { strength: 1, endurance: 4, energy: 1, intelligence: 1 };

test('the cellar with levers gives up its plan and its secret', async ({ page }) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await startWith(page, after(1), { place: besideHatch, stats });
  await talk(page, leverHatch.action);
  await expectMessage(page, 'Piwnica z dźwigniami');
  await hold(page, 'ArrowRight', { x: 12 });
  await press(page, 'n');
  await expect(page.getByRole('dialog')).toContainText('Dźwignia w sieni otwiera czerwoną kratę');
  await readToEnd(page);
  await page.getByRole('button', { name: 'Zamknij' }).click();

  await page.keyboard.down('Space');
  await hold(page, 'ArrowLeft', { x: 9 });
  await press(page, '1');
  await expectMessage(page, 'czerwona krata się otwiera');
  await hold(page, 'ArrowUp', { y: 10 });
  await hold(page, 'ArrowLeft', { x: 3 });
  await hold(page, 'ArrowUp', { y: 7 });
  await press(page, '2');
  await expectMessage(page, 'zielona krata się otwiera');
  await hold(page, 'ArrowUp', { y: 5 });
  await press(page, 'S');
  await expectMessage(page, 'ukryty pokój');
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'c');
  await expectMessage(page, 'Kufer otwarty');

  await hold(page, 'ArrowDown', { y: 10 });
  await hold(page, 'ArrowRight', { x: 20 });
  await hold(page, 'ArrowUp', { y: 7 });
  await press(page, '3');
  await expectMessage(page, 'niebieska krata się otwiera');
  await hold(page, 'ArrowDown', { y: 10 });
  await hold(page, 'ArrowLeft', { x: 11 });
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'm');
  await expectMessage(page, 'kawałek planu');
  await expect(task(page)).toContainText('Pokaż kawałek planu');

  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await page.keyboard.up('ArrowDown');
  const all = cellarsWithSecrets.length;
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: /^Kolekcje/ }).click();
  await expect(page.getByRole('dialog')).toContainText(
    undergroundTexts.pieces(1, cellarsWithPieces.length),
  );
  await expect(page.getByRole('dialog')).toContainText(undergroundTexts.secrets(1, all));
  expect(problems).toEqual([]);
});

test('Pani Bogna opens the hatch, and gives a yo-yo for the plan', async ({ page }) => {
  // The game starts four times here, which takes a busy machine on GitHub over 30 seconds.
  test.slow();
  await startWith(page, after(0), { place: besideHatch });
  await talk(page, leverHatch.action);
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await continueWith(page, after(0), { place: besideGuide });
  await talk(page, guide.action);
  await expect(task(page)).toContainText('piwnicy z dźwigniami');
  await continueWith(page, after(2), { place: besideGuide });
  await talk(page, guide.action);
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(page.getByRole('button', { name: 'Jo-jo' })).toBeVisible();
});

test('what was opened stays open after leaving the cellar', async ({ page }) => {
  await startWith(page, after(1), { place: besideHatch });
  await talk(page, leverHatch.action);
  await press(page, '1');
  await expectMessage(page, 'czerwona krata się otwiera');
  await page.keyboard.down('ArrowDown');
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await page.keyboard.up('ArrowDown');
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await talk(page, leverHatch.action);
  await press(page, '1');
  await expectMessage(page, 'czerwona krata się zamyka');
});
