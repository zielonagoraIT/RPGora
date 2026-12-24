import { replaceTexts } from '../content/pl';
import { button, element, showPanel } from './dom';

export interface ReplaceWarningOptions {
  readonly heroName: string;
  readonly onBackup: () => void;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** Asks before a saved game is replaced, because that cannot be undone. */
export function showReplaceWarning(root: HTMLElement, options: ReplaceWarningOptions): void {
  const cancel = button(replaceTexts.cancel, options.onCancel, 'primary');
  const panel = element(
    'section',
    { className: 'panel' },
    element('h2', { text: replaceTexts.heading }),
    element('p', { text: replaceTexts.warning(options.heroName) }),
    element(
      'div',
      { className: 'actions' },
      cancel,
      button(replaceTexts.backup, options.onBackup),
      button(replaceTexts.confirm, options.onConfirm),
    ),
  );
  showPanel(root, panel, cancel);
}
