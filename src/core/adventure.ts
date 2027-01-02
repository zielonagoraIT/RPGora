import { breaksRule, type TextRule } from './foreign-text';
import type { Puzzle, PuzzleOption } from './puzzle';

/**
 * An adventure written outside the game, by a teacher or a parent, and opened from a file. Unlike
 * a save it is made by people and read by children, so a file with any mistake is refused as a
 * whole, and every mistake is listed for its author. See docs/adr/0010-adventures-from-files.md.
 */
export interface Adventure {
  readonly title: string;
  readonly subject: string;
  readonly minutes: number;
  readonly intro: readonly string[];
  readonly people: readonly AdventurePerson[];
  readonly steps: readonly AdventureStep[];
  readonly ending: readonly string[];
}

export interface AdventurePerson {
  readonly id: string;
  readonly name: string;
  /** Id of the landmark where this person stands. */
  readonly place: string;
}

export interface AdventureStep {
  readonly id: string;
  /** Id of the person to talk to. */
  readonly person: string;
  readonly goal: string;
  readonly says: readonly string[];
  readonly puzzle: Puzzle;
  /** Two players on two devices see different clues, so that they have to talk. */
  readonly cluesA: readonly string[];
  readonly cluesB: readonly string[];
}

/** Names of fields and positions in lists, from the outside in. */
export type Path = readonly (string | number)[];

export type AdventureReason =
  | { readonly type: 'not-json' | 'not-adventure' | 'newer-version' | 'too-large' }
  | { readonly type: 'missing' | 'repeated' }
  | { readonly type: 'unknown-field'; readonly known: readonly string[] }
  | { readonly type: 'expected'; readonly what: 'text' | 'list' | 'object' | 'yes-no' }
  | { readonly type: 'number' | 'count'; readonly least: number; readonly most: number }
  | { readonly type: 'too-long'; readonly most: number }
  | { readonly type: 'text-rule'; readonly rule: TextRule }
  | { readonly type: 'one-of'; readonly allowed: readonly string[] }
  | { readonly type: 'id' | 'answer' | 'one-right' | 'many-right' }
  | { readonly type: 'unknown-person' | 'idle-person' | 'place-taken' };

export interface AdventureProblem {
  readonly at: Path;
  readonly reason: AdventureReason;
}

export type ParsedAdventure =
  | { readonly ok: true; readonly adventure: Adventure }
  | { readonly ok: false; readonly problems: readonly AdventureProblem[] };

/** Raise this only when an older game could no longer read a file correctly. */
export const ADVENTURE_VERSION = 1;
const FORMAT = 'rpgora-adventure';

/** In characters. The longest adventure within the other limits is far shorter. */
export const MAX_ADVENTURE_LENGTH = 100_000;
/** More would only hide the first ones. */
const MAX_PROBLEMS = 20;

/** In characters. The prompt for authors quotes these, so that an AI keeps to them. */
export const TEXT_LIMITS = {
  title: 60,
  subject: 80,
  name: 40,
  goal: 100,
  line: 200,
  label: 40,
  option: 80,
} as const;
const LINES = [1, 4] as const;
const KINDS = ['number', 'one', 'many'] as const;

type Fields = Readonly<Record<string, unknown>>;

/**
 * Reads a file somebody else has written. `places` are the landmarks where its people may stand.
 * The result is built anew from checked values, so nothing unexpected can come along.
 */
export function parseAdventure(text: string, places: readonly string[]): ParsedAdventure {
  if (text.length > MAX_ADVENTURE_LENGTH) return refuseAdventure('too-large');
  let data: unknown;
  try {
    // Some editors begin a file with an invisible mark.
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return refuseAdventure('not-json');
  }
  if (!isFields(data) || data.format !== FORMAT || !Number.isSafeInteger(data.version)) {
    return refuseAdventure('not-adventure');
  }
  if (Number(data.version) > ADVENTURE_VERSION) return refuseAdventure('newer-version');
  if (data.version !== ADVENTURE_VERSION) return refuseAdventure('not-adventure');

  const reader = new Reader();
  const adventure = reader.adventure(data, places);
  const { problems } = reader;
  return problems.length > 0 ? { ok: false, problems } : { ok: true, adventure };
}

