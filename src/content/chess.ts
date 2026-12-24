import type { PieceKind, Side } from '../core/chess';
import type { DrawReason } from '../core/chess-game';
import type { TaskGoal } from '../core/chess-task';
import type { Level } from '../core/puzzle';
import type { Resident } from './clock-quest';

/** Residents who wait by the chess tables on the market square. */

export interface ChessTask {
  /** Stored in saves. */
  readonly id: string;
  readonly title: string;
  readonly text: string;
  /** White moves first and belongs to the player. */
  readonly fen: string;
  readonly goal: TaskGoal;
  readonly hint: string;
  readonly explanation: string;
}

export interface ChessResident extends Resident {
  /** How well they play. */
  readonly level: Level;
  /** For the line that says whose turn it is. */
  readonly thinks: string;
  readonly greeting: (heroName: string) => readonly string[];
  readonly welcomeBack: string;
  readonly beaten: string;
  /** Said after a game won by the resident. */
  readonly comfort: string;
  /** Short tasks, from the easiest. */
  readonly tasks: readonly ChessTask[];
}

export const chessResidents: readonly ChessResident[] = [
  {
    id: 'tymek',
    name: 'Tymek, młody szachista',
    shortName: 'Tymek',
    action: 'Porozmawiaj z Tymkiem',
    // The table drawn by tools/city stands one tile south of each of them.
    x: -4,
    y: 31,
    look: {
      skin: 'honey',
      hairStyle: 'fringe',
      hairColour: 'brown',
      top: 'green',
      trousers: 'denim',
    },
    level: 'easy',
    thinks: 'Tymek myśli…',
    greeting: (heroName) => [
      `Cześć, ${heroName}! Zagrasz ze mną w szachy? Grałem sam ze sobą i ciągle przegrywam.`,
      'Nie znasz zasad? Nic nie szkodzi! Zacznij od krótkich zadań. Każde pokazuje jedną figurę.',
      'Najważniejsze: wygrywa ten, kto da mata. Mat to atak na króla, przed którym król nie ma ucieczki.',
    ],
    welcomeBack: 'O, wracasz do szachownicy! Co robimy?',
    beaten: 'Ale partia! Muszę to opowiedzieć pani Irenie.',
    comfort: 'Dobra gra! Cofnij kilka ruchów i sprawdź, co by było, gdyby. Ja też tak ćwiczę.',
    tasks: [
      {
        id: 'rook',
        title: 'Wieża',
        text: 'Wieża chodzi prosto: w górę, w dół i na boki. Zbij nią czarnego pionka.',
        fen: '8/8/3p4/6n1/8/8/3R4/8 w - - 0 1',
        goal: 'capture',
        hint: 'Popatrz w górę od wieży. Kto stoi w tej samej kolumnie?',
        explanation: 'Wieża idzie tak daleko, jak chce, ale nie przeskakuje innych figur.',
      },
      {
        id: 'bishop',
        title: 'Goniec',
        text: 'Goniec chodzi na ukos. Zbij nim czarnego pionka.',
        fen: '8/2r5/7p/8/8/8/8/2B5 w - - 0 1',
        goal: 'capture',
        hint: 'Goniec zostaje na polach swojego koloru. Która figura stoi na takim polu?',
        explanation: 'Goniec nigdy nie zmienia koloru pól. Dlatego na początku gry masz dwa.',
      },
      {
        id: 'knight',
        title: 'Skoczek',
        text: 'Skoczek rusza się w kształcie litery L: dwa pola prosto i jedno w bok. Zbij nim pionka.',
        fen: '8/8/4pp2/8/3PNP2/8/8/8 w - - 0 1',
        goal: 'capture',
        hint: 'Dwa pola w górę i jedno w bok.',
        explanation: 'Skoczek to jedyna figura, która przeskakuje inne.',
      },
      {
        id: 'pawn',
        title: 'Pionek',
        text: 'Pionek idzie tylko do przodu, a bije na ukos. Gdy dojdzie do końca, zmienia się w inną figurę. Zmień go w hetmana!',
        fen: '8/1P4p1/8/8/8/8/6P1/8 w - - 0 1',
        goal: 'promote',
        hint: 'Jednemu z pionków został tylko jeden krok.',
        explanation:
          'Hetman jest najsilniejszy: chodzi prosto i na ukos. Prawie zawsze warto go wybrać.',
      },
      {
        id: 'queen-mate',
        title: 'Mat hetmanem',
        text: 'Zaatakuj czarnego króla tak, żeby nie miał ucieczki. Wystarczy jeden ruch.',
        fen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1',
        goal: { mateIn: 1 },
        hint: 'Postaw hetmana tuż obok czarnego króla, ale tam, gdzie broni go Twój król.',
        explanation: 'To mat! Król nie może zbić hetmana, bo stanąłby obok Twojego króla.',
      },
      {
        id: 'rook-mate',
        title: 'Mat dwiema wieżami',
        text: 'Jedna wieża już pilnuje siódmego rzędu. Zrób mata drugą.',
        fen: '7k/R7/8/8/8/8/8/1R4K1 w - - 0 1',
        goal: { mateIn: 1 },
        hint: 'Czarny król stoi w ostatnim rzędzie. Zaatakuj cały ten rząd.',
        explanation:
          'Jedna wieża atakuje, a druga nie wypuszcza króla. Tak kończy się wiele partii.',
      },
    ],
  },
  {
    id: 'irena',
    name: 'Pani Irena, mistrzyni szachów',
    shortName: 'Pani Irena',
    action: 'Porozmawiaj z panią Ireną',
    x: -12,
    y: 30,
    look: {
      skin: 'porcelain',
      hairStyle: 'bob',
      hairColour: 'blond',
      top: 'red',
      trousers: 'black',
    },
    level: 'hard',
    thinks: 'Pani Irena myśli…',
    greeting: (heroName) => [
      `Dzień dobry, ${heroName}. Właśnie rozstawiam figury. Zagramy?`,
      'Uprzedzam: Tymek czasem zostawia figury bez obrony, a ja nie. Przed każdym ruchem sprawdź, co mogę Ci zbić.',
      'Moje zadania są trudniejsze. Jeśli dopiero zaczynasz, najpierw odwiedź Tymka przy stoliku obok.',
    ],
    welcomeBack: 'Figury czekają. Na co masz ochotę?',
    beaten: 'Mat! Gratuluję. Dawno nikt mnie tak nie zaskoczył.',
    comfort:
      'To była porządna walka. Cofnij ruch, od którego zrobiło się trudno, i spróbuj inaczej.',
    tasks: [
      {
        id: 'back-rank',
        title: 'Zamknięty król',
        text: 'Czarny król schował się za pionkami. Daj mata w jednym ruchu.',
        fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
        goal: { mateIn: 1 },
        hint: 'Własne pionki blokują królowi drogę. Z której strony nic go nie zasłania?',
        explanation:
          'Uważaj na to także u siebie. Czasem warto przesunąć pionka, by król miał okienko.',
      },
      {
        id: 'four-moves',
        title: 'Mat szewski',
        text: 'Tak kończy się wiele partii początkujących. Znajdź mata w jednym ruchu.',
        fen: 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1',
        goal: { mateIn: 1 },
        hint: 'Hetman i goniec patrzą na to samo pole obok króla.',
        explanation:
          'Hetmana broni goniec, więc król nie może go zbić. Przed takim matem obronisz się, gdy pilnujesz pola f7, a grając białymi f2.',
      },
      {
        id: 'smothered',
        title: 'Król w tłoku',
        text: 'Czarnego króla otaczają jego własne figury. Daj mata w jednym ruchu.',
        fen: '6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1',
        goal: { mateIn: 1 },
        hint: 'Która figura potrafi przeskakiwać inne?',
        explanation: 'To mat zduszony: król nie ma ani jednego wolnego pola.',
      },
      {
        id: 'ladder',
        title: 'Drabinka',
        text: 'Teraz mat w dwóch ruchach. Najpierw zabierz królowi drogę, a potem zaatakuj.',
        fen: '4k3/8/8/8/8/8/R7/1R4K1 w - - 0 1',
        goal: { mateIn: 2 },
        hint: 'Jedna wieża musi zamknąć siódmy rząd.',
        explanation: 'Wieże spychają króla rząd po rzędzie, jak po szczeblach drabiny.',
      },
      {
        id: 'sacrifice',
        title: 'Odważna wymiana',
        text: 'Mat w dwóch ruchach. Czasem warto oddać najsilniejszą figurę!',
        fen: 'r5k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1',
        goal: { mateIn: 2 },
        hint: 'Hetman i wieża stoją w jednej kolumnie. Kto wejdzie pierwszy na ostatni rząd?',
        explanation:
          'Czarna wieża musiała zbić hetmana i przestała bronić króla. To się nazywa poświęcenie.',
      },
    ],
  },
];

