import { expect, test, type Page } from '@playwright/test';
import { adventurePrompt } from '../../src/content/adventure-prompt';
import { exampleAdventure } from '../example-adventure';
import { enterCity } from './city';

async function openFile(page: Page, text: string): Promise<void> {
  await page.locator('input[type=file]').setInputFiles({
    name: 'przygoda.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
}

const withTitle = (title: string): string => JSON.stringify({ ...exampleAdventure(), title });

test.beforeEach(async ({ page }) => {
  await page.goto('/graj.html#przygoda');
});

test('an adventure shows its answers only after a warning', async ({ page }) => {
  await openFile(page, JSON.stringify(exampleAdventure()));
  await expect(page.getByRole('heading', { name: 'Jabłka dla wszystkich' })).toBeVisible();
  await expect(page.getByText('Przygoda spoza RPGóry')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zacznij' })).toBeFocused();
  await expect(page.locator('.panel')).toBeInViewport({ ratio: 1 });

  await page.getByRole('button', { name: 'O przygodzie' }).click();
  const about = page.getByRole('dialog');
  await expect(about.getByText('Hela, sadowniczka: Ratusz')).toBeVisible();
  await expect(about.getByText('nie zaglądaj')).toBeVisible();
  await expect(about.getByText('Liczba jabłek: 15')).toHaveCount(0);

  await about.getByRole('button', { name: 'Pokaż odpowiedzi' }).click();
  await expect(about.getByText('Liczba jabłek: 15')).toBeVisible();
  await about.getByRole('button', { name: 'Wróć' }).click();
  await expect(about).toHaveCount(0);
});

test('a file with mistakes says what to correct', async ({ page }) => {
  await openFile(page, withTitle('Wejdź na zla-strona.pl'));
  await expect(page.getByText('title: usuń adres strony')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Zacznij' })).toHaveCount(0);

  await openFile(page, withTitle('Poprawiona'));
  await expect(page.getByRole('heading', { name: 'Poprawiona' })).toBeVisible();
});

test('markup in a file stays plain text', async ({ page }) => {
  await openFile(page, withTitle('<img src=x onerror=alert(1)>'));
  await expect(page.getByRole('heading', { name: '<img src=x' })).toBeVisible();
  await expect(page.locator('.panel img')).toHaveCount(0);
});

test('one button on the title screen opens saves and adventures', async ({ page }) => {
  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page.getByRole('button', { name: 'Wczytaj z pliku' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Wróć do przygody' })).toHaveCount(0);

  await openFile(page, withTitle('Wejdź na zla-strona.pl'));
  await expect(page.getByText('title: usuń adres strony')).toBeVisible();
  await page.getByRole('button', { name: 'Wróć' }).click();

  await openFile(page, withTitle('Z ekranu startowego'));
  await expect(page.getByRole('heading', { name: 'Z ekranu startowego' })).toBeVisible();
  await expect(page.getByText('Przygoda spoza RPGóry')).toBeVisible();
});

test('the title screen leads back to an unfinished adventure and keeps the saved game', async ({
  page,
}) => {
  await enterCity(page, 'Ola');
  const before = await page.evaluate(() => localStorage.getItem('rpgora.save'));
  await page.goto('/graj.html?again');
  await openFile(page, withTitle('Na dwa razy'));
  await page.getByRole('button', { name: 'Zacznij' }).click();
  await page.getByRole('button', { name: 'Gram solo' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);

  await page.goto('/graj.html?later');
  await page.getByRole('button', { name: 'Wróć do przygody' }).click();
  await expect(page.getByText('Masz zaczętą przygodę: „Na dwa razy”')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('rpgora.save'))).toBe(before);
});

test('an adult copies the prompt, pastes the answer and saves a file for the class', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'Stwórz przygodę' }).click();
  await page.getByRole('button', { name: 'Skopiuj prompt' }).click();
  await expect(page.getByText('Skopiowane.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(adventurePrompt);

  const answer = page.getByLabel('Odpowiedź AI');
  await answer.fill(withTitle('Napisz na ala@example.com'));
  await page.getByRole('button', { name: 'Sprawdź przygodę' }).click();
  await expect(page.getByText('title: usuń adres strony')).toBeVisible();
  await page.getByRole('button', { name: 'Wklej poprawioną' }).click();

  await answer.fill(`Oto plik:\n${withTitle('Poprawiona')}`);
  await page.getByRole('button', { name: 'Sprawdź przygodę' }).click();
  await expect(page.getByRole('heading', { name: 'Poprawiona' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Zapisz plik' }).click();
  const path = await (await download).path();
  await page.getByRole('button', { name: 'Wróć' }).click();
  await page.goto('/graj.html?again#przygoda');
  await page.locator('input[type=file]').setInputFiles(path);
  await expect(page.getByRole('heading', { name: 'Poprawiona' })).toBeVisible();
});
