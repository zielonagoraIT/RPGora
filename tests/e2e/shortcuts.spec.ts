import { expect, test } from '@playwright/test';
import { enterCity, playerPosition } from './city';
import { goTo, takeShortcut } from './quest';

test('a found postcard opens a shortcut, and the square is always open', async ({ page }) => {
  await enterCity(page);
  await page.getByRole('button', { name: 'Skróty' }).click();
  const list = page.getByRole('dialog');
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await list.getByRole('button', { name: 'Zostaję tutaj' }).click();
  expect(await playerPosition(page)).toEqual({ x: 2, y: 33 });

  // Standing on the card of the theatre, the furthest of them all.
  await goTo(page, 108, -208);
  await expect(page.getByRole('dialog')).toContainText('Od teraz prowadzi tu skrót.');
  await page.getByRole('button', { name: 'Do albumu' }).click();

  await takeShortcut(page, 'Stary Rynek');
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');
  await takeShortcut(page, 'Lubuski Teatr');
  await expect(page.locator('#game')).toHaveAttribute('data-player', '108,-208');
});

test('shortcuts stay out of the way of the goal and the menu', async ({ page }) => {
  await enterCity(page);
  await page.setViewportSize({ width: 320, height: 568 });
  const open = page.getByRole('button', { name: 'Skróty' });
  const [button, goal] = [
    await open.boundingBox(),
    await page.getByRole('region', { name: 'Zadanie' }).boundingBox(),
  ];
  if (!button || !goal) throw new Error('The buttons are not on the screen');
  expect(goal.x + goal.width).toBeLessThanOrEqual(button.x);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(open).toBeHidden();
});