export const pieceNames: Record<PieceKind, string> = {
  p: 'pionek',
  n: 'skoczek',
  b: 'goniec',
  r: 'wieża',
  q: 'hetman',
  k: 'król',
};

/** Shown when the player picks up a piece, so nobody has to learn the rules by heart first. */
export const pieceRules: Record<PieceKind, string> = {
  p: 'Pionek idzie o jedno pole do przodu, a z miejsca startu może o dwa. Bije na ukos.',
  n: 'Skoczek rusza się w kształcie litery L i przeskakuje inne figury.',
  b: 'Goniec chodzi na ukos, tak daleko, jak chce.',
  r: 'Wieża chodzi prosto, tak daleko, jak chce.',
  q: 'Hetman chodzi prosto i na ukos, tak daleko, jak chce.',
  k: 'Król chodzi o jedno pole w każdą stronę. Nie może wejść tam, gdzie ktoś go zbije.',
};

const sideNames: Record<PieceKind, Record<Side, string>> = {
  p: { white: 'biały', black: 'czarny' },
  n: { white: 'biały', black: 'czarny' },
  b: { white: 'biały', black: 'czarny' },
  r: { white: 'biała', black: 'czarna' },
  q: { white: 'biały', black: 'czarny' },
  k: { white: 'biały', black: 'czarny' },
};

