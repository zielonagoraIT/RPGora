import { expect, test, type Page } from '@playwright/test';
import { enterCity } from './city';
import { HALINA } from './quest';

const FINISHED = ['meet', 'witnesses', 'message', 'lock', 'impostor', 'ending'];

/** Continues a game with these steps behind the hero and this in the rest of the save. */
async function continueWith(
  page: Page,
  done: readonly string[],
  rest: Record<string, unknown> = {},
): Promise<void> {
  await enterCity(page);
  await page.evaluate(
    ({ done, rest }) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      const quest = { level: 'easy', done, visited: [] };
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, quest, ...rest }));
    },
    { done, rest },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
}

const besideHalina = { place: { x: HALINA[0], y: HALINA[1], facing: 'up' } };

test('a player of an older version finds the earned level and chooses skills', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await continueWith(page, FINISHED);
  await page
    .getByRole('button', { name: 'Plecak, umiejętność do wybrania, punkty do rozdania' })
    .click();
  const window = page.getByRole('dialog');
  await expect(window.getByRole('heading', { name: 'Poziom 4' })).toBeVisible();
  await expect(window).toContainText('Punkty: 200. Następny poziom od 300.');

  for (const skill of ['Logika', 'Historia', 'Pierwsza pomoc']) {
    await window.getByRole('button', { name: skill }).click();
  }
  // Level 4 gives three skills, so the last one has to wait.
  await expect(window.getByRole('button', { name: 'Bezpieczna sieć' })).toHaveCount(0);
  await expect(window).toContainText('na następnym poziomie');
  await window.getByRole('button', { name: 'Wróć do gry' }).click();
  // The skills are chosen, but the points for the statistics still wait.
  const backpack = page.getByRole('button', { name: 'Plecak, punkty do rozdania' });
  await expect(backpack).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await backpack.click();
  await expect(window.getByText('Masz ją')).toHaveCount(3);
  expect(problems).toEqual([]);
});

