import type { HeroLook } from '../core/hero';
import type { Position } from '../core/city-map';
import type { Level, Puzzle } from '../core/puzzle';
import type { RunawayKind, StreetThing } from '../core/street-art';
import type { StreetPlan } from '../core/street';

/**
 * Little scenes met on the way between missions, all in today's city. The people are invented.
 * The hero's gender is unknown, so no text may assume one.
 */

/** Stored in saves, so never rename or remove one. */
export type StreetSceneId =
  | 'dog'
  | 'busker-riddle'
  | 'backpack-pool'
  | 'ice-change'
  | 'phone-qr'
  | 'chalk-row'
  | 'tourist-train'
  | 'robot'
  | 'busker-rhythm'
  | 'backpack-note'
  | 'ice-scoops'
  | 'phone-number'
  | 'chalk-hop'
  | 'tourist-map';

export interface StreetSceneText extends StreetPlan {
  readonly id: StreetSceneId;
  /** Who speaks in the window. A backpack has no face, so it has no look either. */
  readonly speaker: string;
  readonly look?: HeroLook;
  /** What stands or lies beside the person, or in their place. */
  readonly thing?: StreetThing;
  /** What the button says when the hero is close enough. */
  readonly action: string;
  /** Said once, when the hero comes near. */
  readonly call: string;
  readonly lines: readonly string[];
  /** Said at the end. */
  readonly thanks: string;
  /** Either a puzzle, or somebody to catch. */
  readonly task: { readonly puzzles: Record<Level, Puzzle> } | { readonly runaway: RunawayKind };
}

const basia: HeroLook = {
  skin: 'peach',
  hairStyle: 'bob',
  hairColour: 'brown',
  top: 'red',
  trousers: 'denim',
};
const ignacy: HeroLook = {
  skin: 'honey',
  hairStyle: 'long',
  hairColour: 'black',
  top: 'white',
  trousers: 'burgundy',
};
const lidia: HeroLook = {
  skin: 'porcelain',
  hairStyle: 'bob',
  hairColour: 'pink',
  top: 'white',
  trousers: 'sand',
};
const antoni: HeroLook = {
  skin: 'peach',
  hairStyle: 'short',
  hairColour: 'blond',
  top: 'blue',
  trousers: 'olive',
};
const zuzia: HeroLook = {
  skin: 'bronze',
  hairStyle: 'fringe',
  hairColour: 'brown',
  top: 'yellow',
  trousers: 'burgundy',
};
const greta: HeroLook = {
  skin: 'cocoa',
  hairStyle: 'long',
  hairColour: 'brown',
  top: 'violet',
  trousers: 'sand',
};
const karol: HeroLook = {
  skin: 'honey',
  hairStyle: 'fringe',
  hairColour: 'ginger',
  top: 'green',
  trousers: 'black',
};

