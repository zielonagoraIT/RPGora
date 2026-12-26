import { statsTexts } from '../content/stats';
import { closeBar, closeButton, openDialog } from './dialog';
import { element } from './dom';
import { createStatPicker, type StatPickerOptions } from './stat-picker';

export interface StatsWindowOptions extends StatPickerOptions {
  /** Explains the statistics to a player who has never seen them. */
  readonly news?: boolean;
  readonly onClosed: () => void;
}

/** Shares out points during the game. Every change counts at once. */
export function showStatsWindow(root: HTMLElement, options: StatsWindowOptions): void {
  const dialog = openDialog(root, options.onClosed);
  const done = closeButton(dialog, statsTexts.done);
  dialog.append(
    closeBar(done),
    element('h2', { text: statsTexts.heading }),
    ...(options.news ? [element('p', { text: statsTexts.news })] : []),
    createStatPicker(options),
    element('p', { className: 'hint', text: statsTexts.forGood }),
  );
  dialog.setAttribute('aria-label', statsTexts.heading);
  done.focus();
}
