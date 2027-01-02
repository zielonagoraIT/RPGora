import type { Locator, Page } from '@playwright/test';
import { gearTexts, itemTexts } from '../../src/content/items';
import { AMULET_IDS, HAT_IDS, TRINKET_IDS, type ItemId } from '../../src/core/gear';

export async function openBackpack(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: /^Plecak/ }).click();
  return page.getByRole('dialog');
}

async function openTab(page: Page, name: string): Promise<Locator> {
  const window = await openBackpack(page);
  await window.getByRole('button', { name }).click();
  return window;
}

/** The tab with the level, the statistics and the skills. */
export const openHero = (page: Page): Promise<Locator> => openTab(page, 'Postać');

export const openCollections = (page: Page): Promise<Locator> => openTab(page, 'Kolekcje');

/** The tab about the game itself: the level of puzzles, the records and the copy of the save. */
export const openGame = (page: Page): Promise<Locator> => openTab(page, 'Gra');

/** One row of the collections, with its name and count. */
export const collection = (page: Page, name: string): Locator =>
  page
    .getByRole('dialog')
    .locator('section')
    .filter({ has: page.getByRole('heading', { name }) });

/** A thing the hero owns. One still to win has more in its name. */
export const thing = (page: Page, name: string): Locator =>
  page.getByRole('dialog').getByRole('button', { name, exact: true });

/** The same thing when it is worn or held. */
export const thingInUse = (page: Page, name: string): Locator => thing(page, `${name}, w użyciu`);

/** The name of the tab with this thing. */
function shelfOf(name: string): string {
  const { toy, hat, trinket, amulet } = gearTexts.slots;
  const isOneOf = (ids: readonly ItemId[]) => ids.some((id) => name.startsWith(itemTexts[id].name));
  if (isOneOf(HAT_IDS)) return hat;
  if (isOneOf(TRINKET_IDS)) return trinket;
  return isOneOf(AMULET_IDS) ? amulet : toy;
}

/** Opens the tab of the backpack with this thing. */
export async function findThing(page: Page, name: string): Promise<Locator> {
  await thing(page, shelfOf(name)).click();
  return thing(page, name);
}

export const findInUse = (page: Page, name: string): Promise<Locator> =>
  findThing(page, `${name}, w użyciu`);

/** Touches a thing and presses the golden button. */
export async function use(page: Page, name: string, action: string): Promise<void> {
  await (await findThing(page, name)).click();
  await page.getByRole('dialog').getByRole('button', { name: action, exact: true }).click();
}
