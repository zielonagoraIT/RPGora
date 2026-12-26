import { plainPowers, type HeroPowers, type OpponentKind } from './combat';
import type { Gear } from './gear';
import type { SkillId } from './skills';
import { plainStats, type Stats } from './stats';

/** What each point of a statistic after the first adds. */
const PER_POINT = { life: 10, haste: 0.05, unseen: 0.05, lureTime: 1000 } as const;

/** Added to every hit by things and skills that work against one kind of opponents. */
const EXTRA_HIT = 20;
/** With this much even a plain toy makes a message give up at once. */
const BEST_EXTRA_HIT = 40;
const BEST_HEALING = 1.5;
/** The smell of grapes on the hat keeps rats busy for longer. */
const HAT_LURE_TIME = 3000;

/** What the hero's skills, things and statistics change in a fight. */
export function powersOf(
  skills: readonly SkillId[],
  { hat, trinket, amulet }: Gear = {},
  stats: Stats = plainStats,
  upgraded: readonly SkillId[] = [],
): HeroPowers {
  const { life, restPerPoint, safeTime, lureTime } = plainPowers;
  const [quicker, cleverer] = [stats.energy - 1, stats.intelligence - 1];
  const wreath = hat === 'vine-wreath' ? 1 / 2 : 1;
  const amber = amulet === 'amber' ? 2 / 3 : 1;
  return {
    life:
      life +
      (stats.endurance - 1) * PER_POINT.life +
      (skills.includes('first-aid') ? 20 : 0) +
      (hat === 'helmet' ? 20 : 0) +
      (amulet === 'cork' ? 20 : 0) +
      (amulet === 'hoop' ? 30 : 0),
    strength: stats.strength,
    extraHit: {
      ...(skills.includes('net-safety') && {
        spam: upgraded.includes('net-safety') ? BEST_EXTRA_HIT : EXTRA_HIT,
      }),
      ...((amulet === 'feather' || hat === 'paper-crown') && { pigeon: EXTRA_HIT }),
    },
    hiddenFrom: kinds(
      [hat === 'postman-cap', 'spam'],
      [amulet === 'cat-eye', 'rat'],
      [trinket === 'whistle', 'pigeon'],
      [amulet === 'wooden-bat', 'bat'],
      [amulet === 'wooden-bat', 'ghost'],
    ),
    restPerPoint: restPerPoint * wreath * amber * (trinket === 'thermos' ? 0.7 : 1),
    healing:
      (upgraded.includes('first-aid') ? BEST_HEALING : plainPowers.healing) *
      (amulet === 'golden-seed' ? 1.3 : 1),
    safeTime: safeTime * (trinket === 'reflector' ? 1.7 : 1) * (amulet === 'padlock' ? 1.5 : 1),
    haste: quicker * PER_POINT.haste + (amulet === 'horseshoe' ? 0.1 : 0),
    noticedFrom: (1 - cleverer * PER_POINT.unseen) * (hat === 'merchant-hat' ? 0.8 : 1),
    lureTime:
      lureTime + cleverer * PER_POINT.lureTime + (hat === 'winemaker-hat' ? HAT_LURE_TIME : 0),
  };
}

const kinds = (...choices: readonly (readonly [boolean, OpponentKind])[]): OpponentKind[] =>
  choices.flatMap(([chosen, kind]) => (chosen ? [kind] : []));
