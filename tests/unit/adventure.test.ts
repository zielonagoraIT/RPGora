import { describe, expect, it } from 'vitest';
import { adventurePlaces, describeProblem } from '../../src/content/adventure';
import { ADVENTURE_VERSION, MAX_ADVENTURE_LENGTH, parseAdventure } from '../../src/core/adventure';
import { isRightAnswer } from '../../src/core/puzzle';

const texts = {
  title: 'Worki',
  question: 'Ile to razem?',
  cluesA: ['Są trzy worki.'],
  cluesB: ['W każdym jest pięć jabłek.'],
  hints: ['Dodaj worki.', 'Pomnóż 3 przez 5.'],
  explanation: ['3 razy 5 to 15.'],
};
const options = [
  { text: '1/2', right: true },
  { text: '1/3', right: false },
  { text: '1/4', right: false },
];

const example = () => ({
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

const read = (data: unknown) => parseAdventure(JSON.stringify(data), adventurePlaces);

/** What the author is told about the example with one thing changed. `at` is like "steps.0.id". */
function problemsAfter(at: string, value: unknown): readonly string[] {
  // Through text, because a clone would keep the parts that both steps share.
  const data: unknown = JSON.parse(JSON.stringify(example()));
  const names = at.split('.');
  const last = names.pop() ?? '';
  const parent = names.reduce<unknown>((inner, name) => Reflect.get(inner as object, name), data);
  Object.defineProperty(parent, last, { value, enumerable: true, configurable: true });
  return problemsOf(JSON.stringify(data));
}

function problemsOf(text: string): readonly string[] {
  const parsed = parseAdventure(text, adventurePlaces);
  return parsed.ok ? [] : parsed.problems.map(describeProblem);
}

describe('a correct adventure', () => {
  it('is read with its puzzles and the clues of both players', () => {
    const parsed = read(example());
    if (!parsed.ok) throw new Error('The example was refused');
    const [first, second] = parsed.adventure.steps;
    expect(parsed.adventure.people.map(({ place }) => place)).toEqual(['town-hall', 'theatre']);
    expect(first).toMatchObject({ person: 'hela', cluesA: texts.cluesA, cluesB: texts.cluesB });
    expect(first && isRightAnswer(first.puzzle, '15')).toBe(true);
    expect(second && isRightAnswer(second.puzzle, [0])).toBe(true);
  });

  it('can have a puzzle with many right options', () => {
    const many = options.map(({ text }, index) => ({ text, right: index < 2 }));
    expect(problemsAfter('steps.1.puzzle', { kind: 'many', ...texts, options: many })).toEqual([]);
  });

  it('can begin with the invisible mark of some editors', () => {
    expect(problemsOf(`\uFEFF${JSON.stringify(example())}`)).toEqual([]);
  });
});

describe('a file that is not an adventure', () => {
  it.each([
    ['nothing', '', /nie da się odczytać/],
    ['broken JSON', '{"format":', /nie da się odczytać/],
    ['a list', '[]', /nie jest przygoda/],
    ['null', 'null', /nie jest przygoda/],
    ['a save', '{"game":"rpgora","version":1}', /nie jest przygoda/],
    ['an impossible version', '{"format":"rpgora-adventure","version":0}', /nie jest przygoda/],
    ['a newer adventure', '{"format":"rpgora-adventure","version":2}', /nowszej wersji/],
    ['a huge file', ' '.repeat(MAX_ADVENTURE_LENGTH + 1), /za duży/],
  ])('refuses %s', (_, text, message) => {
    expect(problemsOf(text)).toEqual([expect.stringMatching(message)]);
  });
});

describe('mistakes of the author', () => {
  it.each([
    ['title', undefined, 'title: brakuje'],
    ['title', '   ', 'title: brakuje'],
    ['title', 7, 'title: tu musi być tekst'],
    ['title', 'a'.repeat(61), 'title: skróć tekst, najwięcej znaków: 60'],
    ['minutes', '30', 'minutes: wpisz liczbę całkowitą od 5 do 180'],
    ['minutes', 1e9, 'minutes: wpisz liczbę'],
    ['minutes', null, 'minutes: brakuje'],
    ['intro', 'Cześć', 'intro: tu musi być lista'],
    ['intro', [], 'intro: liczba pozycji na liście musi być od 1 do 4'],
    ['image', 'kot.png', 'image: gra nie zna tego pola'],
    ['people.0', 'Hela', 'postać 1: tu musi być obiekt'],
    ['people.0.place', 'castle', 'postać 1, place: wybierz jedno z: town-hall,'],
    ['people.1.place', 'town-hall', 'postać 2, place: w tym miejscu stoi już'],
    ['people.1.id', 'hela', 'postać 2, id: to się powtarza'],
    ['steps.0.id', 'olek', 'krok 1, id: to się powtarza'],
    ['steps.0.id', 'Krok 1', 'krok 1, id: użyj tylko małych liter'],
    ['steps.1.person', 'ola', 'krok 2, person: takiej postaci nie ma'],
    ['steps.1.person', 'hela', 'postać 2: ta postać nie występuje'],
    ['steps.0.puzzle', undefined, 'krok 1, puzzle: brakuje'],
    ['steps.0.puzzle.kind', 'draw', 'krok 1, puzzle.kind: wybierz jedno z: number, one, many'],
    ['steps.0.puzzle.options', options, 'krok 1, puzzle.options: gra nie zna tego pola'],
    ['steps.1.puzzle.answer', '1', 'krok 2, puzzle.answer: gra nie zna tego pola'],
    ['steps.1.puzzle.options', options.slice(1), 'krok 2, puzzle.options: liczba pozycji'],
    ['steps.1.puzzle.options.1.right', 'false', 'krok 2, puzzle.options, pozycja 2, right: wpisz'],
    ['steps.1.puzzle.options.1.right', true, 'krok 2, puzzle.options: dokładnie jedna'],
    ['steps.1.puzzle.options.1.text', '1/2', 'krok 2, puzzle.options, pozycja 2, text: to się'],
    ['steps.1.puzzle.kind', 'many', 'krok 2, puzzle.options: co najmniej dwie'],
    ['steps.0.puzzle.cluesB', [''], 'krok 1, puzzle.cluesB, pozycja 1: brakuje'],
  ])('%s set to %j is explained once', (at, value, message) => {
    const problems = problemsAfter(at, value);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(message);
  });

  /** `isRightAnswer` would take "15" for "1,5" and "5" for "-5". */
  it.each(['1,5', '-5', '10:15', '05', '', '123456789', 'pięć', 15])(
    'refuses the answer %j',
    (answer) => {
      expect(problemsAfter('steps.0.puzzle.answer', answer)).toEqual([
        expect.stringContaining('krok 1, puzzle.answer: odpowiedź to liczba całkowita'),
      ]);
    },
  );

  it('lists all of them at once, but never endlessly', () => {
    const { title, ending, ...rest } = example();
    expect([title, ending]).toBeDefined();
    expect(problemsOf(JSON.stringify(rest))).toHaveLength(2);
    const junk = Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`x${String(i)}`, 0]));
    expect(problemsOf(JSON.stringify({ ...example(), ...junk }))).toHaveLength(20);
  });
});

describe('a malicious file', () => {
  it('cannot add fields, not even special ones', () => {
    const text = JSON.stringify(example()).replace('{', '{"__proto__":{"admin":true},');
    expect(problemsOf(text)).toEqual([expect.stringContaining('__proto__: gra nie zna')]);
    expect({}).not.toHaveProperty('admin');
  });

  it('cannot fill the screen with the name of a field', () => {
    const [problem = ''] = problemsAfter('x'.repeat(5000), 1);
    expect(problem.length).toBeLessThan(100);
  });

  it.each([
    'title',
    'subject',
    'intro.0',
    'people.0.name',
    'steps.0.goal',
    'steps.0.says.0',
    'steps.0.puzzle.title',
    'steps.0.puzzle.question',
    'steps.0.puzzle.label',
    'steps.0.puzzle.cluesA.0',
    'steps.0.puzzle.cluesB.0',
    'steps.0.puzzle.hints.0',
    'steps.0.puzzle.explanation.0',
    'steps.1.puzzle.options.0.text',
    'ending.0',
  ])('cannot hide an address in %s', (at) => {
    expect(problemsAfter(at, 'Wejdź na zla-strona.pl')).toEqual([
      expect.stringContaining('usuń adres strony'),
    ]);
  });
});
