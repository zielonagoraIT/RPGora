import type { HatId, ItemId, TrinketId } from '../core/gear';
import type { SaveGame } from '../core/save';
import { splitPostcards } from '../core/postcards';
import type { ToyId } from '../core/toys';
import { toyTexts } from './combat';
import { postcards } from './postcards';
import type { StepId } from './story';

/**
 * How each thing is won. Everything has one certain way to get it: no chance, no payments. What
 * the hero owns is worked out from the save, so a new thing also reaches those who had already
 * done what it takes.
 */
type Source =
  'start' | { readonly step: StepId; readonly hint: string } | { readonly postcards: number };

const sources: Record<ItemId, Source> = {
  bubbles: 'start',
  boomerang: 'start',
  darts: 'start',
  disc: { step: 'witnesses', hint: 'Dostaniesz go od Olka, gdy ustalisz, o której stanął zegar.' },
  'postman-cap': {
    step: 'message',
    hint: 'Pan Marek da ją komuś, kto rozpozna fałszywą wiadomość.',
  },
  balloon: { step: 'lock', hint: 'Leży za drzwiami ceglanej wieży.' },
  'vine-wreath': { step: 'impostor', hint: 'Podaruje Ci go uratowany bachusik.' },
  reflector: { step: 'ending', hint: 'Pani Halina da Ci go na koniec misji z zegarem.' },
  'paper-crown': { step: 'cellar-king', hint: 'Nosi ją ktoś w piwnicy pana Wita.' },
  compass: { postcards: 1 },
  helmet: { postcards: 3 },
  giant: { postcards: 6 },
};

export function ownedItems({ quest, postcards: found = [] }: SaveGame): readonly ItemId[] {
  const cards = splitPostcards(postcards, found).found.length;
  return (Object.keys(sources) as ItemId[]).filter((id) => {
    const source = sources[id];
    if (source === 'start') return true;
    if ('postcards' in source) return cards >= source.postcards;
    return quest?.done.includes(source.step) ?? false;
  });
}

const cardsNeeded: Readonly<Record<number, string>> = {
  1: 'Znajdź pierwszą pocztówkę.',
  3: 'Znajdź 3 pocztówki.',
  6: 'Znajdź 6 pocztówek.',
};

/** What to do to get a thing the hero does not have yet. */
export function howToGet(id: ItemId): string {
  const source = sources[id];
  if (source === 'start') return '';
  return 'hint' in source ? source.hint : (cardsNeeded[source.postcards] ?? '');
}

interface ItemTexts {
  readonly name: string;
  readonly description: string;
}

const wearableTexts: Record<HatId | TrinketId, ItemTexts> = {
  'postman-cap': {
    name: 'Czapka listonosza',
    description: 'Natrętne wiadomości zauważają Cię dopiero z bliska.',
  },
  'vine-wreath': {
    name: 'Wianek bachusika',
    description: 'Życie wraca dwa razy szybciej.',
  },
  'paper-crown': {
    name: 'Papierowa korona',
    description: 'Robi wrażenie na gołębiach: poddają się po jednym trafieniu.',
  },
  helmet: { name: 'Kask rowerowy', description: 'Chroni głowę: pasek życia jest dłuższy.' },
  compass: { name: 'Kompas', description: 'Pokazuje drogę do najbliższej pocztówki.' },
  reflector: {
    name: 'Odblask',
    description: 'Widać Cię z daleka. Po zaczepce dłużej masz spokój.',
  },
};

export const itemTexts: Record<ItemId, ItemTexts> = {
  ...(toyTexts satisfies Record<ToyId, ItemTexts>),
  ...wearableTexts,
};

export const gearTexts = {
  toys: 'Zabawki w trzech kieszeniach',
  toysHint: 'Wybrana zabawka zajmie miejsce tej, którą masz w ręce.',
  hats: 'Na głowę',
  trinkets: 'Przy plecaku',
  inHand: 'W ręce',
  inPocket: 'W kieszeni',
  worn: 'Założone',
  newItem: (names: string) => `Nowe w plecaku: ${names}.`,
  compass: (way: string) => `Kompas: pocztówka ${way}`,
} as const;
