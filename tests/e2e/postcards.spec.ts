import { expect, test, type Page } from '@playwright/test';
import { enterCity, playerPosition } from './city';

/** Continues the saved game a few tiles east of the town hall's card. */
async function nearCard(page: Page): Promise<void> {
  await enterCity(page);
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
    const place = { x: 18, y: -5, facing: 'left' };
    localStorage.setItem('rpgora.save', JSON.stringify({ ...save, place }));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', '18,-5');
}

test('a postcard is collected on the way, kept in the album and saved', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await nearCard(page);

  await page.keyboard.down('ArrowLeft');
  const card = page.getByRole('dialog');
  await expect(card).toContainText('Nowa pocztówka! Pocztówki: 1 z 7');
  await page.keyboard.up('ArrowLeft');
  await expect(card.getByRole('heading', { name: 'Ratusz' })).toBeVisible();
  const picture = card.getByRole('img');
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBe(240);

  await page.getByRole('button', { name: 'Do albumu' }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  const stopped = await playerPosition(page);
  await page.waitForTimeout(500);
  expect(await playerPosition(page)).toEqual(stopped);

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await expect(page.locator('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Menu' }).click();
  await page.getByRole('button', { name: 'Pocztówki: 1 z 7' }).click();
  await expect(card.getByRole('listitem')).toHaveCount(7);
  await expect(card.getByRole('listitem').filter({ hasText: 'Lubuski Teatr' })).toContainText(
    /↗ \d+ m/,
  );

  await card.getByRole('button', { name: 'Ratusz' }).click();
  await expect(page.getByText('54 metry wysokości')).toBeVisible();
  await page.getByRole('button', { name: 'Wróć do albumu' }).click();
  await page.getByRole('button', { name: 'Zamknij album' }).click();
  // The album was opened from the menu, so the city must still be waiting.
  await expect(page.getByRole('button', { name: 'Wróć do gry' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a key held for throwing bubbles does not close a new postcard', async ({ page }) => {
  await nearCard(page);
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowLeft');
  const keep = page.getByRole('button', { name: 'Do albumu' });
  await expect(keep).toBeFocused();
  // Playwright sends a second press of a held key as a repeat, like a real keyboard.
  await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect(keep).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('dialog')).toHaveCount(0);
});

test('the postcard windows fit on small screens', async ({ page }) => {
  await nearCard(page);
  await page.keyboard.down('ArrowLeft');
  const keep = page.getByRole('button', { name: 'Do albumu' });
  await expect(keep).toBeVisible();
  await page.keyboard.up('ArrowLeft');
  for (const size of [
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size);
    await keep.scrollIntoViewIfNeeded();
    await expect(keep).toBeInViewport({ ratio: 1 });
    const sideways = await page
      .getByRole('dialog')
      .evaluate((dialog) => dialog.scrollWidth > dialog.clientWidth);
    expect(sideways).toBe(false);
  }
});
