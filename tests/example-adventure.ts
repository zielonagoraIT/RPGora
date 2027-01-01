import { ADVENTURE_VERSION } from '../src/core/adventure';

export const texts = {
  title: 'Worki',
  question: 'Ile to razem?',
  cluesA: ['Są trzy worki.'],
  cluesB: ['W każdym jest pięć jabłek.'],
  hints: ['Dodaj worki.', 'Pomnóż 3 przez 5.'],
  explanation: ['3 razy 5 to 15.'],
};
export const options = [
  { text: '1/2', right: true },
  { text: '1/3', right: false },
  { text: '1/4', right: false },
];

/** A correct file, for tests to spoil. */
export const exampleAdventure = () => ({
  format: 'rpgora-adventure',
  version: ADVENTURE_VERSION,
  title: 'Jabłka dla wszystkich',
  subject: 'Matematyka, klasa 4',
  minutes: 30,
  intro: ['Ktoś pomieszał jabłka!'],
  people: [
    { id: 'hela', name: 'Hela, sadowniczka', place: 'town-hall' },
    { id: 'olek', name: 'Olek, kucharz', place: 'theatre' },
  ],
  steps: [
    {
      id: 'worki',
      person: 'hela',
      goal: 'Policz jabłka z Helą.',
      says: ['Pomożesz mi liczyć?'],
      puzzle: { kind: 'number', ...texts, label: 'Liczba jabłek', answer: '15' },
    },
    {
      id: 'ciasto',
      person: 'olek',
      goal: 'Podziel ciasto z Olkiem.',
      says: ['Jak to pokroić?'],
      puzzle: { kind: 'one', ...texts, options },
    },
  ],
  ending: ['Starczyło dla wszystkich!'],
});
