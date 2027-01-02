import { expect, test } from '@playwright/test';
import {
  chronicler,
  planPieces,
  treasureHatch,
  treasuryQuestions,
} from '../../src/content/treasury';
import { findThing, openBackpack } from './backpack';
import { undergroundTexts } from '../../src/content/underground';
import type { AskingSign } from '../../src/core/underground';
import { expectMessage, go, press, startWith } from './cellars';
import { talk } from './quest';

/** Endurance, because the test does not look where the bats are. */
const stats = { strength: 1, endurance: 4, energy: 1, intelligence: 1 };
const pieces = ['dark-meet', ...Object.keys(planPieces)];

test('all the tricks together lead to the treasure', async ({ page }) => {
  test.setTimeout(150_000);
  page.setDefaultTimeout(10_000);
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  const answer = async (sign: AskingSign): Promise<void> => {
    await press(page, sign);
    const { easy } = treasuryQuestions[sign];
    if (easy.kind === 'number') throw new Error('An answer is chosen');
    const right = easy.options.find((option) => option.right)?.text ?? '';
    await page.getByLabel(right, { exact: true }).check();
    await page.getByRole('button', { name: 'Sprawdź' }).click();
    await page.getByRole('button', { name: 'Dalej' }).click();
  };
  const place = { x: treasureHatch.x, y: treasureHatch.y + 1, facing: 'up' };
  const done = [...pieces, 'treasure-meet'];
  await startWith(page, { chosen: 'treasure', done }, { place, stats });
  await talk(page, treasureHatch.action);
  await expectMessage(page, 'Skarbiec kupca');

  await page.keyboard.down('Space');
  await go(page, { x: 18 });
  await press(page, '7');
  await go(page, { x: 13 });
  await press(page, '1');
  await expectMessage(page, 'zielona krata się otwiera');
  await go(page, { y: 12 }, { x: 23 });
  await press(page, '5');
  await go(page, { x: 25 }, { y: 6 }, { x: 27 });
  await press(page, 'r');
  await go(page, { x: 26 }, { y: 4 });
  await press(page, 'S');
  await go(page, { y: 2 });
  await press(page, 'c');
  await expectMessage(page, 'Kufer otwarty');

  await go(page, { y: 6 }, { x: 25 }, { y: 12 }, { x: 11 });
  await press(page, 'R');
  await go(page, { x: 8 }, { y: 11 }, { x: 3 }, { y: 13 }, { x: 6 }, { y: 11 });
  await expectMessage(page, 'Wszystkie płyty zajęte');
  await go(page, { y: 13 }, { x: 2 });
  await press(page, '6');
  await expectMessage(page, 'krata się otwiera');

  await go(page, { y: 12 }, { x: 15 }, { y: 8 });
  await page.keyboard.up('Space');
  await answer('M');
  await expectMessage(page, 'Złote drzwi');
  await go(page, { y: 4 });
  await answer('d');
  await expectMessage(page, 'ustępuje Ci drogi');
  await go(page, { y: 3 });
  await page.getByRole('button', { name: undergroundTexts.treasure }).click();
  await expect(page.getByRole('region', { name: 'Zadanie' })).toContainText('Pokaż kronikę');
  expect(problems).toEqual([]);
});

test('Pani Stefania gives the hat of the merchant for his chronicle', async ({ page }) => {
  const place = { x: chronicler.x, y: chronicler.y + 1, facing: 'up' };
  const done = [...pieces, 'treasure-meet', 'treasure-found'];
  await startWith(page, { chosen: 'treasure', done }, { place, stats });
  await talk(page, chronicler.action);
  await openBackpack(page);
  await expect(await findThing(page, 'Kapelusz kupca')).toBeVisible();
});
