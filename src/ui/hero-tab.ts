import { heroTexts, skillTexts } from '../content/skills';
import { statsTexts, statTexts } from '../content/stats';
import type { HeroLook } from '../core/hero';
import type { HatId } from '../core/gear';
import type { HeroLevel } from '../core/progress';
import { skillColours, skillIcons } from '../core/skill-art';
import { SKILL_IDS, type SkillId } from '../core/skills';
import { canRaise, HIGHEST_STAT, STAT_IDS, type StatId, type Stats } from '../core/stats';
import { button, element } from './dom';
import { createPicture } from './drawing-picture';
import type { Info } from './game-window';
import { createHeroPortrait } from './hero-portrait';
import { statBoxes } from './stat-picker';

export interface TraitState {
  readonly level: HeroLevel;
  readonly skills: readonly SkillId[];
  /** How many skills the player may choose now. */
  readonly toChoose: number;
  readonly upgraded: readonly SkillId[];
  /** How many skills the player may upgrade now. */
  readonly toUpgrade: number;
  readonly stats: Stats;
  /** Points waiting to be shared out. */
  readonly statPoints: number;
  /** An opponent follows the hero, so it is too late to prepare. */
  readonly fighting: boolean;
}

export interface TraitChoices {
  readonly onLearn: (skill: SkillId) => void;
  readonly onUpgrade: (skill: SkillId) => void;
  /** Adds one point. */
  readonly onStat: (stat: StatId) => void;
}

/** What can be touched here: the level, a statistic or a skill. */
export type Trait = 'level' | StatId | SkillId;

export interface HeroTabOptions extends TraitChoices {
  readonly look: HeroLook;
  readonly hat: HatId | undefined;
  readonly state: TraitState;
  readonly touched: Trait;
  readonly onTouch: (trait: Trait) => void;
}

/** The level, the statistics and the skills. */
export function heroTab(options: HeroTabOptions): {
  readonly content: readonly HTMLElement[];
  readonly info: Info;
} {
  const { look, hat, state, touched, onTouch } = options;
  const { points, next } = state.level;

  const trait = (id: Trait, className: string, ...children: HTMLElement[]): HTMLButtonElement => {
    const choice = button(
      '',
      () => {
        onTouch(id);
      },
      className,
    );
    choice.dataset.key = id;
    choice.setAttribute('aria-pressed', String(id === touched));
    choice.append(...children);
    return choice;
  };

  const portrait = createHeroPortrait();
  portrait.show(look, 'down', hat);
  const bar = element('progress');
  bar.max = next ?? points;
  bar.value = points;
  bar.setAttribute('aria-hidden', 'true');
  const progress = element('span', { text: heroTexts.points(points, next) });

  const stats = STAT_IDS.map((id) =>
    trait(
      id,
      'trait',
      element('span', { text: statTexts[id].name }),
      statBoxes(state.stats[id]),
      element('span', {
        className: 'unseen',
        text: statsTexts.value(state.stats[id], HIGHEST_STAT),
      }),
    ),
  );
  const skills = SKILL_IDS.map((id) => {
    const { name } = skillTexts[id];
    const learned = state.skills.includes(id);
    const better = state.upgraded.includes(id);
    const choice = trait(
      id,
      'skill',
      createPicture(skillIcons[id], skillColours),
      element('span', { text: name }),
    );
    choice.classList.toggle('missing', !learned);
    choice.classList.toggle('in-use', better);
    if (learned) {
      choice.setAttribute(
        'aria-label',
        better ? heroTexts.upgraded(name) : heroTexts.learned(name),
      );
    }
    return choice;
  });

  return {
    content: [
      trait('level', 'level', portrait.canvas, bar, progress),
      section(
        statsTexts.heading,
        state.statPoints > 0 ? statsTexts.points(state.statPoints) : '',
        element('div', { className: 'traits' }, ...stats),
      ),
      section(
        heroTexts.skills,
        waitingSkills(state),
        element('div', { className: 'skills' }, ...skills),
      ),
    ],
    info: infoOn(options),
  };
}

/** What the player can do now comes first. */
export function firstTrait({ toChoose, skills, statPoints }: TraitState): Trait {
  const [stat] = STAT_IDS;
  const skill = SKILL_IDS.find((id) => !skills.includes(id));
  return toChoose > 0 && statPoints === 0 && skill ? skill : stat;
}

const section = (heading: string, waiting: string, content: HTMLElement): HTMLElement =>
  element(
    'section',
    {},
    element('h3', {}, element('span', { text: heading }), element('span', { text: waiting })),
    content,
  );

function waitingSkills({ toChoose, toUpgrade }: TraitState): string {
  if (toChoose > 0) return heroTexts.toChoose(toChoose);
  return toUpgrade > 0 ? heroTexts.toUpgrade(toUpgrade) : '';
}

function infoOn({ touched, state, onLearn, onUpgrade, onStat }: HeroTabOptions): Info {
  if (touched === 'level') {
    return { name: heroTexts.level(state.level.level), text: heroTexts.pointsHint };
  }
  const stat = STAT_IDS.find((id) => id === touched);
  if (stat) return statInfo(stat, state, onStat);
  const skill = SKILL_IDS.find((id) => id === touched);
  if (skill) return skillInfo(skill, state, onLearn, onUpgrade);
  throw new Error(`Nothing is known about ${touched}`);
}

function statInfo(
  id: StatId,
  { stats, statPoints, level: { level }, fighting }: TraitState,
  onStat: (id: StatId) => void,
): Info {
  const { name, description } = statTexts[id];
  const say = (more: string): Info => ({ name, text: `${description} ${more}` });
  if (statPoints === 0) return say(statsTexts.shareAgain);
  if (fighting) return { name, text: statsTexts.notInFight };
  if (!canRaise(stats, id, level)) {
    return { name, text: stats[id] < HIGHEST_STAT ? statsTexts.limitAtStart : description };
  }
  return {
    ...say(statsTexts.addedForGood),
    action: {
      text: statsTexts.addOne,
      run: () => {
        onStat(id);
      },
    },
  };
}

function skillInfo(
  id: SkillId,
  { skills, toChoose, upgraded, toUpgrade }: TraitState,
  onLearn: (id: SkillId) => void,
  onUpgrade: (id: SkillId) => void,
): Info {
  const { name, description, upgrade } = skillTexts[id];
  if (!skills.includes(id)) {
    if (toChoose === 0) return { name, text: `${description} ${heroTexts.nextSkill}` };
    const run = (): void => {
      onLearn(id);
    };
    return { name, text: description, action: { text: heroTexts.learn, run } };
  }
  if (upgraded.includes(id)) return { name, text: `${description} ${upgrade}` };
  if (toUpgrade === 0) return { name, text: description };
  const run = (): void => {
    onUpgrade(id);
  };
  return { name, text: heroTexts.upgrade(upgrade), action: { text: heroTexts.improve, run } };
}
