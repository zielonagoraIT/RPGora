import { element } from './dom';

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
