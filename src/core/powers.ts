import { plainPowers, type HeroPowers } from './combat';
import type { Gear } from './gear';
import type { SkillId } from './skills';
import { plainStats, type Stats } from './stats';

/** What each point of a statistic after the first adds. */
const PER_POINT = { life: 10, haste: 0.05, unseen: 0.05, lureTime: 1000 } as const;

/** What the hero's skills, things and statistics change in a fight. */
export function powersOf(
  skills: readonly SkillId[],
  { hat, trinket }: Omit<Gear, 'pockets'> = {},
  stats: Stats = plainStats,
): HeroPowers {
  const { life, restPerPoint, safeTime, lureTime } = plainPowers;
  const [quicker, cleverer] = [stats.energy - 1, stats.intelligence - 1];
  return {
    life:
      life +
      (stats.endurance - 1) * PER_POINT.life +
      (skills.includes('first-aid') ? 20 : 0) +
      (hat === 'helmet' ? 20 : 0),
    strength: stats.strength,
    strongAgainst: skills.includes('net-safety') ? ['spam'] : [],
    hiddenFrom: hat === 'postman-cap' ? ['spam'] : [],
    restPerPoint: hat === 'vine-wreath' ? restPerPoint / 2 : restPerPoint,
    safeTime: trinket === 'reflector' ? safeTime * 1.7 : safeTime,
    haste: quicker * PER_POINT.haste,
    noticedFrom: 1 - cleverer * PER_POINT.unseen,
    lureTime: lureTime + cleverer * PER_POINT.lureTime,
  };
}