/** Tells an adventure, even one with mistakes, from a file that is something else. */
export function isAdventureFile(parsed: ParsedAdventure): boolean {
  return (
    parsed.ok ||
    !parsed.problems.some(
      ({ reason }) => reason.type === 'not-json' || reason.type === 'not-adventure',
    )
  );
}

/**
 * Finds the adventure in an answer of an AI, which likes to add a sentence or a frame of its own.
 * What is found goes through the same checks as a file.
 */
export function parsePastedAdventure(text: string, places: readonly string[]): ParsedAdventure {
  const [first, last] = [text.indexOf('{'), text.lastIndexOf('}')];
  return parseAdventure(first < 0 ? text : text.slice(first, last + 1), places);
}

/** The text of a file that reads back as the same adventure. */
export function serialiseAdventure({ steps, ...rest }: Adventure): string {
  return JSON.stringify({
    format: FORMAT,
    version: ADVENTURE_VERSION,
    ...rest,
    steps: steps.map(({ puzzle, cluesA, cluesB, ...step }) => ({
      ...step,
      puzzle: { ...puzzle, cluesA, cluesB },
    })),
  });
}

/** Refuses the file as a whole, before anything in it could be read. */
export function refuseAdventure(
  type: 'not-json' | 'not-adventure' | 'newer-version' | 'too-large',
): ParsedAdventure {
  return { ok: false, problems: [{ at: [], reason: { type } }] };
}

/**
 * Notes every problem and goes on with an empty value in its place, so that the author learns
 * about all of them at once. An adventure read with problems is never used.
 */
class Reader {
  readonly problems: AdventureProblem[] = [];

  adventure(data: Fields, places: readonly string[]): Adventure {
    this.onlyFields(
      data,
      [],
      ['format', 'version', 'title', 'subject', 'minutes', 'intro', 'people', 'steps', 'ending'],
    );
    const adventure: Adventure = {
      title: this.text(data.title, ['title'], TEXT_LIMITS.title),
      subject: this.text(data.subject, ['subject'], TEXT_LIMITS.subject),
      minutes: this.minutes(data.minutes, ['minutes']),
      intro: this.lines(data.intro, ['intro']),
      people: this.list(data.people, ['people'], [1, places.length], (item, at) =>
        this.person(item, at, places),
      ),
      steps: this.list(data.steps, ['steps'], [1, 10], (item, at) => this.step(item, at)),
      ending: this.lines(data.ending, ['ending']),
    };
    this.checkTogether(adventure);
    return adventure;
  }

  private person(value: unknown, at: Path, places: readonly string[]): AdventurePerson {
    const data = this.fields(value, at, ['id', 'name', 'place']);
    return {
      id: this.id(data.id, [...at, 'id']),
      name: this.text(data.name, [...at, 'name'], TEXT_LIMITS.name),
      place: this.oneOf(data.place, [...at, 'place'], places) ?? '',
    };
  }

  private step(value: unknown, at: Path): AdventureStep {
    const data = this.fields(value, at, ['id', 'person', 'goal', 'says', 'puzzle']);
    return {
      id: this.id(data.id, [...at, 'id']),
      person: this.id(data.person, [...at, 'person']),
      goal: this.text(data.goal, [...at, 'goal'], TEXT_LIMITS.goal),
      says: this.lines(data.says, [...at, 'says']),
      ...this.puzzle(data.puzzle, [...at, 'puzzle']),
    };
  }

