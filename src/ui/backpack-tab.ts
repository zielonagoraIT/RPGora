import { gearTexts, howToGet, itemTexts } from '../content/items';
import {
  AMULET_IDS,
  HAT_IDS,
  TRINKET_IDS,
  type AmuletId,
  type Gear,
  type HatId,
  type ItemId,
  type TrinketId,
} from '../core/gear';
import { amuletIcons, hatIcons, trinketIcons } from '../core/gear-art';
import type { HeroLook } from '../core/hero';
import type { Sketch } from '../core/sketch';
import { toyIcons } from '../core/toy-art';
import { TOY_IDS, type ToyId } from '../core/toys';
import { button, element } from './dom';
import { createPicture } from './drawing-picture';
import { cell, type Info } from './game-window';
import { createHeroPortrait } from './hero-portrait';

export interface GearState {
  readonly owned: readonly ItemId[];
  readonly gear: Gear;
  readonly toyInHand: ToyId;
}

export interface GearChoices {
  readonly onToy: (toy: ToyId) => void;
  readonly onHat: (hat: HatId) => void;
  readonly onTrinket: (trinket: TrinketId) => void;
  readonly onAmulet: (amulet: AmuletId) => void;
}

type Slot = keyof typeof gearTexts.slots;

interface Thing {
  readonly id: ItemId;
  readonly slot: Slot;
  readonly art: Sketch;
  readonly use: (choices: GearChoices) => void;
}

const things: readonly Thing[] = [
  ...TOY_IDS.map((id) => ({
    ...{ id, slot: 'toy' as const, art: toyIcons[id] },
    use: ({ onToy }: GearChoices) => {
      onToy(id);
    },
  })),
  ...HAT_IDS.map((id) => ({
    ...{ id, slot: 'hat' as const, art: hatIcons[id] },
    use: ({ onHat }: GearChoices) => {
      onHat(id);
    },
  })),
  ...TRINKET_IDS.map((id) => ({
    ...{ id, slot: 'trinket' as const, art: trinketIcons[id] },
    use: ({ onTrinket }: GearChoices) => {
      onTrinket(id);
    },
  })),
  ...AMULET_IDS.map((id) => ({
    ...{ id, slot: 'amulet' as const, art: amuletIcons[id] },
    use: ({ onAmulet }: GearChoices) => {
      onAmulet(id);
    },
  })),
];

const pictureOf = ({ art }: Thing): HTMLCanvasElement => createPicture(art);

export interface BackpackOptions {
  readonly look: HeroLook;
  readonly state: GearState;
  readonly touched: ItemId;
  readonly onTouch: (id: ItemId) => void;
  /** Puts the thing on, takes it off or takes it in the hand. */
  readonly onUse: (use: (choices: GearChoices) => void) => void;
}

/** In the order of the tabs. */
const SLOTS = ['toy', 'hat', 'amulet', 'trinket'] as const satisfies readonly Slot[];

/**
 * The hero with four places for things, and a tab for each place with everything to win for it. The
 * thing that was touched last says which tab is open, so there is always one to tell about.
 */
export function backpackTab({ look, state, touched, onTouch, onUse }: BackpackOptions): {
  readonly content: readonly HTMLElement[];
  readonly info: Info;
} {
  const { owned, gear, toyInHand } = state;
  const inUse: Record<Slot, ItemId | undefined> = {
    toy: toyInHand,
    hat: gear.hat,
    trinket: gear.trinket,
    amulet: gear.amulet,
  };
  const has = ({ id }: Thing): boolean => owned.includes(id);

  /** Things already won come first. */
  const thingsFor = (name: Slot): readonly Thing[] => {
    const all = things.filter(({ slot }) => slot === name);
    return [...all.filter(has), ...all.filter((thing) => !has(thing))];
  };
  const openTab = (name: Slot): void => {
    const first = inUse[name] ?? thingsFor(name)[0]?.id;
    if (first) onTouch(first);
  };
  const opened = things.find(({ id }) => id === touched)?.slot ?? 'toy';

  const slot = (name: Slot): HTMLElement => {
    const worn = things.find(({ id }) => id === inUse[name]);
    // The same things are in the backpack below, so the keyboard and screen readers skip these.
    const place = element('div', { className: 'slot' });
    place.dataset.slot = name;
    place.setAttribute('aria-hidden', 'true');
    const frame = element('span', { className: 'cell' }, ...(worn ? [pictureOf(worn)] : []));
    frame.addEventListener('click', () => {
      openTab(name);
    });
    place.append(frame, element('span', { text: gearTexts.slots[name] }));
    return place;
  };
  const portrait = createHeroPortrait('whole');
  portrait.show(look, 'down', gear.hat);

  const shelves = element(
    'div',
    { className: 'shelves' },
    ...SLOTS.map((name) => {
      const choice = button(gearTexts.slots[name], () => {
        openTab(name);
      });
      choice.dataset.key = `shelf-${name}`;
      choice.setAttribute('aria-current', String(name === opened));
      return choice;
    }),
  );
  const bag = element(
    'div',
    { className: 'bag' },
    ...thingsFor(opened).map((thing) => {
      const { id } = thing;
      const { name } = itemTexts[id];
      const worn = inUse[thing.slot] === id;
      return cell({
        key: id,
        label: worn ? gearTexts.inUse(name) : has(thing) ? name : gearTexts.missing(name),
        picture: pictureOf(thing),
        touched: id === touched,
        missing: !has(thing),
        inUse: worn,
        onTouch: () => {
          onTouch(id);
        },
      });
    }),
  );
  return {
    content: [
      element(
        'div',
        { className: 'doll' },
        ...[slot('hat'), portrait.canvas, slot('toy'), slot('amulet'), slot('trinket')],
      ),
      element('div', { className: 'things-to-wear' }, shelves, bag),
    ],
    info: infoOn(touched),
  };

  function infoOn(id: ItemId): Info {
    const { name, description } = itemTexts[id];
    const thing = things.find((other) => other.id === id);
    if (!thing || !has(thing)) return { name, text: howToGet(id) };
    const worn = inUse[thing.slot] === id;
    const action = worn ? gearTexts.takeOff : gearTexts.wear;
    const act = (text: string): Info => ({
      ...{ name, text: description },
      action: {
        text,
        run: () => {
          onUse(thing.use);
        },
      },
    });
    if (thing.slot !== 'toy') return act(action);
    // The hand is never empty.
    return worn ? { name, text: description } : act(gearTexts.hold);
  }
}