const drawReasons: Record<DrawReason, string> = {
  stalemate: 'To pat: nie ma żadnego dozwolonego ruchu, a król nie jest atakowany.',
  'too-few-pieces': 'Zostało za mało figur, żeby dać mata.',
  repetition: 'Ta sama pozycja powtórzyła się trzeci raz.',
  'no-progress': 'Przez 50 ruchów nikt nic nie zbił ani nie ruszył pionka.',
};

export const chessTexts = {
  board: 'Szachownica',
  square: (name: string, piece?: { kind: PieceKind; side: Side }) =>
    piece ? `${name}, ${sideNames[piece.kind][piece.side]} ${pieceNames[piece.kind]}` : name,
  possible: 'możliwy ruch',
  ask: 'Co robimy?',
  tasks: (solved: number, all: number) => `Krótkie zadania (${String(solved)} z ${String(all)})`,
  newGame: 'Zagrajmy partię',
  resume: 'Dokończmy partię',
  later: 'Innym razem',
  start: 'Grasz białymi. Dotknij figury, a zobaczysz, dokąd może iść.',
  yourTurn: 'Twój ruch.',
  check: 'Szach! Obroń króla.',
  won: 'Szach-mat! Wygrana!',
  lost: 'Szach-mat. Tym razem Twój król nie ma ucieczki.',
  draw: (reason: DrawReason) => `Remis. ${drawReasons[reason]}`,
  points: (points: number) => `Zdobyte punkty: ${String(points)}.`,
  promotion: 'W co zmieniasz pionka?',
  hint: 'Podpowiedź',
  gameHint: 'Dobry ruch jest zaznaczony na niebiesko.',
  undo: 'Cofnij ruch',
  restart: 'Zacznij od nowa',
  restartSure: 'Na pewno od nowa?',
  again: 'Jeszcze jedna partia',
  leave: 'Wrócę później',
  finish: 'Zamknij',
  taskNumber: (number: number, all: number) => `Zadanie ${String(number)} z ${String(all)}`,
  wrongMove: 'Jeszcze nie. Spróbuj inaczej.',
  goOn: 'Dobrze! Teraz drugi ruch.',
  solved: 'Dobrze!',
  nextTask: 'Następne zadanie',
  allSolved: 'To było ostatnie zadanie. Czas na całą partię!',
} as const;

/** What the hero gets for chess, once for each task and each resident beaten. */
export const TASK_POINTS = 5;
export const WIN_POINTS: Record<Level, number> = { easy: 20, hard: 40 };
