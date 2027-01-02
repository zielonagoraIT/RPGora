import { expect, test } from '@playwright/test';
import { findThing, openBackpack } from './backpack';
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
  await expect(await findThing(page, 'Bumerang, do zdobycia')).toBeVisible();
  expect(problems).toEqual([]);
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 412, height: 803 },
  // An iPad mini, a common iPad held sideways and a large one
  { width: 744, height: 1133 },
  { width: 1180, height: 820 },
  { width: 1024, height: 1366 },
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
    // On a tablet the words stand right beside the joystick they speak of.
    if (stick && size.width > 704) expect(box.x - stick.x - stick.width).toBeLessThan(40);
  });
}

test('advice follows what the player uses', async ({ page }) => {
  const touch = test.info().project.use.hasTouch ?? false;
  // A small phone leaves these words out.
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/graj.html');
  const [fingers, keys] = [page.getByText('położysz palec'), page.getByText('strzałki lub WASD')];
  await expect(touch ? fingers : keys).toBeVisible();
  await expect(touch ? keys : fingers).toHaveCount(0);

  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await createHero(page, 'Łucja');
  const lesson = page.getByRole('note');
  await expect(lesson).toContainText(touch ? 'złote kółko' : 'WASD');
  // A tablet with a keyboard: one step with a key, and the words are about keys.
  await page.keyboard.press('ArrowUp', { delay: 100 });
  await expect(lesson).toContainText('WASD');
});
