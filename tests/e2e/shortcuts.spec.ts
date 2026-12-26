import { expect, test } from '@playwright/test';
import { enterCity, playerPosition } from './city';
import { goTo, takeShortcut } from './quest';

test('a found postcard opens a shortcut, and the square is always open', async ({ page }) => {
  await enterCity(page);
  await page.getByRole('button', { name: 'Mapa' }).click();
  const map = page.getByRole('dialog');
  await expect(map.locator('.house')).toHaveCount(1);
  await map.getByRole('button', { name: 'Wróć do gry' }).click();
  expect(await playerPosition(page)).toEqual({ x: 2, y: 33 });

  // Standing on the card of the theatre, the furthest of them all.
  await goTo(page, 108, -208);
  await expect(page.getByRole('dialog')).toContainText('Od teraz przeniesiesz się tu z mapy.');
  await page.getByRole('button', { name: 'Do kolekcji' }).click();

  await takeShortcut(page, 'Stary Rynek');
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');
  await takeShortcut(page, 'Lubuski Teatr');
  await expect(page.locator('#game')).toHaveAttribute('data-player', '108,-208');
});
