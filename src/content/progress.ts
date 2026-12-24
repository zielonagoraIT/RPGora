import { levelAt, sumPoints, type HeroLevel } from '../core/progress';
import type { SaveGame } from '../core/save';
import type { StepId } from './clock-quest';
import { postcards } from './postcards';

/** What each finished step is worth. A puzzle gives more than a talk. */
export const stepPoints: Record<StepId, number> = {
  meet: 10,
  witnesses: 30,
  message: 30,
  lock: 30,
  impostor: 60,
  ending: 40,
};

const POSTCARD_POINTS = 20;
export const postcardPoints: Readonly<Record<string, number>> = Object.fromEntries(
  postcards.map(({ id }) => [id, POSTCARD_POINTS]),
);

export function heroLevel({ quest, postcards: found }: SaveGame): HeroLevel {
  return levelAt(sumPoints(stepPoints, quest?.done ?? []) + sumPoints(postcardPoints, found ?? []));
}
