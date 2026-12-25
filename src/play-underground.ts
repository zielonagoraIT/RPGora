import { solvePuzzle } from './content/story';
import {
  fixtureActions,
  gatesMoved,
  openCellarAt,
  undergroundTexts,
  usedIn,
  withUsed,
  type Cellar,
} from './content/underground';
import type { Position } from './core/city-map';
import { placeInReach } from './core/places';
import type { Level } from './core/puzzle';
import type { QuestState } from './core/quest';
import type { SaveGame } from './core/save';
import {
  drawCellar,
  fixturesOf,
  openGates,
  useFixture,
  type Fixture,
  type FixtureSign,
} from './core/underground';
import type { Game } from './game/create-game';
import type { FightOptions } from './game/fight-layer';
import type { UndergroundOptions } from './game/underground-scene';
import { showDialogue } from './ui/dialogue';

export interface UndergroundPlay {
  readonly ui: HTMLElement;
  readonly game: Game;
  /** Lets browser tests see where the hero stands. */
  readonly gameElement: HTMLElement;
  readonly save: () => SaveGame;
  readonly keep: (changes: Partial<SaveGame>) => void;
  readonly quest: () => QuestState;
  readonly setQuest: (next: QuestState) => void;
  readonly outfit: () => Pick<UndergroundOptions, 'look' | 'hat' | 'toy' | 'powers'>;
  readonly fightListeners: FightOptions;
  /** Stops the game and returns what to call when the window is closed. */
  readonly pause: () => () => void;
  readonly say: (text: string) => void;
  /** Says this, and tells about a new level or a new thing. */
  readonly announce: (text: string) => void;
  readonly onEntered: () => void;
  /** Called when another thing may be in reach. */
  readonly onMoved: () => void;
  readonly onLeft: () => void;
}

export interface Underground {
  /** Goes down from this place. False when there is no open cellar here. */
  readonly enter: (place: string) => boolean;
  /** What the button offers now. Nothing outside cellars. */
  readonly action: () => string | undefined;
  /** Uses the thing in reach. False outside cellars. */
  readonly use: () => boolean;
}

/** Connects the cellars to explore with the save, the quests and their texts. */
export function startUnderground(options: UndergroundPlay): Underground {
  const { ui, game, gameElement, save, keep, quest, setQuest, pause, say, announce } = options;
  let inside: Cellar | undefined;
  let hero: Position | undefined;

  const level = (): Level => quest().level ?? 'easy';
  const usedNow = ({ id }: Cellar) => usedIn(id, save().underground ?? []);
  const rowsOf = (cellar: Cellar) => drawCellar(cellar.plan, level(), usedNow(cellar));

  function inReach(): Fixture | undefined {
    if (!inside || !hero) return undefined;
    return placeInReach(fixturesOf(inside.plan, usedNow(inside)), hero);
  }

  function apply(cellar: Cellar, id: FixtureSign): void {
    const before = usedNow(cellar);
    const after = useFixture(before, id);
    keep({ underground: withUsed(cellar.id, save().underground ?? [], after) });
    game.changeCellar(rowsOf(cellar));
    if (id === 'S') say(undergroundTexts.crack);
    else if (id === 'c') announce(undergroundTexts.chest);
    else if (id === 'm') {
      setQuest(solvePuzzle(quest(), cellar.piece));
      announce(undergroundTexts.piece);
    } else {
      const mechanism = cellar.plan.mechanism[level()];
      say(gatesMoved(openGates(mechanism, before), openGates(mechanism, after)));
    }
    options.onMoved();
  }

  return {
    enter(place) {
      const cellar = openCellarAt(place, quest());
      if (!cellar) return false;
      options.onEntered();
      inside = cellar;
      game.enterCellar({
        ...options.outfit(),
        ...options.fightListeners,
        rows: rowsOf(cellar),
        opponents: cellar.plan.opponents,
        food: cellar.plan.food,
        onMoved: (at) => {
          hero = at;
          gameElement.dataset.underground = `${String(at.x)},${String(at.y)}`;
          options.onMoved();
        },
        onLeft: () => {
          inside = undefined;
          hero = undefined;
          delete gameElement.dataset.underground;
          options.onLeft();
        },
      });
      say(undergroundTexts.entered(cellar.name));
      return true;
    },
    action() {
      const fixture = inReach();
      return fixture && fixtureActions[fixture.id];
    },
    use() {
      if (!inside) return false;
      const fixture = inReach();
      if (fixture?.id === 'n') {
        showDialogue(
          ui,
          { speaker: undergroundTexts.note, lines: inside.note[level()] },
          { onClosed: pause() },
        );
      } else if (fixture) apply(inside, fixture.id);
      return true;
    },
  };
}
