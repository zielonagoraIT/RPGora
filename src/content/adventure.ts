import type { AdventureProblem, AdventureReason, Path } from '../core/adventure';
import type { TextRule } from '../core/foreign-text';
import { postcards } from './postcards';

/** Where people from an adventure can stand: by the landmarks with postcards. */
export const adventurePlaces: readonly string[] = postcards.map(({ id }) => id);

export const placeName = (place: string): string =>
  postcards.find(({ id }) => id === place)?.name ?? place;

export const adventureTexts = {
  heading: 'Przygoda z pliku',
  pick: 'Wybierz plik, który masz od nauczyciela albo rodzica. Plik zostaje na tym urządzeniu.',
  open: 'Wybierz plik',
  openOther: 'Inny plik',
  back: 'Wróć',
  /** The game cannot know who the author is, so it says only what is certain. */
  foreign: 'Przygoda spoza RPGóry. Twórcy gry jej nie sprawdzali.',
  subject: (subject: string, minutes: number) => `${subject}, około ${String(minutes)}\u00a0min`,
  start: 'Zacznij',
  about: 'O przygodzie',
  notYet: 'Tę część dopiero budujemy.',
  problems: 'W tym pliku są błędy',
  forAuthor: 'Autor przygody może wkleić ten opis swojemu AI i poprosić o poprawiony plik.',
  copy: 'Skopiuj opis błędów',
  copied: 'Skopiowane.',
  notCopied: 'Nie udało się skopiować. Zaznacz tekst i skopiuj go ręcznie.',
  copyHeading: 'Gra RPGóra znalazła błędy w pliku z przygodą. Popraw je i podaj cały plik od nowa:',
  people: 'Kogo spotkasz',
  personAt: (name: string, place: string) => `${name}: ${place}`,
  spoiler: 'Dalej są wszystkie zagadki z odpowiedziami. Jeśli chcesz grać, nie zaglądaj!',
  reveal: 'Pokaż odpowiedzi',
  check:
    'Gra nie sprawdza, czy teksty są dobre dla dzieci ani czy odpowiedzi są prawdziwe. Przejdź przygodę, zanim dasz ją dzieciom. W pliku nie może być nazwisk ani danych uczniów.',
  intro: 'Początek',
  step: (number: number, goal: string) => `Krok ${String(number)}. ${goal}`,
  question: 'Pytanie',
  options: 'Odpowiedzi do wyboru',
  answer: 'Dobra odpowiedź',
  cluesA: 'Widzi gracz A',
  cluesB: 'Widzi gracz B',
  hints: 'Podpowiedzi',
  explanation: 'Wyjaśnienie',
  ending: 'Zakończenie',
} as const;

const ruleTexts: Record<TextRule, string> = {
  characters: 'usuń podział wiersza, niewidoczne znaki i nietypowe ozdobniki',
  address: 'usuń adres strony, e-mail albo znak @',
  phone:
    'usuń numer telefonu. Jeśli to zwykła liczba, zapisz ją inaczej, na przykład „150 milionów”',
};

const expectedTexts = {
  text: 'tu musi być tekst w cudzysłowie',
  list: 'tu musi być lista w nawiasach kwadratowych',
  object: 'tu musi być obiekt w nawiasach klamrowych',
  'yes-no': 'wpisz true albo false, bez cudzysłowu',
} as const;

/**
 * Tells the author what to correct. The names of fields stay as they are in the file, because the
 * author often passes this text to the AI that has written it.
 */
export function describeProblem({ at, reason }: AdventureProblem): string {
  const place = describePath(at);
  const what = describeReason(reason);
  return `${place ? `${place}: ${what}` : what}.`;
}

/** For example "krok 2, puzzle.options, pozycja 1, text". */
function describePath(path: Path): string {
  const parts: string[] = [];
  let names: string[] = [];
  path.forEach((name, index) => {
    if (typeof name === 'string') {
      names.push(name);
      return;
    }
    const list = names.join('.');
    const number = String(name + 1);
    if (index === 1 && list === 'steps') parts.push(`krok ${number}`);
    else if (index === 1 && list === 'people') parts.push(`postać ${number}`);
    else parts.push(list, `pozycja ${number}`);
    names = [];
  });
  return [...parts, names.join('.')].filter(Boolean).join(', ');
}

function describeReason(reason: AdventureReason): string {
  switch (reason.type) {
    case 'not-json':
      return 'Tego pliku nie da się odczytać. Poproś AI o cały plik JSON od nowa, bez komentarzy';
    case 'not-adventure':
      return 'To nie jest przygoda do RPGóry. Plik musi mieć pola "format": "rpgora-adventure" i "version": 1';
    case 'newer-version':
      return 'Ta przygoda jest dla nowszej wersji gry. Odśwież stronę i spróbuj jeszcze raz';
    case 'too-large':
      return 'Ten plik jest za duży na przygodę';
    case 'missing':
      return 'brakuje tego pola albo jest puste';
    case 'unknown-field':
      return 'gra nie zna tego pola, usuń je';
    case 'repeated':
      return 'to się powtarza, a każde musi być inne';
    case 'expected':
      return expectedTexts[reason.what];
    case 'number':
      return `wpisz liczbę całkowitą od ${String(reason.least)} do ${String(reason.most)}, bez cudzysłowu`;
    case 'count':
      return `liczba pozycji na liście musi być od ${String(reason.least)} do ${String(reason.most)}`;
    case 'too-long':
      return `skróć tekst, najwięcej znaków: ${String(reason.most)}`;
    case 'text-rule':
      return ruleTexts[reason.rule];
    case 'one-of':
      return `wybierz jedno z: ${reason.allowed.join(', ')}`;
    case 'id':
      return 'użyj tylko małych liter bez polskich znaków, cyfr i kreski, najwyżej 30 znaków';
    case 'answer':
      return 'odpowiedź to liczba całkowita, samymi cyframi i w cudzysłowie, na przykład "15". Bez minusa, przecinka i zera na początku, najwyżej 8 cyfr';
    case 'one-right':
      return 'dokładnie jedna odpowiedź musi mieć "right": true';
    case 'many-right':
      return 'co najmniej dwie odpowiedzi muszą mieć "right": true i co najmniej jedna "right": false';
    case 'unknown-person':
      return 'takiej postaci nie ma na liście "people"';
    case 'idle-person':
      return 'ta postać nie występuje w żadnym kroku, usuń ją albo dodaj jej krok';
    case 'place-taken':
      return 'w tym miejscu stoi już inna postać';
  }
}
