import { parseChess, type ChessProgress } from './chess-progress';
import { parseFound, type Found } from './finds';
import { parseGear, type Gear } from './gear';
import { findNameProblem, tidyName, toLook, type Hero } from './hero';
import { FACINGS, type PlayerPlace } from './movement';
import { parseQuest, type QuestState } from './quest';
import { parseRecords, type Records } from './records';
import { parseSkills, type SkillId } from './skills';
import { parseStats, type Stats } from './stats';
import { parseToy, type ToyId } from './toys';

/** Everything worth keeping between two visits. */
export interface SaveGame {
  readonly hero: Hero;
  /** Missing until the hero has entered the city. */
  readonly place?: PlayerPlace;
  /** Missing in saves from before the first quest. */
  readonly quest?: QuestState;
  /** Missing in saves from before the postcards. */
  readonly postcards?: Found;
  /** Little figures. Missing until the first one is found. */
  readonly figures?: Found;
  /** Opened chests. Missing until the first one is opened. */
  readonly chests?: Found;
  /** What has been moved, opened or taken in cellars, see `src/content/underground.ts`. */
  readonly underground?: Found;
  /** Little scenes on the street where the hero has helped. Missing until the first one. */
  readonly helped?: Found;
  /** Missing in saves from before the records. */
  readonly records?: Records;
  /** The toy in the hero's hand. Missing until the player changes it. */
  readonly toy?: ToyId;
  /** In the order of choosing. Missing until the first one is chosen. */
  readonly skills?: readonly SkillId[];
  /** Skills made better, in the order of choosing. Missing until the first one. */
  readonly upgrades?: readonly SkillId[];
  /** Kinds of opponents who gave up at least once. Missing until the first one. */
  readonly beaten?: Found;
  /** What the hero carries and wears. Missing until the player changes it. */
  readonly gear?: Gear;
  /** Missing until the first task or game of chess. */
  readonly chess?: ChessProgress;
  /** How the points are shared out. Missing in saves from before the statistics. */
  readonly stats?: Stats;
  /** The game began with lessons, see `src/content/beginning.ts`. Missing in older saves. */
  readonly guided?: boolean;
}

export type SaveProblem = 'not-a-save' | 'newer-version';

export type ParsedSave =
  | { readonly ok: true; readonly save: SaveGame }
  | { readonly ok: false; readonly problem: SaveProblem };

/**
 * Raise this only when an older game could no longer read the save correctly, and teach
 * `parseSave` to upgrade the previous version. See docs/adr/0003-saves.md.
 */
export const SAVE_VERSION = 1;

const GAME_ID = 'rpgora';

export function serialiseSave(save: SaveGame): string {
  return JSON.stringify({ game: GAME_ID, version: SAVE_VERSION, ...save }, null, 2);
}

/**
 * Reads a save from the browser or from a file. The text may be damaged, edited by hand or
 * something else entirely, so nothing in it is trusted.
 */
export function parseSave(text: string): ParsedSave {
  const data = parseObject(text);
  if (data?.game !== GAME_ID || typeof data.version !== 'number') return failure('not-a-save');
  if (data.version > SAVE_VERSION) return failure('newer-version');

  const hero = parseHero(data.hero);
  if (!hero) return failure('not-a-save');
  const place = parsePlace(data.place);
  const quest = parseQuest(data.quest);
  const postcards = parseFound(data.postcards);
  const figures = parseFound(data.figures);
  const chests = parseFound(data.chests);
  const underground = parseFound(data.underground);
  const helped = parseFound(data.helped);
  const records = parseRecords(data.records);
  const toy = parseToy(data.toy);
  const skills = parseSkills(data.skills);
  const upgrades = parseSkills(data.upgrades);
  const beaten = parseFound(data.beaten);
  const gear = parseGear(data.gear);
  const chess = parseChess(data.chess);
  const stats = parseStats(data.stats);
  return {
    ok: true,
    save: {
      hero,
      ...(place && { place }),
      ...(quest && { quest }),
      ...(postcards && { postcards }),
      ...(figures && { figures }),
      ...(chests && { chests }),
      ...(underground && { underground }),
      ...(helped && { helped }),
      ...(records && { records }),
      ...(toy && { toy }),
      ...(skills && { skills }),
      ...(upgrades && { upgrades }),
      ...(beaten && { beaten }),
      ...(gear && { gear }),
      ...(chess && { chess }),
      ...(stats && { stats }),
      ...(data.guided === true && { guided: true }),
    },
  };
}

function failure(problem: SaveProblem): ParsedSave {
  return { ok: false, problem };
}

function parseObject(text: string): Record<string, unknown> | undefined {
  try {
    const data: unknown = JSON.parse(text);
    return isObject(data) ? data : undefined;
  } catch {
    return undefined;
  }
}

function parseHero(value: unknown): Hero | undefined {
  if (!isObject(value) || typeof value.name !== 'string') return undefined;
  const name = tidyName(value.name);
  if (findNameProblem(name)) return undefined;
  return { name, look: toLook(isObject(value.look) ? value.look : {}) };
}

function parsePlace(value: unknown): PlayerPlace | undefined {
  if (!isObject(value)) return undefined;
  const { x, y } = value;
  const facing = FACINGS.find((known) => known === value.facing);
  if (!isWholeNumber(x) || !isWholeNumber(y) || !facing) return undefined;
  return { x, y, facing };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isWholeNumber(value: unknown): value is number {
  return Number.isSafeInteger(value);
}
