import { expect, test, type Page } from '@playwright/test';
import { enterCity } from './city';
import { goTo } from './quest';

const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });
const openMap = (page: Page) => page.getByRole('button', { name: 'Mapa' }).click();
const map = (page: Page) => page.getByRole('dialog');

test('the map lets the player choose what the arrow leads to', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${String(response.status())} ${response.url()}`);
  });
  await enterCity(page);
  await expect(task(page)).toContainText('Pani Halina');

  await openMap(page);
  const clock = map(page).getByRole('button', { name: /Zegar, który zgubił/ });
  const cellar = map(page).getByRole('button', { name: /Duchy w piwnicy/ });
  await expect(clock).toHaveAttribute('aria-pressed', 'true');
  await expect(map(page)).toContainText('Misje: 0 z 11');
  await cellar.click();
  await expect(cellar).toHaveAttribute('aria-pressed', 'true');
  await expect(clock).toHaveAttribute('aria-pressed', 'false');
  // Touching only tells about it. The golden button changes where the arrow leads.
  await expect(clock).toHaveClass(/chosen/);
  await map(page).getByRole('button', { name: 'Prowadź' }).click();
  await expect(cellar).toHaveClass(/chosen/);
  await map(page).getByRole('button', { name: 'Idziemy!' }).click();
  await expect(task(page)).toContainText('Pan Wit');

  // The choice is part of the save.
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(task(page)).toContainText('Pan Wit');

  await openMap(page);
  await map(page)
    .getByRole('button', { name: /Skrzynki z zagadkami/ })
    .click();
  await map(page).getByRole('button', { name: 'Prowadź' }).click();
  await page.keyboard.press('Escape');
  await expect(task(page)).toContainText('Skrzynka');
  expect(problems).toEqual([]);
});

test('both maps show the sign of every wine cellar', async ({ page }) => {
  await enterCity(page);
  await expect(page.locator('.minimap .cellar-sign')).toHaveCount(6);
  await openMap(page);
  const signs = map(page).locator('.map-stage .cellar-sign');
  await expect(signs).toHaveCount(6);
  // Small, so that it does not hide the streets.
  expect((await signs.first().boundingBox())?.height).toBeLessThan(40);
  const isDrawn = (sign: Element) => sign instanceof HTMLImageElement && sign.naturalWidth > 0;
  await expect.poll(() => signs.first().evaluate(isDrawn)).toBe(true);
  await map(page).getByRole('button', { name: 'Wejście do piwnicy' }).first().click();
  await expect(map(page)).toContainText('Winogrona to wejścia do piwnic winiarskich.');
  await map(page).getByRole('button', { name: 'Wzgórze Winne' }).click();
  await expect(signs).toHaveCount(0);
});

test('no pin hides another one', async ({ page }) => {
  await enterCity(page);
  await openMap(page);
  const pins = map(page).locator('.map-pin');
  for (const zoom of ['Oddal mapę', 'Oddal mapę']) {
    const boxes = await pins.evaluateAll((all) =>
      all.map((pin) => {
        const { x, y, width } = pin.getBoundingClientRect();
        return { x: x + width / 2, y: y + width / 2 };
      }),
    );
    expect(boxes.length).toBeGreaterThan(8);
    boxes.forEach((one, index) => {
      for (const other of boxes.slice(index + 1)) {
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(28);
      }
    });
    await map(page).getByRole('button', { name: zoom }).click();
  }
});

test('a mission with a message to read has its pin by the hero', async ({ page }) => {
  await enterCity(page);
  await page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
    const quest = {
      level: 'easy',
      done: ['meet', 'witnesses', 'suspect'],
      visited: [],
      chosen: 'cellar',
    };
    localStorage.setItem('rpgora.save', JSON.stringify({ ...save, quest }));
  });
  await goTo(page, 2, 33);
  await openMap(page);
  await map(page)
    .getByRole('button', { name: /Zegar, który zgubił/ })
    .click();
  await map(page).getByRole('button', { name: 'Prowadź' }).click();
  await map(page).getByRole('button', { name: 'Idziemy!' }).click();
  await expect(page.getByRole('button', { name: 'Otwórz telefon' })).toBeVisible();
});

test('the map shows other districts, comes closer and goes away', async ({ page }) => {
  await enterCity(page);
  await page.keyboard.press('KeyM');
  const width = () =>
    map(page)
      .locator('.map-stage')
      .evaluate((stage) => stage.clientWidth);
  const usual = await width();
  await map(page).getByRole('button', { name: 'Przybliż mapę' }).click();
  expect(await width()).toBeGreaterThan(usual);
  await expect(map(page).getByRole('button', { name: 'Przybliż mapę' })).toBeDisabled();
  const away = map(page).getByRole('button', { name: 'Oddal mapę' });
  for (let step = 0; step < 3; step += 1) await away.click();
  await expect(away).toBeDisabled();
  expect(await width()).toBeLessThan(usual);

  await expect(map(page).getByText('Ty', { exact: true })).toBeVisible();
  await map(page).getByRole('button', { name: 'Wzgórze Winne' }).click();
  await expect(map(page).getByText('Ty', { exact: true })).toBeHidden();
  await expect(map(page).locator('.map-stop')).toHaveCount(1);
});

test('a hero can begin with the second quest', async ({ page }) => {
  await enterCity(page);
  await goTo(page, 20, 28);
  await page.getByRole('button', { name: 'Porozmawiaj z panem Witem' }).click();
  await expect(page.getByText('Dzień dobry, Łucja!')).toBeVisible();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Łatwiejsze' }).click();
  await page.getByLabel('Liczba szczurów').fill('4');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(task(page)).toContainText('wypędź duchy');
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 411, height: 800 },
]) {
  test(`the map and the arrow fit at ${String(size.width)} pixels`, async ({ page }) => {
    await page.setViewportSize(size);
    await enterCity(page);
    const box = await task(page).boundingBox();
    if (!box) throw new Error('There is no goal on the screen');
    // The hero stands in the middle of the screen.
    const clear = box.y + box.height < size.height / 2 - 32 || box.x + box.width < size.width / 2;
    expect(clear).toBe(true);
    await openMap(page);
    await expect(map(page).getByRole('button', { name: 'Idziemy!' })).toBeInViewport({ ratio: 1 });
    // Whatever is touched, everything about it is in view.
    const cut = await map(page).evaluate((dialog) => {
      const signs = [...dialog.querySelectorAll<HTMLElement>('.map-stage button')];
      const keys = signs.map(({ dataset }) => dataset.key ?? '');
      return keys.filter((key) => {
        dialog.querySelector<HTMLElement>(`[data-key="${key}"]`)?.click();
        return [dialog, ...dialog.querySelectorAll('.window-body, .info')].some(
          (part) => part.scrollHeight > part.clientHeight || part.scrollWidth > part.clientWidth,
        );
      });
    });
    expect(cut).toEqual([]);
  });
}
