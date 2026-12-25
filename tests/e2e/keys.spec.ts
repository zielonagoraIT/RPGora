import { expect, test, type Page } from '@playwright/test';
import { keyHatch, locksmith, strongPassword } from '../../src/content/key-cellar';
import { leverHatch } from '../../src/content/lever-cellar';
import { cellarDoor } from '../../src/content/cellar-quest';
import { hold, press, startWith } from './cellars';
import { answer, talk } from './quest';

const below = ({ x, y }: { x: number; y: number }) => ({ x, y: y + 1, facing: 'up' });
/** Endurance, because the test does not look where the opponents are. */
const stats = { strength: 1, endurance: 4, energy: 1, intelligence: 1 };
const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });
const message = (page: Page) => page.getByRole('status');
const game = (page: Page) => page.locator('#game');

test('the cellar with keys gives up its plan and its secret', async ({ page }) => {
  test.setTimeout(120_000);
  page.setDefaultTimeout(10_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await startWith(page, { chosen: 'keys', done: [] }, { place: below(locksmith), stats });
  await talk(page, locksmith.action);
  await expect(task(page)).toContainText('piwnicy z kluczami');

  await startOver(page, below(keyHatch));
  await talk(page, keyHatch.action);
  await expect(game(page)).toHaveAttribute('data-cellar', 'keys');
  await page.keyboard.down('Space');
  await hold(page, 'ArrowLeft', { x: 9 });
  await hold(page, 'ArrowUp', { y: 10 });
  await press(page, 'R');
  await expect(message(page)).toContainText('Potrzebny czerwony klucz');
  await hold(page, 'ArrowRight', { x: 11 });
  await press(page, 'r');
  await hold(page, 'ArrowLeft', { x: 8 });
  await press(page, 'R');
  await expect(message(page)).toContainText('Drzwi otwarte');
  await hold(page, 'ArrowLeft', { x: 3 });
  await press(page, '2');
  await expect(message(page)).toContainText('biała krata się otwiera');

  await hold(page, 'ArrowRight', { x: 19 });
  await press(page, 'g');
  await hold(page, 'ArrowUp', { y: 6 });
  await press(page, 'S');
  await expect(message(page)).toContainText('ukryty pokój');
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'c');
  await expect(message(page)).toContainText('Kufer otwarty');

  await hold(page, 'ArrowDown', { y: 10 });
  await hold(page, 'ArrowLeft', { x: 3 });
  await hold(page, 'ArrowUp', { y: 6 });
  await press(page, 'G');
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'u');
  await hold(page, 'ArrowDown', { y: 10 });
  await hold(page, 'ArrowRight', { x: 11 });
  await hold(page, 'ArrowUp', { y: 6 });
  await press(page, 'U');
  await hold(page, 'ArrowUp', { y: 3 });
  await press(page, 'm');
  await expect(task(page)).toContainText('Pokaż kawałek planu panu Leonowi');
  await page.keyboard.up('Space');
  expect(problems).toEqual([]);
});

/** Puts the hero elsewhere in the city, with everything else as it was. */
async function startOver(page: Page, place: object): Promise<void> {
  await page.evaluate((place) => {
    const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
    localStorage.setItem('rpgora.save', JSON.stringify({ ...save, place }));
  }, place);
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(game(page)).toHaveAttribute('data-player', /.+/);
}

test('the corridor leads from one cellar to another part of the city', async ({ page }) => {
  test.setTimeout(90_000);
  page.setDefaultTimeout(10_000);
  await startWith(
    page,
    { chosen: 'keys', done: ['levers-meet'] },
    { place: below(leverHatch), stats },
  );
  await talk(page, leverHatch.action);
  await hold(page, 'ArrowRight', { x: 12 });
  await hold(page, 'ArrowUp', { y: 9 });
  await press(page, 'P');
  const { easy } = strongPassword;
  if (easy.kind === 'number') throw new Error('A password is chosen');
  await answer(
    page,
    easy.options.filter(({ right }) => right).map(({ text }) => text),
  );
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(message(page)).toContainText('stare przejście');
  await hold(page, 'ArrowRight', { x: 13 });
  await page.keyboard.down('ArrowUp');
  await expect(game(page)).toHaveAttribute('data-cellar', 'corridor');
  await page.keyboard.up('ArrowUp');

  await page.keyboard.down('Space');
  await hold(page, 'ArrowLeft', { x: 22 });
  await hold(page, 'ArrowDown', { y: 5 });
  await hold(page, 'ArrowLeft', { x: 18 });
  await hold(page, 'ArrowDown', { y: 7 });
  await hold(page, 'ArrowLeft', { x: 10 });
  await hold(page, 'ArrowDown', { y: 8 });
  await hold(page, 'ArrowLeft', { x: 3 });
  // Pan Leon has not opened his cellar yet, so its door is barred from the other side.
  await press(page, 'B');
  await expect(message(page)).toContainText('zaryglował');
  await hold(page, 'ArrowRight', { x: 10 });
  await hold(page, 'ArrowUp', { y: 7 });
  await hold(page, 'ArrowRight', { x: 18 });
  await page.keyboard.up('Space');
  await page.keyboard.down('ArrowDown');
  const { x, y } = cellarDoor;
  await expect(game(page)).toHaveAttribute(
    'data-player',
    new RegExp(`^${String(x)},${String(y + 1)}`),
  );
  await page.keyboard.up('ArrowDown');
});
