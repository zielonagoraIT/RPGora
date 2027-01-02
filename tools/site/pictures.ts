import { mkdirSync } from 'node:fs';
import { chromium, type Browser, type Page } from '@playwright/test';
import { createServer } from 'vite';
import type { Sketch } from '../../src/core/sketch';
import { Pixels } from '../city/pixels.ts';

/**
 * Plays the game and takes the pictures for the pages, so they can be made again whenever the game
 * looks different. Run with `npm run site:pictures`.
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

/** The panel with the task and the news from the backpack would cover the buildings. */
async function hideTask(page: Page): Promise<void> {
  await page.getByRole('region', { name: 'Zadanie' }).waitFor();
  await page.addStyleTag({
    content: '[aria-label="Zadanie"], [role="status"] { visibility: hidden !important; }',
  });
}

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

/** The cellar with keys as the hero finds it, without anything of the game around it. */
async function drawCellarPicture(): Promise<void> {
  const load = (path: string) => server.ssrLoadModule(`/src/${path}.ts`);
  const { keyCellar } = (await load(
    'content/key-cellar',
  )) as typeof import('../../src/content/key-cellar');
  const { arrivalAt, drawCellar } = (await load(
    'core/underground',
  )) as typeof import('../../src/core/underground');
  const { readRoom } = (await load('core/room')) as typeof import('../../src/core/room');
  const { baseArt, versionAt } = (await load(
    'core/room-art',
  )) as typeof import('../../src/core/room-art');
  const { standingArt } = (await load(
    'core/room-things-art',
  )) as typeof import('../../src/core/room-things-art');
  const { fighterArt } = (await load(
    'core/fighter-art',
  )) as typeof import('../../src/core/fighter-art');
  const { foodArt } = (await load('core/food-art')) as typeof import('../../src/core/food-art');
  const { paintSketch } = (await load('core/sketch')) as typeof import('../../src/core/sketch');
  const { drawHero, HERO_FRAME_SIZE } = (await load(
    'core/hero-sprite',
  )) as typeof import('../../src/core/hero-sprite');
  const { toLook } = (await load('core/hero')) as typeof import('../../src/core/hero');

  const TILE = 32;
  const room = readRoom(drawCellar(keyCellar, 'easy', []));
  const board = new Pixels(room.width * TILE, room.height * TILE);
  const put = (art: Sketch | undefined, x: number, y: number): void => {
    if (!art) return;
    const { pixels, width, height } = paintSketch(art);
    const picture = new Pixels(width, height, new Uint8Array(pixels));
    board.draw(picture, (x + 0.5) * TILE - width / 2, (y + 1) * TILE - height);
  };
  room.tiles.forEach((row, y) => {
    row.forEach((tile, x) => {
      if (tile !== 'nothing') put(baseArt(tile, 'clay', versionAt(x, y)), x, y);
    });
  });
  room.tiles.forEach((row, y) => {
    row.forEach((tile, x) => {
      put(standingArt[tile], x, y);
    });
  });
  for (const { kind, x, y } of keyCellar.food) put(foodArt[kind], x, y);
  for (const { kind, x, y } of keyCellar.opponents) put(fighterArt[kind][0]?.[0], x, y);
  const look = toLook({ skin: 'cocoa', hairStyle: 'long', hairColour: 'pink', top: 'yellow' });
  const hero = drawHero(look, 'down', 0, { shadow: true });
  const { x, y } = arrivalAt(keyCellar, 'E');
  board.draw(
    new Pixels(HERO_FRAME_SIZE, HERO_FRAME_SIZE, new Uint8Array(hero)),
    // One step aside, or the red key would be hidden.
    (x - 0.5) * TILE - HERO_FRAME_SIZE / 2,
    (y + 1) * TILE - HERO_FRAME_SIZE,
  );
  board.saveSmall(`${OUT}/cellar.png`);
}

/** What people see when somebody sends them a link: the top of the home page. */
async function takeSharingPicture(browser: Browser): Promise<void> {
  const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
  await page.goto('http://localhost:4180/');
  await page.addStyleTag({
    content: '.top, .throwing, #play-note { display: none !important; }',
  });
  await page.waitForTimeout(500);
  const clip = { x: 0, y: 0, width: 1200, height: 630 };
  await page.screenshot({ path: `${OUT}/og.png`, clip });
}

mkdirSync(OUT, { recursive: true });
await drawCellarPicture();
const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
try {
  await takeSharingPicture(browser);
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
