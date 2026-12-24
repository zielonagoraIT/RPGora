import { expect, test, type Page } from '@playwright/test';
import { enterCity } from './city';
import { goTo, readToEnd } from './quest';

const TYMEK = [-4, 33] as const;
const IRENA = [-12, 32] as const;

/** Continues the game next to a chess player, with this chess progress in the save. */
async function sitDown(
  page: Page,
  [x, y]: readonly [number, number],
  chess?: Record<string, unknown>,
): Promise<void> {
  await enterCity(page);
  await page.evaluate((chess) => {
    const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
    localStorage.setItem('rpgora.save', JSON.stringify({ ...save, ...(chess && { chess }) }));
  }, chess);
  await goTo(page, x, y);
}

async function choose(page: Page, action: string, choice: RegExp): Promise<void> {
  await page.getByRole('button', { name: action }).click();
  await readToEnd(page);
  await page.getByRole('button', { name: choice }).click();
}

const square = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Szachownica' }).getByRole('button', { name });

async function move(page: Page, from: string, to: string): Promise<void> {
  await square(page, from).click();
  await square(page, to).click();
}

const savedChess = (page: Page): Promise<unknown> =>
  page.evaluate(
    () => (JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as { chess?: unknown }).chess,
  );

test('short tasks teach the pieces one by one', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await sitDown(page, TYMEK);
  await choose(page, 'Porozmawiaj z Tymkiem', /Krótkie zadania \(0 z 6\)/);
  const status = page.getByRole('dialog').getByRole('status');
  await expect(page.getByRole('heading', { name: 'Zadanie 1 z 6: Wieża' })).toBeVisible();

  await square(page, 'd2').click();
  await expect(page.getByText('Wieża chodzi prosto, tak daleko')).toBeVisible();
  await expect(square(page, 'd6')).toHaveAccessibleName('d6, czarny pionek, możliwy ruch');
  await square(page, 'd5').click();
  await expect(status).toContainText('Jeszcze nie.');
  await expect(square(page, 'd2')).toHaveAccessibleName('d2, biała wieża');

  await move(page, 'd2', 'd6');
  await expect(status).toContainText('Dobrze!');
  await expect(status).toContainText('Zdobyte punkty: 5.');
  await page.getByRole('button', { name: 'Następne zadanie' }).click();
  await expect(page.getByRole('heading', { name: 'Zadanie 2 z 6: Goniec' })).toBeVisible();

  await page.getByRole('button', { name: 'Wrócę później' }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  expect(await savedChess(page)).toMatchObject({ solved: ['rook'] });
  await page.getByRole('button', { name: 'Porozmawiaj z Tymkiem' }).click();
  await expect(page.getByRole('button', { name: 'Krótkie zadania (1 z 6)' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a pawn becomes a queen of the player’s choice', async ({ page }) => {
  await sitDown(page, TYMEK, { solved: ['rook', 'bishop', 'knight'] });
  await choose(page, 'Porozmawiaj z Tymkiem', /Krótkie zadania/);
  await move(page, 'b7', 'b8');
  await page.getByRole('button', { name: 'hetman', exact: true }).click();
  await expect(square(page, 'b8')).toHaveAccessibleName('b8, biały hetman');
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('Dobrze!');
});

test('a task in two moves goes on after the answer, and leads to a game', async ({ page }) => {
  const solved = ['back-rank', 'four-moves', 'smothered', 'ladder'];
  await sitDown(page, IRENA, { solved });
  await choose(page, 'Porozmawiaj z panią Ireną', /Krótkie zadania \(4 z 5\)/);
  await move(page, 'e2', 'e8');
  await expect(square(page, 'e8')).toHaveAccessibleName('e8, czarna wieża');
  await move(page, 'e1', 'e8');
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('ostatnie zadanie');
  await page.getByRole('button', { name: 'Zagrajmy partię' }).click();
  await expect(page.getByText('Grasz białymi.')).toBeVisible();
});

test('a game is answered, can be taken back and waits in the save', async ({ page }) => {
  await sitDown(page, TYMEK);
  await choose(page, 'Porozmawiaj z Tymkiem', /Zagrajmy partię/);
  const status = page.getByRole('dialog').getByRole('status');
  await move(page, 'e2', 'e4');
  await expect(status).toHaveText('Tymek myśli…');
  await expect(status).toHaveText('Twój ruch.');

  await page.getByRole('button', { name: 'Podpowiedź' }).click();
  await expect(page.locator('.square.hinted')).toHaveCount(2);
  await page.getByRole('button', { name: 'Cofnij ruch' }).click();
  await expect(square(page, 'e2')).toHaveAccessibleName('e2, biały pionek');

  await move(page, 'd2', 'd4');
  await expect(status).toHaveText('Twój ruch.');
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await page.getByRole('button', { name: 'Porozmawiaj z Tymkiem' }).click();
  await page.getByRole('button', { name: 'Dokończmy partię' }).click();
  await expect(square(page, 'd4')).toHaveAccessibleName('d4, biały pionek');

  await page.getByRole('button', { name: 'Zacznij od nowa' }).click();
  await page.getByRole('button', { name: 'Na pewno od nowa?' }).click();
  await expect(square(page, 'd2')).toHaveAccessibleName('d2, biały pionek');
});

test('a game can be won, once for points', async ({ page }) => {
  const games = { irena: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6'] };
  await sitDown(page, IRENA, { games });
  await choose(page, 'Porozmawiaj z panią Ireną', /Dokończmy partię/);
  await move(page, 'h5', 'f7');
  const status = page.getByRole('dialog').getByRole('status');
  await expect(status).toContainText('Szach-mat! Wygrana! Zdobyte punkty: 40.');
  expect(await savedChess(page)).toEqual({ solved: [], won: ['irena'], games: {} });
  await page.getByRole('button', { name: 'Zamknij' }).click();
  // Forty points are the second level.
  await expect(page.getByRole('status').filter({ hasText: 'Poziom 2!' })).toBeVisible();
});

test('a game can be lost, and the last move tried again', async ({ page }) => {
  await sitDown(page, IRENA, { games: { irena: ['f2f3', 'e7e5', 'g2g4'] } });
  await choose(page, 'Porozmawiaj z panią Ireną', /Dokończmy partię/);
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('Szach-mat. Tym razem');
  await page.getByRole('button', { name: 'Cofnij ruch' }).click();
  await expect(square(page, 'g2')).toHaveAccessibleName('g2, biały pionek');
});

test('the board works with the keyboard alone', async ({ page }) => {
  await sitDown(page, TYMEK);
  await page.keyboard.press('e');
  await readToEnd(page);
  await page.getByRole('button', { name: 'Zagrajmy partię' }).press('Enter');
  await expect(square(page, 'e2')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(square(page, 'e4')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(square(page, 'e4')).toHaveAccessibleName('e4, biały pionek');
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 412, height: 839 },
]) {
  test(`the board and buttons fit at ${String(size.width)} pixels`, async ({ page }) => {
    await sitDown(page, IRENA, { games: { irena: ['e2e4', 'e7e5'] } });
    await page.setViewportSize(size);
    await choose(page, 'Porozmawiaj z panią Ireną', /Dokończmy partię/);
    const dialog = page.getByRole('dialog');
    const board = page.getByRole('group', { name: 'Szachownica' });
    await expect(board).toBeInViewport({ ratio: 1 });
    const { width = 0, height = 0 } = (await square(page, 'e2').boundingBox()) ?? {};
    expect(Math.abs(width - height)).toBeLessThan(1.5);
    expect(width).toBeGreaterThan(30);
    const leave = page.getByRole('button', { name: 'Wrócę później' });
    await leave.scrollIntoViewIfNeeded();
    await expect(leave).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate((it) => it.scrollWidth > it.clientWidth)).toBe(false);
  });
}
