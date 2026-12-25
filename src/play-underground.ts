import { whispers } from './content/treasury';
import { solvePuzzle } from './content/story';
import {
  fixtureActions,
  gatesMoved,
  hasLantern,
  openCellarAt,
  isOpen,
  undergroundTexts,
  usedIn,
  wayOn,
  withUsed,
  type Cellar,
} from './content/underground';
import type { Position } from './core/city-map';
import { lanternRadius } from './core/light';
import { placeInReach } from './core/places';
import type { Facing, PlayerPlace } from './core/movement';
import type { Level, Puzzle } from './core/puzzle';
import type { QuestState } from './core/quest';
import type { SaveGame } from './core/save';
import {
  arrivalAt,
  drawCellar,
  fixturesOf,
  GLOW,
  haveBarrelsMoved,
  isAsking,
  isKeyDoor,
  isLamp,
  isPassage,
  isWhisper,
  LAMPS,
  openGates,
  pushBarrel,
  resetBarrels,
  STAIRS,
  useFixture,
  type Fixture,
  type FixtureSign,
  type Passage,
} from './core/underground';
import type { Game } from './game/create-game';
import type { FightOptions } from './game/fight-layer';
import type { UndergroundOptions } from './game/underground-scene';
import { showDialogue } from './ui/dialogue';
import { showPuzzle, type PuzzleHelp } from './ui/puzzle-panel';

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
  readonly pause: (then?: () => void) => () => void;
  /** What the hero's skills and statistics add to a puzzle. */
  readonly puzzleHelp: () => PuzzleHelp;
  readonly say: (text: string) => void;
  /** Says this, and tells about a new level or a new thing. */
  readonly announce: (text: string) => void;
  readonly onEntered: () => void;
  /** Called when another thing may be in reach. */
  readonly onMoved: () => void;
  readonly onLeft: (to: PlayerPlace) => void;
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
  const texts = undergroundTexts;
  let inside: Cellar | undefined;
  let hero: Position | undefined;

  const level = (): Level => quest().level ?? 'easy';
  const usedNow = ({ id }: Cellar) => usedIn(id, save().underground ?? []);
  const rowsOf = (cellar: Cellar) =>
    drawCellar(cellar.plan, level(), usedNow(cellar), hasLantern(quest()));

  function inReach(): Fixture | undefined {
    if (!inside || !hero) return undefined;
    return placeInReach(fixturesOf(inside.plan, usedNow(inside), hasLantern(quest())), hero);
  }

  /** Keeps what was used in a cellar and shows the one around the hero as it is now. */
  function keepUsed(cellar: Cellar, id: FixtureSign): void {
    const used = useFixture(usedNow(cellar), id);
    keep({ underground: withUsed(cellar.id, save().underground ?? [], used) });
    if (inside) game.changeCellar(rowsOf(inside));
  }

  function push(cellar: Cellar, barrel: Position, facing: Facing): void {
    const before = usedNow(cellar);
    const after = pushBarrel(cellar.plan, level(), before, barrel, facing);
    if (!after) return;
    keep({ underground: withUsed(cellar.id, save().underground ?? [], after) });
    const mechanism = cellar.plan.mechanism[level()];
    const gates = [openGates(mechanism, before), openGates(mechanism, after)] as const;
    const solved = gates[0].length !== gates[1].length;
    game.changeCellar(rowsOf(cellar), !solved);
    if (solved) say(texts.barrelsInPlace);
    options.onMoved();
  }

  function startAgain(cellar: Cellar): void {
    goTo(cellar, STAIRS);
    say(texts.again);
  }

  function apply(cellar: Cellar, id: FixtureSign): void {
    const before = usedNow(cellar);
    keepUsed(cellar, id);
    const after = usedNow(cellar);
    if (isKeyDoor(id)) {
      say(!after.includes(id) ? texts.needsKey(id) : texts.unlocked);
    } else if (id === 'r' || id === 'g' || id === 'u') say(texts.key);
    else if (id === 'S') say(texts.crack);
    else if (id === GLOW) announce(texts.glow(cellar.letter ?? ''));
    else if (isLamp(id)) {
      say(LAMPS.every((lamp) => after.includes(lamp)) ? texts.allLit : texts.lit);
    } else if (id === 'c') announce(texts.chest);
    else if (id === 'm') {
      if (cellar.piece) setQuest(solvePuzzle(quest(), cellar.piece));
      announce(cellar.isTreasury ? texts.treasureTaken : texts.piece);
    } else {
      const mechanism = cellar.plan.mechanism[level()];
      say(gatesMoved(openGates(mechanism, before), openGates(mechanism, after)));
    }
    options.onMoved();
  }

  function ask(puzzle: Record<Level, Puzzle>, onRight: () => void): void {
    let right = false;
    showPuzzle(ui, puzzle[level()], {
      ...options.puzzleHelp(),
      onSolved: () => {
        right = true;
      },
      onClosed: pause(() => {
        if (!right) return;
        onRight();
        options.onMoved();
      }),
    });
  }

  /** A door with a password opens on both sides at once. */
  function askAt(cellar: Cellar, sign: Passage): void {
    const { to, sign: other, puzzle } = wayOn(cellar.id, sign);
    if (to.piece && !isOpen(to, quest())) {
      say(texts.barred(to));
      return;
    }
    ask(puzzle, () => {
      keepUsed(to, other);
      keepUsed(cellar, sign);
      say(texts.password);
    });
  }

  function read(speaker: string, lines: readonly string[]): void {
    showDialogue(ui, { speaker, lines }, { onClosed: pause() });
  }

  function goTo(cellar: Cellar, by: typeof STAIRS | Passage): void {
    inside = cellar;
    // Rooms not solved yet begin anew, so no barrel stands where the hero comes in.
    const used = resetBarrels(usedNow(cellar));
    keep({ underground: withUsed(cellar.id, save().underground ?? [], used) });
    const outfit = options.outfit();
    game.enterCellar({
      ...outfit,
      ...options.fightListeners,
      rows: rowsOf(cellar),
      walls: cellar.walls,
      lanternRadius: cellar.dark && lanternRadius(level(), outfit.hat === 'lamp-helmet'),
      start: arrivalAt(cellar.plan, by),
      opponents: cellar.plan.opponents,
      food: cellar.plan.food,
      onMoved: (at) => {
        hero = at;
        gameElement.dataset.underground = `${String(at.x)},${String(at.y)}`;
        options.onMoved();
      },
      onPush: (barrel, facing) => {
        push(cellar, barrel, facing);
      },
      onLeft: (at) => {
        leave(cellar, cellar.plan.rows[at.y]?.[at.x] ?? STAIRS);
      },
    });
    gameElement.dataset.cellar = cellar.id;
    say(texts.entered(cellar.name));
  }

  function leave({ id, hatch }: Cellar, sign: string): void {
    if (isPassage(sign)) {
      const { to, sign: by } = wayOn(id, sign);
      goTo(to, by);
      return;
    }
    inside = undefined;
    hero = undefined;
    delete gameElement.dataset.underground;
    delete gameElement.dataset.cellar;
    options.onLeft({ x: hatch.x, y: hatch.y + 1, facing: 'down' });
  }

  return {
    enter(place) {
      const cellar = openCellarAt(place, quest());
      if (!cellar) return false;
      options.onEntered();
      goTo(cellar, STAIRS);
      return true;
    },
    action() {
      const fixture = inReach();
      if (fixture?.id === 'm' && inside?.isTreasury) return texts.treasure;
      if (fixture) return fixtureActions[fixture.id];
      return inside && haveBarrelsMoved(usedNow(inside)) ? texts.startAgain : undefined;
    },
    use() {
      if (!inside) return false;
      const fixture = inReach();
      if (fixture?.id === 'n') {
        read(texts.note, inside.note[level()]);
      } else if (fixture && isWhisper(fixture.id)) read(texts.whisper, whispers[fixture.id]);
      else if (fixture && isAsking(fixture.id) && inside.questions) {
        const [cellar, id] = [inside, fixture.id];
        ask(inside.questions[id], () => {
          keepUsed(cellar, id);
          say(id === 'M' ? texts.vaultOpen : texts.ghostGone);
        });
      } else if (fixture && isPassage(fixture.id)) askAt(inside, fixture.id);
      else if (fixture) apply(inside, fixture.id);
      else if (haveBarrelsMoved(usedNow(inside))) startAgain(inside);
      return true;
    },
  };
}
