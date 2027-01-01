import { button, element } from './dom';

/** The browser's own file input cannot be translated, so a normal button opens it. */
export function filePicker(
  text: string,
  onPick: (file: File) => Promise<void>,
  className = '',
): HTMLElement[] {
  const input = element('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    // Cleared so that picking the same file again still counts as a change.
    if (file) void onPick(file).finally(() => (input.value = ''));
  });
  const open = button(
    text,
    () => {
      input.click();
    },
    className,
  );
  return [open, input];
}
