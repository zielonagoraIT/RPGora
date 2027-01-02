import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { openBackpack, openGame, openHero } from './backpack';
import { createHero, enterCity, playerPosition, skipLesson } from './city';

/** The hero as drawn on the page, for comparing one look with another. */
function portrait(page: Page): Promise<string> {
  return page
    .locator('canvas.portrait')
    .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
}

/** Presses the file button and picks a file with this content. */
async function openSaveFile(page: Page, content: string | Buffer): Promise<void> {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Wczytaj z pliku' }).click();
  await (
    await chooser
  ).setFiles({
    name: 'zapis.json',
    mimeType: 'application/json',
    buffer: Buffer.from(content),
  });
}

test.beforeEach(async ({ page }) => {
  await page.goto('/graj.html');
});

test.describe('hero creation', () => {
  test('changes the picture with every kind of choice', async ({ page }) => {
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    // Fixes the look first, because the creator starts with a random one.
    for (const group of await page.getByRole('group').all()) {
      await group.getByRole('radio').first().check({ force: true });
    }

    for (const [group, option] of [
      ['Skóra', 'Brązowa'],
      ['Fryzura', 'Długa'],
      ['Kolor włosów', 'Różowy'],
      ['Koszulka', 'Żółta'],
      ['Spodnie', 'Czarne'],
    ] as const) {
      const before = await portrait(page);
      await page
        .getByRole('group', { name: group })
        .getByRole('radio', { name: option, exact: true })
        .check({ force: true });
      expect(await portrait(page)).not.toBe(before);
    }

    const front = await portrait(page);
    await page.getByRole('button', { name: 'Obróć' }).click();
    expect(await portrait(page)).not.toBe(front);
  });

  test('explains what is wrong with a name', async ({ page }) => {
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await page.getByRole('button', { name: 'Dalej' }).click();
    const name = page.getByLabel('Imię bohatera');
    await page.getByRole('button', { name: 'Dalej' }).click();
    await expect(page.getByRole('alert')).toHaveText('Imię musi mieć co najmniej 2 znaki.');
    await expect(name).toBeFocused();

    await name.fill('Łucja');
    await expect(page.getByRole('alert')).toBeHidden();
    await name.press('Enter');
    await expect(page.getByText('3 z 3')).toBeVisible();
  });

  test('goes back one screen at a time and keeps every choice', async ({ page }) => {
    const back = page.getByRole('button', { name: 'Wróć' });
    const next = page.getByRole('button', { name: 'Dalej' });
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await expect(page.getByText('1 z 3')).toBeVisible();
    await page.getByRole('radio', { name: 'Długa' }).check({ force: true });
    const look = await portrait(page);
    await next.click();
    await page.getByLabel('Imię bohatera').fill('Łucja');
    await next.click();
    await page.getByRole('button', { name: 'Energia: dodaj punkt' }).click();

    await back.click();
    await expect(page.getByLabel('Imię bohatera')).toHaveValue('Łucja');
    await back.click();
    await expect(page.getByRole('radio', { name: 'Długa' })).toBeChecked();
    expect(await portrait(page)).toBe(look);
    await next.click();
    await next.click();
    await expect(page.getByRole('group', { name: 'Energia' })).toContainText('2 z 5');
    await expect(page.getByRole('status')).toHaveText('Punkty do rozdania: 2');

    await back.click();
    await back.click();
    await back.click();
    await expect(page.getByRole('button', { name: 'Nowa gra' })).toBeVisible();
  });

  test('shares out three points', async ({ page }) => {
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await page.getByRole('button', { name: 'Dalej' }).click();
    await page.getByLabel('Imię bohatera').fill('Łucja');
    await page.getByRole('button', { name: 'Dalej' }).click();
    const points = page.getByRole('status');
    const add = page.getByRole('button', { name: 'Siła: dodaj punkt' });
    await add.click();
    await add.click();
    // A new hero stops at three, and the keyboard focus stays in the row.
    await expect(add).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Siła: zabierz punkt' })).toBeFocused();
    await expect(points).toHaveText('Punkty do rozdania: 1');

    // Only the statistic touched last is described.
    await expect(page.getByText('najwyżej 3 z 5')).toBeVisible();
    await page.getByRole('button', { name: 'Wytrzymałość', exact: true }).click();
    await expect(page.getByText('Masz więcej życia')).toBeVisible();
    await page.getByRole('button', { name: 'Siła: zabierz punkt' }).click();
    await expect(points).toHaveText('Punkty do rozdania: 2');
    await page.getByRole('button', { name: 'Wytrzymałość: dodaj punkt' }).click();
    await page.getByRole('button', { name: 'Energia: dodaj punkt' }).click();
    await expect(points).toHaveText('Wszystkie punkty rozdane.');
    await page.getByRole('button', { name: 'Gotowe' }).click();
    await skipLesson(page);
    const window = await openHero(page);
    await expect(window.getByRole('button', { name: 'Siła' })).toContainText('2 z 5');
  });

  test('can be reached in full on small screens', async ({ page }) => {
    const sizes = [
      { width: 320, height: 568 },
      { width: 568, height: 320 },
      { width: 844, height: 390 },
    ];
    const fits = async (button: string): Promise<void> => {
      for (const size of sizes) {
        await page.setViewportSize(size);
        const last = page.getByRole('button', { name: button });
        await expect(last).toBeInViewport({ ratio: 1 });
        const isCut = await page
          .locator('.panel')
          .evaluate(
            (panel) =>
              panel.scrollWidth > panel.clientWidth || panel.scrollHeight > panel.clientHeight,
          );
        expect(isCut, `${button}, ${String(size.width)}`).toBe(false);
      }
    };
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await fits('Dalej');
    await page.getByRole('button', { name: 'Dalej' }).click();
    await page.getByLabel('Imię bohatera').fill('Łucja');
    await fits('Dalej');
    await page.getByRole('button', { name: 'Dalej' }).click();
    await fits('Gotowe');
  });
});

