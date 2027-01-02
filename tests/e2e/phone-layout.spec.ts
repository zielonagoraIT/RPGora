import { expect, test, type Locator, type Page } from '@playwright/test';
import { openBackpack } from './backpack';
import { createHero, enterCity } from './city';
import { goTo, HALINA } from './quest';

/** An Android phone and an iPhone, both without the bars of the browser. */
const sizes = [
  { width: 412, height: 803 },
  { width: 390, height: 664 },
];
/** The smallest side of a button in the guidelines of Apple, in CSS pixels. */
const FINGER = 44;

/** The main button spans the screen, close to its bottom edge. */
async function expectByTheThumb(page: Page, main: Locator): Promise<void> {
  for (const size of sizes) {
    await page.setViewportSize(size);
    await expect(main).toBeInViewport({ ratio: 1 });
    const box = await main.boundingBox();
    expect(box?.width).toBeGreaterThan(size.width - 40);
    expect(box?.height).toBeGreaterThanOrEqual(FINGER);
  }
}

async function expectRoomForFingers(page: Page, panel: Locator): Promise<void> {
  for (const size of sizes) {
    await page.setViewportSize(size);
    const small = await panel.locator('button:visible, .options label').evaluateAll(
      (targets, least) =>
        targets
          .filter((target) => {
            const { width, height } = target.getBoundingClientRect();
            return Math.min(width, height) < least;
          })
          .map((target) => target.textContent),
      FINGER,
    );
    expect(small).toEqual([]);
  }
}

test('making a hero has large buttons and the next step by the thumb', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 803 });
  await page.goto('/graj.html');
  const panel = page.locator('.panel');
  await expectByTheThumb(page, page.getByRole('button', { name: 'Nowa gra' }));
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await expectByTheThumb(page, page.getByRole('button', { name: 'Dalej' }));
  await expectRoomForFingers(page, panel);

  // The way back is in the opposite corner, so nobody presses it by mistake.
  const back = await page.getByRole('button', { name: 'Wróć' }).boundingBox();
  expect(back?.x).toBeLessThan(20);
  expect(back?.y).toBeLessThan(60);
  await createHero(page, 'Łucja');
});

test('a conversation stands at the bottom edge and the backpack fills the screen', async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 803 });
  await enterCity(page);
  const backpack = await openBackpack(page);
  await expectRoomForFingers(page, backpack);
  for (const size of sizes) {
    await page.setViewportSize(size);
    expect(await backpack.boundingBox()).toEqual({ x: 0, y: 0, ...size });
  }
  await backpack.getByRole('button', { name: 'Wróć do gry' }).click();

  await goTo(page, ...HALINA);
  await page.getByRole('button', { name: 'Porozmawiaj z panią Haliną' }).click();
  const dialogue = page.getByRole('dialog');
  await expectByTheThumb(page, dialogue.getByRole('button', { name: 'Dalej' }));
  const box = await dialogue.boundingBox();
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(sizes.at(-1)?.height);
});
