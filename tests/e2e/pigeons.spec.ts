import { expect, test, type Page } from '@playwright/test';
import { findThing, openBackpack } from './backpack';
import { baker, flocks, pigeonQuest, restByStall } from '../../src/content/pigeon-quest';
import { enterCity } from './city';
import { answer, goTo, talk, use } from './quest';

test.use({ trace: { mode: 'retain-on-failure', screenshots: false } });

const task = (page: Page) => page.getByRole('region', { name: 'Zadanie' });
const besideBaker = [baker.x + 1, baker.y - 1] as const;

/** Continues a game after this many steps of the quest and these flocks. */
async function continueAfter(page: Page, steps: number, visited: string[] = []): Promise<void> {
  await enterCity(page);
  const done = pigeonQuest.slice(0, steps).map(({ id }) => id);
  await page.evaluate(
    (quest) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, quest }));
    },
    { level: 'easy', done, visited, chosen: 'pigeons' },
  );
}

/** Steps around and throws toys until the goal changes to this one. */
async function chaseUntil(page: Page, goal: string): Promise<void> {
  const deadline = Date.now() + 70_000;
  const ways = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  await page.keyboard.down('Space');
  for (let turn = 0; !(await task(page).textContent())?.includes(goal); turn += 1) {
    if (Date.now() > deadline) throw new Error(`The chase before "${goal}" takes too long`);
    await page.keyboard.press(ways[turn % ways.length] ?? 'ArrowUp', { delay: 200 });
  }
  await page.keyboard.up('Space');
}

test('the baker counts with the hero and sends for the flocks', async ({ page }) => {
  await enterCity(page);
  await goTo(page, ...besideBaker);
  await use(page, baker.action);
  await page.getByRole('button', { name: 'Łatwiejsze' }).click();
  await page.getByLabel('Liczba minut').fill('12');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(task(page)).toContainText('Przegoń trzy stadka');
  await expect(task(page)).toContainText('Stadko na deptaku');
});

test('the last flock flies away, then the chief, and the crumbs are swept', async ({ page }) => {
  test.setTimeout(200_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const [monument, theatre, lane, chief] = flocks;
  if (!monument || !theatre || !lane || !chief) throw new Error('A flock is missing');
  await continueAfter(page, 1, [theatre.id, lane.id]);
  await goTo(page, monument.x - 3, monument.y + 4);
  await chaseUntil(page, 'Przegoń Gruchacza');
  await goTo(page, chief.x, chief.y + 5);
  await chaseUntil(page, 'Wróć do pana Bruna');

  await goTo(page, ...besideBaker);
  await talk(page, baker.action);
  await answer(page, ['Zamiatać okruszki', 'Zamykać kosz']);
  await page.getByRole('button', { name: 'Dalej' }).click();
  await expect(page.getByRole('status')).toContainText('Misja ukończona: „Gołębie kontra precle”');
  await openBackpack(page);
  await expect(await findThing(page, 'Gwizdek Gruchacza')).toBeVisible();
  expect(problems).toEqual([]);
});

test('a hero tired by a flock rests by the stall, not at the other end of the city', async ({
  page,
}) => {
  const lane = flocks.find(({ id }) => id === 'flock-lane');
  if (!lane) throw new Error('A flock is missing');
  await continueAfter(page, 1);
  await goTo(page, lane.x, lane.y + 1);
  const { x, y } = restByStall;
  await expect(page.locator('#game')).toHaveAttribute('data-player', `${String(x)},${String(y)}`, {
    timeout: 30_000,
  });
  await expect(task(page)).toContainText('Przegoń trzy stadka');
});
