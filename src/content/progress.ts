import { levelAt, sumPoints, type HeroLevel } from '../core/progress';
import type { SaveGame } from '../core/save';
import { chessResidents, TASK_POINTS, WIN_POINTS } from './chess';
import { postcards } from './postcards';
import type { StepId } from './story';

/** What each finished step is worth. A puzzle gives more than a talk. */
export const stepPoints: Record<StepId, number> = {
  meet: 10,
  witnesses: 30,
  message: 30,
  lock: 30,
  impostor: 60,
  ending: 40,
  'cellar-meet': 40,
  'cellar-ghosts': 40,
  'cellar-king': 70,
  'cellar-ending': 50,
};

const POSTCARD_POINTS = 20;
export const postcardPoints: Readonly<Record<string, number>> = Object.fromEntries(
  postcards.map(({ id }) => [id, POSTCARD_POINTS]),
);

const chessTaskPoints = Object.fromEntries(
  chessResidents.flatMap(({ tasks }) => tasks.map(({ id }) => [id, TASK_POINTS])),
);
const chessWinPoints = Object.fromEntries(
  chessResidents.map(({ id, level }) => [id, WIN_POINTS[level]]),
);

export function heroLevel({ quest, postcards: found, chess }: SaveGame): HeroLevel {
  return levelAt(
    sumPoints(stepPoints, quest?.done ?? []) +
      sumPoints(postcardPoints, found ?? []) +
      sumPoints(chessTaskPoints, chess?.solved ?? []) +
      sumPoints(chessWinPoints, chess?.won ?? []),
  );
}
