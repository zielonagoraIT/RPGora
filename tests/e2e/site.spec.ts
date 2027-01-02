import { expect, test, type Page } from '@playwright/test';
import { contactAddress } from '../../src/content/contact';
import { enterCity } from './city';

const problemsOf = (page: Page): string[] => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  return problems;
};

/** Scrolling sideways means that something is wider than the screen. */
const spill = (page: Page): Promise<number> =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

test('a new player gets from the home page straight to a new hero', async ({ page }) => {
  const problems = problemsOf(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Twoje miasto. Twoja przygoda.');
  expect(await spill(page)).toBeLessThanOrEqual(0);
  await page.getByRole('main').getByRole('link', { name: 'Graj', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Jak wygląda Twój bohater?' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a returning player goes on with the saved hero', async ({ page }) => {
  await enterCity(page, 'Łucja');
  await page.goto('/');
  await expect(page.getByText('Twój bohater: Łucja')).toBeVisible();
  await page.getByRole('link', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');

  await page.goto('/');
  await page.getByRole('link', { name: 'Nowa gra albo zapis z pliku' }).click();
  await expect(page.getByRole('button', { name: 'Nowa gra' })).toBeVisible();
  await page.getByRole('link', { name: 'O grze' }).click();
  await expect(page.getByRole('link', { name: 'Graj dalej' })).toBeVisible();
});

test('bubbles chase pigeons away from the market square', async ({ page }) => {
  await page.goto('/');
  const note = page.getByRole('status');
  await expect(note).toContainText('Gołębie zajęły rynek');
  await expect(async () => {
    await page.getByRole('button', { name: 'Rzuć bańką' }).click();
    await expect(note).toContainText('Rynek wolny', { timeout: 700 });
  }).toPass({ timeout: 25_000 });
});

test('the cellar can be lit', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Zapal światło' }).click();
  await expect(page.getByRole('button', { name: 'Zgaś światło' })).toBeVisible();
  await expect(page.locator('#cellar .dark')).toHaveCSS('opacity', '0');
});

test('parents find their page', async ({ page }) => {
  const problems = problemsOf(page);
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Dla rodziców' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Co warto wiedzieć');
  await expect(page.getByRole('heading', { name: 'Co dzieje się z danymi' })).toBeVisible();
  expect(await spill(page)).toBeLessThanOrEqual(0);
  expect(problems).toEqual([]);
});

test('teachers see what to do first, real tasks and an example of their own adventure', async ({
  page,
}) => {
  const problems = problemsOf(page);
  await page.goto('/');
  await page.getByRole('banner').getByRole('link', { name: 'Dla szkół' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Zamień lekcję w przygodę');
  await expect(page.getByText('O której godzinie wszystkie trzy stadka')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Napisz do nas po kod' })).toBeVisible();
  const create = page.getByRole('link', { name: 'Stwórz przygodę' }).first();
  await expect(create).toBeInViewport();
  await expect(create).toHaveAttribute('href', './graj.html#przygoda');
  await page.getByText('Pokaż odpowiedź').click();
  await expect(page.getByText('4 butelki.')).toBeVisible();
  expect(await spill(page)).toBeLessThanOrEqual(0);
  expect(problems).toEqual([]);
});

test('our address shows only to somebody who uses a link', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const address = contactAddress();
  for (const path of ['/', '/rodzice.html', '/szkoly.html']) {
    await page.goto(path);
    expect(await page.content()).not.toContain(address);
    await page.getByRole('contentinfo').getByRole('link', { name: 'Kontakt' }).click();
    await expect(page.getByRole('link', { name: address })).toHaveAttribute(
      'href',
      `mailto:${address}`,
    );
    await page.getByRole('button', { name: 'Kopiuj adres' }).click();
    await expect(page.getByText('Skopiowane.')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(address);
    expect(await spill(page)).toBeLessThanOrEqual(0);
  }
});

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the home page can be read and leads to the game', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Zegar, który zgubił godzinę' })).toBeVisible();
    await expect(
      page.getByRole('main').getByRole('link', { name: 'Graj', exact: true }),
    ).toHaveAttribute('href', './graj.html#start');
  });
});
