import { mkdirSync } from 'node:fs';
import { chromium, type Browser, type Page } from '@playwright/test';
import { createServer } from 'vite';

/**
 * Plays the example from the page for schools and takes the pictures for that page, so they can be
 * made again whenever the game looks different. Run with `npm run site:pictures`.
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

/** Begins the adventure and puts the hero beside Pola by editing the save. */
async function meetPola(browser: Browser, role: string, size: Size): Promise<Page> {
  const page = await browser.newPage({
    viewport: size,
    deviceScaleFactor: 2,
    hasTouch: size.touch,
  });
  await page.goto('http://localhost:4180/graj.html#przygoda');
  await page.locator('input[type=file]').setInputFiles({
    name: 'piknik.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(adventure)),
  });
  await page.getByRole('button', { name: 'Zacznij' }).click();
  await page.getByRole('button', { name: role }).click();
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByLabel('Imię bohatera').fill('Łucja');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await page.getByRole('button', { name: 'Gotowe' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Zamknij' }).click();
  const spot = spotBy(PLACE);
  if (!spot) throw new Error(`Nobody can stand by ${PLACE}`);
  await page.evaluate(
    ({ x, y }) => {
      const saved = JSON.parse(localStorage.getItem('rpgora.adventure') ?? '{}') as object;
      localStorage.setItem('rpgora.adventure', JSON.stringify({ ...saved, place: { x, y } }));
    },
    { x: spot.x + 1, y: spot.y + 1 },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await page.getByRole('button', { name: 'Porozmawiaj: Pola' }).waitFor();
  return page;
}

interface Size {
  readonly width: number;
  readonly height: number;
  readonly touch: boolean;
}

mkdirSync(OUT, { recursive: true });
const executablePath = process.env.CHROMIUM_PATH;
const browser = await chromium.launch(executablePath ? { executablePath } : {});
try {
  const wide = await meetPola(browser, 'Gram solo', { width: 900, height: 720, touch: false });
  // The panel with the task would cover the tower of the town hall.
  await wide.getByRole('region', { name: 'Zadanie' }).evaluate((panel) => {
    panel.style.visibility = 'hidden';
  });
  await wide.screenshot({ path: `${OUT}/lesson.png` });
  for (const [index, role] of ['Gracz A', 'Gracz B'].entries()) {
    const phone = await meetPola(browser, role, { width: 360, height: 560, touch: true });
    await phone.getByRole('button', { name: 'Porozmawiaj: Pola' }).click();
    await phone.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
    await phone.getByLabel('Liczba butelek').waitFor();
    await phone.screenshot({ path: `${OUT}/player-${String(index + 1)}.png` });
  }
} finally {
  await browser.close();
  await server.close();
}
