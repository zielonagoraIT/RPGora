import { expect, type Page } from '@playwright/test';

export async function createHero(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByLabel('Imię bohatera').fill(name);
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await expect(page.getByRole('button', { name: /^Plecak/ })).toBeVisible();
}

/** Starts a new game and waits until the hero stands on the market square. */
export async function enterCity(page: Page, name = 'Łucja'): Promise<void> {
  await page.goto('/graj.html');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await createHero(page, name);
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');
}

export async function playerPosition(page: Page): Promise<{ x: number; y: number }> {
  const [x, y] = ((await page.locator('#game').getAttribute('data-player')) ?? '').split(',');
  return { x: Number(x), y: Number(y) };
}
