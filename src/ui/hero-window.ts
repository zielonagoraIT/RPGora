import { heroTexts, skillTexts } from '../content/skills';
import type { Hero } from '../core/hero';
import type { HeroLevel } from '../core/progress';
import { SKILL_IDS, type SkillId } from '../core/skills';
import { openDialog } from './dialog';
import { button, element } from './dom';
import { gearSection, type GearChoices, type GearState } from './gear-section';
import { createHeroPortrait } from './hero-portrait';

export interface HeroButton {
  readonly element: HTMLButtonElement;
  /** Shows that a skill is waiting to be chosen. */
  call(waiting: boolean): void;
}

export function createHeroButton(onOpen: () => void): HeroButton {
  const open = button(heroTexts.open, onOpen);
  open.hidden = true;
  return {
    element: open,
    call(waiting) {
      open.classList.toggle('calling', waiting);
      open.setAttribute('aria-label', waiting ? heroTexts.waiting : heroTexts.open);
    },
  };
}

export interface HeroState extends GearState {
  readonly hero: Hero;
  readonly level: HeroLevel;
  readonly skills: readonly SkillId[];
  /** How many skills the player may choose now. */
  readonly toChoose: number;
}

export interface HeroWindowOptions extends GearChoices {
  /** Asked again after every choice. */
  readonly state: () => HeroState;
  readonly onLearn: (skill: SkillId) => void;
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
    const sections = state.toChoose > 0 ? [...skills, ...gear] : [...gear, ...skills];
    content.replaceChildren(...levelSection(state), ...sections);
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

function skillSection(
  { skills, toChoose }: HeroState,
  onLearn: (skill: SkillId) => void,
): HTMLElement[] {
  const list = element('ul', { className: 'things' });
  for (const id of SKILL_IDS) {
    const { name, description } = skillTexts[id];
    const texts = [
      element('strong', { text: name }),
      element('span', { className: 'hint', text: description }),
    ];
    const learned = skills.includes(id);
    if (learned) texts.push(element('span', { className: 'owned', text: heroTexts.learned }));
    const choice =
      !learned && toChoose > 0
        ? button('', () => {
            onLearn(id);
          })
        : element('div', { className: learned ? 'have' : 'missing' });
    choice.append(...texts);
    list.append(element('li', {}, choice));
  }
  const allLearned = skills.length === SKILL_IDS.length;
  const hint =
    toChoose > 0 ? heroTexts.choose : allLearned ? heroTexts.allSkills : heroTexts.nextSkill;
  return [
    element('h3', { text: heroTexts.skills }),
    element('p', { className: toChoose > 0 ? 'tagline' : 'hint', text: hint }),
    list,
  ];
}
