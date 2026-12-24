import { expect, type Page } from '@playwright/test';

interface Saved {
  place: { x: number; y: number };
}

/**
 * Puts the hero next to a place by editing the save, because walking there takes a minute.
 * A unit test checks that every place can be reached on foot.
 */
export async function goTo(page: Page, x: number, y: number): Promise<void> {
  const save = await page.evaluate(() => localStorage.getItem('rpgora.save'));
  const moved = JSON.parse(save ?? '{}') as Saved;
  moved.place = { ...moved.place, x, y };
  await page.evaluate((text) => {
    localStorage.setItem('rpgora.save', text);
  }, JSON.stringify(moved));
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', `${String(x)},${String(y)}`);
}

/** Reads a conversation to its last line, which has another button than "Dalej". */
export async function readToEnd(page: Page): Promise<void> {
  const buttons = page.getByRole('dialog').getByRole('button');
  const next = buttons.filter({ hasText: 'Dalej' });
  for (;;) {
    // One window can close a moment before the next one opens.
    await buttons.first().waitFor();
    if (!(await next.isVisible())) return;
    await next.click();
  }
}

/** Uses the place next to the hero and reads to the last line. */
export async function use(page: Page, action: string): Promise<void> {
  await page.getByRole('button', { name: action }).click();
  await readToEnd(page);
}

export async function talk(page: Page, action: string): Promise<void> {
  await use(page, action);
  await page.getByRole('button', { name: 'Zamknij' }).click();
}

export async function answer(page: Page, options: readonly string[]): Promise<void> {
  for (const option of options) await page.getByLabel(option).check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
}

export const HALINA = [3, 31] as const;

export async function takeShortcut(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Skróty' }).click();
  await page.getByRole('dialog').getByRole('button', { name }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
}
