import { expect, test, type Page } from '@playwright/test';
import { openGame } from './backpack';
import { enterCity, playerPosition } from './city';
import { answer, goTo, HALINA, readToEnd, talk, use } from './quest';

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

    await answer(page, ['3:15']);
    await expect(page.getByRole('alert')).toContainText('Jeszcze nie');
    await page.getByRole('button', { name: 'Podpowiedź' }).click();
    await expect(page.getByText('Sprawdź, czy świadkowie to potwierdzają')).toBeVisible();
    await answer(page, ['3:00']);
    await expect(page.getByRole('heading', { name: 'Dobrze!' })).toBeVisible();
    await page.getByRole('button', { name: 'Dalej' }).click();

    // Halina asks the next question at once.
    await readToEnd(page);
    await page.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
    await answer(page, ['Ktoś przebrany']);
    await expect(page.getByText('w dwóch miejscach naraz')).toBeVisible();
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
    await expect(page.getByText('W środku ktoś chichocze')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(task).toContainText('zdejmij maski');

    await page.reload();
    await page.getByRole('button', { name: 'Graj dalej' }).click();
    await expect(task).toContainText('zdejmij maski');
    expect(problems).toEqual([]);
  });

  test('can be finished on the harder level', async ({ page }) => {
    await meet(page, 'Trudniejsze');
    await hearWitnesses(page);
    await answer(page, ['zegar stanął o 3:00']);
    await page.getByRole('button', { name: 'Dalej' }).click();
    await readToEnd(page);
    await page.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
    await answer(page, ['Olek był', 'Pomylił imię']);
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
    const hint = page.getByRole('button', { name: 'Podpowiedź' });
    while (await hint.isEnabled()) await hint.click();
    await expect(page.getByText('Za trudne? Łatwiejsze zagadki włączysz w plecaku')).toBeVisible();
    await page.getByRole('button', { name: 'Wrócę później' }).click();
    const window = await openGame(page);
    await window.getByRole('button', { name: 'Zagadki: trudniejsze' }).click();
    await window.getByRole('button', { name: 'Zmień na łatwiejsze' }).click();
    await window.getByRole('button', { name: 'Wróć do gry' }).click();
    await talk(page, 'Porozmawiaj z panią Haliną');
    await expect(page.getByLabel('3:00')).toBeVisible();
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

  for (const size of [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
  ]) {
    test(`keeps the hero and the joystick clear at ${String(size.width)} pixels`, async ({
      page,
    }) => {
      await page.setViewportSize(size);
      await enterCity(page);
      await goTo(page, ...HALINA);
      const box = await page
        .getByRole('button', { name: 'Porozmawiaj z panią Haliną' })
        .boundingBox();
      if (!box) throw new Error('The button is not on the screen');
      // The hero stands in the middle of the screen, so nothing may reach that high.
      expect(box.y).toBeGreaterThan(size.height / 2 + 16);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
      const stick = await page.locator('.joystick').boundingBox();
      if (!stick) return;
      const apart = box.y + box.height <= stick.y || box.x >= stick.x + stick.width;
      expect(apart).toBe(true);
    });
  }
});
