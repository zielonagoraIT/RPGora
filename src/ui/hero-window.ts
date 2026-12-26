import { heroTexts } from '../content/skills';
import type { HatId, ItemId } from '../core/gear';
import type { Hero, HeroLook } from '../core/hero';
import { backpackTab, type GearChoices, type GearState } from './backpack-tab';
import { collectionsTab, firstCollected, type CollectionsState } from './collections-tab';
import { button, element } from './dom';
import { gameTab, type GameTabState, type GameTopic } from './game-tab';
import { openGameWindow } from './game-window';
import { createHeroPortrait } from './hero-portrait';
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
  /** Shows the hero as in the city. */
  dress(look: HeroLook, hat: HatId | undefined): void;
}

export function createHeroButton(onOpen: () => void): HeroButton {
  const portrait = createHeroPortrait();
  const open = button('', onOpen, 'hero-button');
  open.append(portrait.canvas, element('span', { text: heroTexts.open }));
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
    dress(look, hat) {
      portrait.show(look, 'down', hat);
    },
  };
}

export interface HeroState extends GearState, TraitState {
  readonly hero: Hero;
}

export interface HeroWindowOptions extends GearChoices, TraitChoices {
  /** Asked again after every choice. */
  readonly state: () => HeroState;
  readonly collections: () => CollectionsState;
  readonly game: () => GameTabState;
  readonly onClosed: () => void;
}

/** Everything there is besides the city: things, the hero, collections and the game itself. */
export function showHeroWindow(root: HTMLElement, options: HeroWindowOptions): void {
  const first = options.state();
  const { hero, level, toyInHand } = first;
  let item: ItemId = toyInHand;
  let trait = firstTrait(first);
  let collected = firstCollected(options.collections());
  let topic: GameTopic = 'walking';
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
        {
          name: heroTexts.tabs.collections,
          draw: () =>
            collectionsTab(options.collections(), collected, (touched) => {
              collected = touched;
              window.draw();
            }),
        },
        {
          name: heroTexts.tabs.game,
          draw: () =>
            gameTab(options.game(), topic, (touched) => {
              topic = touched;
              window.draw();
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
