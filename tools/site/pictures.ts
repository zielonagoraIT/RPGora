import { mkdirSync } from 'node:fs';
import { chromium, type Browser, type Page } from '@playwright/test';
import { createServer } from 'vite';

/**
 * Plays the game and takes the pictures for the pages for parents and schools, so they can be made
 * again whenever the game looks different. Run with `npm run site:pictures`.
 */

const OUT = 'public/site';
const PLACE = 'town-hall';

const server = await createServer({ server: { port: 4180 }, logLevel: 'error' });
await server.listen();
const { schoolsPage } = (await server.ssrLoadModule(
  '/src/content/site.ts',
)) as typeof import('../../src/content/site');
const { spotBy } = (await server.ssrLoadModule(
  '/src/content/adventure.ts',
)) as typeof import('../../src/content/adventure');

const { cityOpponents } = (await server.ssrLoadModule(
  '/src/content/combat.ts',
)) as typeof import('../../src/content/combat');

const { title, question, players } = schoolsPage.pair;
const clues = players.map((player) => player.clues);
const adventure = {
  format: 'rpgora-adventure',
  version: 1,
  title: 'Piknik na ostatnią chwilę',
  subject: 'Matematyka, ułamki, klasa 5',
  minutes: 30,
  intro: ['Za chwilę piknik, a nikt nie kupił soku!'],
  people: [{ id: 'pola', name: 'Pola, kucharka', place: PLACE }],
  steps: [
    {
      id: 'sok',
      person: 'pola',
      goal: 'Pomóż Poli policzyć sok.',
      says: ['Pomożesz mi policzyć sok?'],
      puzzle: {
        kind: 'number',
        title,
        question,
        label: 'Liczba butelek',
        answer: '4',
        cluesA: clues[0],
        cluesB: clues[1],
        hints: ['Ile razy po 4 osoby przyjdzie?', 'Policz litry, a potem butelki.'],
        explanation: ['Potrzeba 2 litrów, czyli 4 butelek.'],
      },
    },
  ],
  ending: ['Soku starczyło dla wszystkich!'],
};

interface Size {
  readonly width: number;
  readonly height: number;
  readonly touch: boolean;
}

const open = (browser: Browser, { touch, ...viewport }: Size): Promise<Page> =>
  browser.newPage({ viewport, deviceScaleFactor: 2, hasTouch: touch });

async function createHero(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByLabel('Imię bohatera').fill('Łucja');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
}

/** Puts the hero on a tile by editing the save, and goes on with the game from there. */
async function goTo(page: Page, save: string, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ key, place }) => {
      const saved = JSON.parse(localStorage.getItem(key) ?? '{}') as object;
      localStorage.setItem(key, JSON.stringify({ ...saved, place }));
    },
    { key: save, place: { x, y, facing: 'left' } },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
}

/** The panel with the task would cover the buildings. */
const hideTask = (page: Page): Promise<void> =>
  page.getByRole('region', { name: 'Zadanie' }).evaluate((panel) => {
    panel.style.visibility = 'hidden';
  });

/** Begins the adventure and puts the hero beside Pola. */
async function meetPola(browser: Browser, role: string, size: Size): Promise<Page> {
  const page = await open(browser, size);
  await page.goto('http://localhost:4180/graj.html#przygoda');
  await page.locator('input[type=file]').setInputFiles({
    name: 'piknik.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(adventure)),
  });
  await page.getByRole('button', { name: 'Zacznij' }).click();
  await page.getByRole('button', { name: role }).click();
  await createHero(page);
  await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click();
  const spot = spotBy(PLACE);
  if (!spot) throw new Error(`Nobody can stand by ${PLACE}`);
  await goTo(page, 'rpgora.adventure', spot.x + 1, spot.y + 1);
  await page.getByRole('button', { name: 'Porozmawiaj: Pola' }).waitFor();
  return page;
}

async function startGame(page: Page): Promise<void> {
  await page.goto('http://localhost:4180/graj.html');
  await page.getByRole('button', { name: 'Nowa gra' }).click();
  await createHero(page);
  await page.getByRole('button', { name: 'Znam już grę' }).click();
  await page.locator('#game[data-player="2,33"]').waitFor();
}

mkdirSync(OUT, { recursive: true });
const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
try {
  const wide = await meetPola(browser, 'Gram solo', { width: 900, height: 720, touch: false });
  await hideTask(wide);
  await wide.screenshot({ path: `${OUT}/lesson.png` });
  for (const [index, role] of ['Gracz A', 'Gracz B'].entries()) {
    const phone = await meetPola(browser, role, { width: 360, height: 560, touch: true });
    await phone.getByRole('button', { name: 'Porozmawiaj: Pola' }).click();
    await phone.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
    await phone.getByLabel('Liczba butelek').waitFor();
    await phone.screenshot({ path: `${OUT}/player-${String(index + 1)}.png` });
  }

  const market = await open(browser, { width: 900, height: 720, touch: false });
  await startGame(market);
  await hideTask(market);
  await market.screenshot({ path: `${OUT}/market.png` });

  const pigeon = cityOpponents.find(({ kind }) => kind === 'pigeon');
  if (!pigeon) throw new Error('There is no pigeon in the city');
  const fight = await open(browser, { width: 600, height: 480, touch: false });
  await fight.clock.install();
  await startGame(fight);
  await goTo(fight, 'rpgora.save', pigeon.x + 4, pigeon.y);
  await hideTask(fight);
  await fight.locator('#game[data-player]').waitFor();
  // Time stands still from here, and goes on just enough for the bubble to fly halfway. It can
  // still be missed: look at the picture, and run this again when there is no bubble.
  await fight.clock.pauseAt((await fight.evaluate(() => Date.now())) + 300);
  await fight.keyboard.down('Space');
  await fight.clock.runFor(20);
  await fight.screenshot({ path: `${OUT}/bubbles.png` });
} finally {
  await browser.close();
  await server.close();
}
