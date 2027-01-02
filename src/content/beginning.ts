import type { Position } from '../core/city-map';
import type { SaveGame } from '../core/save';
import type { Dialogue } from './clock-quest';

/*
 * The first minutes of a new game: first walking, then the first quest with the first toy, and the
 * rest of the city little by little. Only a save marked as `guided` goes through it, so older
 * games, adventures from files and players who know the game have everything at once.
 */

/** South on the market square, with a straight and free way to Pani Halina. */
export const guidedStart: Position = { x: 1, y: 43 };

const STEPS_TO_LEARN = 4;

type Deeds = Pick<SaveGame, 'guided' | 'quest' | 'chests' | 'records'>;

/**
 * False until the hero has done anything in the city. Such a hero has no toy yet, so nobody
 * bothers them and the screen shows nothing about fights.
 */
export const isReady = ({ guided, quest, chests = [] }: Deeds): boolean =>
  !guided || (quest?.done.length ?? 0) > 0 || chests.length > 0;

export const beginningTexts = {
  touch: 'Przesuń palcem złote kółko, żeby chodzić.',
  keys: 'Chodź strzałkami albo klawiszami WASD.',
  onward: 'Świetnie! Idź tam, gdzie pokazuje strzałka.',
  skip: 'Znam już grę',
  gift: 'Weź te bańki mydlane, bo w mieście rozrabiają gołębie!',
  fightByTouch: 'Ktoś Cię zaczepia! Naciśnij okrągły przycisk po prawej.',
  fightByKeys: 'Ktoś Cię zaczepia! Naciśnij spację.',
  newMissions: 'Na mapie są nowe misje!',
} as const;

/** What to tell a new player now. Nothing once the hero is ready. */
export function lessonFor(save: Deeds, touch: boolean): string | undefined {
  if (isReady(save)) return undefined;
  if ((save.records?.steps ?? 0) >= STEPS_TO_LEARN) return beginningTexts.onward;
  return touch ? beginningTexts.touch : beginningTexts.keys;
}

/** The first toy changes hands just before the last line, which asks for help. */
export const withGift = ({ speaker, lines }: Dialogue): Dialogue => ({
  speaker,
  lines: [...lines.slice(0, -1), beginningTexts.gift, ...lines.slice(-1)],
});
