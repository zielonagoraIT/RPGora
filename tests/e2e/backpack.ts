import type { Locator, Page } from '@playwright/test';

export async function openBackpack(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /^Plecak/ }).click();
  return page.getByRole('dialog');
}

/** The tab with the level, the statistics and the skills. */
export async function openHero(page: Page): Promise<Locator> {
  const window = await openBackpack(page);
  await window.getByRole('button', { name: 'Postać' }).click();
  return window;
}

/** A thing the hero owns. One still to win has more in its name. */
export const thing = (page: Page, name: string): Locator =>
  page.getByRole('dialog').getByRole('button', { name, exact: true });

/** The same thing when it is worn or held. */
export const thingInUse = (page: Page, name: string): Locator => thing(page, `${name}, w użyciu`);

/** Touches a thing and presses the golden button. */
export async function use(page: Page, name: string, action: string): Promise<void> {
  await thing(page, name).click();
  await page.getByRole('dialog').getByRole('button', { name: action, exact: true }).click();
}
