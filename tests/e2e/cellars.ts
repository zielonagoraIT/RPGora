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
  await page.addInitScript(listen);
  await page.reload();
  await page.getByRole('button', { name: 'Graj dalej' }).click();
  await expect(page.locator('#game')).toHaveAttribute('data-player', /.+/);
}

/** Keeps every message shown, because the end of a fight can replace one at any moment. */
function listen(): void {
  const page = window as Window & { messages?: string[] };
  if (page.messages) return;
  const messages: string[] = [];
  page.messages = messages;
  new MutationObserver(() => {
    const text = document.querySelector('[role="status"]')?.textContent;
    if (text && text !== messages.at(-1)) messages.push(text);
  }).observe(document, { subtree: true, childList: true, characterData: true });
}

/** Waits for a message with this text, shown since the last one a test has waited for. */
export async function expectMessage(page: Page, text: string): Promise<void> {
  const shown = () =>
    page.evaluate(() => (window as Window & { messages?: string[] }).messages ?? []);
  await expect.poll(async () => (await shown()).join('\n')).toContain(text);
  await page.evaluate((text) => {
    const { messages } = window as Window & { messages?: string[] };
    messages?.splice(0, messages.findIndex((one) => one.includes(text)) + 1);
  }, text);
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

/** Walks, or leans on a barrel, until the hero is in each of these columns and rows in turn. */
export async function go(
  page: Page,
  ...ways: readonly ({ x: number } | { y: number })[]
): Promise<void> {
  for (const way of ways) {
    const [x = 0, y = 0] = ((await page.locator('#game').getAttribute('data-underground')) ?? '')
      .split(',')
      .map(Number);
    if ('x' in way) await hold(page, way.x < x ? 'ArrowLeft' : 'ArrowRight', way);
    else await hold(page, way.y < y ? 'ArrowUp' : 'ArrowDown', way);
  }
}

export const press = (page: Page, sign: FixtureSign) =>
  page.getByRole('button', { name: fixtureActions[sign] }).click();
