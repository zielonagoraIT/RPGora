/*
 * Four numbers that say what the hero is best at. The player shares out points between them: a few
 * at the start and one for every new level. The points themselves are not saved, because they
 * follow from the level. The save keeps only how they were shared out.
 */

/** Stored in saves, so never rename or remove one. */
export const STAT_IDS = ['strength', 'endurance', 'energy', 'intelligence'] as const;
export type StatId = (typeof STAT_IDS)[number];
export type Stats = Readonly<Record<StatId, number>>;

const LOWEST = 1;
export const HIGHEST_STAT = 5;
/** Keeps a new hero from putting everything into one thing before trying the game. */
const HIGHEST_AT_START = 3;
const POINTS_AT_START = 3;

/** A hero from before the statistics: exactly as strong as everyone was then. */
export const plainStats: Stats = {
  strength: LOWEST,
  endurance: LOWEST,
  energy: LOWEST,
  intelligence: LOWEST,
};

/** How high one statistic can go at this level. */
export const statLimit = (level: number): number => (level === 1 ? HIGHEST_AT_START : HIGHEST_STAT);

const pointsAt = (level: number): number => POINTS_AT_START + level - 1;

const pointsUsed = (stats: Stats): number =>
  STAT_IDS.reduce((sum, id) => sum + stats[id] - LOWEST, 0);

/** Points waiting to be shared out. */
export function pointsLeft(stats: Stats, level: number): number {
  return Math.max(0, pointsAt(level) - pointsUsed(stats));
}

export const canRaise = (stats: Stats, stat: StatId, level: number): boolean =>
  pointsLeft(stats, level) > 0 && stats[stat] < statLimit(level);

/** Points already in use stay where they are. A hero who may share out everything keeps nothing. */
export const canLower = (stats: Stats, stat: StatId, kept: Stats = plainStats): boolean =>
  stats[stat] > kept[stat];

export function raiseStat(stats: Stats, stat: StatId, level: number): Stats {
  return canRaise(stats, stat, level) ? { ...stats, [stat]: stats[stat] + 1 } : stats;
}

export function lowerStat(stats: Stats, stat: StatId, kept: Stats = plainStats): Stats {
  return canLower(stats, stat, kept) ? { ...stats, [stat]: stats[stat] - 1 } : stats;
}

/** Spends the waiting points for the player, always on what is lowest. */
export function shareOutPoints(stats: Stats, level: number): Stats {
  let shared = stats;
  while (pointsLeft(shared, level) > 0) {
    const values = shared;
    const lowest = STAT_IDS.reduce((low, id) => (values[id] < values[low] ? id : low));
    if (!canRaise(shared, lowest, level)) break;
    shared = raiseStat(shared, lowest, level);
  }
  return shared;
}

/** The statistics the hero really has. A save edited by hand cannot spend more than there is. */
export function statsInUse(saved: Stats | undefined, level: number): Stats {
  if (!saved) return plainStats;
  let stats = plainStats;
  for (const id of STAT_IDS) {
    while (stats[id] < saved[id] && canRaise(stats, id, level)) stats = raiseStat(stats, id, level);
  }
  return stats;
}

/** Pieces of help that intelligence gives in every puzzle. */
export const puzzleHelpFrom = ({ intelligence }: Stats): number =>
  intelligence >= 5 ? 2 : intelligence >= 3 ? 1 : 0;

/** Reads the statistics from a save. A damaged one goes back to the lowest value. */
export function parseStats(value: unknown): Stats | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const saved = value as Record<string, unknown>;
  const read = (id: StatId): number => {
    const stat = saved[id];
    return typeof stat === 'number' && Number.isInteger(stat)
      ? Math.min(HIGHEST_STAT, Math.max(LOWEST, stat))
      : LOWEST;
  };
  return {
    strength: read('strength'),
    endurance: read('endurance'),
    energy: read('energy'),
    intelligence: read('intelligence'),
  };
}
