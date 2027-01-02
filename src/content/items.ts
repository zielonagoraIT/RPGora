import { splitFound } from '../core/finds';
import { isReady } from './beginning';
import type { AmuletId, HatId, ItemId, TrinketId } from '../core/gear';
import type { SaveGame } from '../core/save';
import type { ToyId } from '../core/toys';
import { toyTexts } from './combat';
import { chests, figures, type ChestId } from './finds';
import { postcards } from './postcards';
import type { StepId } from './story';
import { chestKey, type CellarId } from './underground';

/**
 * How each thing is won. Everything has one certain way to get it: no chance, no payments. What
 * the hero owns is worked out from the save, so a new thing also reaches those who had already
 * done what it takes.
 */
type Source =
  | { readonly hello: true; readonly hint: string }
  | { readonly helped: number; readonly hint: string }
  | { readonly step: StepId; readonly hint: string }
  | { readonly chest: ChestId; readonly hint: string }
  | { readonly cellar: CellarId; readonly hint: string }
  | { readonly postcards: number }
  | { readonly figures: number };

const sources: Record<ItemId, Source> = {
  bubbles: { hello: true, hint: 'Dostaniesz je od pani Haliny przy ratuszu.' },
  boomerang: { helped: 1, hint: 'Dostaniesz go za pierwszą pomoc komuś na ulicy.' },
  darts: { chest: 'chest-market', hint: 'Leży w skrzynce przy rynku.' },
  disc: { step: 'witnesses', hint: 'Dostaniesz go od Olka, gdy ustalisz, o której stanął zegar.' },
  'postman-cap': {
    step: 'message',
    hint: 'Pan Marek da ją komuś, kto rozpozna fałszywą wiadomość.',
  },
  balloon: { step: 'lock', hint: 'Leży za drzwiami ceglanej wieży.' },
  'vine-wreath': { step: 'impostor', hint: 'Podaruje Ci go uratowany bachusik.' },
  reflector: { step: 'ending', hint: 'Pani Halina da Ci go na koniec misji z zegarem.' },
  'paper-crown': { step: 'cellar-king', hint: 'Nosi ją ktoś w piwnicy pana Wita.' },
  whistle: { step: 'pigeons-ending', hint: 'Pan Bruno da go za spokój przy straganie.' },
  cork: { step: 'fountain-ending', hint: 'Podaruje Ci go pani Nina, gdy fontanna znowu ruszy.' },
  compass: { postcards: 1 },
  helmet: { postcards: 3 },
  giant: { postcards: 6 },
  'cat-eye': { chest: 'chest-west', hint: 'Leży w skrzynce szczurów, na zachód od rynku.' },
  feather: { chest: 'chest-north', hint: 'Leży w skrzynce gołębi, na północ od ratusza.' },
  'winemaker-hat': { figures: 4 },
  amber: { figures: 8 },
  yoyo: { step: 'levers-ending', hint: 'Pani Bogna da Ci je za kawałek planu podziemi.' },
  'merchant-hat': { step: 'treasure-ending', hint: 'Pani Stefania da Ci go za kronikę kupca.' },
  'golden-seed': { cellar: 'treasury', hint: 'Leży w ukrytym pokoju w skarbcu.' },
  keg: { step: 'barrels-ending', hint: 'Pan Cezary da Ci ją za ustawione beczki.' },
  hoop: { cellar: 'barrels', hint: 'Leży w ukrytym pokoju w piwnicy z beczkami.' },
  'lamp-helmet': { step: 'dark-ending', hint: 'Pani Róża da Ci go za światło w ciemnej piwnicy.' },
  'wooden-bat': { cellar: 'dark', hint: 'Leży w ukrytym pokoju w ciemnej piwnicy.' },
  thermos: { step: 'keys-ending', hint: 'Pan Leon da Ci go za kawałek planu podziemi.' },
  padlock: { cellar: 'keys', hint: 'Leży w ukrytym pokoju w piwnicy z kluczami.' },
  horseshoe: { cellar: 'levers', hint: 'Leży w ukrytym pokoju w piwnicy z dźwigniami.' },
};

/** A hero whose game began without lessons has had these from the start. */
const FIRST_TOYS: readonly ItemId[] = ['bubbles', 'boomerang', 'darts'];

/** Things found, without those from another version of the game. */
const foundFigures = ({ figures: found = [] }: SaveGame): number =>
  splitFound(figures, found).found.length;

