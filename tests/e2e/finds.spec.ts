import { expect, test, type Page } from '@playwright/test';
import {
  collection,
  findInUse,
  findThing,
  openBackpack,
  openCollections,
  openGame,
  use,
} from './backpack';
import { enterCity, playerPosition } from './city';

/** Continues the saved game at this place and with these changes in the save. */
async function continueAt(
  page: Page,
  [x, y]: readonly [number, number],
  changes: Record<string, unknown> = {},
): Promise<void> {
  await enterCity(page);
  await page.evaluate(
    (changed) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, ...changed }));
    },
    { place: { x, y, facing: 'left' }, ...changes },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
}

test('a chest says what is inside, opens with a puzzle and stays open', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await continueAt(page, [22, 33]);
  await page.getByRole('button', { name: 'Otwórz skrzynkę' }).click();
  const window = page.getByRole('dialog');
  await expect(window).toContainText('W środku: dwie karty sportowe.');
  await window.getByLabel('Następna liczba').fill('9');
  await window.getByRole('button', { name: 'Sprawdź' }).click();
  await expect(window).toContainText('Jeszcze nie.');

  await window.getByLabel('Następna liczba').fill('10');
  await window.getByRole('button', { name: 'Sprawdź' }).click();
  await window.getByRole('button', { name: 'Dalej' }).click();
  await expect(window).toContainText('Tola Wiraż, żużel');
  await expect(window).toContainText('Kosma Obręcz, koszykówka');
  await window.getByRole('button', { name: 'Do plecaka' }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Otwórz skrzynkę' })).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await openCollections(page);
  await expect(collection(page, 'Karty')).toContainText('2 z 6');
  await expect(collection(page, 'Skrzynki')).toContainText('1 z 5');
  await window.getByRole('button', { name: 'Tola Wiraż, żużel' }).click();
  await expect(window).toContainText('cztery okrążenia');
  expect(problems).toEqual([]);
});

test('an amulet from a chest can be worn', async ({ page }) => {
  await continueAt(page, [-26, 20]);
  await page.getByRole('button', { name: 'Otwórz skrzynkę' }).click();
  await page.getByLabel('Pik').check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Do plecaka' }).click();
  await expect(page.getByRole('status')).toContainText('Nowe w plecaku: Kocie oko.');
  await openBackpack(page);
  await use(page, 'Kocie oko', 'Załóż');
  await expect(await findInUse(page, 'Kocie oko')).toBeVisible();
});

test('the fourth figure brings a hat, and steps are counted', async ({ page }) => {
  await continueAt(page, [19, 25], {
    figures: ['snail', 'cactus', 'umbrella'],
    records: { steps: 5000, chased: 0, bestStreak: 0 },
  });
  await page.keyboard.down('ArrowLeft');
  await expect(page.getByRole('status')).toContainText('Bachusik z latawcem!');
  await page.keyboard.up('ArrowLeft');
  await expect(page.getByRole('status')).toContainText('Nowe w plecaku: Kapelusz winiarza.');
  expect((await playerPosition(page)).x).toBeLessThan(19);
  const window = await openCollections(page);
  await expect(collection(page, 'Bachusiki')).toContainText('4 z 8');
  await window.getByRole('button', { name: 'Gra', exact: true }).click();
  await window.getByRole('button', { name: 'Moje rekordy' }).click();
  await expect(window).toContainText('5 km');
  await window.getByRole('button', { name: 'Plecak' }).click();
  await expect(await findThing(page, 'Kapelusz winiarza')).toBeVisible();
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test(`the toy fits at ${String(size.width)} pixels`, async ({ page }) => {
    await page.setViewportSize(size);
    await continueAt(page, [-2, 45], {
      figures: ['snail', 'cactus', 'umbrella', 'kite'],
    });
    const toy = page.getByRole('button', { name: /^Rzuć/ });
    await expect(toy).toBeInViewport({ ratio: 1 });
    const first = await toy.boundingBox();
    const stick = await page.locator('.joystick').boundingBox();
    if (!first) throw new Error('The toy is not on the screen');
    if (stick) expect(stick.x + stick.width).toBeLessThanOrEqual(first.x);
  });
}

test('the level of puzzles changes on the tab with the game', async ({ page }) => {
  await continueAt(page, [22, 33]);
  const window = await openGame(page);
  await window.getByRole('button', { name: 'Zagadki: łatwiejsze' }).click();
  await window.getByRole('button', { name: 'Zmień na trudniejsze' }).click();
  await expect(window.getByRole('button', { name: 'Zagadki: trudniejsze' })).toBeVisible();
  await expect(window.getByRole('button', { name: 'Zmień na łatwiejsze' })).toBeFocused();
  await window.getByRole('button', { name: 'Wróć do gry' }).click();
  await page.getByRole('button', { name: 'Otwórz skrzynkę' }).click();
  await page.getByLabel('Następna liczba').fill('42');
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await expect(page.getByRole('button', { name: 'Dalej' })).toBeVisible();
});

test('the page about the game is a way out and back to the same place', async ({ page }) => {
  await continueAt(page, [22, 33]);
  const window = await openGame(page);
  await window.getByRole('button', { name: 'O grze' }).click();
  await expect(window).toContainText('wrócisz do niej przyciskiem „Graj dalej”');
  await window.getByRole('button', { name: 'Otwórz stronę' }).click();
  await page.getByRole('link', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', '22,33');
});

test('a game that cannot be saved stays open beside the page about it', async ({ page }) => {
  await continueAt(page, [22, 33]);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('The storage is full');
    };
  });
  const window = await openGame(page);
  // Any change tries to save the game and finds out that it cannot.
  await window.getByRole('button', { name: 'Zagadki: łatwiejsze' }).click();
  await window.getByRole('button', { name: 'Zmień na trudniejsze' }).click();
  await window.getByRole('button', { name: 'O grze' }).click();
  const opened = page.waitForEvent('popup');
  await window.getByRole('button', { name: 'Otwórz stronę' }).click();
  await expect((await opened).getByRole('heading', { level: 1 })).toBeVisible();
  await expect(window.getByRole('button', { name: 'O grze' })).toBeVisible();
});
