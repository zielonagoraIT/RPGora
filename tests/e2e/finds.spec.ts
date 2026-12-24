import { expect, test, type Page } from '@playwright/test';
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

const openCollections = async (page: Page, count: string): Promise<void> => {
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: `Kolekcje: ${count}` }).click();
};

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

  await window.getByRole('button', { name: 'Zmień zagadki na trudniejsze' }).click();
  await window.getByLabel('Następna liczba').fill('42');
  await window.getByRole('button', { name: 'Sprawdź' }).click();
  await window.getByRole('button', { name: 'Dalej' }).click();
  await expect(window).toContainText('Tola Wiraż, żużel');
  await expect(window).toContainText('Kosma Obręcz, koszykówka');
  await window.getByRole('button', { name: 'Do plecaka' }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Otwórz skrzynkę' })).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await openCollections(page, '2 z 14');
  await expect(window).toContainText('Karty sportowe: 2 z 6');
  await expect(window).toContainText('Skrzynki: 1 z 5');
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
  await page.getByRole('button', { name: /^Plecak/ }).click();
  const amulet = page.getByRole('button', { name: 'Kocie oko' });
  await amulet.click();
  await expect(amulet).toHaveAttribute('aria-pressed', 'true');
});

test('the fourth figure brings a fourth pocket, and steps are counted', async ({ page }) => {
  await continueAt(page, [19, 25], {
    figures: ['snail', 'cactus', 'umbrella'],
    // Finished steps give the disc, which waits for a free pocket.
    quest: { level: 'easy', done: ['meet', 'witnesses'], visited: [] },
    records: { steps: 5000, chased: 0, bestStreak: 0 },
  });
  await page.keyboard.down('ArrowLeft');
  await expect(page.getByRole('status')).toContainText('Bachusik z latawcem!');
  await page.keyboard.up('ArrowLeft');
  await expect(page.getByRole('status')).toContainText('Plecak urósł!');
  expect((await playerPosition(page)).x).toBeLessThan(19);
  await openCollections(page, '4 z 14');
  const window = page.getByRole('dialog');
  await expect(window).toContainText('Bachusiki: 4 z 8');
  await expect(window).toContainText('5 km');
  await window.getByRole('button', { name: 'Zamknij kolekcje' }).click();
  await page.getByRole('button', { name: 'Wróć do gry' }).click();
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(window).toContainText('Zabawki, kieszenie: 4');
  await expect(window.getByRole('button', { name: 'Latający dysk' })).toContainText('W kieszeni');
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test(`four toys and the collections fit at ${String(size.width)} pixels`, async ({ page }) => {
    await page.setViewportSize(size);
    // Next to a pigeon, so the toys are on the screen.
    await continueAt(page, [-2, 45], {
      figures: ['snail', 'cactus', 'umbrella', 'kite'],
      quest: { level: 'easy', done: ['meet', 'witnesses'], visited: [] },
    });
    const last = page.getByRole('button', { name: 'Latający dysk' });
    await expect(last).toBeInViewport({ ratio: 1 });
    const first = await page.getByRole('button', { name: 'Bańki mydlane' }).boundingBox();
    const stick = await page.locator('.joystick').boundingBox();
    if (!first) throw new Error('The toys are not on the screen');
    if (stick) expect(stick.x + stick.width).toBeLessThanOrEqual(first.x);

    await openCollections(page, '4 z 14');
    const close = page.getByRole('button', { name: 'Zamknij kolekcje' });
    await close.scrollIntoViewIfNeeded();
    await expect(close).toBeInViewport({ ratio: 1 });
    const sideways = await page
      .getByRole('dialog')
      .evaluate((dialog) => dialog.scrollWidth > dialog.clientWidth);
    expect(sideways).toBe(false);
  });
}
