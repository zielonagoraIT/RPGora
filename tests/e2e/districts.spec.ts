import { expect, test, type Page } from '@playwright/test';
import { enterCity, playerPosition } from './city';
import { goTo, talk } from './quest';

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
  await goTo(page, 174, -56);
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
  await takeBus(page, 'Drzewna');
  await expect(player(page)).toHaveAttribute('data-player', '202,66');
  await expect(page.getByRole('region', { name: 'Zadanie' })).toContainText('Pani Halina');
  expect(problems).toEqual([]);
});

test('the bus gets there also when the map of the district comes late', async ({ page }) => {
  await enterCity(page);
  await goTo(page, 174, -56);
  let requests = 0;
  await page.route('**/city/wine-hill.json', async (route) => {
    requests += 1;
    if (requests === 1) await route.fulfill({ status: 503, body: '' });
    else await route.continue();
  });
  await takeBus(page, 'Palmiarnia');
  await expect(player(page)).toHaveAttribute('data-player', '528,168', { timeout: 15_000 });
});

test('the bus goes to every stop in the old town', async ({ page }) => {
  await enterCity(page);
  await goTo(page, 174, -56);
  for (const [stop, place] of [
    ['Drzewna', '202,66'],
    ['Śródmieście', '-96,-372'],
    ['Kupiecka', '252,-84'],
    ['Stare Miasto', '29,111'],
  ] as const) {
    await takeBus(page, new RegExp(`^${stop}`));
    await expect(player(page)).toHaveAttribute('data-player', place);
  }
});

test('a postcard from another district opens a shortcut there', async ({ page }) => {
  await enterCity(page);
  await goTo(page, 546, 50);
  await expect(page.getByRole('dialog')).toContainText('Palmiarnia');
  await page.getByRole('button', { name: 'Do albumu' }).click();
  for (const [name, place] of [
    ['Stary Rynek', '2,33'],
    ['Palmiarnia', '546,50'],
  ] as const) {
    await page.getByRole('button', { name: 'Skróty' }).click();
    const way = page.getByRole('dialog').getByRole('button', { name });
    await expect(way).toContainText('autobusem na');
    await way.click();
    await expect(player(page)).toHaveAttribute('data-player', place);
  }
});

test('the scooter goes on and off, and is quicker than running', async ({ page }) => {
  await enterCity(page);
  const scooter = page.getByRole('button', { name: 'Hulajnoga' });
  await expect(scooter).toHaveAttribute('aria-pressed', 'false');

  /** How long 25 tiles east along an empty street take, counted inside the page. */
  const timeOf = async (): Promise<number> => {
    await goTo(page, 528, 170);
    if (riding) await scooter.click();
    await expect(scooter).toHaveAttribute('aria-pressed', String(riding));
    return page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const send = (type: string) =>
            document.body.dispatchEvent(
              new KeyboardEvent(type, { code: 'ArrowRight', bubbles: true }),
            );
          const began = performance.now();
          const timer = setInterval(() => {
            const x = Number(
              document.querySelector<HTMLElement>('#game')?.dataset.player?.split(',')[0],
            );
            if (x < 528 + 25) return;
            clearInterval(timer);
            send('keyup');
            resolve(performance.now() - began);
          }, 10);
          send('keydown');
        }),
    );
  };
  let riding = false;
  const running = await timeOf();
  riding = true;
  expect(await timeOf()).toBeLessThan(running * 0.85);

  await page.keyboard.press('KeyH');
  await expect(scooter).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(scooter).toBeHidden();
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
    for (const name of ['Skróty', 'Plecak', 'Hulajnoga', 'Menu']) {
      const button = page.getByRole('button', { name });
      await expect(button).toBeInViewport({ ratio: 1 });
      const box = await button.boundingBox();
      expect(box?.x, name).toBeGreaterThanOrEqual(goal.x + goal.width);
    }
  }
});