test.describe('saved game', () => {
  test('is offered again after the page is reopened', async ({ page }) => {
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await createHero(page, 'Łucja');
    await skipLesson(page);
    await page.reload();

    await expect(page.getByText('Łucja')).toBeVisible();
    await page.getByRole('button', { name: 'Graj dalej' }).click();
    const window = await openBackpack(page);
    await expect(window.getByRole('heading', { name: 'Łucja' })).toBeVisible();
  });

  test('puts the hero back on the same tile', async ({ page }) => {
    await enterCity(page);
    await page.keyboard.down('ArrowLeft');
    await expect.poll(async () => (await playerPosition(page)).x).toBeLessThan(0);
    await page.keyboard.up('ArrowLeft');
    // The step already begun ends within a sixth of a second.
    await page.waitForTimeout(400);
    const before = await playerPosition(page);

    await page.reload();
    await page.getByRole('button', { name: 'Graj dalej' }).click();
    await expect(page.locator('#game')).toHaveAttribute(
      'data-player',
      `${String(before.x)},${String(before.y)}`,
    );
  });

  test('is not replaced without a warning', async ({ page }) => {
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await createHero(page, 'Łucja');
    await page.reload();

    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await expect(page.getByText('bohater ma na imię Łucja')).toBeVisible();
    await page.getByRole('button', { name: 'Wróć' }).click();
    await expect(page.getByRole('button', { name: 'Graj dalej' })).toBeVisible();

    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await page.getByRole('button', { name: 'Zastąp zapis' }).click();
    await createHero(page, 'Olek');
    await page.reload();
    await expect(page.getByText('Olek')).toBeVisible();
  });

  test('moves to another browser through a file', async ({ page, browser }) => {
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await createHero(page, 'Łucja');
    await skipLesson(page);
    const window = await openGame(page);
    await window.getByRole('button', { name: 'Zapis gry' }).click();
    const downloading = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Pobierz kopię do pliku' }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^rpgora-zapis-\d{4}-\d{2}-\d{2}\.json$/);
    const copy = await readFile(await download.path());

    const elsewhere = await browser.newContext();
    const otherPage = await elsewhere.newPage();
    await otherPage.goto(page.url());
    await openSaveFile(otherPage, copy);
    const there = await openBackpack(otherPage);
    await expect(there.getByRole('heading', { name: 'Łucja' })).toBeVisible();
    await elsewhere.close();
  });

  test('refuses a file that is not a save', async ({ page }) => {
    await openSaveFile(page, 'to nie jest zapis');
    await expect(page.getByRole('alert')).toContainText('To nie jest zapis gry ani przygoda');
    await expect(page.getByRole('button', { name: 'Nowa gra' })).toBeVisible();
  });

  test('warns when the browser refuses to keep it', async ({ page }) => {
    await page.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error('blocked for this test');
      };
    });
    await page.reload();
    await page.getByRole('button', { name: 'Nowa gra' }).click();
    await createHero(page, 'Łucja');
    await expect(page.getByRole('alert')).toContainText('nie pozwala zapisać gry');
  });
});