/** In the order in which a new player meets them. The same person never comes twice in a row. */
export const streetScenes: readonly StreetSceneText[] = [
  {
    id: 'dog',
    who: 'basia',
    speaker: 'Pani Basia',
    look: basia,
    action: 'Porozmawiaj z panią Basią',
    call: 'Pani Basia woła: „Kluska uciekła! Łapcie psa!”',
    lines: [
      'Kluska wyrwała mi się ze smyczy! Myśli, że to zabawa w berka.',
      'Podejdź do niej. Ucieknie Ci trzy razy, a potem się zmęczy i da się złapać.',
    ],
    thanks: 'Kluska złapana! Wraca do pani Basi i merda ogonem.',
    task: { runaway: 'dog' },
  },
  {
    id: 'busker-riddle',
    who: 'ignacy',
    speaker: 'Ignacy, uliczny grajek',
    look: ignacy,
    thing: 'guitar',
    action: 'Posłuchaj grajka',
    call: 'Ignacy śpiewa: „Kto zgadnie zagadkę, la, la, la?”',
    lines: ['Dzień dobry! Ta piosenka to zagadka.', 'Zgadnij, o czym śpiewam, a zagram na bis.'],
    thanks: 'Ignacy gra na bis, specjalnie dla Ciebie!',
    task: {
      puzzles: {
        easy: {
          kind: 'one',
          title: 'Piosenka z zagadką',
          question:
            '„Na słońcu chodzi za Tobą krok w krok. Nic nie waży i nic nie mówi. Gdy zgaśnie światło, znika”. Co to jest?',
          options: [
            { text: 'Kot', right: false },
            { text: 'Echo', right: false },
            { text: 'Cień', right: true },
          ],
          hints: ['Spójrz w słoneczny dzień na chodnik.', 'Ma taki sam kształt jak Ty.'],
          explanation: ['To cień. Powstaje tam, gdzie Twoje ciało zasłania światło.'],
        },
        hard: {
          kind: 'one',
          title: 'Piosenka z zagadką',
          question: '„Mam miasta bez domów, rzeki bez wody i lasy bez drzew”. Co to jest?',
          options: [
            { text: 'Muzeum', right: false },
            { text: 'Mapa', right: true },
            { text: 'Pustynia', right: false },
          ],
          hints: [
            'To coś mieści się w kieszeni, choć jest na tym cały kraj.',
            'Przydaje się, gdy ktoś zabłądzi.',
          ],
          explanation: ['To mapa. Miasto jest na niej kropką, a rzeka niebieską kreską.'],
        },
      },
    },
  },
  {
    id: 'backpack-pool',
    who: 'backpack',
    speaker: 'Zgubiony plecak',
    thing: 'backpack',
    action: 'Zajrzyj do plecaka',
    call: 'Ktoś zostawił plecak na środku ulicy.',
    lines: [
      'Czerwony plecak leży sam na chodniku.',
      'Obok troje dzieci szuka swoich rzeczy. Do kogo należy plecak? Sprawdź, co jest w środku.',
    ],
    thanks: 'Plecak wrócił do właściciela. Uff!',
    task: {
      puzzles: {
        easy: {
          kind: 'one',
          title: 'Czyj to plecak?',
          question: 'W plecaku są okulary pływackie i mokry ręcznik. Czyj to plecak?',
          options: [
            { text: 'Ady: „Wracam z biblioteki”', right: false },
            { text: 'Leny: „Dopiero idę na basen”', right: false },
            { text: 'Kuby: „Wracam z basenu”', right: true },
          ],
          hints: ['Dwoje dzieci w ogóle nie było dziś w wodzie.', 'Dlaczego ręcznik jest mokry?'],
          explanation: ['Ręcznik jest mokry, więc ktoś już pływał. To plecak Kuby.'],
        },
        hard: {
          kind: 'one',
          title: 'Czyj to plecak?',
          question:
            'W plecaku są zeszyt z napisem „klasa 5b” i rękawice bramkarskie. Czyj to plecak?',
          options: [
            { text: 'Ady: „Chodzę do 5a. Bronię w bramce”', right: false },
            { text: 'Leny: „Chodzę do 5b. Goli nie strzelam, tylko je łapię”', right: true },
            { text: 'Kuby: „Chodzę do 5b. W każdym meczu strzelam gola”', right: false },
          ],
          hints: [
            'Muszą się zgadzać obie rzeczy naraz: klasa i rękawice.',
            'Kto w drużynie łapie piłkę zamiast strzelać?',
          ],
          explanation: [
            'Do 5b chodzą Lena i Kuba, a na bramce stoją Ada i Lena. Obie wskazówki pasują tylko do Leny.',
          ],
        },
      },
    },
  },
  {
    id: 'ice-change',
    who: 'lidia',
    speaker: 'Pani Lidia, lodziarka',
    look: lidia,
    thing: 'ice-cream-cart',
    action: 'Porozmawiaj z panią Lidią',
    call: 'Pani Lidia wzdycha: „Kasa się zepsuła! Kto umie liczyć?”',
    lines: [
      'Moja kasa pokazuje tylko uśmiechnięte buźki. Ładne, ale nie pomagają.',
      'Klient czeka na resztę. Policzysz ją ze mną?',
    ],
    thanks: 'Reszta się zgadza! Pani Lidia maluje Ci na tablicy złotą gałkę.',
    task: {
      puzzles: {
        easy: {
          kind: 'number',
          title: 'Zepsuta kasa',
          question:
            'Gałka lodów kosztuje 6 zł. Klient kupił 2 gałki i dał 20 zł. Ile złotych reszty dostanie?',
          label: 'Reszta w złotych',
          answer: '8',
          hints: ['Najpierw policz, ile kosztują 2 gałki.', 'Od 20 odejmij 12.'],
          explanation: ['2 × 6 = 12, a 20 − 12 = 8. Reszta to 8 zł.'],
        },
        hard: {
          kind: 'number',
          title: 'Zepsuta kasa',
          question:
            'Gałka lodów kosztuje 6 zł. Przy pięciu gałkach cena całego zakupu spada o 20%. Klient kupił 5 gałek i dał 50 zł. Ile złotych reszty dostanie?',
          label: 'Reszta w złotych',
          answer: '26',
          hints: [
            'Bez zniżki 5 gałek kosztuje 30 zł. Ile to jest 20% z 30?',
            '20% to jedna piąta, czyli 6 zł. Ile trzeba zapłacić po zniżce?',
          ],
          explanation: ['5 × 6 = 30, zniżka to 6 zł, więc klient płaci 24 zł. 50 − 24 = 26.'],
        },
      },
    },
  },
  {
    id: 'phone-qr',
    who: 'antoni',
    speaker: 'Pan Antoni',
    look: antoni,
    thing: 'poster',
    action: 'Porozmawiaj z panem Antonim',
    call: 'Pan Antoni drapie się po głowie: „Skanować czy nie skanować?”',
    lines: [
      'O, dobrze, że ktoś idzie! Znasz się na telefonach?',
      'Trafił mi się podejrzany kod z kwadracików. Co radzisz?',
    ],
    thanks: 'Pan Antoni chowa telefon do kieszeni. Oszust nic dziś nie zarobi!',
    task: {
      puzzles: {
        easy: {
          kind: 'one',
          title: 'Podejrzany kod QR',
          question:
            'Na słupie ktoś przykleił kartkę: „Zeskanuj kod i wygraj deskorolkę! Tylko dziś!”. Co powinien zrobić pan Antoni?',
          options: [
            { text: 'Zeskanować szybko, zanim ktoś go wyprzedzi', right: false },
            { text: 'Nie skanować, bo nie wiadomo, kto to przykleił', right: true },
            { text: 'Zeskanować i podać tylko adres, bez hasła', right: false },
          ],
          hints: [
            'Czy wiadomo, kto rozdaje te deskorolki?',
            'Komu zależy na tym, żeby się śpieszyć?',
          ],
          explanation: [
            'Kod QR to po prostu link, tylko narysowany. Może prowadzić na stronę, która wyłudza dane.',
            'Kodu z nieznanego miejsca lepiej nie skanować. Pośpiech i wielka nagroda to częste sztuczki.',
          ],
        },
        hard: {
          kind: 'one',
          title: 'Podejrzany kod QR',
          question:
            'Na parkomacie jest naklejka: „Zapłać tutaj, zeskanuj kod”. Pod nią widać brzeg drugiej naklejki. Kod otwiera stronę, która prosi o numer karty. Co powinien zrobić pan Antoni?',
          options: [
            { text: 'Zapłacić szybko, żeby nie dostać mandatu', right: false },
            { text: 'Podać numer karty, ale bez nazwiska', right: false },
            {
              text: 'Zamknąć stronę i zapłacić w parkomacie albo w oficjalnej aplikacji',
              right: true,
            },
          ],
          hints: [
            'Dlaczego jedna naklejka zasłania drugą?',
            'Która droga płacenia nie zależy od tej naklejki?',
          ],
          explanation: [
            'Oszuści naprawdę naklejają na parkomaty fałszywe kody, które prowadzą do podrobionych stron.',
            'Bezpieczniej zapłacić w samym urządzeniu. O podejrzanej naklejce warto powiedzieć dorosłemu.',
          ],
        },
      },
    },
  },
  {
    id: 'chalk-row',
    who: 'zuzia',
    speaker: 'Zuzia z kredą',
    look: zuzia,
    thing: 'chalk',
    action: 'Porozmawiaj z Zuzią',
    call: 'Zuzia woła: „Nie depcz! To najdłuższy wzór w mieście!”',
    lines: [
      'Rysuję kredą wzór przez całą ulicę. Mama zawołała mnie na chwilę i zapomniałam, co dalej!',
      'Popatrzysz ze mną, co teraz narysować?',
    ],
    thanks: 'Wzór się zgadza! Zuzia rysuje dalej, aż za róg.',
    task: {
      puzzles: {
        easy: {
          kind: 'one',
          title: 'Wzór z kredy',
          question:
            'Na chodniku są po kolei: kółko, gwiazdka, gwiazdka, kółko, gwiazdka, gwiazdka, kółko, gwiazdka. Co narysować teraz?',
          options: [
            { text: 'Gwiazdkę', right: true },
            { text: 'Kółko', right: false },
            { text: 'Serce', right: false },
          ],
          hints: ['Poszukaj kawałka, który się powtarza.', 'Po każdym kółku są dwie gwiazdki.'],
          explanation: ['Powtarza się: kółko, gwiazdka, gwiazdka. Brakuje drugiej gwiazdki.'],
        },
        hard: {
          kind: 'number',
          title: 'Wzór z kredy',
          question: 'Na chodniku są po kolei liczby: 1, 1, 2, 3, 5, 8. Jaką liczbę napisać teraz?',
          label: 'Następna liczba',
          answer: '13',
          hints: ['Popatrz na dwie sąsiednie liczby i na tę, która stoi za nimi.', '3 + 5 = 8.'],
          explanation: [
            'Każda liczba to suma dwóch poprzednich, więc 5 + 8 = 13. To ciąg Fibonacciego.',
          ],
        },
      },
    },
  },
  {
    id: 'tourist-train',
    who: 'greta',
    speaker: 'Greta, turystka',
    look: greta,
    thing: 'suitcase',
    action: 'Porozmawiaj z Gretą',
    call: 'Greta zerka na zegarek: „Zdążę na pociąg czy nie zdążę?”',
    lines: [
      'Dzień dobry! Zwiedzam miasto, ale dziś wracam do domu pociągiem.',
      'O której muszę wyjść na dworzec? Ciągle mi wychodzi co innego.',
    ],
    thanks: 'Greta zdąży na pociąg. Obiecuje przysłać pocztówkę!',
    task: {
      puzzles: {
        easy: {
          kind: 'number',
          title: 'Pociąg Grety',
          question:
            'Pociąg odjeżdża o 14:30. Droga na dworzec trwa 20 minut, a Greta chce być tam 10 minut przed odjazdem. O której musi wyjść?',
          label: 'Godzina i minuty, na przykład 12:00',
          answer: '14:00',
          hints: ['Ile minut to razem droga i czekanie?', 'Cofnij się o 30 minut od 14:30.'],
          explanation: ['20 + 10 = 30 minut. Pół godziny przed 14:30 jest 14:00.'],
        },
        hard: {
          kind: 'number',
          title: 'Pociąg Grety',
          question:
            'Pociąg odjeżdża o 16:05. Droga na dworzec trwa 25 minut, po drodze zakup pamiątki zajmie 15 minut, a Greta chce być 10 minut przed odjazdem. O której musi wyjść?',
          label: 'Godzina i minuty, na przykład 12:00',
          answer: '15:15',
          hints: [
            'Dodaj wszystkie minuty: drogę, zakupy i czekanie.',
            'Razem to 50 minut. Najpierw cofnij się o 5 minut, do 16:00.',
          ],
          explanation: ['25 + 15 + 10 = 50 minut. 50 minut przed 16:05 jest 15:15.'],
        },
      },
    },
  },
  {
    id: 'robot',
    who: 'karol',
    speaker: 'Pan Karol',
    look: karol,
    action: 'Porozmawiaj z panem Karolem',
    call: 'Pan Karol krzyczy: „Mój odkurzacz ucieka! Zatrzymajcie go!”',
    lines: [
      'To robot sprzątający. Zostawiłem otwarte drzwi i postanowił odkurzyć całe miasto!',
      'Bateria już mu się kończy. Jeszcze trzy ucieczki i stanie.',
    ],
    thanks: 'Odkurzacz złapany! Wraca do pana Karola. Ulica lśni jak nigdy.',
    task: { runaway: 'robot' },
  },
  {
    id: 'busker-rhythm',
    who: 'ignacy',
    speaker: 'Ignacy, uliczny grajek',
    look: ignacy,
    thing: 'guitar',
    action: 'Posłuchaj grajka',
    call: 'Ignacy klaszcze i tupie: „Raz, dwa, coś mi się plącze!”',
    lines: [
      'Ćwiczę nowy rytm. Ręce robią jedno, a nogi drugie.',
      'Muszę wiedzieć, kiedy klasnę i tupnę naraz. Policzysz?',
    ],
    thanks: 'Klask i tup w tej samej chwili! Rytm gotowy.',
    task: {
      puzzles: {
        easy: {
          kind: 'number',
          title: 'Klaszcz i tup',
          question:
            'Ignacy liczy: 1, 2, 3 i tak dalej. Klaszcze na 2, 4, 6..., a tupie na 3, 6, 9... Na 6 robi obie rzeczy naraz. Na jaką liczbę zrobi to następnym razem?',
          label: 'Liczba',
          answer: '12',
          hints: [
            'Wypisz dalej: 2, 4, 6, 8, 10... oraz 3, 6, 9...',
            'Szukaj liczby większej od 9.',
          ],
          explanation: ['12 jest i co drugą, i co trzecią liczbą. Tak dzieje się co 6.'],
        },
        hard: {
          kind: 'number',
          title: 'Klaszcz i tup',
          question:
            'Ignacy liczy od 1 do 60. Klaszcze na każdą czwartą liczbę, a tupie na każdą szóstą. Ile razy zrobi obie rzeczy naraz?',
          label: 'Ile razy',
          answer: '5',
          hints: [
            'Kiedy zdarzy się to pierwszy raz? Sprawdź 4, 8, 12 oraz 6, 12.',
            'Pierwszy raz na 12, potem znowu co 12.',
          ],
          explanation: ['Klask i tup spotykają się na 12, 24, 36, 48 i 60, czyli 5 razy.'],
        },
      },
    },
  },
  {
    id: 'backpack-note',
    who: 'backpack',
    speaker: 'Zgubiony plecak',
    thing: 'backpack',
    action: 'Zajrzyj do plecaka',
    call: 'Znowu ktoś zgubił plecak!',
    lines: ['Plecak leży pod ścianą, a dookoła pusto.', 'Może w środku jest jakaś wskazówka?'],
    thanks: 'Plecak wrócił do właściciela. Uff!',
    task: {
      puzzles: {
        easy: {
          kind: 'one',
          title: 'Plecak bez właściciela',
          question:
            'W plecaku są: czapka z literą M, książka o dinozaurach i kanapka z serem. Czyj to plecak?',
          options: [
            { text: 'Mai: „Lubię dinozaury, ale sera nie jem”', right: false },
            { text: 'Michała: „Lubię ser i dinozaury”', right: true },
            { text: 'Franka: „Lubię ser i dinozaury”', right: false },
          ],
          hints: ['Zacznij od litery na czapce.', 'Kto z imieniem na M zjadłby taką kanapkę?'],
          explanation: ['Litera M pasuje do Mai i Michała, a kanapka z serem tylko do Michała.'],
        },
        hard: {
          kind: 'one',
          title: 'Plecak bez właściciela',
          question:
            'W plecaku jest kartka z imieniem dziecka, adresem i numerem telefonu do mamy. Co najlepiej zrobić?',
          options: [
            { text: 'Wrzucić zdjęcie kartki do internetu, żeby wszyscy szukali', right: false },
            { text: 'Pójść pod ten adres i nikomu o tym nie mówić', right: false },
            { text: 'Poprosić dorosłego i razem zadzwonić do mamy dziecka', right: true },
          ],
          hints: [
            'Kto zobaczy adres, jeśli zdjęcie trafi do internetu?',
            'Która odpowiedź chroni i to dziecko, i Ciebie?',
          ],
          explanation: [
            'Adres i telefon to dane osobowe. W internecie zobaczy je każdy i trudno je potem usunąć.',
            'Telefon razem z dorosłym jest szybki i bezpieczny dla obu stron.',
          ],
        },
      },
    },
  },
  {
    id: 'ice-scoops',
    who: 'lidia',
    speaker: 'Pani Lidia, lodziarka',
    look: lidia,
    thing: 'ice-cream-cart',
    action: 'Porozmawiaj z panią Lidią',
    call: 'Pani Lidia woła: „Układam nowe menu! Kto pomoże?”',
    lines: [
      'Chcę wypisać na tablicy wszystkie lody z dwóch różnych smaków.',
      'Tylko ile ich będzie? Kolejność gałek się nie liczy: wanilia z mango to to samo co mango z wanilią.',
    ],
    thanks: 'Menu gotowe! Pani Lidia nazywa jeden z deserów Twoim imieniem.',
    task: {
      puzzles: {
        easy: {
          kind: 'number',
          title: 'Dwie gałki',
          question:
            'Są 3 smaki: wanilia, truskawka i mango. Ile różnych lodów z dwóch różnych smaków można zrobić?',
          label: 'Ile lodów',
          answer: '3',
          hints: ['Wypisz pary z wanilią.', 'Została jeszcze jedna para, bez wanilii.'],
          explanation: [
            'Wanilia z truskawką, wanilia z mango i truskawka z mango. Razem 3 różne lody.',
          ],
        },
        hard: {
          kind: 'number',
          title: 'Dwie gałki',
          question:
            'Jest 5 smaków: wanilia, truskawka, mango, pistacja i kakao. Ile różnych lodów z dwóch różnych smaków można zrobić?',
          label: 'Ile lodów',
          answer: '10',
          hints: [
            'Wanilia tworzy parę z 4 smakami. Ile nowych par da potem truskawka?',
            'Dodaj 4 + 3 + 2 + 1.',
          ],
          explanation: [
            '4 + 3 + 2 + 1 = 10. Można też inaczej: 5 × 4 = 20, ale każda para liczy się wtedy dwa razy.',
          ],
        },
      },
    },
  },
  {
    id: 'phone-number',
    who: 'antoni',
    speaker: 'Pan Antoni',
    look: antoni,
    action: 'Porozmawiaj z panem Antonim',
    call: 'Pan Antoni marszczy brwi: „Wnuk pisze do mnie jakoś dziwnie”.',
    lines: [
      'Dostałem wiadomość z numeru, którego nie znam. Podobno od wnuka.',
      '„Dziadku, to mój nowy numer! Szybko wyślij mi kod BLIK, wszystko potem wyjaśnię!”.',
    ],
    thanks: 'Prawdziwy wnuk odebrał telefon i o niczym nie wiedział. Dobra robota!',
    task: {
      puzzles: {
        easy: {
          kind: 'one',
          title: 'Wiadomość od wnuka',
          question: 'Co powinien zrobić pan Antoni?',
          notes: [
            '„Dziadku, to mój nowy numer! Szybko wyślij mi kod BLIK, wszystko potem wyjaśnię!”',
          ],
          options: [
            { text: 'Wysłać kod, bo wnuk się śpieszy', right: false },
            { text: 'Odpisać: „A ile potrzebujesz?”', right: false },
            { text: 'Zadzwonić do wnuka na stary numer', right: true },
          ],
          hints: [
            'Skąd wiadomo, że to naprawdę wnuk?',
            'Jak sprawdzić to bez pisania do nieznanego numeru?',
          ],
          explanation: [
            'Oszuści często podszywają się pod kogoś z rodziny. Kto dostanie kod BLIK, może nim wypłacić pieniądze.',
            'Najlepiej zadzwonić na numer, który znamy od dawna, i zapytać.',
          ],
        },
        hard: {
          kind: 'many',
          title: 'Wiadomość od wnuka',
          question: 'Co w tej wiadomości powinno zaniepokoić pana Antoniego? Zaznacz wszystko.',
          notes: [
            '„Dziadku, to mój nowy numer! Szybko wyślij mi kod BLIK, wszystko potem wyjaśnię!”',
          ],
          options: [
            { text: 'Przyszła z nieznanego numeru', right: true },
            { text: 'Zaczyna się od słowa „Dziadku”', right: false },
            { text: 'Każe się śpieszyć', right: true },
            { text: 'Prosi o kod do pieniędzy', right: true },
            { text: 'Kończy się wykrzyknikiem', right: false },
          ],
          hints: [
            'Zwykłe powitanie i znaki przestankowe niczego nie dowodzą.',
            'Trzy rzeczy pasują do typowego oszustwa.',
          ],
          explanation: [
            'Nieznany numer, pośpiech i prośba o pieniądze razem to typowy znak oszustwa.',
            'Najlepiej zadzwonić na numer, który znamy od dawna. Podejrzany SMS można przesłać na 8080.',
          ],
        },
      },
    },
  },
  {
    id: 'chalk-hop',
    who: 'zuzia',
    speaker: 'Zuzia z kredą',
    look: zuzia,
    thing: 'chalk',
    action: 'Porozmawiaj z Zuzią',
    call: 'Zuzia woła: „Gramy w klasy! Kto umie liczyć i skakać?”',
    lines: [
      'Narysowałam klasy z polami od 1 do 10 i wymyśliłam nowe zasady.',
      'Zanim skoczysz, odpowiedz na pytanie!',
    ],
    thanks: 'Hop, hop, hop! Zuzia ogłasza remis.',
    task: {
      puzzles: {
        easy: {
          kind: 'number',
          title: 'Gra w klasy',
          question:
            'Pola mają numery od 1 do 10. Wolno skakać tylko na parzyste. Na ilu polach można stanąć?',
          label: 'Ile pól',
          answer: '5',
          hints: ['Pierwsze takie pole to 2, a drugie to 4.', 'Wypisz wszystkie aż do 10.'],
          explanation: ['Parzyste pola to 2, 4, 6, 8 i 10. Jest ich 5.'],
        },
        hard: {
          kind: 'number',
          title: 'Gra w klasy',
          question:
            'Pola mają numery od 1 do 10. Za stanięcie na polu dostajesz tyle punktów, ile wynosi jego numer. Ile punktów daje przejście przez wszystkie pola?',
          label: 'Ile punktów',
          answer: '55',
          hints: [
            'Nie dodawaj po kolei. Połącz w pary 1 i 10, 2 i 9, 3 i 8...',
            'Każda para daje 11. Ile jest par?',
          ],
          explanation: ['Jest 5 par, a każda daje 11, więc 5 × 11 = 55.'],
        },
      },
    },
  },
  {
    id: 'tourist-map',
    who: 'greta',
    speaker: 'Greta, turystka',
    look: greta,
    thing: 'suitcase',
    action: 'Porozmawiaj z Gretą',
    call: 'Greta obraca mapę do góry nogami: „Gdzie ja jestem?”',
    lines: [
      'Dzień dobry! Mam papierową mapę, bo telefon mi się rozładował.',
      'Czytasz mapy? Bo ja trzymam ją chyba odwrotnie.',
    ],
    thanks: 'Greta rusza w dobrą stronę i macha Ci mapą.',
    task: {
      puzzles: {
        easy: {
          kind: 'one',
          title: 'Mapa Grety',
          question:
            'Na zwykłej mapie północ jest u góry. Greta stoi twarzą na północ. Po której stronie ma wschód?',
          options: [
            { text: 'Po lewej', right: false },
            { text: 'Po prawej', right: true },
            { text: 'Za plecami', right: false },
          ],
          hints: [
            'Za plecami jest południe. Zostają dwie strony.',
            'Na mapie Polski Lublin leży na wschodzie. Po której stronie mapy?',
          ],
          explanation: ['Wschód jest po prawej, zachód po lewej, a południe za plecami.'],
        },
        hard: {
          kind: 'number',
          title: 'Mapa Grety',
          question:
            'Na mapie 1 cm oznacza 100 m. Do muzeum jest na mapie 7 cm drogi. Greta idzie 70 m w ciągu minuty. Ile minut zajmie jej droga?',
          label: 'Ile minut',
          answer: '10',
          hints: ['Najpierw zamień centymetry na metry.', 'Droga ma 700 m. Podziel ją przez 70.'],
          explanation: ['7 × 100 = 700 metrów, a 700 : 70 = 10 minut.'],
        },
      },
    },
  },
];

