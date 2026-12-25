import { heroTexts, skillTexts } from '../content/skills';
import { statsTexts, statTexts } from '../content/stats';
import type { Hero } from '../core/hero';
import type { HeroLevel } from '../core/progress';
import { SKILL_IDS, type SkillId } from '../core/skills';
import { HIGHEST_STAT, STAT_IDS, type Stats } from '../core/stats';
import { openDialog } from './dialog';
import { button, element } from './dom';
import { gearSection, type GearChoices, type GearState } from './gear-section';
import { createHeroPortrait } from './hero-portrait';
import { statBoxes } from './stat-picker';

export interface Waiting {
  readonly skills: number;
  readonly upgrades: number;
  readonly points: number;
}

export interface HeroButton {
  readonly element: HTMLButtonElement;
  /** Shows how many skills, upgrades and points are waiting for the player. */
  call(waiting: Waiting): void;
}

export function createHeroButton(onOpen: () => void): HeroButton {
  const open = button(heroTexts.open, onOpen);
  open.hidden = true;
  return {
    element: open,
    call({ skills, upgrades, points }) {
      open.classList.toggle('calling', skills > 0 || upgrades > 0 || points > 0);
      const label = [
        heroTexts.open,
        ...(skills > 0 ? [heroTexts.skillWaiting] : []),
        ...(upgrades > 0 ? [heroTexts.upgradeWaiting] : []),
        ...(points > 0 ? [heroTexts.pointsWaiting] : []),
      ];
      open.setAttribute('aria-label', label.join(', '));
    },
  };
}

export interface HeroState extends GearState {
  readonly hero: Hero;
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

export interface HeroWindowOptions extends GearChoices {
  /** Asked again after every choice. */
  readonly state: () => HeroState;
  readonly onLearn: (skill: SkillId) => void;
  readonly onUpgrade: (skill: SkillId) => void;
  /** Opens the window with the statistics and calls back when it is closed. */
  readonly onStats: (closed: () => void) => void;
  readonly onClosed: () => void;
}

/** The level, the skills and the backpack, with buttons for everything that can be chosen. */
export function showHeroWindow(root: HTMLElement, options: HeroWindowOptions): void {
  const dialog = openDialog(root, options.onClosed);
  const close = button(
    heroTexts.close,
    () => {
      dialog.close();
    },
    'primary',
  );
  const content = element('div');
  const thenDraw =
    <Id extends string>(choose: (id: Id) => void, focus: (id: Id) => HTMLElement) =>
    (id: Id): void => {
      choose(id);
      draw();
      focus(id).focus({ preventScroll: true });
    };
  const draw = (): void => {
    const state = options.state();
    const skills = skillSection(
      state,
      thenDraw(options.onLearn, () => close),
      thenDraw(options.onUpgrade, () => close),
    );
    // After a change the focus goes back to the same thing.
    const tile = (id: string) =>
      content.querySelector<HTMLElement>(`button[data-item="${id}"]`) ?? close;
    const gear = gearSection(state, {
      onToy: thenDraw(options.onToy, tile),
      onHat: thenDraw(options.onHat, tile),
      onTrinket: thenDraw(options.onTrinket, tile),
      onAmulet: thenDraw(options.onAmulet, tile),
    });
    // A skill waiting to be chosen comes first, and otherwise the backpack does.
    const sections =
      state.toChoose + state.toUpgrade > 0 ? [...skills, ...gear] : [...gear, ...skills];
    const stats = statsSection(state, () => {
      options.onStats(() => {
        draw();
        // The button is gone when all points are shared out.
        const again = content.querySelector<HTMLElement>('.stats-button') ?? close;
        again.focus({ preventScroll: true });
      });
    });
    content.replaceChildren(...levelSection(state), ...stats, ...sections);
  };
  draw();
  dialog.append(content, element('div', { className: 'actions' }, close));
  // The button is at the bottom, but reading starts at the top.
  close.focus({ preventScroll: true });
}

function levelSection({ hero, gear, level: { level, points, next } }: HeroState): HTMLElement[] {
  const portrait = createHeroPortrait();
  portrait.show(hero.look, 'down', gear.hat);
  const bar = element('progress');
  bar.max = next ?? points;
  bar.value = points;
  bar.setAttribute('aria-hidden', 'true');
  return [
    element(
      'h2',
      { className: 'saved-hero' },
      portrait.canvas,
      element('span', { text: `${hero.name}. ${heroTexts.level(level)}` }),
    ),
    bar,
    element('p', { text: heroTexts.points(points, next) }),
    element('p', { className: 'hint', text: heroTexts.pointsHint }),
  ];
}

function statsSection(
  { stats, statPoints, fighting }: HeroState,
  onOpen: () => void,
): HTMLElement[] {
  const waiting = statPoints > 0;
  const open = button(statsTexts.give(statPoints), onOpen, 'stats-button primary');
  open.disabled = fighting;
  const summary = STAT_IDS.map((id) =>
    element(
      'li',
      {},
      element('span', { text: statTexts[id].name }),
      statBoxes(stats[id]),
      element('span', { text: statsTexts.value(stats[id], HIGHEST_STAT) }),
    ),
  );
  return [
    element('h3', { text: statsTexts.heading }),
    element('ul', { className: 'stat-summary' }, ...summary),
    ...(waiting ? [element('div', { className: 'actions' }, open)] : []),
    element('p', {
      className: 'hint',
      text: waiting && fighting ? statsTexts.notInFight : statsTexts.forGood,
    }),
  ];
}

function skillSection(
  { skills, toChoose, upgraded, toUpgrade, level }: HeroState,
  onLearn: (skill: SkillId) => void,
  onUpgrade: (skill: SkillId) => void,
): HTMLElement[] {
  const list = element('ul', { className: 'things' });
  for (const id of SKILL_IDS) {
    const { name, description, upgrade } = skillTexts[id];
    const learned = skills.includes(id);
    const better = upgraded.includes(id);
    const canUpgrade = learned && !better && toUpgrade > 0;
    const texts = [
      element('strong', { text: name }),
      element('span', { className: 'hint', text: description }),
    ];
    if (better || canUpgrade) {
      texts.push(element('span', { className: 'hint', text: heroTexts.upgrade(upgrade) }));
    }
    if (learned) {
      const state = better ? heroTexts.upgraded : heroTexts.learned;
      texts.push(element('span', { className: 'owned', text: state }));
    }
    const choose = !learned && toChoose > 0 ? onLearn : canUpgrade ? onUpgrade : undefined;
    const choice = choose
      ? button('', () => {
          choose(id);
        })
      : element('div', { className: learned ? 'have' : 'missing' });
    choice.append(...texts);
    list.append(element('li', {}, choice));
  }
  const waiting = toChoose + toUpgrade > 0;
  return [
    element('h3', { text: heroTexts.skills }),
    element('p', {
      className: waiting ? 'tagline' : 'hint',
      text: skillHint({ skills, toChoose, toUpgrade, level }),
    }),
    list,
  ];
}

function skillHint({
  skills,
  toChoose,
  toUpgrade,
  level,
}: Pick<HeroState, 'skills' | 'toChoose' | 'toUpgrade' | 'level'>): string {
  if (toChoose > 0) return heroTexts.choose;
  if (toUpgrade > 0) return heroTexts.chooseUpgrade;
  if (skills.length < SKILL_IDS.length) return heroTexts.nextSkill;
  return level.next === undefined ? heroTexts.allSkills : heroTexts.nextUpgrade;
}
