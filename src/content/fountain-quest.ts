import type { Prop } from '../core/city-map';
import type { Level, Puzzle } from '../core/puzzle';
import { currentStep, targets, type QuestState, type QuestStep } from '../core/quest';
import type { Dialogue, QuestPlace, Resident } from './clock-quest';

/**
 * The fourth quest, "Fontanna bez wody", on the square by the philharmonic. The square and its
 * fountains are real. The cork, the valves and Pani Nina are invented, see docs/facts.md.
 */

export type FountainStepId =
  'fountain-meet' | 'fountain-valves' | 'fountain-cork' | 'fountain-catch' | 'fountain-ending';
export type FountainPuzzleId = 'pipes' | 'pressure';

interface FountainStep extends QuestStep {
  readonly id: FountainStepId;
  readonly puzzle?: { readonly id: FountainPuzzleId; readonly at: string };
}

export const fountainQuest: readonly FountainStep[] = [
  { id: 'fountain-meet', visits: ['nina'] },
  {
    id: 'fountain-valves',
    visits: ['valve-red', 'valve-blue', 'valve-yellow'],
    puzzle: { id: 'pipes', at: 'nina' },
  },
  { id: 'fountain-cork', visits: [], puzzle: { id: 'pressure', at: 'fountain' } },
  { id: 'fountain-catch', visits: ['cork'] },
  { id: 'fountain-ending', visits: ['nina'] },
];

export const flautist: Resident = {
  id: 'nina',
  name: 'Pani Nina, flecistka',
  shortName: 'Pani Nina',
  action: 'Porozmawiaj z panią Niną',
  x: -92,
  y: -151,
  look: {
    skin: 'cocoa',
    hairStyle: 'long',
    hairColour: 'black',
    top: 'red',
    trousers: 'black',
  },
};

/** The cork can be picked up only when it lies there. */
export const cork: QuestPlace = {
  id: 'cork',
  name: 'Wielki korek',
  shortName: 'Korek',
  action: 'Podnieś korek',
  x: -53,
  y: -162,
};

const valve = (id: string, colour: string, x: number, y: number): QuestPlace => ({
  id: `valve-${id}`,
  name: `${colour} zawór`,
  shortName: `${colour} zawór`,
  action: 'Sprawdź zawór',
  x,
  y,
});

/** The valves, and the wheel by the fountain, are drawn by tools/city. */
export const valves: readonly QuestPlace[] = [
  valve('red', 'Czerwony', -101, -148),
  valve('blue', 'Niebieski', -70, -161),
  valve('yellow', 'Żółty', -84, -136),
];

export const fountainPlaces: readonly QuestPlace[] = [
  flautist,
  ...valves,
  {
    id: 'fountain',
    name: 'Fontanna',
    shortName: 'Fontanna',
    action: 'Pokręć kołem fontanny',
    x: -82,
    y: -148,
  },
  cork,
];

export const fountainGoals: Record<FountainStepId, string> = {
  'fountain-meet': 'Fontanna przy filharmonii ucichła! Porozmawiaj z panią Niną.',
  'fountain-valves': 'Sprawdź trzy zawory na placu. Potem wróć do pani Niny.',
  'fountain-cork': 'Podejdź do fontanny i wypchnij korek wodą.',
  'fountain-catch': 'Plum! Korek wystrzelił z fontanny. Znajdź go!',
  'fountain-ending': 'Pokaż korek pani Ninie.',
};

/** Things that change on the square as the quest goes on. A cork just shot out flies `from` there. */
export interface Scenery extends Prop {
  readonly from?: { readonly x: number; readonly y: number };
}

/** In the middle of the real basin. */
const BASIN = { x: -83, y: -151 } as const;

export function fountainScenery(state: QuestState): readonly Scenery[] {
  const running = state.done.includes('fountain-cork');
  const lying = targets(fountainQuest, state).includes(cork.id);
  return [
    { kind: running ? 'fountain-running' : 'fountain-dry', ...BASIN },
    ...(lying ? [{ kind: 'cork', x: cork.x, y: cork.y, from: BASIN }] : []),
  ];
}

const PIPES = [
  { text: 'Między pompą a czerwonym zaworem', right: false },
  { text: 'Między czerwonym a niebieskim zaworem', right: false },
  { text: 'Między niebieskim a żółtym zaworem', right: true },
  { text: 'Za żółtym zaworem, tuż przy fontannie', right: false },
];
const ROUTE = 'Woda płynie tak: pompa, czerwony zawór, niebieski, żółty, fontanna.';
const PIPES_EXPLANATION = 'Teraz wystarczy zwiększyć ciśnienie, a woda sama wypchnie korek!';