  private puzzle(value: unknown, at: Path): Pick<AdventureStep, 'puzzle' | 'cluesA' | 'cluesB'> {
    const kind = isFields(value) ? this.oneOf(value.kind, [...at, 'kind'], KINDS) : undefined;
    // Without a known kind nobody can say which of these fields belong here.
    const numberFields = kind === 'one' || kind === 'many' ? [] : ['label', 'answer'];
    const optionFields = kind === 'number' ? [] : ['options'];
    const data = this.fields(value, at, [
      ...['kind', 'title', 'question', ...numberFields, ...optionFields],
      ...['cluesA', 'cluesB', 'hints', 'explanation'],
    ]);
    const texts = {
      title: this.text(data.title, [...at, 'title'], TEXT_LIMITS.title),
      question: this.text(data.question, [...at, 'question'], TEXT_LIMITS.line),
      hints: this.lines(data.hints, [...at, 'hints'], [1, 3]),
      explanation: this.lines(data.explanation, [...at, 'explanation']),
    };
    const puzzle: Puzzle =
      kind === 'one' || kind === 'many'
        ? { kind, ...texts, options: this.options(data.options, [...at, 'options'], kind) }
        : {
            kind: 'number',
            ...texts,
            label: kind ? this.text(data.label, [...at, 'label'], TEXT_LIMITS.label) : '',
            answer: kind ? this.answer(data.answer, [...at, 'answer']) : '',
          };
    return {
      puzzle,
      cluesA: this.lines(data.cluesA, [...at, 'cluesA']),
      cluesB: this.lines(data.cluesB, [...at, 'cluesB']),
    };
  }

  private options(value: unknown, at: Path, kind: 'one' | 'many'): readonly PuzzleOption[] {
    const before = this.problems.length;
    const options = this.list(value, at, [3, 4], (item, place) => {
      const data = this.fields(item, place, ['text', 'right']);
      if (this.isThere(data.right, [...place, 'right']) && typeof data.right !== 'boolean') {
        this.note([...place, 'right'], { type: 'expected', what: 'yes-no' });
      }
      return {
        text: this.text(data.text, [...place, 'text'], TEXT_LIMITS.option),
        right: data.right === true,
      };
    });
    // Counting makes sense only when every option could be read.
    if (this.problems.length > before) return options;
    this.noRepeats(
      options.map(({ text }, index) => ({ value: text.toLowerCase(), at: [...at, index, 'text'] })),
      'repeated',
    );
    const right = options.filter((option) => option.right).length;
    if (kind === 'one' && right !== 1) this.note(at, { type: 'one-right' });
    if (kind === 'many' && (right < 2 || right === options.length)) {
      this.note(at, { type: 'many-right' });
    }
    return options;
  }

  /**
   * `isRightAnswer` compares digits alone, so "1,5" would be the same as "15" and "-5" the same as
   * "5". Only whole numbers that fit in the field are safe.
   */
  private answer(value: unknown, at: Path): string {
    if (!this.isThere(value, at)) return '';
    if (typeof value === 'string' && /^(0|[1-9]\d{0,7})$/.test(value)) return value;
    this.note(at, { type: 'answer' });
    return '';
  }

  private minutes(value: unknown, at: Path): number {
    const [least, most] = [5, 180];
    if (!this.isThere(value, at)) return least;
    if (typeof value === 'number' && Number.isInteger(value) && value >= least && value <= most) {
      return value;
    }
    this.note(at, { type: 'number', least, most });
    return least;
  }

  /** What no single field can tell. */
  private checkTogether({ people, steps }: Adventure): void {
    this.noRepeats(
      [
        ...people.map(({ id }, index) => ({ value: id, at: ['people', index, 'id'] })),
        ...steps.map(({ id }, index) => ({ value: id, at: ['steps', index, 'id'] })),
      ],
      'repeated',
    );
    this.noRepeats(
      people.map(({ place }, index) => ({ value: place, at: ['people', index, 'place'] })),
      'place-taken',
    );
    // A person or a step that could not be read would only bring false alarms here.
    if (people.some(({ id }) => !id) || steps.some(({ person }) => !person)) return;
    if (people.length === 0 || steps.length === 0) return;
    if (new Set(people.map(({ id }) => id)).size < people.length) return;
    const isUnknown = ({ person }: AdventureStep): boolean =>
      people.every(({ id }) => id !== person);
    steps.forEach((step, index) => {
      if (isUnknown(step)) this.note(['steps', index, 'person'], { type: 'unknown-person' });
    });
    // One misspelt id would also make somebody idle.
    if (steps.some(isUnknown)) return;
    people.forEach(({ id }, index) => {
      if (steps.some(({ person }) => person === id)) return;
      this.note(['people', index], { type: 'idle-person' });
    });
  }

