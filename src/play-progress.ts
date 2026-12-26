import { gearTexts, itemTexts, ownedItems } from './content/items';
import { heroLevel } from './content/progress';
import { betterNetTips, firstAidTips, heroTexts, netTips } from './content/skills';
import type { FightEvent, HeroPowers } from './core/combat';
import {
  gearInUse,
  toggleAmulet,
  toggleHat,
  toggleTrinket,
  type Gear,
  type ItemId,
} from './core/gear';
import { powersOf } from './core/powers';
import type { SaveGame } from './core/save';
import {
  learnedSkills,
  learnSkill,
  skillsToChoose,
  upgradedSkills,
  upgradeSkill,
  upgradesToChoose,
  type SkillId,
} from './core/skills';
import { pointsLeft, puzzleHelpFrom, raiseStat, statsInUse, type Stats } from './core/stats';
import { FIRST_TOY, type ToyId } from './core/toys';
import type { Game } from './game/create-game';
import type { CollectionsState } from './ui/collections-tab';
import type { GameTabState } from './ui/game-tab';
import { createHeroButton, showHeroWindow, type Waiting } from './ui/hero-window';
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
  /** Called when the hero takes another toy in the hand. */
  readonly onToy: (toy: ToyId) => void;
  /** What the other tabs of the hero's window show. */
  readonly collections: () => CollectionsState;
  readonly gameTab: () => GameTabState;
}

export interface Progress {
  readonly button: HTMLButtonElement;
  readonly has: (skill: SkillId) => boolean;
  readonly hasUpgraded: (skill: SkillId) => boolean;
  readonly powers: () => HeroPowers;
  readonly gear: () => Gear;
  readonly toyInHand: () => ToyId;
  /** What the hero's skills and statistics add to a puzzle. */
  readonly puzzleHelp: () => PuzzleHelp;
  /** Shows the statistics to a player whose save is older than they are. */
  readonly introduceStats: () => void;
  /** Lets the player share out all points again, not only the waiting ones. */
  readonly shareOutAgain: () => void;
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
  const { ui, game, save, keep, pause, say, fighting, onToy } = options;
  const chosen = (): readonly SkillId[] => save().skills ?? [];
  const chosenUpgrades = (): readonly SkillId[] => save().upgrades ?? [];
  const level = (): number => heroLevel(save()).level;
  const skills = (): readonly SkillId[] => learnedSkills(chosen(), level());
  const upgraded = (): readonly SkillId[] => upgradedSkills(chosenUpgrades(), chosen(), level());
  const stats = (): Stats => statsInUse(save().stats, level());
  const waiting = (): Waiting => ({
    skills: skillsToChoose(chosen(), level()),
    upgrades: upgradesToChoose(chosenUpgrades(), chosen(), level()),
    points: pointsLeft(stats(), level()),
  });
  const has = (skill: SkillId): boolean => skills().includes(skill);
  const hasUpgraded = (skill: SkillId): boolean => upgraded().includes(skill);
  const owned = (): readonly ItemId[] => ownedItems(save());
  const gear = (): Gear => gearInUse(save().gear, owned());
  const powers = (): HeroPowers => powersOf(skills(), gear(), stats(), upgraded());
  const toyInHand = (): ToyId => {
    const { toy } = save();
    return toy && owned().includes(toy) ? toy : FIRST_TOY;
  };

  const take = (toy: ToyId): void => {
    keep({ toy });
    onToy(toy);
  };
  const wear = (next: Gear): void => {
    keep({ gear: next });
    game.setPowers(powers());
    game.dressHero(next.hat);
    open.dress(save().hero.look, next.hat);
  };

  const openStats = (
    onClosed: () => void,
    { news = false, again = false }: { news?: boolean; again?: boolean } = {},
  ): void => {
    showStatsWindow(ui, {
      stats: stats(),
      ...(!again && save().stats && { kept: stats() }),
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
        upgraded: upgraded(),
        toUpgrade: waiting().upgrades,
        stats: stats(),
        statPoints: waiting().points,
        fighting: fighting(),
        owned: owned(),
        gear: gear(),
        toyInHand: toyInHand(),
      }),
      collections: options.collections,
      game: options.gameTab,
      onLearn: (skill) => {
        keep({ skills: learnSkill(chosen(), level(), skill) });
        open.call(waiting());
        game.setPowers(powers());
      },
      onUpgrade: (skill) => {
        keep({ upgrades: upgradeSkill(chosenUpgrades(), chosen(), level(), skill) });
        open.call(waiting());
        game.setPowers(powers());
      },
      onStat: (id) => {
        keep({ stats: raiseStat(stats(), id, level()) });
        open.call(waiting());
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
  open.call(waiting());
  open.dress(save().hero.look, gear().hat);

  const nextNetTip = inTurn(netTips);
  const nextBetterNetTip = inTurn([...betterNetTips, ...netTips]);
  const nextAidTip = inTurn(firstAidTips);
  let introduced = false;
  let toldLevel = level();
  let toldItems = owned();
  return {
    button: open.element,
    has,
    hasUpgraded,
    powers,
    gear,
    toyInHand,
    puzzleHelp: () => ({
      logic: hasUpgraded('logic') ? 2 : has('logic') ? 1 : 0,
      clever: puzzleHelpFrom(stats()),
      hard: save().quest?.level === 'hard',
    }),
    introduceStats() {
      if (save().stats || introduced) return;
      introduced = true;
      const resume = pause();
      openStats(
        () => {
          // Kept even without a change, so this window comes only once.
          keep({ stats: stats() });
          resume();
        },
        { news: true },
      );
    },
    shareOutAgain() {
      openStats(pause(), { again: true });
    },
    announce(first) {
      const news = first ? [first] : [];
      if (level() > toldLevel) {
        toldLevel = level();
        open.call(waiting());
        news.push(heroTexts.newLevel(toldLevel), ...whatWaits(waiting()));
      }
      const items = owned().filter((id) => !toldItems.includes(id));
      toldItems = owned();
      if (items.length > 0) {
        news.push(gearTexts.newItem(items.map((id) => itemTexts[id].name).join(', ')));
      }
      if (news.length > 0) say(news.join(' '));
    },
    tipFor(event) {
      if (event.type === 'hero-tired' && has('first-aid')) return nextAidTip();
      const beaten = event.type === 'opponent-gave-up' && event.opponent.kind === 'spam';
      if (!beaten || !has('net-safety')) return undefined;
      return hasUpgraded('net-safety') ? nextBetterNetTip() : nextNetTip();
    },
  };
}

function whatWaits({ skills, upgrades, points }: Waiting): readonly string[] {
  const { waits } = heroTexts;
  if (skills > 0) return [points > 0 ? waits.skillAndPoint : waits.skill];
  if (upgrades > 0) return [points > 0 ? waits.upgradeAndPoint : waits.upgrade];
  return points > 0 ? [waits.point] : [];
}

function inTurn(texts: readonly string[]): () => string | undefined {
  let next = 0;
  return () => texts[next++ % texts.length];
}
