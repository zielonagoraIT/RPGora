import { chessTexts, pieceNames } from '../content/chess';
import {
  columnOf,
  isInCheck,
  legalMoves,
  PROMOTIONS,
  rowOf,
  squareName,
  type ChessMove,
  type ChessPosition,
  type Piece,
  type PieceKind,
} from '../core/chess';
import { chessArt, chessColours } from '../core/chess-art';
import { button, element } from './dom';
import { drawingPicture } from './drawing-picture';

export interface BoardView {
  readonly position: ChessPosition;
  /** False while the other side thinks and when there is nothing more to do. */
  readonly playable: boolean;
  /** The last move, so that nobody has to search for what has changed. */
  readonly last?: ChessMove | undefined;
}

export interface BoardOptions {
  readonly onMove: (move: ChessMove) => void;
  /** Called with the piece the player has just picked up, or with nothing when it is put back. */
  readonly onPick: (kind: PieceKind | undefined) => void;
}

export interface ChessBoard {
  readonly element: HTMLElement;
  show(view: BoardView): void;
  /** Marks these squares until the next move. */
  hint(squares: readonly number[]): void;
  focus(): void;
}

const ARROW_STEPS: Readonly<Record<string, readonly [columns: number, rows: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * A board for fingers, mouse and keyboard: pick a piece, then one of the marked squares. Tab
 * enters the board once and the arrow keys walk over it.
 */
export function createChessBoard({ onMove, onPick }: BoardOptions): ChessBoard {
  let view: BoardView | undefined;
  let picked: number | undefined;
  let hinted: readonly number[] = [];
  let reachable: readonly ChessMove[] = [];
  /** The square that Tab leads to: e2 at first. */
  let current = 52;

  const squares = Array.from({ length: 64 }, (_, square) => {
    const created = button('', () => {
      press(square);
    });
    const dark = (rowOf(square) + columnOf(square)) % 2 === 1;
    created.className = dark ? 'square dark' : 'square';
    const name = squareName(square);
    if (rowOf(square) === 7) created.dataset.column = name.charAt(0);
    if (columnOf(square) === 0) created.dataset.row = name.charAt(1);
    return created;
  });
  const grid = element('div', { className: 'chess-board' }, ...squares);
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', chessTexts.board);
  grid.addEventListener('keydown', (event) => {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    const column = Math.min(7, Math.max(0, columnOf(current) + step[0]));
    const row = Math.min(7, Math.max(0, rowOf(current) + step[1]));
    moveFocus(row * 8 + column);
  });

  function moveFocus(square: number): void {
    current = square;
    draw();
    squares[square]?.focus();
  }

  function press(square: number): void {
    current = square;
    const position = view?.position;
    if (!position || !view?.playable) return;
    const moves = reachable.filter(({ to }) => to === square);
    const [move] = moves;
    if (move?.promotion) {
      askPromotion(moves);
      return;
    }
    if (move) {
      onMove(move);
      return;
    }
    const own = position.board[square]?.side === position.turn && square !== picked;
    pick(own ? square : undefined);
  }

  function pick(square: number | undefined): void {
    picked = square;
    reachable =
      square === undefined || !view
        ? []
        : legalMoves(view.position).filter(({ from }) => from === square);
    draw();
    onPick(square === undefined ? undefined : view?.position.board[square]?.kind);
  }

  /** Covers the board, because the move is not finished until the player has chosen. */
  function askPromotion(moves: readonly ChessMove[]): void {
    const choices = PROMOTIONS.flatMap((kind) => {
      const move = moves.find(({ promotion }) => promotion === kind);
      if (!move) return [];
      const choice = button('', () => {
        cover.remove();
        onMove(move);
      });
      choice.setAttribute('aria-label', pieceNames[kind]);
      choice.append(drawPiece({ side: view?.position.turn ?? 'white', kind }));
      return [choice];
    });
    const cover = element(
      'div',
      { className: 'promotion' },
      element('p', { text: chessTexts.promotion }),
      element('div', { className: 'actions' }, ...choices),
    );
    grid.append(cover);
    choices[0]?.focus();
  }

  function draw(): void {
    if (!view) return;
    const { position, last } = view;
    const checked = isInCheck(position, position.turn);
    for (const [square, created] of squares.entries()) {
      const piece = position.board[square];
      const canReach = reachable.some(({ to }) => to === square);
      const look = piece ? piece.side + piece.kind : '';
      // Redrawing only what has changed keeps the board quick on an old phone.
      if (created.dataset.piece !== look) {
        created.dataset.piece = look;
        created.replaceChildren(...(piece ? [drawPiece(piece)] : []));
      }
      const label = chessTexts.square(squareName(square), piece);
      created.setAttribute('aria-label', canReach ? `${label}, ${chessTexts.possible}` : label);
      created.setAttribute('aria-pressed', String(square === picked));
      created.tabIndex = square === current ? 0 : -1;
      created.classList.toggle('reachable', canReach);
      created.classList.toggle('last', square === last?.from || square === last?.to);
      created.classList.toggle('hinted', hinted.includes(square));
      created.classList.toggle(
        'checked',
        checked && piece?.kind === 'k' && piece.side === position.turn,
      );
    }
  }

  return {
    element: grid,
    show(next) {
      view = next;
      hinted = [];
      grid.querySelector('.promotion')?.remove();
      grid.classList.toggle('waiting', !next.playable);
      picked = undefined;
      reachable = [];
      draw();
    },
    hint(marked) {
      picked = undefined;
      reachable = [];
      hinted = marked;
      draw();
    },
    focus() {
      squares[current]?.focus();
    },
  };
}

function drawPiece({ side, kind }: Piece): HTMLCanvasElement {
  return drawingPicture(chessArt[kind], chessColours[side]);
}
