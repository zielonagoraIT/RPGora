import { expect, test, type Page } from '@playwright/test';
import { impostorPuzzles } from '../../src/content/impostor-puzzles';
import { enterCity } from './city';
import { answer, HALINA, readToEnd, takeShortcut, talk, use } from './quest';
import { walkTo } from './route';

// Recording a film of several minutes slows a small machine down. Steps and pages are still kept.
test.use({ trace: { mode: 'retain-on-failure', screenshots: false } });

/** Dodges, throws bubbles and answers the puzzles until all three masks are off. */
async function defeatImpostor(page: Page): Promise<void> {
  const tale = page.getByText('jestem tylko kameleonem');
  let dodge = 'ArrowLeft';
  const deadline = Date.now() + 60_000;
  await page.keyboard.down('Space');
  while (!(await tale.isVisible())) {
    if (Date.now() > deadline) throw new Error('The fight in the tower takes too long');
    const mask = await page.getByRole('dialog').getByRole('heading').allTextContents();
    const puzzle = impostorPuzzles.find(({ easy }) => mask.includes(easy.title))?.easy;
    if (puzzle?.kind === 'one') {
      await page.keyboard.up('Space');
      await answer(
        page,
        puzzle.options.filter(({ right }) => right).map(({ text }) => text),
      );
      await page.getByRole('button', { name: 'Dalej' }).click();
      await expect(page.locator('dialog')).toHaveCount(0);
      await page.keyboard.down('Space');
    } else {
      await page.keyboard.press(dodge, { delay: 250 });
      dodge = dodge === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    }
  }
  await page.keyboard.up('Space');
}

test('the whole first quest can be played from the title screen to the end', async ({ page }) => {
  test.skip(
    test.info().project.name !== 'desktop',
    'Walking everywhere takes minutes; once is enough',
  );
  test.setTimeout(240_000);
  page.setDefaultTimeout(15_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const task = page.getByRole('region', { name: 'Zadanie' });

  await enterCity(page);
  await walkTo(page, ...HALINA);
  await use(page, 'Porozmawiaj z panią Haliną');
  await page.getByRole('button', { name: 'Łatwiejsze' }).click();

  await walkTo(page, -18, 14);
  await talk(page, 'Porozmawiaj z panią Zofią');
  await walkTo(page, -6, -40);
  await talk(page, 'Porozmawiaj z panem Markiem');
  await walkTo(page, 17, 6);
  await talk(page, 'Porozmawiaj z Olkiem');
  await walkTo(page, ...HALINA);
  await talk(page, 'Porozmawiaj z panią Haliną');
  await answer(page, ['3:00']);
  await page.getByRole('button', { name: 'Dalej' }).click();
  await readToEnd(page);
  await page.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
  await answer(page, ['Ktoś przebrany']);
  await page.getByRole('button', { name: 'Dalej' }).click();
  await answer(page, ['5 minut', 'Podaj hasło', 'ratvsz']);
  await page.getByRole('button', { name: 'Dalej' }).click();

  // Straight to the door, past the board with the year.
  await expect(task).toContainText('Tablica');
  await walkTo(page, 69, 74);
  await use(page, 'Podejdź do drzwi');
  await expect(page.getByText('Rozejrzyj się wokół wieży')).toBeVisible();
  await page.getByRole('button', { name: 'Rozwiąż zagadkę' }).click();
  await page.getByLabel('Rok').fill('1487');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Dalej' }).click();
  await readToEnd(page);
  await page.getByRole('button', { name: 'Wejdź do środka' }).click();

  await defeatImpostor(page);
  // The chameleon tells it in the tower. Only then does the hero come out.
  await expect(page.locator('#game')).not.toHaveAttribute('data-player');
  await page.keyboard.press('Escape');
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
  await expect(task).toContainText('Zegar ruszył!');

  await takeShortcut(page, 'Stary Rynek');
  await walkTo(page, ...HALINA);
  await use(page, 'Porozmawiaj z panią Haliną');
  await expect(page.getByText('znowu będę potrzebować Twojej pomocy')).toBeVisible();
  await page.getByRole('button', { name: 'Zamknij' }).click();
  await expect(page.getByRole('status')).toContainText('Misja ukończona: „Zegar');
  // The arrow goes on to the next quest.
  await expect(task).toContainText('Pan Wit');
  expect(problems).toEqual([]);
});
