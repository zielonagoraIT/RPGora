import { statsTexts } from '../content/stats';
import { openDialog } from './dialog';
import { button, element } from './dom';
import { createStatPicker, type StatPickerOptions } from './stat-picker';

export interface StatsWindowOptions extends StatPickerOptions {
  /** Explains the statistics to a player who has never seen them. */
  readonly news?: boolean;
  readonly onClosed: () => void;
}

/** Shares out points during the game. Every change counts at once. */
export function showStatsWindow(root: HTMLElement, options: StatsWindowOptions): void {
  const dialog = openDialog(root, options.onClosed);
  const done = button(
    statsTexts.done,
    () => {
      dialog.close();
    },
    'primary',
  );
  dialog.append(
    element('h2', { text: statsTexts.heading }),
    ...(options.news ? [element('p', { text: statsTexts.news })] : []),
    createStatPicker(options),
    element('p', { className: 'hint', text: statsTexts.freeChange }),
    element('div', { className: 'actions' }, done),
  );
  dialog.setAttribute('aria-label', statsTexts.heading);
  // The button is at the bottom, but reading starts at the top.
  done.focus({ preventScroll: true });
}
