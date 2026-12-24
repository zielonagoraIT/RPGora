import { pieceRules } from '../content/chess';
import type { ChessMove } from '../core/chess';
import type { HeroLook } from '../core/hero';
import { createChessBoard, type ChessBoard } from './chess-board';
import { openDialog } from './dialog';
import { element } from './dom';
import { createHeroPortrait } from './hero-portrait';

export interface ChessWindow {
  readonly board: ChessBoard;
  readonly heading: HTMLElement;
  /** Says what is going on. Shows nothing about pieces until one is picked up again. */
  say(text: string): void;
  /** Replaces the buttons below the texts. */
  offer(...buttons: HTMLElement[]): void;
  close(): void;
}

export interface ChessWindowOptions {
  readonly look: HeroLook;
  readonly onMove: (move: ChessMove) => void;
  readonly onClosed: () => void;
}

/** The board with its texts and buttons, shared by the tasks and by whole games. */
export function openChessWindow(
  root: HTMLElement,
  { look, onMove, onClosed }: ChessWindowOptions,
): ChessWindow {
  const dialog = openDialog(root, onClosed);
  dialog.classList.add('chess');
  const portrait = createHeroPortrait();
  portrait.show(look);
  const title = element('span');
  const heading = element('h2', { className: 'speaker' }, portrait.canvas, title);
  const message = element('p', { className: 'chess-message' });
  message.setAttribute('role', 'status');
  const rule = element('p', { className: 'hint' });
  const actions = element('div', { className: 'actions' });
  const board = createChessBoard({
    onMove,
    onPick: (kind) => {
      rule.textContent = kind ? pieceRules[kind] : '';
    },
  });
  dialog.append(
    heading,
    board.element,
    element('div', { className: 'chess-side' }, message, rule, actions),
  );
  return {
    board,
    heading: title,
    say(text) {
      message.textContent = text;
      rule.textContent = '';
    },
    offer(...buttons) {
      actions.replaceChildren(...buttons);
    },
    close() {
      dialog.close();
    },
  };
}
