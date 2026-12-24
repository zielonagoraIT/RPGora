import { expect, test, type Page } from '@playwright/test';
import { enterCity, playerPosition } from './city';

interface Saved {
  place: { x: number; y: number };
}

/**
 * Puts the hero next to a place by editing the save, because walking there takes a minute.
 * A unit test checks that every place can be reached on foot.
 */
async function goTo(page: Page, x: number, y: number): Promise<void> {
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

/** Uses the place next to the hero and reads to the last line. */
async function use(page: Page, action: string): Promise<void> {
  await page.getByRole('button', { name: action }).click();
  const next = page.getByRole('dialog').getByRole('button', { name: 'Dalej' });
  while (await next.isVisible()) await next.click();
}

async function talk(page: Page, action: string): Promise<void> {
  await use(page, action);
  await page.getByRole('button', { name: 'Zamknij' }).click();
}

async function answer(page: Page, options: readonly string[]): Promise<void> {
  for (const option of options) await page.getByLabel(option).check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
}

const HALINA = [3, 31] as const;

async function meet(page: Page, level: string): Promise<void> {
  await enterCity(page);
  await goTo(page, ...HALINA);
  await use(page, 'Porozmawiaj z panią Haliną');
  await page.getByRole('button', { name: level }).click();
}

async function hearWitnesses(page: Page): Promise<void> {
  await goTo(page, -18, 14);
  await talk(page, 'Porozmawiaj z panią Zofią');
  await goTo(page, -6, -40);
  await talk(page, 'Porozmawiaj z panem Markiem');
  await goTo(page, 17, 6);
  await talk(page, 'Porozmawiaj z Olkiem');
  await goTo(page, ...HALINA);
  await talk(page, 'Porozmawiaj z panią Haliną');
}

test.describe('the clock quest', () => {
  test.slow();

  test('can be finished up to the tower door on the easier level', async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    const task = page.getByRole('region', { name: 'Zadanie' });

    await meet(page, 'Łatwiejsze');
    await expect(task).toContainText('Ustal, o której stanął zegar.');
    await hearWitnesses(page);

    await answer(page, ['10:30']);
    await expect(page.getByRole('alert')).toContainText('Jeszcze nie');
    await page.getByRole('button', { name: 'Podpowiedź' }).click();
    await expect(page.getByText('Każdy z tych zegarków trzeba poprawić')).toBeVisible();
    await answer(page, ['10:15']);
    await expect(page.getByRole('heading', { name: 'Dobrze!' })).toBeVisible();
    await page.getByRole('button', { name: 'Dalej' }).click();

    // The message arrives by itself, and waits in the phone when the player leaves it.
    await page.getByRole('button', { name: 'Wrócę później' }).click();
    await page.getByRole('button', { name: 'Otwórz telefon' }).click();
    await answer(page, ['5 minut', 'Podaj hasło', 'ratvsz']);
    await expect(page.getByText('8080')).toBeVisible();
    await page.getByRole('button', { name: 'Dalej' }).click();

    await goTo(page, 66, 74);
    await use(page, 'Przeczytaj tablicę');
    await page.getByRole('button', { name: 'Zamknij' }).click();
    await goTo(page, 68, 74);
    await talk(page, 'Podejdź do drzwi');
    await page.getByLabel('Rok').fill('1487');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Zamek klika.')).toBeVisible();
    await page.getByRole('button', { name: 'Dalej' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Dalej' }).click();
    await expect(page.getByText('Ciąg dalszy nastąpi! Kolejna część')).toBeVisible();
    await page.getByRole('button', { name: 'Zamknij' }).click();
    await expect(task).toContainText('Drzwi wieży są otwarte.');

    await page.reload();
    await page.getByRole('button', { name: 'Graj dalej' }).click();
    await expect(task).toContainText('Drzwi wieży są otwarte.');
    expect(problems).toEqual([]);
  });

  test('can be finished on the harder level', async ({ page }) => {
    await meet(page, 'Trudniejsze');
    await hearWitnesses(page);
    await page.getByLabel('Godzina i minuty').fill('1015');
    await page.getByRole('button', { name: 'Sprawdź' }).click();
    await page.getByRole('button', { name: 'Dalej' }).click();
    await answer(page, ['5 minut', 'Potwierdź swoje hasło', '1000 zł', 'kontopomoc', 'dorosłemu']);
    await page.getByRole('button', { name: 'Dalej' }).click();

    await goTo(page, 66, 74);
    await page.getByRole('button', { name: 'Przeczytaj tablicę' }).click();
    await expect(page.getByText('MCDLXXXVII')).toBeVisible();
    await page.keyboard.press('Escape');
    await goTo(page, 68, 74);
    await talk(page, 'Podejdź do drzwi');
    await page.getByLabel('Rok').fill('1487');
    await page.getByRole('button', { name: 'Sprawdź' }).click();
    await expect(page.getByText('Zamek klika.')).toBeVisible();
  });

  test('lets the player change the level of a puzzle', async ({ page }) => {
    await meet(page, 'Trudniejsze');
    await hearWitnesses(page);
    await page.getByRole('button', { name: 'Zmień zagadki na łatwiejsze' }).click();
    await expect(page.getByLabel('10:15')).toBeVisible();
    await expect(page.getByText('śpieszy się o 15 minut')).toBeVisible();
  });

  test('talks with the keyboard and stands still meanwhile', async ({ page }) => {
    await enterCity(page);
    await goTo(page, ...HALINA);
    await page.keyboard.press('KeyE');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(600);
    await page.keyboard.up('ArrowLeft');
    expect(await playerPosition(page)).toEqual({ x: HALINA[0], y: HALINA[1] });

    await page.keyboard.press('Escape');
    // The city wakes up when the window has left the page, not when it stops being visible.
    await expect(page.locator('dialog')).toHaveCount(0);
    await page.keyboard.down('ArrowLeft');
    await expect.poll(async () => (await playerPosition(page)).x).toBeLessThan(HALINA[0]);
    await page.keyboard.up('ArrowLeft');
  });

  test('does not walk while a button is being pressed', async ({ page }) => {
    await enterCity(page);
    await goTo(page, ...HALINA);
    await page.getByRole('button', { name: 'Porozmawiaj z panią Haliną' }).hover();
    await page.mouse.down();
    await page.waitForTimeout(600);
    expect(await playerPosition(page)).toEqual({ x: HALINA[0], y: HALINA[1] });
    await page.mouse.up();
    await expect(page.getByRole('dialog')).toBeVisible();
  });

  test('fits its windows on small screens', async ({ page }) => {
    await meet(page, 'Trudniejsze');
    await hearWitnesses(page);
    for (const size of [
      { width: 320, height: 568 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(size);
      const check = page.getByRole('button', { name: 'Sprawdź' });
      await check.scrollIntoViewIfNeeded();
      await expect(check).toBeInViewport({ ratio: 1 });
      const sideways = await page
        .getByRole('dialog')
        .evaluate((dialog) => dialog.scrollWidth > dialog.clientWidth);
      expect(sideways).toBe(false);
    }
  });
});
