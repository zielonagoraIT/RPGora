import { button, element } from './dom';

/**
 * A window above the game. The browser's own dialog keeps the keyboard focus inside, blocks
 * everything behind it and closes on Escape.
 */
export function openDialog(root: HTMLElement, onClosed: () => void): HTMLDialogElement {
  const dialog = element('dialog', { className: 'panel' });
  dialog.addEventListener('close', () => {
    dialog.remove();
    onClosed();
  });
  root.append(dialog);
  dialog.showModal();
  return dialog;
}

export function closeButton(
  dialog: HTMLDialogElement,
  text: string,
  className = 'primary',
): HTMLButtonElement {
  return button(
    text,
    () => {
      dialog.close();
    },
    className,
  );
}

/**
 * Keeps the way out in the top right corner of a panel while everything below it scrolls. It has
 * to come first in the panel. For windows that are read and left, not for those where the button
 * is the next step after reading.
 */
export function closeBar(close: HTMLButtonElement): HTMLElement {
  return element('div', { className: 'close-bar' }, close);
}
