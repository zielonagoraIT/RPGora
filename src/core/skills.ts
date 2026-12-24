import { plainPowers, type HeroPowers } from './combat';

/** Stored in saves, so never rename or remove one. */
export const SKILL_IDS = ['logic', 'history', 'net-safety', 'first-aid'] as const;
export type SkillId = (typeof SKILL_IDS)[number];

const isSkill = (value: unknown): value is SkillId => SKILL_IDS.some((id) => id === value);

/** Every level after the first gives one skill. */
const skillsAt = (level: number): number => Math.min(level - 1, SKILL_IDS.length);

/** The skills the hero really has. A save edited by hand cannot hold more than the level allows. */
export function learnedSkills(chosen: readonly SkillId[], level: number): readonly SkillId[] {
  return chosen.slice(0, skillsAt(level));
}

/** How many skills are waiting to be chosen. */
export function skillsToChoose(chosen: readonly SkillId[], level: number): number {
  return Math.max(0, skillsAt(level) - chosen.length);
}

export function learnSkill(
  chosen: readonly SkillId[],
  level: number,
  skill: SkillId,
): readonly SkillId[] {
  return chosen.includes(skill) || skillsToChoose(chosen, level) === 0
    ? chosen
    : [...chosen, skill];
}

/** What the skills change in a fight. */
export function powersOf(skills: readonly SkillId[]): HeroPowers {
  return {
    strength: plainPowers.strength + (skills.includes('first-aid') ? 1 : 0),
    strongAgainst: skills.includes('net-safety') ? ['spam'] : [],
  };
}

/** Reads the skills from a save. Anything unreadable is dropped rather than guessed. */
export function parseSkills(value: unknown): readonly SkillId[] | undefined {
  return Array.isArray(value) ? [...new Set(value.filter(isSkill))] : undefined;
}
