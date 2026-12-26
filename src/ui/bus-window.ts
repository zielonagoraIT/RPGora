import { busTexts, type BusStop } from '../content/bus';
import { closeBar, closeButton, openDialog } from './dialog';
import { button, element } from './dom';

export interface Ride {
  readonly name: string;
  readonly district: string;
  readonly onChoose: () => void;
}

/** The stops the bus goes to from here. Choosing one also closes the window. */
export function showBusStops(
  root: HTMLElement,
  from: BusStop,
  rides: readonly Ride[],
  onClosed: () => void,
): void {
  const dialog = openDialog(root, onClosed);
  const list = element('ul', { className: 'rides' });
  for (const { name, district, onChoose } of rides) {
    const go = button('', () => {
      onChoose();
      dialog.close();
    });
    go.append(
      element('span', { text: name }),
      element('span', { className: 'hint', text: district }),
    );
    list.append(element('li', {}, go));
  }
  const close = closeButton(dialog, busTexts.stay);
  dialog.append(
    closeBar(close),
    element('h2', { text: busTexts.heading(from.name) }),
    list,
    element('p', { className: 'hint', text: busTexts.hint }),
  );
  close.focus();
}
