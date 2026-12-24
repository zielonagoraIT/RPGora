import { shortcutTexts } from '../content/shortcuts';
import { openDialog } from './dialog';
import { button, element } from './dom';

export interface Shortcut {
  readonly name: string;
  /** Direction and distance, for example "↗ 45 m". */
  readonly way: string;
  readonly onChoose: () => void;
}

export function createShortcutButton(onOpen: () => void): HTMLButtonElement {
  const open = button(shortcutTexts.open, onOpen);
  open.hidden = true;
  return open;
}

export interface ShortcutTexts {
  readonly heading: string;
  readonly hint: string;
  readonly close: string;
}

/** The places the hero can go to at once. Choosing one also closes the window. */
export function showShortcuts(
  root: HTMLElement,
  shortcuts: readonly Shortcut[],
  onClosed: () => void,
  texts: ShortcutTexts = shortcutTexts,
): void {
  const dialog = openDialog(root, onClosed);
  const list = element('ul', { className: 'shortcuts' });
  for (const { name, way, onChoose } of shortcuts) {
    const go = button('', () => {
      onChoose();
      dialog.close();
    });
    go.append(element('span', { text: name }), element('span', { className: 'hint', text: way }));
    list.append(element('li', {}, go));
  }
  const close = button(
    texts.close,
    () => {
      dialog.close();
    },
    'primary',
  );
  dialog.append(
    element('h2', { text: texts.heading }),
    list,
    element('p', { className: 'hint', text: texts.hint }),
    element('div', { className: 'actions' }, close),
  );
  close.focus();
}
