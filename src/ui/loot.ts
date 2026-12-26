import { findTexts, sportsCards, type Chest, type SportsCard } from '../content/finds';
import { itemTexts } from '../content/items';
import { cardArt, findColours } from '../core/find-art';
import { amuletIcons, gearColours } from '../core/gear-art';
import { closeButton, openDialog } from './dialog';
import { element } from './dom';
import { createPicture } from './drawing-picture';

/** What was in a chest. */
export function showLoot(root: HTMLElement, holds: Chest['holds'], onClosed: () => void): void {
  const dialog = openDialog(root, onClosed);
  const close = closeButton(dialog, findTexts.take);
  const things =
    'cards' in holds
      ? holds.cards.map((id) => cardTile(sportsCards[id]))
      : [
          tile(
            createPicture(amuletIcons[holds.amulet], gearColours),
            itemTexts[holds.amulet].name,
            [itemTexts[holds.amulet].description],
          ),
        ];
  dialog.append(
    element('h2', { text: findTexts.loot }),
    tiles(things),
    element('div', { className: 'actions' }, close),
  );
  close.focus({ preventScroll: true });
}

const cardTile = (card: SportsCard): HTMLElement =>
  tile(createPicture(cardArt[card.id], findColours), `${card.name}, ${card.sport}`, [
    card.power,
    card.fact,
  ]);

function tile(picture: HTMLCanvasElement, name: string, lines: readonly string[]): HTMLElement {
  return element(
    'div',
    { className: 'have' },
    picture,
    element('strong', { text: name }),
    ...lines.map((text) => element('span', { className: 'hint', text })),
  );
}

function tiles(things: readonly HTMLElement[]): HTMLElement {
  return element(
    'ul',
    { className: 'things gear' },
    ...things.map((thing) => element('li', {}, thing)),
  );
}
