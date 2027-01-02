import { expect, test, type Page } from '@playwright/test';
import {
  cork,
  flautist,
  fountainPlaces,
  fountainQuest,
  valves,
} from '../../src/content/fountain-quest';
import { findThing, openBackpack } from './backpack';
import { enterCity } from './city';
import { answer, goTo, readToEnd, talk, use } from './quest';

const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });

function watch(page: Page): readonly string[] {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  return problems;
}

test('three valves and a puzzle show where the cork is', async ({ page }) => {
  // It loads the city many times, and some of GitHub's machines take twice as long as others.
  test.slow();
  const problems = watch(page);
  await enterCity(page);

  await goTo(page, flautist.x, flautist.y + 1);
  await use(page, flautist.action);
  await page.getByRole('button', { name: 'Łatwiejsze' }).click();
  await expect(task(page)).toContainText('Sprawdź trzy zawory');

  for (const { x, y, action } of valves) {
    await goTo(page, x, y + 1);
    await talk(page, action);
  }
  await goTo(page, flautist.x, flautist.y + 1);
  await talk(page, flautist.action);
  await answer(page, ['Między niebieskim a żółtym zaworem']);
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(task(page)).toContainText('wypchnij korek');
  expect(problems).toEqual([]);
});

test('the cork flies out, the hero finds it and the concert begins', async ({ page }) => {
  // It loads the city many times, and some of GitHub's machines take twice as long as others.
  test.slow();
  const problems = watch(page);
  const wheel = fountainPlaces.find(({ id }) => id === 'fountain');
  if (!wheel) throw new Error('The fountain has no wheel');
  await enterCity(page);
  const done = fountainQuest.slice(0, 2).map(({ id }) => id);
  await page.evaluate(
    (quest) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, quest }));
    },
    { level: 'easy', done, visited: [], chosen: 'fountain' },
  );

  await goTo(page, wheel.x, wheel.y + 1);
  await expect(page.getByRole('button', { name: cork.action })).toBeHidden();
  await talk(page, wheel.action);
  await page.getByLabel('Liczba obrotów').fill('12');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(task(page)).toContainText('Korek wystrzelił');

  await goTo(page, cork.x, cork.y + 1);
  await talk(page, cork.action);
  await expect(page.getByRole('button', { name: cork.action })).toBeHidden();

  await goTo(page, flautist.x, flautist.y + 1);
  await use(page, flautist.action);
  await expect(page.getByText('Możemy zaczynać koncert')).toBeVisible();
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByRole('status')).toContainText('Misja ukończona: „Fontanna bez wody”');
  await openBackpack(page);
  await expect(await findThing(page, 'Korek na sznurku')).toBeVisible();
  expect(problems).toEqual([]);
});

test('the valves show numbers on the harder level', async ({ page }) => {
  await enterCity(page);
  await goTo(page, flautist.x, flautist.y + 1);
  await use(page, flautist.action);
  await page.getByRole('button', { name: 'Trudniejsze' }).click();
  const [red] = valves;
  if (!red) throw new Error('There are no valves');
  await goTo(page, red.x, red.y + 1);
  await page.getByRole('button', { name: red.action }).click();
  await expect(page.getByText('12 litrów na sekundę')).toBeVisible();
  await readToEnd(page);
});
