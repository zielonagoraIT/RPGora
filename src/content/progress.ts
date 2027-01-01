import type { OpponentKind } from '../core/combat';
import { addFound, type Found } from '../core/finds';
import { levelAt, sumPoints, type HeroLevel } from '../core/progress';
import type { SaveGame } from '../core/save';
import { chessResidents, TASK_POINTS, WIN_POINTS } from './chess';
import { chests, figures } from './finds';
import { postcards } from './postcards';
import type { StepId } from './story';
import { cellarsWithSecrets, cellarsWithSigns, chestKey, glowKey } from './underground';
import { HELP_POINTS, streetScenes } from './street';

/** What each finished step is worth. A puzzle gives more than a talk. */
export const stepPoints: Record<StepId, number> = {
  meet: 10,
  witnesses: 30,
  suspect: 20,
  message: 20,
  lock: 20,
  impostor: 60,
  ending: 40,
  'cellar-meet': 40,
  'cellar-ghosts': 40,
  'cellar-king': 70,
  'cellar-ending': 50,
  'pigeons-meet': 30,
  'pigeons-flocks': 40,
  'pigeons-chief': 40,
  'pigeons-ending': 40,
  'fountain-meet': 10,
  'fountain-valves': 40,
  'fountain-cork': 40,
  'fountain-catch': 20,
  'fountain-ending': 40,
  'keys-meet': 10,
  'keys-plan': 60,
  'keys-ending': 30,
  'treasure-meet': 10,
  'treasure-found': 80,
  'treasure-ending': 40,
  'barrels-meet': 10,
  'barrels-plan': 60,
  'barrels-ending': 30,
  'dark-meet': 10,
  'dark-plan': 60,
  'dark-ending': 30,
  'levers-meet': 10,
  'levers-plan': 60,
  'levers-ending': 30,
};

const POSTCARD_POINTS = 20;
export const postcardPoints: Readonly<Record<string, number>> = Object.fromEntries(
  postcards.map(({ id }) => [id, POSTCARD_POINTS]),
);

const figurePoints = Object.fromEntries(figures.map(({ id }) => [id, 5]));
const chestPoints = Object.fromEntries(chests.map(({ id }) => [id, 10]));

const helpPoints = Object.fromEntries(streetScenes.map(({ id }) => [id, HELP_POINTS]));

/** For the chest behind the cracked wall of each cellar. */
const secretPoints = Object.fromEntries(cellarsWithSecrets.map(({ id }) => [chestKey(id), 15]));

/** For reading the glowing sign of each cellar. */
const glowPoints = Object.fromEntries(cellarsWithSigns.map(({ id }) => [glowKey(id), 5]));

const chessTaskPoints = Object.fromEntries(
  chessResidents.flatMap(({ tasks }) => tasks.map(({ id }) => [id, TASK_POINTS])),
);
const chessWinPoints = Object.fromEntries(
  chessResidents.map(({ id, level }) => [id, WIN_POINTS[level]]),
);

/** For the first win over each kind of opponents. Later ones give nothing. */
export const FIRST_WIN_POINTS = 5;
const firstWinPoints: Readonly<Record<OpponentKind, number>> = {
  pigeon: FIRST_WIN_POINTS,
  spam: FIRST_WIN_POINTS,
  rat: FIRST_WIN_POINTS,
  bat: FIRST_WIN_POINTS,
  impostor: FIRST_WIN_POINTS,
  ghost: FIRST_WIN_POINTS,
  'rat-king': FIRST_WIN_POINTS,
  'pigeon-chief': FIRST_WIN_POINTS,
};

/** Steps that nobody finishes without this win, so they prove it in older saves too. */
const provenWins: Partial<Record<StepId, OpponentKind>> = {
  impostor: 'impostor',
  'cellar-ghosts': 'ghost',
  'cellar-king': 'rat-king',
  'pigeons-flocks': 'pigeon',
  'pigeons-chief': 'pigeon-chief',
};

/** Kinds of opponents who have given up at least once. */
export function beatenKinds({ beaten = [], quest }: SaveGame): Found {
  const wins: Readonly<Record<string, OpponentKind>> = provenWins;
  return (quest?.done ?? []).reduce((kinds, step) => {
    const kind = Object.hasOwn(wins, step) ? wins[step] : undefined;
    return kind ? addFound(kinds, kind) : kinds;
  }, beaten);
}

export function heroLevel(save: SaveGame): HeroLevel {
  const { quest, postcards: found, chess } = save;
  return levelAt(
    sumPoints(stepPoints, quest?.done ?? []) +
      sumPoints(postcardPoints, found ?? []) +
      sumPoints(figurePoints, save.figures ?? []) +
      sumPoints(chestPoints, save.chests ?? []) +
      sumPoints(secretPoints, save.underground ?? []) +
      sumPoints(glowPoints, save.underground ?? []) +
      sumPoints(helpPoints, save.helped ?? []) +
      sumPoints(firstWinPoints, beatenKinds(save)) +
      sumPoints(chessTaskPoints, chess?.solved ?? []) +
      sumPoints(chessWinPoints, chess?.won ?? []),
  );
}