export const fountainPuzzles: Record<FountainPuzzleId, Record<Level, Puzzle>> = {
  pipes: {
    easy: {
      kind: 'one',
      title: 'Gdzie utknął korek?',
      question: 'Woda dociera tylko do korka. W którym miejscu rury on siedzi?',
      notes: [
        ROUTE,
        'Czerwony zawór: rura szumi.',
        'Niebieski zawór: rura szumi.',
        'Żółty zawór: cisza.',
      ],
      options: PIPES,
      hints: [
        'Idź palcem razem z wodą, od pompy do fontanny.',
        'Gdzie szum słychać po raz ostatni? Korek siedzi zaraz za tym miejscem.',
      ],
      explanation: [
        'Przy niebieskim zaworze woda jeszcze płynie, a przy żółtym już nie. Korek jest między nimi.',
        PIPES_EXPLANATION,
      ],
    },
    hard: {
      kind: 'one',
      title: 'Gdzie utknął korek?',
      question: 'Korek przepuszcza tylko odrobinę wody. W którym miejscu rury on siedzi?',
      notes: [
        ROUTE,
        'Pompa tłoczy 12 litrów na sekundę.',
        'Czerwony zawór: 12 litrów na sekundę.',
        'Niebieski zawór: 9 litrów na sekundę. Tuż przed nim odchodzi rurka do kwiatów, która bierze 3 litry.',
        'Żółty zawór: 1 litr na sekundę.',
      ],
      options: PIPES,
      hints: [
        'Nie każda brakująca woda oznacza korek. Kwiaty też piją!',
        'Sprawdź każdy odcinek: ile wody wpływa, ile wypływa i czy ktoś bierze resztę.',
        'Od 12 odejmij 3 litry dla kwiatów. Czy przy niebieskim zaworze wszystko się zgadza?',
      ],
      explanation: [
        'Przy niebieskim wszystko się zgadza: 12 odjąć 3 dla kwiatów to 9. Dopiero dalej znika 8 litrów.',
        PIPES_EXPLANATION,
      ],
    },
  },
  pressure: {
    easy: {
      kind: 'number',
      title: 'Wypchnij korek!',
      question: 'Ile razy trzeba obrócić koło, żeby korek wyskoczył?',
      notes: [
        'Wskazówka ciśnienia pokazuje teraz 6.',
        'Każdy obrót koła dodaje 2.',
        'Korek wyskoczy, gdy wskazówka pokaże 30.',
      ],
      label: 'Liczba obrotów',
      answer: '12',
      hints: [
        'Najpierw policz, ile brakuje do 30.',
        'Od 30 odejmij 6. Potem sprawdź, ile razy mieści się tam 2.',
        'Brakuje 24, a każdy obrót dodaje 2.',
      ],
      explanation: [
        'Brakowało 24, a 24 podzielić na 2 to 12 obrotów.',
        'Plum! Korek wystrzelił jak z butelki i poleciał nad placem!',
      ],
    },
    hard: {
      kind: 'number',
      title: 'Wypchnij korek!',
      question: 'Przy którym obrocie koła korek wyskoczy?',
      notes: [
        'Wskazówka ciśnienia pokazuje teraz 10.',
        'Każdy obrót koła dodaje 7.',
        'Po każdym obrocie, zanim zaczniesz następny, uchodzi 3.',
        'Korek wyskoczy w chwili, gdy wskazówka dojdzie do 57.',
      ],
      label: 'Numer obrotu',
      answer: '11',
      hints: [
        'Po jednym obrocie i przerwie wskazówka jest wyżej tylko o 4.',
        'Ostatni obrót jest inny: korek wyskakuje, zanim cokolwiek ujdzie.',
        'Przed ostatnim obrotem wskazówka musi pokazywać 50. Ile razy po 4 mieści się między 10 a 50?',
      ],
      explanation: [
        'Po 10 obrotach z przerwami wskazówka pokazuje 50. Jedenasty obrót dodaje 7 i mamy 57!',
        'Plum! Korek wystrzelił jak z butelki i poleciał nad placem!',
      ],
    },
  },
};

