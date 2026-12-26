import { expect, test, type Page } from '@playwright/test';
import { enterCity } from './city';

const press = (name: string | RegExp) => (page: Page) => page.getByRole('button', { name }).click();

/** Windows to read and leave: the buttons that lead there and the one that leads out. */
const windows = [
  { name: 'the backpack', open: [press(/^Plecak/)], out: 'Wróć do gry' },
  { name: 'the menu', open: [press('Menu')], out: 'Wróć do gry' },
  { name: 'the collections', open: [press('Menu'), press(/^Kolekcje/)], out: 'Zamknij kolekcje' },
  { name: 'the album', open: [press('Menu'), press(/^Pocztówki/)], out: 'Zamknij album' },
  { name: 'the statistics', open: [press(/^Plecak/), press(/^Rozdaj punkty/)], out: 'Gotowe' },
  { name: 'the shortcuts', open: [press('Skróty')], out: 'Zostaję tutaj' },
];

const sizes = [
  { width: 1280, height: 720 },
  { width: 320, height: 568 },
  { width: 568, height: 320 },
];

for (const { name, open, out } of windows) {
  test(`the way out of ${name} stays in the top right corner`, async ({ page }) => {
    await enterCity(page);
    // One point is left, so the statistics can be opened from the backpack.
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      const stats = { strength: 2, endurance: 2, energy: 1, intelligence: 1 };
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, stats }));
    });
    await page.reload();
    await press('Graj dalej')(page);
    for (const step of open) await step(page);
    const button = page.getByRole('button', { name: out });
    const panel = page.locator('.panel').filter({ has: button });

    for (const size of sizes) {
      await page.setViewportSize(size);
      for (const end of ['top', 'bottom']) {
        await panel.evaluate((element, end) => {
          element.scrollTo(0, end === 'top' ? 0 : element.scrollHeight);
        }, end);
        await expect(button).toBeInViewport({ ratio: 1 });
        const [inner, outer] = [await button.boundingBox(), await panel.boundingBox()];
        if (!inner || !outer) throw new Error('The window is not on the screen');
        expect(inner.y - outer.y).toBeLessThan(20);
        // A scroll bar may stand between the button and the edge.
        expect(outer.x + outer.width - inner.x - inner.width).toBeLessThan(40);
      }
      const sideways = await panel.evaluate(({ scrollWidth, clientWidth }) => {
        return scrollWidth > clientWidth;
      });
      expect(sideways).toBe(false);
    }
    // Nothing lies over it at the bottom of the window.
    await button.click();
    await expect(button).toBeHidden();
  });
}
