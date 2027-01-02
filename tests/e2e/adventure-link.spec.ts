import { expect, test, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { adventurePlaces } from '../../src/content/adventure';
import { parseAdventure } from '../../src/core/adventure';
import { signAdventure } from '../../src/core/adventure-link';
import { contactAddress } from '../../src/content/contact';
import { exampleAdventure } from '../example-adventure';
import { createTeacherCode, type TeacherCode } from '../teacher-code';

let teacher: TeacherCode;

/** A list with codes made for the tests. No real code can be used here: this file is public. */
async function allow(page: Page, keys: readonly string[]): Promise<void> {
  await page.route('**/teacher-keys.json', (route) => route.fulfill({ json: { keys } }));
}

test.beforeAll(async () => {
  teacher = await createTeacherCode();
});

async function makeLink(page: Page): Promise<string> {
  await page.goto('/graj.html#przygoda');
  await page.getByRole('button', { name: 'Stwórz przygodę' }).click();
  await page.getByLabel('Odpowiedź AI').fill(JSON.stringify(exampleAdventure()));
  await page.getByRole('button', { name: 'Sprawdź przygodę' }).click();
  await page.getByRole('button', { name: 'Zrób link' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('link', { name: 'Napisz do nas po kod' }).click();
  await expect(dialog.getByRole('link', { name: contactAddress() })).toBeVisible();
  const make = dialog.getByRole('button', { name: 'Zrób link' });
  await dialog.getByLabel('Kod nauczyciela').fill('pomyłka');
  await make.click();
  await expect(dialog.getByText('W kodzie jest błąd')).toBeVisible();
  await dialog.getByLabel('Kod nauczyciela').fill(teacher.code);
  await make.click();
  return dialog.getByLabel('Link do przygody').inputValue();
}

test('a teacher makes a link, and a pupil plays from it and comes back later', async ({
  page,
  browser,
}) => {
  await allow(page, [teacher.key]);
  const link = await makeLink(page);

  const context = await browser.newContext();
  const pupil = await context.newPage();
  await allow(pupil, [teacher.key]);
  await pupil.goto(link);
  await expect(pupil.getByRole('heading', { name: 'Jabłka dla wszystkich' })).toBeVisible();
  await expect(pupil.getByText('Przygoda spoza RPGóry')).toBeVisible();
  await pupil.getByRole('button', { name: 'Zacznij' }).click();
  await pupil.getByRole('button', { name: 'Gram solo' }).click();
  await pupil.getByRole('button', { name: 'Dalej' }).click();
  await pupil.getByLabel('Imię bohatera').fill('Ala');
  await pupil.getByRole('button', { name: 'Dalej' }).click();
  await pupil.getByRole('button', { name: 'Gotowe' }).click();
  await expect(pupil.getByRole('button', { name: 'Zakończ przygodę' })).toBeVisible();

  await pupil.reload();
  await pupil.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(pupil.getByRole('button', { name: 'Zakończ przygodę' })).toBeVisible();
  await context.close();
});

test('a link stops working when its code is switched off', async ({ page }) => {
  await allow(page, [teacher.key]);
  const link = await makeLink(page);
  await page.unroute('**/teacher-keys.json');
  // The tab already shows the game, so this also checks that it notices the new address.
  await page.goto(link);
  await expect(page.getByText('Ten link już nie działa')).toBeVisible();
  await expect(page.getByText('Jabłka dla wszystkich')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Spróbuj jeszcze raz' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Przejdź do gry' }).click();
  await expect(page.getByRole('button', { name: 'Nowa gra' })).toBeVisible();
});

test('a link waits for the connection', async ({ page }) => {
  await allow(page, [teacher.key]);
  const link = await makeLink(page);
  await page.unroute('**/teacher-keys.json');
  await page.route('**/teacher-keys.json', (route) => route.abort());
  await page.goto(link);
  await expect(page.getByText('Sprawdź internet')).toBeVisible();
  await allow(page, [teacher.key]);
  await page.getByRole('button', { name: 'Spróbuj jeszcze raz' }).click();
  await expect(page.getByRole('heading', { name: 'Jabłka dla wszystkich' })).toBeVisible();
});

test('the page for making codes works from a disk and fits the game', async ({ page }) => {
  await page.goto(pathToFileURL('tools/teacher-code.html').href);
  await page.getByRole('button', { name: 'Utwórz kod' }).click();
  await expect(page.getByLabel('Kod: tylko dla nauczyciela')).toBeVisible();
  const code = await page.getByLabel('Kod: tylko dla nauczyciela').inputValue();
  const key = await page.getByLabel('Klucz: do wpisania w grze').inputValue();
  const parsed = parseAdventure(JSON.stringify(exampleAdventure()), adventurePlaces);
  if (!parsed.ok) throw new Error('The example is wrong');
  expect(await signAdventure(parsed.adventure, code, [key])).toMatchObject({ ok: true });
  await expect(page.getByText(`Numer kodu: ${key.slice(0, 8)}`)).toBeVisible();
});