test('a save from before the statistics gets its overdue points once', async ({ page }) => {
  await continueWith(page, FINISHED, { stats: undefined });
  const window = page.getByRole('dialog', { name: 'Statystyki' });
  await expect(window).toContainText('Nowość w grze!');
  await expect(window.getByRole('status')).toHaveText('Punkty do rozdania: 6');
  for (let points = 0; points < 4; points += 1) {
    await window.getByRole('button', { name: 'Siła: dodaj punkt' }).click();
  }
  await expect(window.getByRole('group', { name: 'Siła' })).toContainText('5 z 5');
  await window.getByRole('button', { name: 'Gotowe' }).click();
  await expect(window).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(window).toHaveCount(0);

  // Points can be shared out again for free, and the window behind shows it at once.
  await page.getByRole('button', { name: 'Rozdaj punkty: 2' }).click();
  await window.getByRole('button', { name: 'Zacznij od nowa' }).click();
  await window.getByRole('button', { name: 'Rozdaj za mnie' }).click();
  await window.getByRole('button', { name: 'Gotowe' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Siła' })).toContainText('3 z 5');
  await expect(page.getByRole('button', { name: 'Zmień statystyki' })).toBeFocused();
});

test('intelligence helps with a puzzle', async ({ page }) => {
  await continueWith(page, ['meet', 'witnesses'], {
    stats: { strength: 1, endurance: 1, energy: 1, intelligence: 3 },
  });
  await page.getByRole('button', { name: 'Otwórz telefon' }).click();
  const help = page.getByRole('button', { name: 'Inteligencja' });
  await help.click();
  await expect(page.getByLabel('Dzień dobry!')).toBeDisabled();
  await expect(help).toBeDisabled();
});

test('solving a puzzle brings a new level', async ({ page }) => {
  await continueWith(page, ['meet'], {
    ...besideHalina,
    quest: { level: 'easy', done: ['meet'], visited: ['zofia', 'marek', 'olek'] },
  });
  await page.getByRole('button', { name: 'Porozmawiaj z panią Haliną' }).click();
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await page.getByLabel('10:15').check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  // The next puzzle opens at once, and the news waits until it is put away.
  await page.getByRole('button', { name: 'Wrócę później' }).click();
  await expect(page.getByRole('status')).toContainText('Poziom 2!');
  await expect(page.getByRole('status')).toContainText('Nowe w plecaku: Latający dysk.');
  await expect(page.getByRole('button', { name: 'umiejętność do wybrania' })).toBeVisible();
});

test('logic crosses out a wrong answer', async ({ page }) => {
  await continueWith(page, ['meet', 'witnesses'], { skills: ['logic'] });
  await page.getByRole('button', { name: 'Otwórz telefon' }).click();
  await page.getByRole('button', { name: 'Logika' }).click();
  await expect(page.getByLabel('Zegar na wieży nie działa.')).toBeDisabled();
  await expect(page.getByText('na pewno odpada')).toBeVisible();
  // Its help does not use up the ordinary hints.
  await page.getByRole('button', { name: 'Podpowiedź' }).click();
  await expect(page.getByText('Oszust chce, żeby ktoś działał szybko')).toBeVisible();
});

test('history adds a question to a conversation', async ({ page }) => {
  await continueWith(page, FINISHED, { ...besideHalina, skills: ['history'] });
  await page.getByRole('button', { name: 'Porozmawiaj z panią Haliną' }).click();
  await page.getByRole('button', { name: 'Historia: zapytaj' }).click();
  await expect(page.getByText('niszczyły go pożary')).toBeVisible();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByRole('button', { name: 'Historia: zapytaj' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.locator('dialog')).toHaveCount(0);
});

test('first aid makes the life bar longer', async ({ page }) => {
  await continueWith(page, FINISHED, {
    skills: ['first-aid'],
    place: { x: -2, y: 45, facing: 'left' },
  });
  const life = page.getByRole('progressbar', { name: 'Życie' });
  await expect(life).toBeVisible();
  await expect(life).toHaveJSProperty('max', 120);
});

for (const [level, numbers] of [
  ['easy', 0],
  ['hard', 1],
] as const) {
  test(`on the ${level} level the life bar has ${numbers ? 'numbers' : 'no numbers'}`, async ({
    page,
  }) => {
    await continueWith(page, [], {
      quest: { level, done: ['meet'], visited: [] },
      place: { x: -2, y: 45, facing: 'left' },
    });
    await expect(page.getByRole('progressbar', { name: /^Życie/ })).toBeVisible();
    await expect(page.getByText(/^\d+\/100$/).filter({ visible: true })).toHaveCount(numbers);
  });
}

test('the backpack gives a new toy, a hat and a compass, and remembers them', async ({ page }) => {
  await continueWith(page, FINISHED, {
    postcards: ['town-hall'],
    place: { x: -2, y: 45, facing: 'left' },
  });
  await page.getByRole('button', { name: /^Plecak/ }).click();
  const window = page.getByRole('dialog');
  // Three postcards are needed for the helmet, so it only says how to get it.
  await expect(window.getByRole('button', { name: 'Kask rowerowy' })).toHaveCount(0);
  await expect(window).toContainText('Znajdź 3 pocztówki.');

  await window.getByRole('button', { name: 'Latający dysk' }).click();
  await expect(window.getByRole('button', { name: 'Latający dysk' })).toContainText('W ręce');
  // The disc took the place of the bubbles.
  await expect(window.getByRole('button', { name: 'Bańki mydlane' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  const cap = window.getByRole('button', { name: 'Czapka listonosza' });
  await cap.click();
  await expect(cap).toHaveAttribute('aria-pressed', 'true');
  await expect(cap).toBeFocused();
  await window.getByRole('button', { name: 'Kompas' }).click();
  await window.getByRole('button', { name: 'Wróć do gry' }).click();

  const task = page.getByRole('region', { name: 'Zadanie' });
  await expect(task).toContainText(/Kompas: pocztówka . \d+ m/);
  await page.keyboard.down('Space');
  await expect(page.getByRole('status')).toContainText('Gołąb obraził się', { timeout: 15_000 });
  await page.keyboard.up('Space');

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(task).toContainText('Kompas: pocztówka');
  await page.getByRole('button', { name: /^Plecak/ }).click();
  await expect(cap).toHaveAttribute('aria-pressed', 'true');
  await expect(window.getByRole('button', { name: 'Latający dysk' })).toContainText('W ręce');
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
]) {
  test(`the hero window and buttons fit at ${String(size.width)} pixels`, async ({ page }) => {
    await page.setViewportSize(size);
    await continueWith(page, FINISHED);
    const open = page.getByRole('button', { name: 'umiejętność do wybrania' });
    const [button, goal] = [
      await open.boundingBox(),
      await page.getByRole('region', { name: 'Zadanie' }).boundingBox(),
    ];
    if (!button || !goal) throw new Error('The buttons are not on the screen');
    const apart = goal.x + goal.width <= button.x || goal.y + goal.height <= button.y;
    expect(button.x + button.width).toBeLessThanOrEqual(size.width);
    expect(apart).toBe(true);
    const menu = await page.getByRole('button', { name: 'Menu' }).boundingBox();
    if (!menu) throw new Error('The menu button is not on the screen');
    expect(button.x + button.width <= menu.x || menu.y + menu.height <= button.y).toBe(true);
    await open.click();
    await expect(page.getByRole('heading', { name: 'Poziom 4' })).toBeInViewport();
    const close = page.getByRole('button', { name: 'Wróć do gry' });
    await close.scrollIntoViewIfNeeded();
    await expect(close).toBeInViewport({ ratio: 1 });
    const sideways = await page
      .getByRole('dialog')
      .evaluate((dialog) => dialog.scrollWidth > dialog.clientWidth);
    expect(sideways).toBe(false);
  });
}
