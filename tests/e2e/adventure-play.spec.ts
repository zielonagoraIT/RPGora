import { expect, test, type Page } from '@playwright/test';
import { spotBy } from '../../src/content/adventure';
import { exampleAdventure } from '../example-adventure';
import { enterCity } from './city';
import { finish, readToEnd, use } from './quest';

const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });
const dialog = (page: Page) => page.getByRole('dialog');

async function begin(page: Page, role: string): Promise<void> {
  await page.locator('input[type=file]').setInputFiles({
    name: 'przygoda.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(exampleAdventure())),
  });
  await page.getByRole('button', { name: 'Zacznij' }).click();
  await page.getByRole('button', { name: role }).click();
}

/** Puts the hero beside a landmark by editing the save of the adventure. */
async function goTo(page: Page, landmark: string): Promise<void> {
  const place = spotBy(landmark);
  if (!place) throw new Error(`There is no ${landmark}`);
  await page.evaluate(
    ({ x, y }) => {
      const saved = JSON.parse(localStorage.getItem('rpgora.adventure') ?? '{}') as object;
      localStorage.setItem('rpgora.adventure', JSON.stringify({ ...saved, place: { x, y } }));
    },
    { x: place.x, y: place.y + 1 },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute(
    'data-player',
    `${String(place.x)},${String(place.y + 1)}`,
  );
}

test('a whole adventure leaves the ordinary game as it was', async ({ page }) => {
  // A whole game from the start to the end, which takes GitHub nearly half a minute.
  test.slow();
  await enterCity(page);
  const before = await page.evaluate(() => localStorage.getItem('rpgora.save'));
  await page.goto('/graj.html?adventure#przygoda');
  await begin(page, 'Gracz A');
  await expect(dialog(page)).toContainText('Ktoś pomieszał jabłka!');
  await finish(page);
  await expect(task(page)).toContainText('Policz jabłka z Helą.');
  await expect(task(page)).toContainText('Przygoda spoza RPGóry');
  await expect(task(page)).toContainText('Hela');

  await goTo(page, 'town-hall');
  await use(page, 'Porozmawiaj: Hela');
  await finish(page);
  // Player A sees one half of the clues.
  await expect(dialog(page)).toContainText('Są trzy worki.');
  await expect(dialog(page)).not.toContainText('W każdym jest pięć jabłek.');
  await dialog(page).getByLabel('Liczba jabłek').fill('15');
  await dialog(page).getByRole('button', { name: 'Sprawdź' }).click();
  await dialog(page).getByRole('button', { name: 'Dalej' }).click();
  await expect(task(page)).toContainText('Podziel ciasto z Olkiem.');

  await page.getByRole('button', { name: 'Mapa' }).click();
  await expect(dialog(page).getByRole('button', { name: 'Hela, sadowniczka' })).toBeVisible();
  await dialog(page).getByRole('button', { name: 'Wróć do gry' }).click();

  await goTo(page, 'theatre');
  await use(page, 'Porozmawiaj: Olek');
  await finish(page);
  await dialog(page).getByText('1/2').click();
  await dialog(page).getByRole('button', { name: 'Sprawdź' }).click();
  await dialog(page).getByRole('button', { name: 'Dalej' }).click();
  await readToEnd(page);
  await expect(dialog(page)).toContainText('Starczyło dla wszystkich!');
  await dialog(page).getByRole('button', { name: 'Zakończ przygodę' }).click();

  await expect(page.getByRole('button', { name: 'Graj dalej' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('rpgora.save'))).toBe(before);
});

test('a player without a game gets a hero only for the adventure', async ({ page }) => {
  await page.goto('/graj.html#przygoda');
  await begin(page, 'Gram solo');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByLabel('Imię bohatera').fill('Łucja');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await finish(page);
  await expect(page.locator('#game')).toHaveAttribute('data-player', '2,33');

  const end = page.getByRole('button', { name: 'Zakończ przygodę' });
  const [goal, button] = [await task(page).boundingBox(), await end.boundingBox()];
  expect((goal?.x ?? 0) + (goal?.width ?? 0)).toBeLessThanOrEqual(button?.x ?? 0);
  await end.click();
  await dialog(page).getByRole('button', { name: 'Wróć do gry' }).click();
  await end.click();
  await dialog(page).getByRole('button', { name: 'Zakończ przygodę' }).click();
  await expect(page.getByRole('button', { name: 'Nowa gra' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Graj dalej' })).toHaveCount(0);
});
