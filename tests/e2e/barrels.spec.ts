import { expect, test, type Page } from '@playwright/test';
import { barrelHatch, cooper } from '../../src/content/barrel-cellar';
import { undergroundTexts } from '../../src/content/underground';
import { expectMessage, hold, press, startWith } from './cellars';
import { talk } from './quest';

/** Endurance, because the test does not look where the rats are. */
const stats = { strength: 1, endurance: 4, energy: 1, intelligence: 1 };

/** Walks, or leans on a barrel, until the hero is in each of these columns and rows in turn. */
async function go(page: Page, ...ways: readonly ({ x: number } | { y: number })[]): Promise<void> {
  for (const way of ways) {
    const [x = 0, y = 0] = ((await page.locator('#game').getAttribute('data-underground')) ?? '')
      .split(',')
      .map(Number);
    if ('x' in way) await hold(page, way.x < x ? 'ArrowLeft' : 'ArrowRight', way);
    else await hold(page, way.y < y ? 'ArrowUp' : 'ArrowDown', way);
  }
}

test('barrels on their plates open the way to the plan', async ({ page }) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const task = page.getByRole('region', { name: 'Zadanie' });
  const place = { x: barrelHatch.x, y: barrelHatch.y + 1, facing: 'up' };
  await startWith(page, { chosen: 'barrels', done: ['barrels-meet'] }, { place, stats });
  await talk(page, barrelHatch.action);
  await expectMessage(page, 'Piwnica z beczkami');

  // A push the wrong way, and everything from the beginning.
  await go(page, { x: 4 }, { y: 5 }, { x: 3 });
  await page.getByRole('button', { name: undergroundTexts.startAgain }).click();
  await expectMessage(page, 'Beczki wróciły');
  await expect(page.locator('#game')).toHaveAttribute('data-underground', '5,8');

  await go(page, { x: 4 }, { y: 4 }, { x: 5 }, { y: 3 }, { x: 3 });
  await expectMessage(page, 'Wszystkie płyty zajęte');

  await page.keyboard.down('Space');
  await go(page, { y: 5 }, { x: 14 }, { y: 3 }, { x: 15 }, { y: 2 }, { x: 13 });
  await go(page, { y: 3 }, { x: 15 }, { y: 6 }, { x: 16 }, { y: 5 }, { x: 17 }, { y: 6 });
  await go(page, { x: 16 }, { y: 7 }, { x: 17 });
  await expectMessage(page, 'Wszystkie płyty zajęte');

  await go(page, { y: 5 }, { x: 25 }, { y: 4 });
  await press(page, 'S');
  await go(page, { y: 2 });
  await press(page, 'c');
  await expectMessage(page, 'Kufer otwarty');
  await go(page, { y: 5 }, { x: 27 });
  await press(page, 'm');
  await expect(task).toContainText('Pokaż kawałek planu panu Cezaremu');
  await page.keyboard.up('Space');
  expect(problems).toEqual([]);
});

test('Pan Cezary gives a little barrel for the plan', async ({ page }) => {
  const place = { x: cooper.x, y: cooper.y + 1, facing: 'up' };
  await startWith(
    page,
    { chosen: 'barrels', done: ['barrels-meet', 'barrels-plan'] },
    { place, stats },
  );
  await talk(page, cooper.action);
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(page.getByText('Beczułka').first()).toBeVisible();
});