/**
 * Where a scene can happen, from the market square up the promenade. Each spot has free space
 * around it and keeps away from everything that always stands in the city.
 */
export const streetSpots: readonly Position[] = [
  // Around the town hall
  { x: 12, y: 32 },
  { x: -20, y: 23 },
  { x: 16, y: 13 },
  { x: -27, y: 11 },
  { x: -30, y: -2 },
  { x: -31, y: -15 },
  { x: -19, y: -23 },
  { x: -4, y: -32 },
  { x: 8, y: -42 },
  // West and south of the square
  { x: -37, y: 43 },
  { x: 5, y: 43 },
  { x: -66, y: 47 },
  // Up the promenade
  { x: -16, y: -49 },
  { x: 10, y: -58 },
  { x: 16, y: -70 },
  { x: 13, y: -84 },
  { x: -4, y: -114 },
  { x: 19, y: -109 },
  { x: 32, y: -123 },
  { x: 39, y: -135 },
  { x: 49, y: -146 },
  { x: 69, y: -165 },
  { x: 75, y: -178 },
  { x: 84, y: -203 },
];

/** For helping in each scene the first time. Later times give nothing. */
export const HELP_POINTS = 5;

export const streetTexts = {
  /** Added to the thanks after the first time. */
  helped: (count: number, all: number) =>
    `${String(HELP_POINTS)} punktów za pomoc! Zdarzenia na ulicach: ${String(count)} z ${String(all)}.`,
} as const;
