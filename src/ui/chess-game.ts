import { chessTexts, type ChessResident } from '../content/chess';
import { isInCheck, moveName, type Side } from '../core/chess';
import {
  currentPosition,
  gameResult,
  newGame,
  playInGame,
  replayGame,
  takeBack,
  type ChessGame,
  type ChessResult,
} from '../core/chess-game';
import { chooseMove } from '../core/chess-opponent';
import { openChessWindow } from './chess-window';
import { button } from './dom';

export interface ChessGameOptions {
  readonly resident: ChessResident;
  /** Moves of an unfinished game. */
  readonly moves: readonly string[];
  /** Called after every move with the moves to come back to: none once the game is over. */
  readonly onMoves: (moves: readonly string[]) => void;
  /** Called when the hero wins. Returns the points for it, or 0 when it had been done before. */
  readonly onWon: () => number;
  readonly onClosed: () => void;
}

const HERO: Side = 'white';
/** Long enough to notice whose turn it was. */
const THINKING_TIME = 600;

/** A whole game against a resident. Taking moves back and hints are free: this is for learning. */
export function showChessGame(root: HTMLElement, options: ChessGameOptions): void {
  const { resident, onMoves, onWon, onClosed } = options;
  let game = replayGame(options.moves) ?? newGame;
  let thinking: ReturnType<typeof setTimeout> | undefined;

  const window = openChessWindow(root, {
    look: resident.look,
    onMove: (move) => {
      change(playInGame(game, move));
    },
    onClosed: () => {
      clearTimeout(thinking);
      onClosed();
    },
  });
  window.heading.textContent = resident.name;

  const hint = button(chessTexts.hint, () => {
    const best = chooseMove(currentPosition(game), 'hard', game.positions);
    if (!best) return;
    window.board.hint([best.from, best.to]);
    window.say(chessTexts.gameHint);
  });
  const undo = button(chessTexts.undo, () => {
    change(takeBack(game, HERO));
  });
  const leave = button(chessTexts.leave, () => {
    window.close();
  });
  const finish = button(
    chessTexts.finish,
    () => {
      window.close();
    },
    'primary',
  );
  const again = button(chessTexts.again, () => {
    change(newGame);
  });

  /** Asks once more in its own place, because a whole game is a lot to lose. */
  function createRestart(): HTMLButtonElement {
    const restart = button(
      chessTexts.restart,
      () => {
        if (restart.textContent === chessTexts.restartSure) change(newGame);
        else restart.textContent = chessTexts.restartSure;
      },
      'quiet',
    );
    return restart;
  }

  function change(next: ChessGame): void {
    game = next;
    const result = gameResult(game);
    onMoves(result ? [] : game.moves.map(moveName));
    show(result);
  }

  function show(result: ChessResult | undefined): void {
    clearTimeout(thinking);
    const position = currentPosition(game);
    const heroMoves = !result && position.turn === HERO;
    window.board.show({ position, playable: heroMoves, last: game.moves.at(-1) });
    if (result) {
      window.say(resultText(result));
      const lost = 'winner' in result && result.winner !== HERO;
      undo.disabled = false;
      window.offer(finish, again, ...(lost ? [undo] : []));
      finish.focus();
      return;
    }
    hint.disabled = !heroMoves;
    undo.disabled = !heroMoves || game.moves.length === 0;
    window.offer(hint, undo, leave, ...(game.moves.length > 0 ? [createRestart()] : []));
    if (heroMoves) {
      window.say(turnText());
      window.board.focus();
      return;
    }
    window.say(resident.thinks);
    thinking = setTimeout(() => {
      const move = chooseMove(position, resident.level, game.positions);
      if (move) change(playInGame(game, move));
    }, THINKING_TIME);
  }

  function turnText(): string {
    if (game.moves.length === 0) return chessTexts.start;
    return isInCheck(currentPosition(game), HERO) ? chessTexts.check : chessTexts.yourTurn;
  }

  function resultText(result: ChessResult): string {
    if ('draw' in result) return chessTexts.draw(result.draw);
    if (result.winner !== HERO)
      return `${chessTexts.lost} ${resident.shortName}: „${resident.comfort}”`;
    const points = onWon();
    const reward = points > 0 ? ` ${chessTexts.points(points)}` : '';
    return `${chessTexts.won}${reward} ${resident.shortName}: „${resident.beaten}”`;
  }

  show(gameResult(game));
}
