import { expect, type Page } from '@playwright/test';
import { fixtureActions } from '../../src/content/underground';
import type { FixtureSign } from '../../src/core/underground';
import { enterCity } from './city';

/** Starts a game with these steps done and these changes in the save. */
export async function startWith(
  page: Page,
  quest: { chosen: string; done: readonly string[] },
  rest: object,
): Promise<void> {
  await enterCity(page);
  await continueWith(page, quest, rest);
}

export async function continueWith(
  page: Page,
  quest: { chosen: string; done: readonly string[] },
  rest: object,
): Promise<void> {
  await page.evaluate(
    (changes) => {
      const save = JSON.parse(localStorage.getItem('rpgora.save') ?? '{}') as object;
      localStorage.setItem('rpgora.save', JSON.stringify({ ...save, ...changes }));
    },
    { quest: { level: 'easy', visited: [], ...quest }, ...rest },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
}

/** Holds an arrow key until the hero is in this column or row of the cellar. */
export async function hold(
  page: Page,
  key: string,
  until: { x?: number; y?: number },
): Promise<void> {
  await page.evaluate(
    ({ key, until }) =>
      new Promise<void>((resolve, reject) => {
        const game = document.querySelector<HTMLElement>('#game');
        const send = (type: 'keydown' | 'keyup'): void => {
          document.body.dispatchEvent(new KeyboardEvent(type, { code: key, bubbles: true }));
        };
        const started = Date.now();
        const steer = (): void => {
          const [x, y] = (game?.dataset.underground ?? '').split(',').map(Number);
          const there = x === (until.x ?? x) && y === (until.y ?? y);
          if (!there && Date.now() - started < 20_000) {
            send('keydown');
            return;
          }
          clearInterval(repeat);
          observer.disconnect();
          send('keyup');
          if (there) resolve();
          else reject(new Error(`Stuck at ${String(x)},${String(y)}`));
        };
        const observer = new MutationObserver(steer);
        if (game) observer.observe(game, { attributeFilter: ['data-underground'] });
        const repeat = setInterval(steer, 100);
      }),
    { key, until },
  );
}

export const press = (page: Page, sign: FixtureSign) =>
  page.getByRole('button', { name: fixtureActions[sign] }).click();
