import { expect, test } from '@playwright/test';
import { batExpert, darkHatch } from '../../src/content/dark-cellar';
import { hold, press, startWith } from './cellars';
import { talk } from './quest';

/** Endurance, because the test does not look where the bats are. */
const stats = { strength: 1, endurance: 4, energy: 1, intelligence: 1 };

test('three lamps light up the dark cellar and open the way to the plan', async ({ page }) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const message = page.getByRole('status');
  const task = page.getByRole('region', { name: 'Zadanie' });
  const place = { x: darkHatch.x, y: darkHatch.y + 1, facing: 'up' };
  await startWith(page, { chosen: 'dark', done: ['dark-meet'] }, { place, stats });
  await talk(page, darkHatch.action);
  await expect(message).toContainText('Ciemna piwnica');

  await page.keyboard.down('Space');
  await hold(page, 'ArrowUp', { y: 12 });
  await press(page, '7');
  await expect(message).toContainText('Lampa zapalona');
  await hold(page, 'ArrowDown', { y: 13 });
  await hold(page, 'ArrowLeft', { x: 5 });
  await hold(page, 'ArrowUp', { y: 12 });
  await press(page, 'S');
  await hold(page, 'ArrowUp', { y: 10 });
  await press(page, 'c');
  await expect(message).toContainText('Kufer otwarty');

  await hold(page, 'ArrowDown', { y: 13 });
  await hold(page, 'ArrowLeft', { x: 2 });
  await hold(page, 'ArrowUp', { y: 6 });
  await hold(page, 'ArrowRight', { x: 4 });
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, '5');
  await hold(page, 'ArrowDown', { y: 6 });
  await hold(page, 'ArrowRight', { x: 8 });
  await hold(page, 'ArrowDown', { y: 7 });
  await hold(page, 'ArrowRight', { x: 16 });
  await hold(page, 'ArrowUp', { y: 6 });
  await hold(page, 'ArrowRight', { x: 20 });
  await hold(page, 'ArrowUp', { y: 2 });
  await press(page, '6');
  await expect(message).toContainText('krata się otwiera');
  await press(page, 't');
  await expect(message).toContainText('litera E');

  await hold(page, 'ArrowDown', { y: 6 });
  await hold(page, 'ArrowLeft', { x: 14 });
  await hold(page, 'ArrowUp', { y: 5 });
  await hold(page, 'ArrowLeft', { x: 12 });
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'm');
  await expect(task).toContainText('Pokaż kawałek planu pani Róży');
  await page.keyboard.up('Space');
  expect(problems).toEqual([]);
});

test('Pani Róża asks why cellars are cool and gives a helmet with a lamp', async ({ page }) => {
  const place = { x: batExpert.x, y: batExpert.y + 1, facing: 'up' };
  await startWith(page, { chosen: 'dark', done: ['dark-meet', 'dark-plan'] }, { place });
  await talk(page, batExpert.action);
  await page.getByLabel('Bo ziemia wokół nagrzewa się bardzo powoli.').check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(page.getByRole('button', { name: 'Kask z lampką' })).toBeVisible();
});
