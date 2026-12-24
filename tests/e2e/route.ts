import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { residents } from '../../src/content/clock-quest';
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
const taken = new Set(residents.map(idOf));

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

/** Walks through the real streets with the arrow keys, throwing bubbles all the way. */
export async function walkTo(page: Page, x: number, y: number): Promise<void> {
  const ways = waysTo({ x, y });
  const deadline = Date.now() + 90_000;
  let held: Facing | undefined;
  const card = page.getByRole('button', { name: postcardTexts.keep });
  await page.keyboard.down('Space');
  for (;;) {
    const at = await playerPosition(page);
    if (at.x === x && at.y === y) break;
    // The way can lead past a postcard, which stops the city until the player puts it away.
    if (await card.isVisible()) {
      await card.click();
      await page.locator('dialog').waitFor({ state: 'detached' });
      // The city ignored any key pressed while the card was open, so press them again.
      if (held) await page.keyboard.up(KEYS[held]);
      held = undefined;
      await page.keyboard.up('Space');
      await page.keyboard.down('Space');
    }
    if (Date.now() > deadline) throw new Error(`Stuck at ${idOf(at)} before ${idOf({ x, y })}`);
    const wanted = ways.get(idOf(at));
    const close = Math.abs(at.x - x) + Math.abs(at.y - y) <= 3;
    if (held && (close || wanted !== held)) {
      await page.keyboard.up(KEYS[held]);
      held = undefined;
    }
    if (wanted && close) {
      // The last tiles are taken one at a time, because a held key would lead past the goal.
      await page.keyboard.press(KEYS[wanted], { delay: 50 });
      await page.waitForTimeout(250);
    } else if (wanted && !held) {
      await page.keyboard.down(KEYS[wanted]);
      held = wanted;
    }
  }
  await page.keyboard.up('Space');
}
