import { expect, test, type Page } from '@playwright/test';
import { enterCity } from './city';

/** Opens the game in front of the tower with this much of the quest behind the hero. */
async function standAtDoor(page: Page, progress: number): Promise<void> {
  await enterCity(page);
  await page.evaluate((masksOff) => {
    const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
    const quest = {
      level: 'easy',
      done: ['meet', 'witnesses', 'message', 'lock'],
      visited: [],
      progress: masksOff,
    };
    const place = { x: 68, y: 74, facing: 'up' };
    localStorage.setItem('rpgora.save', JSON.stringify({ ...save, quest, place }));
  }, progress);
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await page.getByRole('button', { name: 'Podejdź do drzwi' }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Wejdź do środka' }).click();
}

test.describe('the door of the tower', () => {
  test.slow();

  test('leads to Podszywacz, and a lost fight ends in front of the door', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await standAtDoor(page, 0);
    await expect(page.getByRole('progressbar', { name: /^Życie/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Podejdź do drzwi' })).toBeHidden();

    // Nobody defends the hero, so life runs out.
    await expect(page.locator('#game')).toHaveAttribute('data-player', '68,74', {
      timeout: 40_000,
    });
    await expect(page.getByRole('region', { name: 'Zadanie' })).toContainText('zdejmij maski');
    expect(problems).toEqual([]);
  });

  test('ends the quest when all masks were already off', async ({ page }) => {
    await standAtDoor(page, 3);
    await expect(page.getByText('jestem tylko kameleonem')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('region', { name: 'Zadanie' })).toContainText('Zegar ruszył!');
  });
});
