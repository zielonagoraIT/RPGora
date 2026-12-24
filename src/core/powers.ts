import { plainPowers, type HeroPowers } from './combat';
import type { Gear } from './gear';
import type { SkillId } from './skills';

/** What the hero's skills and things change in a fight. */
export function powersOf(
  skills: readonly SkillId[],
  { hat, trinket }: Omit<Gear, 'pockets'> = {},
): HeroPowers {
  const { strength, restPerPoint, safeTime } = plainPowers;
  return {
    strength: strength + (skills.includes('first-aid') ? 1 : 0) + (hat === 'helmet' ? 1 : 0),
    strongAgainst: [
      ...(skills.includes('net-safety') ? (['spam'] as const) : []),
      ...(hat === 'paper-crown' ? (['pigeon'] as const) : []),
    ],
    hiddenFrom: hat === 'postman-cap' ? ['spam'] : [],
    restPerPoint: hat === 'vine-wreath' ? restPerPoint / 2 : restPerPoint,
    safeTime: trinket === 'reflector' ? safeTime * 1.7 : safeTime,
  };
}