export function fountainDialogueAt(
  place: QuestPlace,
  state: QuestState,
  heroName: string,
): Dialogue {
  const step = currentStep(fountainQuest, state)?.id;
  return { speaker: place.name, lines: linesAt(place.id, step, state, heroName) };
}

type Stage = FountainStepId | undefined;

function linesAt(
  place: string,
  step: Stage,
  state: QuestState,
  heroName: string,
): readonly string[] {
  switch (place) {
    case 'nina':
      return ninaSays(step, targets(fountainQuest, state).includes('nina'), heroName);
    case 'fountain':
      return fountainShows(step);
    case 'cork':
      return [
        'To korek jak od butelki, tylko wielki jak wiadro!',
        'Z boku ktoś napisał: „Do największej butelki świata. Nie zgubić!”',
      ];
    default:
      return valveShows(place, step, state.level ?? 'easy');
  }
}

function ninaSays(step: Stage, allChecked: boolean, heroName: string): readonly string[] {
  switch (step) {
    case 'fountain-meet':
      return [
        `Cześć, ${heroName}! Gram na flecie w orkiestrze. Dziś miał być koncert na placu, razem z fontanną.`,
        'Tylko że fontanna ucichła! Coś bulgocze w rurach, a woda nie leci.',
        'Na placu są trzy zawory: czerwony, niebieski i żółty. Sprawdź, dokąd dochodzi woda, i wróć do mnie.',
      ];
    case 'fountain-valves':
      return allChecked
        ? ['Wszystkie zawory sprawdzone? Świetnie! Zobaczmy, gdzie siedzi ten korek.']
        : ['Sprawdź wszystkie trzy zawory: czerwony, niebieski i żółty. Strzałki pokażą Ci drogę.'];
    case 'fountain-cork':
      return ['Koło jest tuż przy fontannie. Kręć i licz obroty. I uważaj na głowę!'];
    case 'fountain-catch':
      return [
        'Widzisz ten lot? Korek poleciał nad placem na wschód! Poszukaj go, zanim ktoś się potknie.',
      ];
    case 'fountain-ending':
      return [
        'To on zatkał całą fontannę? Ależ olbrzym! Pewnie wpadł tu po jakiejś zabawie i nikt się nie przyznał.',
        'Fontanna to nie kosz. Nawet mały śmieć potrafi zatkać rurę, a pieniądze i patyki też robią kłopot.',
        'Posłuchaj: woda szumi jak werble. Możemy zaczynać koncert! A korek nawlekam na sznurek. Jest Twój!',
      ];
    default:
      return ['Słyszysz? Flet, skrzypce i fontanna. Najlepsza orkiestra w mieście!'];
  }
}

function fountainShows(step: Stage): readonly string[] {
  switch (step) {
    case 'fountain-cork':
      return [
        'Obok fontanny jest koło i wskazówka ciśnienia. W rurze coś bulgocze.',
        'Jeszcze trochę i woda wypchnie korek. Policz obroty!',
      ];
    case 'fountain-catch':
    case 'fountain-ending':
    case undefined:
      return ['Woda tryska wysoko i szumi. Kilka kropel ląduje Ci na nosie.'];
    default:
      return ['Z fontanny kapie tylko jedna kropla. Kap… kap… Coś ją zatkało.'];
  }
}

const readings: Readonly<Record<string, Record<Level, string>>> = {
  'valve-red': {
    easy: 'Przykładasz ucho. Rura szumi, woda płynie!',
    hard: 'Licznik pokazuje 12 litrów na sekundę, dokładnie tyle, ile tłoczy pompa.',
  },
  'valve-blue': {
    easy: 'Przykładasz ucho. Tu też szumi, woda płynie!',
    hard: 'Licznik pokazuje 9 litrów na sekundę. Tuż przed zaworem odchodzi rurka do kwiatów. Bierze 3 litry.',
  },
  'valve-yellow': {
    easy: 'Przykładasz ucho. Cisza. Woda tu nie dociera.',
    hard: 'Licznik pokazuje tylko 1 litr na sekundę. Ledwo kapie.',
  },
};

function valveShows(place: string, step: Stage, level: Level): readonly string[] {
  if (step === 'fountain-valves') return [readings[place]?.[level] ?? ''];
  if (step === 'fountain-meet') return ['Zawór na rurze do fontanny. Pani Nina wie o nim więcej.'];
  if (step === 'fountain-cork') return ['Zawór jest otwarty. Teraz czas na koło przy fontannie.'];
  return ['Zawór cicho szumi. Woda płynie prosto do fontanny.'];
}
