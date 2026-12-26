import { closeButton, openDialog } from './dialog';
import { button, element } from './dom';

/** What the bar at the bottom says about the thing that was touched last. */
export interface Info {
  readonly name: string;
  readonly text: string;
  /** The one thing that can be done with it now. */
  readonly action?: { readonly text: string; readonly run: () => void } | undefined;
}

export interface Tab {
  readonly name: string;
  /** Something in it waits for the player. */
  readonly calling?: boolean;
  /** Asked again after every touch. */
  readonly draw: () => { readonly content: readonly HTMLElement[]; readonly info: Info };
  /** Called when the content is on the page and its size is known. */
  readonly onShown?: () => void;
}

export interface GameWindowOptions {
  readonly title: string;
  readonly close: string;
  /** Asked again after every touch, because a choice can change what waits. */
  readonly tabs: () => readonly Tab[];
  /** The number of the tab to begin with. */
  readonly first?: number;
  readonly onClosed: () => void;
}

export interface GameWindow {
  close(): void;
  /** Shows the window anew after something in it was touched. */
  draw(): void;
}

/**
 * A window that never needs scrolling: pictures to touch, a bar that says what the touched one is,
 * and one golden button. Everything that can be touched carries a `data-key`, by which it gets the
 * keyboard focus back after the window is drawn anew.
 */
export function openGameWindow(root: HTMLElement, options: GameWindowOptions): GameWindow {
  const dialog = openDialog(root, options.onClosed);
  dialog.classList.add('window');
  dialog.setAttribute('aria-label', options.title);
  const close = closeButton(dialog, options.close, '');
  let chosen = options.first ?? 0;

  const tabs = element('div', { className: 'tabs' });
  const body = element('div', { className: 'window-body' });
  const name = element('strong');
  const text = element('span');
  const words = element('p', {}, name, text);
  words.setAttribute('aria-live', 'polite');
  let run: (() => void) | undefined;
  const action = button('', () => run?.(), 'primary');
  dialog.append(
    element('header', {}, element('h2', { text: options.title }), close),
    tabs,
    body,
    element('div', { className: 'info' }, words, action),
  );

  function draw(): void {
    const focused = document.activeElement;
    const key = focused instanceof HTMLElement ? focused.dataset.key : undefined;
    const all = options.tabs();
    tabs.replaceChildren(
      ...all.map((tab, index) => {
        const choice = button(tab.name, () => {
          chosen = index;
          draw();
        });
        choice.dataset.key = `tab-${String(index)}`;
        choice.setAttribute('aria-pressed', String(index === chosen));
        choice.classList.toggle('calling', tab.calling ?? false);
        return choice;
      }),
    );
    const view = all[chosen]?.draw();
    if (!view) return;
    body.replaceChildren(...view.content);
    name.textContent = view.info.name;
    text.textContent = view.info.text;
    run = view.info.action?.run;
    action.hidden = !view.info.action;
    action.textContent = view.info.action?.text ?? '';
    all[chosen]?.onShown?.();
    if (key) find(key)?.focus({ preventScroll: true });
    // The golden button is gone when there is nothing more to do, and would drop the focus.
    if (focused === action && action.hidden) {
      (body.querySelector<HTMLElement>('[aria-pressed="true"]') ?? close).focus();
    }
  }
  const find = (key: string): HTMLElement | null =>
    dialog.querySelector<HTMLElement>(`[data-key="${key}"]`);

  draw();
  close.focus();
  return {
    draw,
    close() {
      dialog.close();
    },
  };
}

export interface CellOptions {
  readonly key: string;
  readonly label: string;
  readonly picture: HTMLElement;
  readonly touched: boolean;
  readonly missing?: boolean;
  readonly inUse?: boolean;
  readonly onTouch: () => void;
}

/** One square with a picture. Touching it only tells what it is. */
export function cell(options: CellOptions): HTMLButtonElement {
  const square = button('', options.onTouch, 'cell');
  square.classList.toggle('missing', options.missing ?? false);
  square.classList.toggle('in-use', options.inUse ?? false);
  square.dataset.key = options.key;
  square.setAttribute('aria-label', options.label);
  square.setAttribute('aria-pressed', String(options.touched));
  square.title = options.label;
  square.append(options.picture);
  return square;
}
