import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { residents } from '../../src/content/clock-quest';
import { chessResidents } from '../../src/content/chess';
import { postcardTexts } from '../../src/content/postcards';
import { decodeCity, isWalkable, type CityFile, type Position } from '../../src/core/city-map';
import { FACINGS, neighbour, type Facing } from '../../src/core/movement';
import { playerPosition } from './city';

const map = decodeCity(JSON.parse(readFileSync('public/city/map.json', 'utf8')) as CityFile);
const KEYS: Readonly<Record<Facing, string>> = {
  down: 'ArrowDown',
  up: 'ArrowUp',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};

const idOf = ({ x, y }: Position): string => `${String(x)},${String(y)}`;
const taken = new Set([...residents, ...chessResidents].map(idOf));

/** For every tile within reach of the goal, the direction of the shortest way there. */
function waysTo(goal: Position): ReadonlyMap<string, Facing> {
  const back: Readonly<Record<Facing, Facing>> = {
    ...{ down: 'up', up: 'down' },
    ...{ left: 'right', right: 'left' },
  };
  const ways = new Map<string, Facing>();
  const queue = [goal];
  for (const from of queue) {
    for (const facing of FACINGS) {
      const next = neighbour(from, facing);
      const id = idOf(next);
      if (id === idOf(goal) || ways.has(id) || taken.has(id) || !isWalkable(map, next)) continue;
      ways.set(id, back[facing]);
      queue.push(next);
    }
  }
  return ways;
}

/**
 * Holds the arrow keys that lead to the goal. It runs inside the page and turns on the very tile
 * where the way turns, because on a slow computer a test looking from outside reacts tiles too late.
 */
async function holdKeysTo(page: Page, goal: Position): Promise<void> {
  const keys = Object.fromEntries([...waysTo(goal)].map(([tile, facing]) => [tile, KEYS[facing]]));
  await page.evaluate(
    ({ keys, goal }) =>
      new Promise<void>((resolve) => {
        const game = document.querySelector<HTMLElement>('#game');
        if (!game) throw new Error('There is no game on the page');
        let held: string | undefined;
        const send = (type: 'keydown' | 'keyup', code: string): void => {
          document.body.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
        };
        const steer = (): void => {
          const at = game.dataset.player ?? '';
          const wanted = at === goal ? undefined : keys[at];
          if (held && held !== wanted) send('keyup', held);
          held = wanted;
          // Sent again and again like a real held key, so walking goes on after a window closes.
          if (held) send('keydown', held);
          if (at !== goal) return;
          observer.disconnect();
          clearInterval(repeat);
          resolve();
        };
        const observer = new MutationObserver(steer);
        observer.observe(game, { attributeFilter: ['data-player'] });
        const repeat = setInterval(steer, 100);
      }),
    { keys, goal: idOf(goal) },
  );
}

/** Walks through the real streets with the arrow keys, throwing bubbles all the way. */
export async function walkTo(page: Page, x: number, y: number): Promise<void> {
  const deadline = Date.now() + 90_000;
  const card = page.getByRole('button', { name: postcardTexts.keep });
  await page.keyboard.down('Space');
  const walk = holdKeysTo(page, { x, y }).then(() => true);
  while (!(await Promise.race([walk, page.waitForTimeout(100)]))) {
    if (Date.now() > deadline) {
      const at = await playerPosition(page);
      throw new Error(`Stuck at ${idOf(at)} before ${idOf({ x, y })}`);
    }
    // The way can lead past a postcard, which stops the city until the player puts it away.
    if (await card.isVisible()) {
      await card.click();
      await page.locator('dialog').waitFor({ state: 'detached' });
      await page.keyboard.up('Space');
      await page.keyboard.down('Space');
    }
  }
  await page.keyboard.up('Space');
}
