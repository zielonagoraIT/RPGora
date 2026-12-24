import { chessTexts, type ChessResident, type ChessTask } from '../content/chess';
import { playMove, readFen, type ChessMove } from '../core/chess';
import { chooseMove } from '../core/chess-opponent';
import { goalAfter, judgeMove, solution } from '../core/chess-task';
import { openChessWindow } from './chess-window';
import { button } from './dom';

export interface ChessTasksOptions {
  readonly resident: ChessResident;
  readonly solved: readonly string[];
  /** Called when a task is solved. Returns the points for it, or 0 when it had been done before. */
  readonly onSolved: (task: string) => number;
  /** Called when the player wants a whole game after the last task. */
  readonly onGame: () => void;
  readonly onClosed: () => void;
}

/** Long enough to see the own move before the answer to it. */
const ANSWER_TIME = 500;

/** Short tasks one after another, from the first one not solved yet. */
export function showChessTasks(root: HTMLElement, options: ChessTasksOptions): void {
  const { resident, solved, onSolved, onGame, onClosed } = options;
  const { tasks } = resident;
  const firstNew = tasks.findIndex(({ id }) => !solved.includes(id));
  let answering: ReturnType<typeof setTimeout> | undefined;
  let judge: (move: ChessMove) => void = () => undefined;

  const window = openChessWindow(root, {
    look: resident.look,
    onMove: (move) => {
      judge(move);
    },
    onClosed: () => {
      clearTimeout(answering);
      onClosed();
    },
  });

  function open(index: number): void {
    const task = tasks[index];
    if (!task) return;
    window.heading.textContent = `${chessTexts.taskNumber(index + 1, tasks.length)}: ${task.title}`;
    begin(task, index, task.text);
    window.board.focus();
  }

  /** Puts the pieces in their first places, also after a wrong move. */
  function begin(task: ChessTask, index: number, text: string): void {
    let position = readFen(task.fen);
    let goal = task.goal;
    let hintsShown = 0;
    const hint = button(chessTexts.hint, () => {
      const move = solution(position, goal);
      hintsShown += 1;
      // First a thought, then the piece to move, and at last the whole move.
      if (move && hintsShown > 1) {
        window.board.hint(hintsShown > 2 ? [move.from, move.to] : [move.from]);
      }
      window.say(task.hint);
    });
    window.offer(
      hint,
      button(chessTexts.leave, () => {
        window.close();
      }),
    );
    window.say(text);
    window.board.show({ position, playable: true });

    judge = (move) => {
      const answer = judgeMove(position, goal, move);
      if (answer === 'wrong') {
        begin(task, index, `${chessTexts.wrongMove} ${task.text}`);
        window.board.focus();
        return;
      }
      position = playMove(position, move);
      window.board.show({ position, playable: false, last: move });
      if (answer === 'solved') {
        finish(task, index);
        return;
      }
      goal = goalAfter(goal);
      hint.disabled = true;
      window.say(chessTexts.goOn);
      answering = setTimeout(() => {
        const reply = chooseMove(position, 'hard');
        if (reply) position = playMove(position, reply);
        hint.disabled = false;
        window.board.show({ position, playable: true, last: reply });
        window.board.focus();
      }, ANSWER_TIME);
    };
  }

  function finish(task: ChessTask, index: number): void {
    const points = onSolved(task.id);
    const last = index === tasks.length - 1;
    window.say(
      [
        chessTexts.solved,
        task.explanation,
        ...(points > 0 ? [chessTexts.points(points)] : []),
        ...(last ? [chessTexts.allSolved] : []),
      ].join(' '),
    );
    const next = last
      ? button(
          chessTexts.newGame,
          () => {
            onGame();
            window.close();
          },
          'primary',
        )
      : button(
          chessTexts.nextTask,
          () => {
            open(index + 1);
          },
          'primary',
        );
    window.offer(
      next,
      button(chessTexts.finish, () => {
        window.close();
      }),
    );
    next.focus();
  }

  open(Math.max(0, firstNew));
}
