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
import { pointsLeft, puzzleHelpFrom, statsInUse, type Stats } from './core/stats';
import type { ToyId } from './core/toys';
import type { Game } from './game/create-game';
import { createHeroButton, showHeroWindow } from './ui/hero-window';
import type { PuzzleHelp } from './ui/puzzle-panel';
import { showStatsWindow } from './ui/stats-window';

export interface ProgressOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly save: () => SaveGame;
  readonly keep: (changes: Partial<SaveGame>) => void;
  /** Stops the city and returns what to call when the window is closed. */
  readonly pause: () => () => void;
  readonly say: (text: string) => void;
  /** True while an opponent follows the hero. */
  readonly fighting: () => boolean;
  /** Called when the hero has other toys at hand. */
  readonly onToys: (pockets: readonly ToyId[], inHand: ToyId) => void;
}

export interface Progress {
  readonly button: HTMLButtonElement;
  readonly has: (skill: SkillId) => boolean;
  readonly powers: () => HeroPowers;
  readonly gear: () => Gear;
  readonly toyInHand: () => ToyId;
  /** What the hero's skills and statistics add to a puzzle. */
  readonly puzzleHelp: () => PuzzleHelp;
  /** Shows the statistics to a player whose save is older than they are. */
  readonly introduceStats: () => void;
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
  const { ui, game, save, keep, pause, say, fighting, onToys } = options;
  const chosen = (): readonly SkillId[] => save().skills ?? [];
  const level = (): number => heroLevel(save()).level;
  const skills = (): readonly SkillId[] => learnedSkills(chosen(), level());
  const stats = (): Stats => statsInUse(save().stats, level());
  const waiting = () => ({
    skills: skillsToChoose(chosen(), level()),
    points: pointsLeft(stats(), level()),
  });
  const has = (skill: SkillId): boolean => skills().includes(skill);
  const owned = (): readonly ItemId[] => ownedItems(save());
  const gear = (): Gear => gearInUse(save().gear, owned(), pocketCount(save()));
  const powers = (): HeroPowers => powersOf(skills(), gear(), stats());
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

  const openStats = (onClosed: () => void, news = false): void => {
    showStatsWindow(ui, {
      stats: stats(),
      level: level(),
      news,
      onChange: (next) => {
        keep({ stats: next });
        open.call(waiting());
        game.setPowers(powers());
      },
      onClosed,
    });
  };

  const open = createHeroButton(() => {
    showHeroWindow(ui, {
      state: () => ({
        hero: save().hero,
        level: heroLevel(save()),
        skills: skills(),
        toChoose: waiting().skills,
        stats: stats(),
        statPoints: waiting().points,
        fighting: fighting(),
        owned: owned(),
        gear: gear(),
        pocketCount: pocketCount(save()),
        toyInHand: toyInHand(),
      }),
      onLearn: (skill) => {
        keep({ skills: learnSkill(chosen(), level(), skill) });
        open.call(waiting());
        game.setPowers(powers());
      },
      onStats: openStats,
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
  open.call(waiting());

  const nextNetTip = inTurn(netTips);
  const nextAidTip = inTurn(firstAidTips);
  let introduced = false;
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
    puzzleHelp: () => ({ logic: has('logic'), clever: puzzleHelpFrom(stats()) }),
    introduceStats() {
      if (save().stats || introduced) return;
      introduced = true;
      const resume = pause();
      openStats(() => {
        // Kept even without a change, so this window comes only once.
        keep({ stats: stats() });
        resume();
      }, true);
    },
    announce(first) {
      const news = first ? [first] : [];
      if (level() > toldLevel) {
        toldLevel = level();
        const now = waiting();
        open.call(now);
        news.push(heroTexts.newLevel(toldLevel));
        if (now.skills > 0 && now.points > 0) news.push(heroTexts.waits.both);
        else if (now.skills > 0) news.push(heroTexts.waits.skill);
        else if (now.points > 0) news.push(heroTexts.waits.point);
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
