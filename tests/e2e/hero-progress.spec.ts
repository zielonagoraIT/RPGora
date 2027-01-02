import { expect, test, type Page } from '@playwright/test';
import { findInUse, findThing, openBackpack, openHero, thing, thingInUse, use } from './backpack';
import { chests, figures } from '../../src/content/finds';
import { postcards } from '../../src/content/postcards';
import { cellars, chestKey, glowKey, pieceKey } from '../../src/content/underground';
import { enterCity } from './city';
import { trainer, trainerTexts } from '../../src/content/trainer';
import { HALINA, readToEnd } from './quest';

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

/** One button gives them all, one by one, until there are no more. */
async function takeEveryHint(page: Page): Promise<void> {
  const hint = page.getByRole('button', { name: 'Podpowiedź' });
  while (await hint.isEnabled()) await hint.click();
}

const besideHalina = { place: { x: HALINA[0], y: HALINA[1], facing: 'up' } };

test('a player of an older version finds the earned level and chooses skills', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await continueWith(page, FINISHED);
  await expect(
    page.getByRole('button', { name: 'Plecak, umiejętność do wybrania, punkty do rozdania' }),
  ).toBeVisible();
  const window = await openHero(page);
  await expect(window.getByRole('heading', { name: 'Łucja, poziom 4' })).toBeVisible();
  // 200 for the quest and 5 for the win over the impostor in it
  await expect(window).toContainText('Punkty: 205. Następny poziom od 300.');

  for (const skill of ['Logika', 'Historia', 'Pierwsza pomoc']) {
    await window.getByRole('button', { name: skill }).click();
    await window.getByRole('button', { name: 'Wybierz' }).click();
  }
  // Level 4 gives three skills, so the last one has to wait.
  await window.getByRole('button', { name: 'Bezpieczna sieć' }).click();
  await expect(window.getByRole('button', { name: 'Wybierz' })).toBeHidden();
  await expect(window).toContainText('na następnym poziomie');
  await window.getByRole('button', { name: 'Wróć do gry' }).click();
  // The skills are chosen, but the points for the statistics still wait.
  const backpack = page.getByRole('button', { name: 'Plecak, punkty do rozdania' });
  await expect(backpack).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await openHero(page);
  await expect(window.getByRole('button', { name: 'masz ją' })).toHaveCount(3);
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
  const heroWindow = await openHero(page);
  await expect(window).toHaveCount(0);

  // Two points are left. Each is added on its own, and the text says that it stays for good.
  await expect(heroWindow).toContainText('Punkty: 2');
  const add = heroWindow.getByRole('button', { name: 'Dodaj punkt' });
  await heroWindow.getByRole('button', { name: 'Siła' }).click();
  await expect(add).toBeHidden();
  const energy = heroWindow.getByRole('button', { name: 'Energia' });
  await energy.click();
  await expect(heroWindow).toContainText('zostaje na stałe');
  await add.click();
  await expect(energy).toContainText('2 z 5');
  await expect(add).toBeFocused();
  await add.click();
  await expect(energy).toContainText('3 z 5');
  // There is nothing more to give, and the keyboard focus stays on the statistic.
  await expect(add).toBeHidden();
  await expect(energy).toBeFocused();
  await expect(heroWindow).toContainText('u trenerki Jagody');
});

test('the trainer on the market square lets the hero share out all points again', async ({
  page,
}) => {
  await continueWith(page, FINISHED, {
    place: { x: trainer.x, y: trainer.y + 1, facing: 'up' },
    stats: { strength: 5, endurance: 3, energy: 1, intelligence: 1 },
  });
  await page.getByRole('button', { name: trainer.action }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: trainerTexts.yes }).click();
  const window = page.getByRole('dialog', { name: 'Statystyki' });
  await window.getByRole('button', { name: 'Zacznij od nowa' }).click();
  await expect(window.getByRole('status')).toHaveText('Punkty do rozdania: 6');
  await window.getByRole('button', { name: 'Energia: dodaj punkt' }).click();
  await window.getByRole('button', { name: 'Gotowe' }).click();
  await expect(page.locator('dialog')).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  const heroWindow = await openHero(page);
  await expect(heroWindow.getByRole('button', { name: 'Energia' })).toContainText('2 z 5');
});

test('intelligence helps with a puzzle', async ({ page }) => {
  await continueWith(page, ['meet', 'witnesses', 'suspect'], {
    stats: { strength: 1, endurance: 1, energy: 1, intelligence: 3 },
  });
  await page.getByRole('button', { name: 'Otwórz telefon' }).click();
  await takeEveryHint(page);
  await expect(page.getByText('Inteligencja: tę odpowiedź')).toBeVisible();
  await expect(page.getByLabel('Dzień dobry!')).toBeDisabled();
});