export function ownedItems(save: SaveGame): readonly ItemId[] {
  const { quest, postcards: found = [] } = save;
  const cards = splitFound(postcards, found).found.length;
  const opened = splitFound(chests, save.chests ?? []).found.map(({ id }) => id);
  return (Object.keys(sources) as ItemId[]).filter((id) => {
    const source = sources[id];
    if (!save.guided && FIRST_TOYS.includes(id)) return true;
    if ('hello' in source) return isReady(save);
    if ('helped' in source) return (save.helped?.length ?? 0) >= source.helped;
    if ('postcards' in source) return cards >= source.postcards;
    if ('figures' in source) return foundFigures(save) >= source.figures;
    if ('cellar' in source) return save.underground?.includes(chestKey(source.cellar)) ?? false;
    if ('chest' in source) return opened.includes(source.chest);
    return quest?.done.includes(source.step) ?? false;
  });
}

const cardsNeeded: Readonly<Record<number, string>> = {
  1: 'Znajdź pierwszą pocztówkę.',
  3: 'Znajdź 3 pocztówki.',
  6: 'Znajdź 6 pocztówek.',
};

const figuresNeeded: Readonly<Record<number, string>> = {
  4: 'Znajdź 4 bachusiki.',
  8: 'Znajdź wszystkie bachusiki, jest ich 8.',
};

/** What to do to get a thing the hero does not have yet. */
export function howToGet(id: ItemId): string {
  const source = sources[id];
  if ('hint' in source) return source.hint;
  if ('figures' in source) return figuresNeeded[source.figures] ?? '';
  return cardsNeeded[source.postcards] ?? '';
}

interface ItemTexts {
  readonly name: string;
  readonly description: string;
}

const wearableTexts: Record<HatId | TrinketId | AmuletId, ItemTexts> = {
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
  'cat-eye': { name: 'Kocie oko', description: 'Szczury zauważają Cię dopiero z bliska.' },
  feather: { name: 'Gołębie piórko', description: 'Gołębie szybciej dają za wygraną.' },
  whistle: { name: 'Gwizdek Gruchacza', description: 'Gołębie zauważają Cię dopiero z bliska.' },
  cork: { name: 'Korek na sznurku', description: 'Korek nie tonie: pasek życia jest dłuższy.' },
  'merchant-hat': {
    name: 'Kapelusz kupca',
    description: 'Wygląda poważnie: przeciwnicy zauważają Cię z bliższa.',
  },
  'winemaker-hat': {
    name: 'Kapelusz winiarza',
    description: 'Pachnie winogronami: szczury dłużej się nimi zajmują.',
  },
  'golden-seed': {
    name: 'Złota pestka',
    description: 'Owoce i warzywa dodają więcej życia.',
  },
  hoop: { name: 'Obręcz bednarza', description: 'Trzyma mocno: pasek życia jest dłuższy.' },
  'lamp-helmet': { name: 'Kask z lampką', description: 'W ciemności świeci dalej niż latarka.' },
  'wooden-bat': {
    name: 'Drewniany nietoperz',
    description: 'Nietoperze i duchy zauważają Cię dopiero z bliska.',
  },
  thermos: { name: 'Termos z herbatą', description: 'Siły wracają szybciej.' },
  padlock: { name: 'Mała kłódka', description: 'Po zaczepce masz dłuższą chwilę spokoju.' },
  horseshoe: { name: 'Stara podkowa', description: 'Kroki i rzuty są trochę szybsze.' },
  amber: { name: 'Kropla bursztynu', description: 'Życie wraca szybciej, także z wiankiem.' },
};

export const itemTexts: Record<ItemId, ItemTexts> = {
  ...(toyTexts satisfies Record<ToyId, ItemTexts>),
  ...wearableTexts,
};

export const gearTexts = {
  /** The places around the hero. */
  slots: { toy: 'Broń', hat: 'Głowa', trinket: 'Kieszeń', amulet: 'Szyja' },
  hold: 'Weź do ręki',
  wear: 'Załóż',
  takeOff: 'Zdejmij',
  /** Added to the name of a thing for those who cannot see the picture. */
  inUse: (name: string) => `${name}, w użyciu`,
  missing: (name: string) => `${name}, do zdobycia`,
  newItem: (names: string) => `Nowe w plecaku: ${names}.`,
  compass: (way: string) => `Kompas: pocztówka ${way}`,
} as const;
