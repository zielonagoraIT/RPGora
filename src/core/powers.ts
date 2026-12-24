import { plainPowers, type HeroPowers, type OpponentKind } from './combat';
import type { Gear } from './gear';
import type { SkillId } from './skills';

/** What the hero's skills and things change in a fight. */
export function powersOf(
  skills: readonly SkillId[],
  { hat, trinket, amulet }: Omit<Gear, 'pockets'> = {},
): HeroPowers {
  const { strength, restPerPoint, safeTime } = plainPowers;
  const wreath = hat === 'vine-wreath' ? 1 / 2 : 1;
  const amber = amulet === 'amber' ? 2 / 3 : 1;
  return {
    strength: strength + (skills.includes('first-aid') ? 1 : 0) + (hat === 'helmet' ? 1 : 0),
    strongAgainst: kinds([skills.includes('net-safety'), 'spam'], [amulet === 'feather', 'pigeon']),
    hiddenFrom: kinds([hat === 'postman-cap', 'spam'], [amulet === 'cat-eye', 'rat']),
    restPerPoint: restPerPoint * wreath * amber,
    safeTime: trinket === 'reflector' ? safeTime * 1.7 : safeTime,
  };
}

const kinds = (...choices: readonly (readonly [boolean, OpponentKind])[]): OpponentKind[] =>
  choices.flatMap(([chosen, kind]) => (chosen ? [kind] : []));
