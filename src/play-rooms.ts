import { cellarPlan, cellarTexts, ratKingPuzzles, ratKingTale } from './content/cellar';
import { GHOSTS, RAT_KING } from './content/cellar-quest';
import { IMPOSTOR, type Dialogue } from './content/clock-quest';
import { fightTexts } from './content/combat';
import { impostorPuzzles, impostorTale } from './content/impostor-puzzles';
import { solvePuzzle } from './content/story';
import { towerPlan, towerTexts } from './content/tower';
import { isBoss } from './core/boss';
import type { FightEvent, OpponentKind } from './core/combat';
import type { Level, Puzzle } from './core/puzzle';
import type { QuestState } from './core/quest';
import type { RoomPlan } from './core/room';
import type { Game } from './game/create-game';
import type { FightOptions } from './game/fight-layer';
import type { RoomOptions } from './game/room-scene';
import { showDialogue } from './ui/dialogue';
import { showPuzzle, type PuzzleHelp } from './ui/puzzle-panel';

/** Fights that count as puzzles of a quest. The ghosts and the Rat King share one cellar. */
const ROOMS = [IMPOSTOR, GHOSTS, RAT_KING] as const;
export type RoomId = (typeof ROOMS)[number];

export const isRoom = (puzzle: string): puzzle is RoomId => ROOMS.some((id) => id === puzzle);

interface RoomContent {
  readonly plan: RoomPlan;
  /** One for each mask of the boss. */
  readonly puzzles: readonly Record<Level, Puzzle>[];
  readonly tale: Dialogue;
  readonly texts: Readonly<Record<'right' | 'wrong' | 'won' | 'lost', string>>;
}

const tower: RoomContent = {
  plan: towerPlan,
  puzzles: impostorPuzzles,
  tale: impostorTale,
  texts: towerTexts,
};
const cellar: RoomContent = {
  plan: cellarPlan,
  puzzles: ratKingPuzzles,
  tale: ratKingTale,
  texts: cellarTexts,
};
const contents: Record<RoomId, RoomContent> = {
  [IMPOSTOR]: tower,
  [GHOSTS]: cellar,
  [RAT_KING]: cellar,
};

export interface RoomsOptions {
  readonly ui: HTMLElement;
  readonly game: Game;
  readonly quest: () => QuestState;
  readonly setQuest: (next: QuestState) => void;
  /** What the hero's skills and statistics add to a puzzle. */
  readonly puzzleHelp: () => PuzzleHelp;
  /** How the hero comes in: the look, the hat, the toy and the powers of this moment. */
  readonly outfit: () => Pick<RoomOptions, 'look' | 'hat' | 'toy' | 'powers'>;
  readonly fightListeners: Required<Pick<FightOptions, 'onFightChanged' | 'onFightEvent'>>;
  /** Stops the game and returns what to call when the window is closed. */
  readonly pause: (then?: () => void) => () => void;
  readonly say: (text: string) => void;
  /** Counts the first win over this kind and returns the news about it. */
  readonly firstWin: (kind: OpponentKind) => string | undefined;
  /** Says this, and tells about a new level. */
  readonly announce: (text: string) => void;
  readonly onEntered: () => void;
  /** The hero is out again, whoever won. */
  readonly onLeft: () => void;
}

export interface Rooms {
  readonly enter: (id: RoomId) => void;
}

/** Connects the fights inside buildings with their puzzles, their texts and the quest. */
export function startRooms(options: RoomsOptions): Rooms {
  const { ui, game, quest, setQuest, pause, say, onLeft, fightListeners } = options;

  function enter(id: RoomId): void {
    const content = contents[id];
    const { plan, puzzles, tale, texts } = content;
    const bossId = id === GHOSTS ? RAT_KING : id;
    /** Saved before the tale, so closing the game during it costs nothing. */
    const finish = (): Promise<void> => {
      setQuest(solvePuzzle(quest(), bossId));
      return new Promise((resolve) => {
        showDialogue(ui, tale, { onClosed: pause(resolve) });
      });
    };
    const masksOff = quest().progress?.[bossId] ?? 0;
    // The game was closed between the last mask and the end of the fight.
    if (masksOff >= puzzles.length) {
      void finish();
      return;
    }
    options.onEntered();
    game.enterRoom({
      ...options.outfit(),
      plan,
      masksOff,
      guardsGone: id !== GHOSTS,
      onGuardsGone: () => {
        setQuest(solvePuzzle(quest(), GHOSTS));
        say(cellarTexts.guardsGone);
      },
      askPuzzle: (mask) => ask(content, mask),
      onMaskOff: (masksOff) => {
        setQuest({ ...quest(), progress: { ...quest().progress, [bossId]: masksOff } });
        say(masksOff < puzzles.length ? texts.right : texts.won);
      },
      onWon: finish,
      onLost: () => {
        say(texts.lost);
        onLeft();
      },
      onLeft,
      onFightChanged: fightListeners.onFightChanged,
      onFightEvent: tell,
    });
  }

  /** The room itself tells about lost masks and lost fights. */
  function tell(event: FightEvent): void {
    if (event.type === 'food') fightListeners.onFightEvent(event);
    if (event.type === 'toy-passed') say(cellarTexts.tooWeak(event.needsStrength));
    if (event.type === 'help-called') say(cellarTexts.helpers);
    // A boss only pauses. The quest step at the end of the fight proves that win.
    if (event.type === 'opponent-gave-up' && !isBoss(event.opponent)) {
      const { kind } = event.opponent;
      const first = options.firstWin(kind);
      if (first) options.announce(`${fightTexts.gaveUp[kind]} ${first}`);
      else if (kind === 'ghost') say(fightTexts.gaveUp.ghost);
    }
  }

  /** One try for a mask. A wrong answer sends the hero back to the fight. */
  function ask({ puzzles, texts }: RoomContent, mask: number): Promise<boolean> {
    const puzzle = puzzles[mask]?.[quest().level ?? 'easy'];
    if (!puzzle) throw new Error(`Mask ${String(mask)} has no puzzle`);
    return new Promise((resolve) => {
      let right = false;
      const window = showPuzzle(ui, puzzle, {
        ...options.puzzleHelp(),
        onSolved: () => {
          right = true;
        },
        onWrong: () => {
          window.close();
        },
        onClosed: pause(() => {
          if (!right) say(texts.wrong);
          resolve(right);
        }),
      });
    });
  }

  return { enter };
}
