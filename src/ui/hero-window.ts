import { heroTexts } from '../content/skills';
import type { ItemId } from '../core/gear';
import type { Hero } from '../core/hero';
import { backpackTab, type GearChoices, type GearState } from './backpack-tab';
import { button } from './dom';
import { openGameWindow } from './game-window';
import { firstTrait, heroTab, type TraitChoices, type TraitState } from './hero-tab';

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

export interface HeroState extends GearState, TraitState {
  readonly hero: Hero;
}

export interface HeroWindowOptions extends GearChoices, TraitChoices {
  /** Asked again after every choice. */
  readonly state: () => HeroState;
  readonly onClosed: () => void;
}

/** The backpack and the hero, each on a tab of its own. */
export function showHeroWindow(root: HTMLElement, options: HeroWindowOptions): void {
  const first = options.state();
  const { hero, level, toyInHand } = first;
  let item: ItemId = toyInHand;
  let trait = firstTrait(first);
  const window = openGameWindow(root, {
    title: heroTexts.title(hero.name, level.level),
    close: heroTexts.close,
    onClosed: options.onClosed,
    tabs: () => {
      const state = options.state();
      return [
        {
          name: heroTexts.tabs.backpack,
          draw: () =>
            backpackTab({
              look: hero.look,
              state,
              touched: item,
              onTouch: (touched) => {
                item = touched;
                window.draw();
              },
              onUse: (use) => {
                use(options);
                window.draw();
              },
            }),
        },
        {
          name: heroTexts.tabs.hero,
          calling: state.toChoose + state.toUpgrade + state.statPoints > 0,
          draw: () =>
            heroTab({
              look: hero.look,
              hat: state.gear.hat,
              state,
              touched: trait,
              onTouch: (touched) => {
                trait = touched;
                window.draw();
              },
              onLearn: thenDraw(options.onLearn),
              onUpgrade: thenDraw(options.onUpgrade),
              onStat: thenDraw(options.onStat),
            }),
        },
      ];
    },
  });

  function thenDraw<Id>(choose: (id: Id) => void): (id: Id) => void {
    return (id) => {
      choose(id);
      window.draw();
    };
  }
}