  private noRepeats(
    values: readonly { readonly value: string; readonly at: Path }[],
    type: 'repeated' | 'place-taken',
  ): void {
    const seen = new Set<string>();
    for (const { value, at } of values) {
      if (value && seen.has(value)) this.note(at, { type });
      seen.add(value);
    }
  }

  private id(value: unknown, at: Path): string {
    if (!this.isThere(value, at)) return '';
    if (typeof value === 'string' && /^[a-z0-9-]{1,30}$/.test(value)) return value;
    this.note(at, { type: 'id' });
    return '';
  }

  private oneOf<Value extends string>(
    value: unknown,
    at: Path,
    allowed: readonly Value[],
  ): Value | undefined {
    if (!this.isThere(value, at)) return undefined;
    const known = allowed.find((item) => item === value);
    if (!known) this.note(at, { type: 'one-of', allowed });
    return known;
  }

  private text(value: unknown, at: Path, most: number): string {
    if (!this.isThere(value, at)) return '';
    if (typeof value !== 'string') {
      this.note(at, { type: 'expected', what: 'text' });
      return '';
    }
    const text = value.trim();
    if (!text) this.note(at, { type: 'missing' });
    else if (text.length > most) this.note(at, { type: 'too-long', most });
    else {
      const rule = breaksRule(text);
      if (rule) this.note(at, { type: 'text-rule', rule });
    }
    return text;
  }

  private lines(value: unknown, at: Path, count: readonly [number, number] = LINES) {
    return this.list(value, at, count, (item, place) => this.text(item, place, TEXT_LIMITS.line));
  }

  private list<Item>(
    value: unknown,
    at: Path,
    [least, most]: readonly [number, number],
    read: (item: unknown, at: Path) => Item,
  ): readonly Item[] {
    if (!this.isThere(value, at)) return [];
    if (!Array.isArray(value)) {
      this.note(at, { type: 'expected', what: 'list' });
      return [];
    }
    if (value.length < least || value.length > most) {
      this.note(at, { type: 'count', least, most });
      return [];
    }
    return value.map((item: unknown, index) => read(item, [...at, index]));
  }

  private fields(value: unknown, at: Path, known: readonly string[]): Fields {
    if (!this.isThere(value, at)) return {};
    if (!isFields(value)) {
      this.note(at, { type: 'expected', what: 'object' });
      return {};
    }
    this.onlyFields(value, at, known);
    return value;
  }

  private onlyFields(data: Fields, at: Path, known: readonly string[]): void {
    if (Object.keys(data).every((name) => known.includes(name))) return;
    this.note(at, { type: 'unknown-field', known });
  }

  private isThere(value: unknown, at: Path): boolean {
    if (value !== undefined && value !== null) return true;
    this.note(at, { type: 'missing' });
    return false;
  }

  private note(at: Path, reason: AdventureReason): void {
    if (this.problems.length >= MAX_PROBLEMS) return;
    // What is inside something missing or unreadable is missing too, and not worth telling.
    const inside = this.problems.some(
      (problem) =>
        problem.at.length < at.length &&
        (problem.reason.type === 'missing' || problem.reason.type === 'expected') &&
        problem.at.every((name, index) => name === at[index]),
    );
    if (!inside) this.problems.push({ at, reason });
  }
}

function isFields(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
