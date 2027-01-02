import { expect, test } from '@playwright/test';
import { openBackpack, thing } from './backpack';
import { createHero } from './city';
import { readToEnd } from './quest';
import { walkTo } from './route';

test('a new hero walks first, then gets a toy and the first mission', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto('/graj.html');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await createHero(page, 'Łucja');
  await expect(page.locator('#game')).toHaveAttribute('data-player', '1,43');
  const lesson = page.getByRole('note');
  await expect(lesson).toContainText(test.info().project.use.hasTouch ? 'złote kółko' : 'WASD');
  const toy = page.getByRole('button', { name: /^Rzuć/ });
  const backpack = page.getByRole('button', { name: /^Plecak/ });
  for (const later of [toy, backpack, page.getByRole('progressbar', { name: /^Życie/ })]) {
    await expect(later).toBeHidden();
  }

  await walkTo(page, 1, 37);
  await expect(lesson).toContainText('pokazuje strzałka');
  await page.getByRole('button', { name: 'Mapa' }).click();
  const map = page.getByRole('dialog');
  await expect(map).toContainText('Misje: 0 z 11');
  await expect(map.locator('.map-pin:not(.house)')).toHaveCount(1);
  await page.keyboard.press('Escape');

  await walkTo(page, 3, 31);
  await page.getByRole('button', { name: 'Porozmawiaj z panią Haliną' }).click();
  await readToEnd(page);
  await page.getByRole('button', { name: 'Łatwiejsze' }).click();
  await expect(page.getByRole('status')).toContainText('Nowe w plecaku: Bańki mydlane');
  await expect(toy).toBeVisible();
  await expect(lesson).toBeHidden();
  await openBackpack(page);
  await expect(thing(page, 'Bumerang, do zdobycia')).toBeVisible();
  expect(problems).toEqual([]);
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 412, height: 803 },
]) {
  test(`the lesson fits at ${String(size.width)} pixels`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto('/graj.html');
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await createHero(page, 'Łucja');
    const lesson = page.locator('.lesson');
    await expect(lesson).toBeInViewport({ ratio: 1 });
    const box = await lesson.boundingBox();
    if (!box) throw new Error('There is no lesson on the screen');
    // The hero stands in the middle of the screen.
    expect(box.y > size.height / 2 + 32 || box.x > size.width / 2 + 16).toBe(true);
    const stick = await page.locator('.joystick').boundingBox();
    if (stick) expect(box.x).toBeGreaterThanOrEqual(stick.x + stick.width);
  });
}
