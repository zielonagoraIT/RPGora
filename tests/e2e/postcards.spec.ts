import { expect, test, type Page } from '@playwright/test';
import { collection, openCollections } from './backpack';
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

  await page.getByRole('button', { name: 'Do kolekcji' }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  const stopped = await playerPosition(page);
  await page.waitForTimeout(500);
  expect(await playerPosition(page)).toEqual(stopped);

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await expect(page.locator('dialog')).toHaveCount(0);
  const window = await openCollections(page);
  await expect(collection(page, 'Pocztówki')).toContainText('1 z 7');
  await expect(collection(page, 'Pocztówki').getByRole('button')).toHaveCount(7);
  await window.getByRole('button', { name: 'Lubuski Teatr, do znalezienia' }).click();
  await expect(window).toContainText(/Szukaj: ↗ \d+ m\./);

  await window.getByRole('button', { name: 'Ratusz', exact: true }).click();
  await window.getByRole('button', { name: 'Obejrzyj' }).click();
  await expect(page.getByText('54 metry wysokości')).toBeVisible();
  await page.getByRole('button', { name: 'Wróć do kolekcji' }).click();
  await expect(window.getByRole('button', { name: 'Ratusz', exact: true })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a key held for throwing bubbles does not close a new postcard', async ({ page }) => {
  await nearCard(page);
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowLeft');
  const keep = page.getByRole('button', { name: 'Do kolekcji' });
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
  const keep = page.getByRole('button', { name: 'Do kolekcji' });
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
