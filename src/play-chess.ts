import {
  chessResidents,
  chessTexts,
  TASK_POINTS,
  WIN_POINTS,
  type ChessResident,
} from './content/chess';
import { addOnce, keepGame, noChess, type ChessProgress } from './core/chess-progress';
import type { SaveGame } from './core/save';
import { showChessGame } from './ui/chess-game';
import { showChessTasks } from './ui/chess-tasks';
import { showDialogue } from './ui/dialogue';

export interface ChessOptions {
  readonly ui: HTMLElement;
  readonly save: () => SaveGame;
  readonly keep: (changes: Partial<SaveGame>) => void;
  /** Stops the city and returns what to call when the window is closed. `then` may open another. */
  readonly pause: (then?: () => void) => () => void;
}

export interface Chess {
  /** Talks to this resident, if they play chess. */
  readonly talk: (resident: string) => boolean;
}

/** Connects the residents at the chess tables with their windows and the save. */
export function startChess({ ui, save, keep, pause }: ChessOptions): Chess {
  const progress = (): ChessProgress => save().chess ?? noChess;
  const change = (changes: Partial<ChessProgress>): void => {
    keep({ chess: { ...progress(), ...changes } });
  };

  function talk(resident: ChessResident): void {
    const { solved, won, games } = progress();
    const own = resident.tasks.filter(({ id }) => solved.includes(id)).length;
    const met = own > 0 || won.includes(resident.id) || resident.id in games;
    let next: (() => void) | undefined;
    const lines = met ? [resident.welcomeBack] : resident.greeting(save().hero.name);
    showDialogue(
      ui,
      { speaker: resident.name, lines },
      {
        look: resident.look,
        ending: {
          question: chessTexts.ask,
          choices: [
            {
              text: chessTexts.tasks(own, resident.tasks.length),
              onChoose: () => {
                next = () => {
                  openTasks(resident);
                };
              },
            },
            {
              text: resident.id in games ? chessTexts.resume : chessTexts.newGame,
              onChoose: () => {
                next = () => {
                  openGame(resident);
                };
              },
            },
            { text: chessTexts.later, onChoose: () => undefined },
          ],
        },
        onClosed: pause(() => next?.()),
      },
    );
  }

  function openTasks(resident: ChessResident): void {
    let next: (() => void) | undefined;
    showChessTasks(ui, {
      resident,
      solved: progress().solved,
      onSolved: (task) => {
        const { solved } = progress();
        change({ solved: addOnce(solved, task) });
        return solved.includes(task) ? 0 : TASK_POINTS;
      },
      onGame: () => {
        next = () => {
          openGame(resident);
        };
      },
      onClosed: pause(() => next?.()),
    });
  }

  function openGame(resident: ChessResident): void {
    showChessGame(ui, {
      resident,
      moves: progress().games[resident.id] ?? [],
      onMoves: (moves) => {
        change(keepGame(progress(), resident.id, moves));
      },
      onWon: () => {
        const { won } = progress();
        change({ won: addOnce(won, resident.id) });
        return won.includes(resident.id) ? 0 : WIN_POINTS[resident.level];
      },
      onClosed: pause(),
    });
  }

  return {
    talk(id) {
      const resident = chessResidents.find((known) => known.id === id);
      if (resident) talk(resident);
      return resident !== undefined;
    },
  };
}