test('solving a puzzle brings a new level', async ({ page }) => {
  await continueWith(page, ['meet'], {
    ...besideHalina,
    quest: { level: 'easy', done: ['meet'], visited: ['zofia', 'marek', 'olek'] },
  });
  await page.getByRole('button', { name: 'Porozmawiaj z panią Haliną' }).click();
  await page.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
  await page.getByLabel('3:00').check();
  await page.getByRole('button', { name: 'Sprawdź' }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  // The next conversation begins at once, and the news waits until it is over.
  await readToEnd(page);
  await page.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
  await page.getByRole('button', { name: 'Wrócę później' }).click();
  await expect(page.getByRole('status')).toContainText('Poziom 2!');
  await expect(page.getByRole('status')).toContainText('Nowe w plecaku: Latający dysk.');
  await expect(page.getByRole('button', { name: 'umiejętność do wybrania' })).toBeVisible();
});

test('logic crosses out a wrong answer', async ({ page }) => {
  await continueWith(page, ['meet', 'witnesses', 'suspect'], { skills: ['logic'] });
  await page.getByRole('button', { name: 'Otwórz telefon' }).click();
  // The hints for everybody come first.
  await page.getByRole('button', { name: 'Podpowiedź' }).click();
  await expect(page.getByText('Oszust chce, żeby ktoś działał szybko')).toBeVisible();
  await expect(page.getByLabel('Zegar na wieży nie działa.')).toBeEnabled();
  await takeEveryHint(page);
  await expect(page.getByLabel('Zegar na wieży nie działa.')).toBeDisabled();
  await expect(page.getByText('na pewno odpada')).toBeVisible();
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

const ALL_SKILLS = ['logic', 'history', 'net-safety', 'first-aid'];
const CELLAR = ['cellar-meet', 'cellar-ghosts', 'cellar-king', 'cellar-ending'];

test('level 6 makes one skill better, and the choice stays', async ({ page }) => {
  // Two quests, one postcard and the three wins inside them
  const save = { skills: ALL_SKILLS, postcards: ['town-hall'], ...besideHalina };
  await continueWith(page, [...FINISHED, ...CELLAR], save);
  await expect(
    page.getByRole('button', { name: 'Plecak, ulepszenie do wybrania, punkty do rozdania' }),
  ).toBeVisible();
  const window = await openHero(page);
  await expect(window.getByRole('heading', { name: 'Łucja, poziom 6' })).toBeVisible();
  await expect(window).toContainText('Punkty: 435. Następny poziom od 560.');
  await window.getByRole('button', { name: 'Historia' }).click();
  await window.getByRole('button', { name: 'Ulepsz' }).click();
  await expect(window.getByRole('button', { name: 'Historia, ulepszona' })).toBeVisible();
  await expect(window.getByRole('button', { name: 'masz ją' })).toHaveCount(3);
  await window.getByRole('button', { name: 'Logika' }).click();
  await expect(window.getByRole('button', { name: 'Ulepsz', exact: true })).toBeHidden();
  await window.getByRole('button', { name: 'Wróć do gry' }).click();

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.getByRole('button', { name: 'Plecak, punkty do rozdania' })).toBeVisible();
  // The first question about history is followed by another one.
  await page.getByRole('button', { name: 'Porozmawiaj z panią Haliną' }).click();
  await page.getByRole('button', { name: 'Historia: zapytaj o dawne czasy' }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Historia: zapytaj o coś jeszcze' }).click();
  await expect(page.getByText('w 1323 roku')).toBeVisible();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByRole('button', { name: 'Historia: zapytaj' })).toHaveCount(0);
});

test('upgraded logic helps twice in one puzzle', async ({ page }) => {
  // Enough points for level 6 while the first quest still waits for an answer
  await continueWith(page, ['meet', 'witnesses', 'suspect', ...CELLAR], {
    skills: ALL_SKILLS,
    upgrades: ['logic'],
    postcards: [
      'town-hall',
      'baths-tower',
      'timber-church',
      'cathedral',
      'theatre',
      'philharmonic',
    ],
    figures: [
      'kite',
      'umbrella',
      'nightcap',
      'ice-cream',
      'snail',
      'balloon-seller',
      'cactus',
      'paper-hat',
    ],
    chests: ['chest-west'],
  });
  await page.getByRole('button', { name: 'Otwórz telefon' }).click();
  await takeEveryHint(page);
  await expect(page.getByText('na pewno odpada')).toHaveCount(2);
  await expect(page.getByLabel('Zegar na wieży nie działa.')).toBeDisabled();
  await expect(page.getByLabel('Dzień dobry!')).toBeDisabled();
});

test('the first win over an opponent may bring a new level, the next one gives nothing', async ({
  page,
}) => {
  const spot = { place: { x: -2, y: 45, facing: 'left' } };
  // 35 points: the first quest has begun, and five figures are found.
  await continueWith(page, ['meet'], {
    ...spot,
    figures: ['kite', 'umbrella', 'nightcap', 'ice-cream', 'snail'],
  });
  const message = page.getByRole('status');
  await page.keyboard.down('Space');
  await expect(message).toContainText('Pierwsza taka wygrana: 5 punktów! Poziom 2!', {
    timeout: 15_000,
  });
  await page.keyboard.up('Space');

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await page.keyboard.down('Space');
  await expect(message).toContainText('Gołąb obraził się', { timeout: 15_000 });
  await expect(message).not.toContainText('Pierwsza taka wygrana');
  await page.keyboard.up('Space');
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
  const window = await openBackpack(page);
  // Three postcards are needed for the helmet, so it only says how to get it.
  await (await findThing(page, 'Kask rowerowy, do zdobycia')).click();
  await expect(window).toContainText('Znajdź 3 pocztówki.');
  await expect(window.getByRole('button', { name: 'Załóż' })).toBeHidden();

  await use(page, 'Latający dysk', 'Weź do ręki');
  // There is one toy in the hand, and the hand is never empty.
  await expect(thingInUse(page, 'Latający dysk')).toBeFocused();
  await expect(thing(page, 'Bańki mydlane')).toBeVisible();
  // Each tab has things for one place on the hero.
  await expect(thing(page, 'Czapka listonosza')).toHaveCount(0);
  await use(page, 'Czapka listonosza', 'Załóż');
  await expect(thingInUse(page, 'Czapka listonosza')).toBeVisible();
  await expect(window.getByRole('button', { name: 'Zdejmij' })).toBeFocused();
  await use(page, 'Kompas', 'Załóż');
  await window.getByRole('button', { name: 'Wróć do gry' }).click();

  const task = page.getByRole('region', { name: 'Zadanie' });
  await expect(task).toContainText(/Kompas: pocztówka . \d+ m/);
  await expect(page.locator('.minimap-card')).toBeVisible();
  await page.keyboard.down('Space');
  await expect(page.getByRole('status')).toContainText('Gołąb obraził się', { timeout: 15_000 });
  await page.keyboard.up('Space');

  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(task).toContainText('Kompas: pocztówka');
  await openBackpack(page);
  await expect(await findInUse(page, 'Czapka listonosza')).toBeVisible();
  await expect(await findInUse(page, 'Latający dysk')).toBeVisible();
  await use(page, 'Czapka listonosza, w użyciu', 'Zdejmij');
  await expect(await findThing(page, 'Czapka listonosza')).toBeVisible();
});

for (const size of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 412, height: 800 },
  { width: 1280, height: 720 },
]) {
  test(`the hero window and buttons fit at ${String(size.width)} pixels`, async ({ page }) => {
    await page.setViewportSize(size);
    // The texts about things that have been found are the longest ones.
    await continueWith(page, FINISHED, {
      postcards: postcards.map(({ id }) => id),
      figures: figures.map(({ id }) => id),
      chests: chests.slice(1).map(({ id }) => id),
      underground: cellars.slice(1).flatMap(({ id }) => [pieceKey(id), chestKey(id), glowKey(id)]),
    });
    const open = page.getByRole('button', { name: 'umiejętność do wybrania' });
    const [button, goal] = [
      await open.boundingBox(),
      await page.getByRole('region', { name: 'Zadanie' }).boundingBox(),
    ];
    if (!button || !goal) throw new Error('The buttons are not on the screen');
    const apart = goal.x + goal.width <= button.x || goal.y + goal.height <= button.y;
    expect(button.x + button.width).toBeLessThanOrEqual(size.width);
    expect(apart).toBe(true);
    // Everything is in view at once, whatever is touched.
    const window = await openBackpack(page);
    for (const tab of ['Plecak', 'Postać', 'Kolekcje', 'Gra']) {
      await window.getByRole('button', { name: tab }).click();
      // All in one go: there are many pictures, and a separate click on each takes too long.
      const cut = await window.evaluate((dialog) => {
        const find = (sign: string): HTMLButtonElement[] => [
          ...dialog.querySelectorAll<HTMLButtonElement>(sign),
        ];
        const touchAll = (sign: string): (string | null | undefined)[] =>
          find(sign).flatMap((_, index) => {
            // The window is drawn anew after every touch.
            const picture = find(sign)[index];
            picture?.click();
            const parts = [dialog, ...dialog.querySelectorAll('.window-body, .info')];
            const fits = parts.every(
              (part) =>
                part.scrollHeight <= part.clientHeight && part.scrollWidth <= part.clientWidth,
            );
            return fits ? [] : [picture?.getAttribute('aria-label') ?? picture?.textContent];
          });
        const shelves = find('.shelves button');
        if (shelves.length === 0) return touchAll('.window-body button');
        return shelves.flatMap((_, index) => {
          find('.shelves button')[index]?.click();
          return touchAll('.bag button');
        });
      });
      expect(cut, tab).toEqual([]);
      expect(await window.locator('.window-body button').count(), tab).toBeGreaterThan(0);
    }
  });
}
