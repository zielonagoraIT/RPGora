import { gearTexts, itemTexts, ownedItems, pocketCount } from './content/items';
import { heroLevel } from './content/progress';
import { firstAidTips, heroTexts, netTips } from './content/skills';
import type { FightEvent, HeroPowers } from './core/combat';
import {
  gearInUse,
  swapToy,
  toggleAmulet,
  toggleHat,
  toggleTrinket,
  type Gear,
  type ItemId,
} from './core/gear';
import { powersOf } from './core/powers';
import type { SaveGame } from './core/save';
import { learnedSkills, learnSkill, skillsToChoose, type SkillId } from './core/skills';
import type { ToyId } from './core/toys';
import type { Game } from './game/create-game';
import { createHeroButton, showHeroWindow } from './ui/hero-window';

export interface ProgressOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly save: () => SaveGame;
  readonly keep: (changes: Partial<SaveGame>) => void;
  /** Stops the city and returns what to call when the window is closed. */
  readonly pause: () => () => void;
  readonly say: (text: string) => void;
  /** Called when the hero has other toys at hand. */
  readonly onToys: (pockets: readonly ToyId[], inHand: ToyId) => void;
}

export interface Progress {
  readonly button: HTMLButtonElement;
  readonly has: (skill: SkillId) => boolean;
  readonly powers: () => HeroPowers;
  readonly gear: () => Gear;
  readonly toyInHand: () => ToyId;
  /**
   * Tells about a new level and new things, after the text given here. Called when no window
   * covers the message.
   */
  readonly announce: (first?: string) => void;
  /** Advice for what has just happened in a fight, from a hero who knows better. */
  readonly tipFor: (event: FightEvent) => string | undefined;
}

/** Connects the hero's level, skills and backpack with the save, the fights and their window. */
export function startProgress(options: ProgressOptions): Progress {
  const { ui, game, save, keep, pause, say, onToys } = options;
  const chosen = (): readonly SkillId[] => save().skills ?? [];
  const level = (): number => heroLevel(save()).level;
  const skills = (): readonly SkillId[] => learnedSkills(chosen(), level());
  const waiting = (): number => skillsToChoose(chosen(), level());
  const has = (skill: SkillId): boolean => skills().includes(skill);
  const owned = (): readonly ItemId[] => ownedItems(save());
  const gear = (): Gear => gearInUse(save().gear, owned(), pocketCount(save()));
  const powers = (): HeroPowers => powersOf(skills(), gear());
  const toyInHand = (): ToyId => {
    const { toy } = save();
    const { pockets } = gear();
    const [first = 'bubbles'] = pockets;
    return toy && pockets.includes(toy) ? toy : first;
  };

  const take = (toy: ToyId): void => {
    keep({ gear: swapToy(gear(), toyInHand(), toy), toy });
    onToys(gear().pockets, toy);
  };
  const wear = (next: Gear): void => {
    keep({ gear: next });
    game.setPowers(powers());
    game.dressHero(next.hat);
  };

  const open = createHeroButton(() => {
    showHeroWindow(ui, {
      state: () => ({
        hero: save().hero,
        level: heroLevel(save()),
        skills: skills(),
        toChoose: waiting(),
        owned: owned(),
        gear: gear(),
        pocketCount: pocketCount(save()),
        toyInHand: toyInHand(),
      }),
      onLearn: (skill) => {
        keep({ skills: learnSkill(chosen(), level(), skill) });
        open.call(waiting() > 0);
        game.setPowers(powers());
      },
      onToy: take,
      onHat: (hat) => {
        wear(toggleHat(gear(), hat));
      },
      onTrinket: (trinket) => {
        wear(toggleTrinket(gear(), trinket));
      },
      onAmulet: (amulet) => {
        wear(toggleAmulet(gear(), amulet));
      },
      onClosed: pause(),
    });
  });
  open.call(waiting() > 0);

  const nextNetTip = inTurn(netTips);
  const nextAidTip = inTurn(firstAidTips);
  let toldLevel = level();
  let toldItems = owned();
  let toldPockets = pocketCount(save());
  let armed = gear().pockets.length;
  return {
    button: open.element,
    has,
    powers,
    gear,
    toyInHand,
    announce(first) {
      const news = first ? [first] : [];
      if (level() > toldLevel) {
        toldLevel = level();
        open.call(waiting() > 0);
        news.push(heroTexts.newLevel(toldLevel));
        if (waiting() > 0) news.push(heroTexts.skillWaits);
      }
      const items = owned().filter((id) => !toldItems.includes(id));
      toldItems = owned();
      if (items.length > 0) {
        news.push(gearTexts.newItem(items.map((id) => itemTexts[id].name).join(', ')));
      }
      if (pocketCount(save()) > toldPockets) {
        toldPockets = pocketCount(save());
        news.push(gearTexts.newPocket);
      }
      // An empty pocket fills by itself.
      if (gear().pockets.length > armed) {
        armed = gear().pockets.length;
        onToys(gear().pockets, toyInHand());
      }
      if (news.length > 0) say(news.join(' '));
    },
    tipFor(event) {
      if (event.type === 'hero-tired' && has('first-aid')) return nextAidTip();
      const beaten = event.type === 'opponent-gave-up' && event.opponent.kind === 'spam';
      return beaten && has('net-safety') ? nextNetTip() : undefined;
    },
  };
}

function inTurn(texts: readonly string[]): () => string | undefined {
  let next = 0;
  return () => texts[next++ % texts.length];
}
