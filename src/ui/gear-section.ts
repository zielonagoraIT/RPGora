import { gearTexts, howToGet, itemTexts } from '../content/items';
import { fighterColours, toyIcons } from '../core/fighter-art';
import {
  AMULET_IDS,
  HAT_IDS,
  POCKETS,
  TRINKET_IDS,
  type AmuletId,
  type Gear,
  type HatId,
  type ItemId,
  type TrinketId,
} from '../core/gear';
import { amuletIcons, gearColours, hatIcon, trinketIcons } from '../core/gear-art';
import { TOY_IDS, type ToyId } from '../core/toys';
import { button, element } from './dom';
import { createPicture } from './drawing-picture';

export interface GearState {
  readonly owned: readonly ItemId[];
  readonly gear: Gear;
  /** How many toys fit in the backpack. */
  readonly pocketCount: number;
  readonly toyInHand: ToyId;
}

export interface GearChoices {
  readonly onToy: (toy: ToyId) => void;
  readonly onHat: (hat: HatId) => void;
  readonly onTrinket: (trinket: TrinketId) => void;
  readonly onAmulet: (amulet: AmuletId) => void;
}

/** Everything there is to win. A missing thing says how to get it instead of what it does. */
export function gearSection(
  { owned, gear, pocketCount, toyInHand }: GearState,
  { onToy, onHat, onTrinket, onAmulet }: GearChoices,
): HTMLElement[] {
  const tiles = <Id extends ItemId>(
    ids: readonly Id[],
    icon: (id: Id) => HTMLCanvasElement,
    status: (id: Id) => string | undefined,
    onChoose: (id: Id) => void,
  ): HTMLElement => {
    const list = element('ul', { className: 'things gear' });
    for (const id of ids) {
      const has = owned.includes(id);
      const state = status(id);
      const tile = has
        ? button('', () => {
            onChoose(id);
          })
        : element('div', { className: 'missing' });
      if (has) tile.setAttribute('aria-pressed', String(state !== undefined));
      tile.dataset.item = id;
      const { name, description } = itemTexts[id];
      tile.append(
        icon(id),
        element('strong', { text: name }),
        element('span', { className: 'hint', text: has ? description : howToGet(id) }),
        ...(state ? [element('span', { className: 'owned', text: state })] : []),
      );
      list.append(element('li', {}, tile));
    }
    return list;
  };
  const worn = (isWorn: boolean): string | undefined => (isWorn ? gearTexts.worn : undefined);

  return [
    element('h3', { text: gearTexts.toys(pocketCount) }),
    element('p', { className: 'hint', text: gearTexts.toysHint }),
    ...(pocketCount === POCKETS
      ? [element('p', { className: 'hint', text: gearTexts.biggerBackpack })]
      : []),
    tiles(
      TOY_IDS,
      (toy) => createPicture(toyIcons[toy], fighterColours),
      (toy) => {
        if (toy === toyInHand) return gearTexts.inHand;
        return gear.pockets.includes(toy) ? gearTexts.inPocket : undefined;
      },
      onToy,
    ),
    element('h3', { text: gearTexts.hats }),
    tiles(
      HAT_IDS,
      (hat) => createPicture(hatIcon(hat), gearColours),
      (hat) => worn(hat === gear.hat),
      onHat,
    ),
    element('h3', { text: gearTexts.trinkets }),
    tiles(
      TRINKET_IDS,
      (trinket) => createPicture(trinketIcons[trinket], gearColours),
      (trinket) => worn(trinket === gear.trinket),
      onTrinket,
    ),
    element('h3', { text: gearTexts.amulets }),
    tiles(
      AMULET_IDS,
      (amulet) => createPicture(amuletIcons[amulet], gearColours),
      (amulet) => worn(amulet === gear.amulet),
      onAmulet,
    ),
  ];
}
