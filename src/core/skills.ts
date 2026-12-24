/** Stored in saves, so never rename or remove one. */
export const SKILL_IDS = ['logic', 'history', 'net-safety', 'first-aid'] as const;
export type SkillId = (typeof SKILL_IDS)[number];

const isSkill = (value: unknown): value is SkillId => SKILL_IDS.some((id) => id === value);

/** Every level after the first gives one skill, until there are no more. */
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

/** Later levels let the hero upgrade the skills, one with each. */
const upgradesAt = (level: number): number =>
  Math.min(Math.max(0, level - 1 - SKILL_IDS.length), SKILL_IDS.length);

/** The upgrades the hero really has: only of learned skills, and no more than the level allows. */
export function upgradedSkills(
  upgrades: readonly SkillId[],
  chosen: readonly SkillId[],
  level: number,
): readonly SkillId[] {
  const learned = learnedSkills(chosen, level);
  return upgrades.filter((skill) => learned.includes(skill)).slice(0, upgradesAt(level));
}

/** How many upgrades are waiting to be chosen. All skills come first. */
export function upgradesToChoose(
  upgrades: readonly SkillId[],
  chosen: readonly SkillId[],
  level: number,
): number {
  if (skillsToChoose(chosen, level) > 0) return 0;
  return upgradesAt(level) - upgradedSkills(upgrades, chosen, level).length;
}

export function upgradeSkill(
  upgrades: readonly SkillId[],
  chosen: readonly SkillId[],
  level: number,
  skill: SkillId,
): readonly SkillId[] {
  const upgraded = upgradedSkills(upgrades, chosen, level);
  return upgradesToChoose(upgrades, chosen, level) === 0 ||
    upgraded.includes(skill) ||
    !chosen.includes(skill)
    ? upgrades
    : [...upgraded, skill];
}

/** Reads the skills or their upgrades from a save. Anything unreadable is dropped rather than guessed. */
export function parseSkills(value: unknown): readonly SkillId[] | undefined {
  return Array.isArray(value) ? [...new Set(value.filter(isSkill))] : undefined;
}
