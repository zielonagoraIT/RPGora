import { expect, test, type Page } from '@playwright/test';
import { enterCity, playerPosition } from './city';
import { takeShortcut, goTo, talk } from './quest';

const player = (page: Page) => page.locator('#game');

async function takeBus(page: Page, to: string | RegExp): Promise<void> {
  await page.getByRole('button', { name: 'Poczekaj na autobus' }).click();
  await page.getByRole('dialog').getByRole('button', { name: to }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
}

test('the bus goes to Wine Hill and back', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${String(response.status())} ${response.url()}`);
  });
  await enterCity(page);
  await goTo(page, 29, 111);
  await takeBus(page, 'Palmiarnia');
  await expect(player(page)).toHaveAttribute('data-player', '528,168');
  await expect(page.getByText('Dzielnica: Wzgórze Winne.')).toBeVisible();
  // The quest is in the old town, so the way leads to the stop.
  await expect(page.getByRole('region', { name: 'Zadanie' })).toContainText('Przystanek');

  await page.keyboard.down('ArrowDown');
  await expect.poll(async () => (await playerPosition(page)).y).toBeGreaterThan(169);
  await page.keyboard.up('ArrowDown');

  // The game goes on in the same district after a break.
  await goTo(page, 529, 46);
  await talk(page, 'Porozmawiaj z panią Klarą');
  await goTo(page, 528, 168);
  await takeBus(page, /^Stare Miasto/);
  await expect(player(page)).toHaveAttribute('data-player', '29,111');
  await expect(page.getByRole('region', { name: 'Zadanie' })).toContainText('Pani Halina');
  expect(problems).toEqual([]);
});

test('the bus gets there also when the map of the district comes late', async ({ page }) => {
  await enterCity(page);
  await goTo(page, 29, 111);
  let requests = 0;
  await page.route('**/city/wine-hill.json?*', async (route) => {
    requests += 1;
    if (requests === 1) await route.fulfill({ status: 503, body: '' });
    else await route.continue();
  });
  await takeBus(page, 'Palmiarnia');
  await expect(player(page)).toHaveAttribute('data-player', '528,168', { timeout: 15_000 });
});

test('the bus joins both stops in the old town', async ({ page }) => {
  await enterCity(page);
  await goTo(page, 29, 111);
  await takeBus(page, 'Konkatedra');
  await expect(player(page)).toHaveAttribute('data-player', '174,-56');
  await takeBus(page, /^Stare Miasto/);
  await expect(player(page)).toHaveAttribute('data-player', '29,111');
});

for (const { closed, start } of [
  { closed: { x: 202, y: 66 }, start: '2,33' },
  { closed: { x: 620, y: 150 }, start: '528,170' },
]) {
  test(`a game saved on closed ground at ${String(closed.x)},${String(closed.y)} goes on from the start of the district`, async ({
    page,
  }) => {
    await enterCity(page);
    await page.evaluate((at) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      const place = { ...at, facing: 'down' };
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, place }));
    }, closed);
    await page.reload();
    await page.getByRole('button', { name: 'Graj dalej' }).click();
    await expect(player(page)).toHaveAttribute('data-player', start);
  });
}

test('a postcard from another district opens a shortcut there', async ({ page }) => {
  await enterCity(page);
  await goTo(page, 546, 50);
  await expect(page.getByRole('dialog')).toContainText('Palmiarnia');
  await page.getByRole('button', { name: 'Do kolekcji' }).click();
  for (const [name, district, place] of [
    ['Stary Rynek', 'Stare Miasto', '2,33'],
    ['Palmiarnia', 'Wzgórze Winne', '546,50'],
  ] as const) {
    await takeShortcut(page, name, district);
    await expect(player(page)).toHaveAttribute('data-player', place);
  }
});

test('the skateboard goes on and off, and is quicker than running', async ({ page }) => {
  await page.clock.install();
  await enterCity(page);
  const skateboard = page.getByRole('button', { name: 'Deskorolka' });
  await expect(skateboard).toHaveAttribute('aria-pressed', 'false');

  /** How many tiles east along an empty lawn two seconds take, by a clock that never lags. */
  const tilesIn2s = async (riding: boolean): Promise<number> => {
    await goTo(page, 520, -58);
    if (riding) await skateboard.click();
    await expect(skateboard).toHaveAttribute('aria-pressed', String(riding));
    // The page's time runs ahead of ours after the first ride.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 10_000);
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(2000);
    const { x } = await playerPosition(page);
    await page.keyboard.up('ArrowRight');
    await page.clock.resume();
    return x - 520;
  };
  const onFoot = await tilesIn2s(false);
  expect(await tilesIn2s(true)).toBeGreaterThan(onFoot * 1.2);

  await page.keyboard.press('KeyH');
  await expect(skateboard).toHaveAttribute('aria-pressed', 'false');
});

test('the buttons leave room for the goal on small screens', async ({ page }) => {
  await enterCity(page);
  for (const size of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size);
    const goal = await page.getByRole('region', { name: 'Zadanie' }).boundingBox();
    if (!goal) throw new Error('There is no goal on the screen');
    for (const name of ['Plecak', 'Deskorolka']) {
      const button = page.getByRole('button', { name });
      await expect(button).toBeInViewport({ ratio: 1 });
      const box = await button.boundingBox();
      expect(box?.x, name).toBeGreaterThanOrEqual(goal.x + goal.width);
    }
  }
});
