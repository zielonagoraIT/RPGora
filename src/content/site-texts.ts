/**
 * Texts of the home page. They are apart from src/content/site.ts, because scripts on the page need
 * them too and should not bring every quest along.
 */
export const siteTexts = {
  description:
    'Darmowa gra RPG na prawdziwej mapie Zielonej Góry. Misje, zagadki i podziemia. Grasz w przeglądarce, bez konta i bez reklam.',
  skip: 'Przejdź do treści',
  stage: 'Wczesna beta',
  play: 'Graj',
  playOn: 'Graj dalej',
  playOnAs: (name: string) => `Twój bohater: ${name}`,
  otherSave: 'Nowa gra albo zapis z pliku',
  free: 'Za darmo, w przeglądarce, bez konta.',
  nav: {
    quests: 'Misje',
    underground: 'Podziemia',
    news: 'Nowości',
    parents: 'Dla rodziców',
    schools: 'Dla szkół',
  },
  slogan: 'Twoje miasto. Twoja przygoda.',
  intro:
    'RPGóra to gra RPG na prawdziwej mapie Zielonej Góry. Rozmawiasz z mieszkańcami, rozwiązujesz zagadki i schodzisz do podziemi.',
  market: {
    label: 'Stary Rynek z gry. Po placu chodzą gołębie.',
    hint: 'Gołębie zajęły rynek! Celuj i rzuć bańką.',
    throwIt: 'Rzuć bańką',
    count: (chased: number) => `Przegonione gołębie: ${String(chased)}`,
    won: 'Rynek wolny! W grze czeka Gruchacz, szef wszystkich gołębi.',
  },
  quests: {
    heading: (all: number) => `${String(all)} misji. Każda zaczyna się od kłopotu`,
    intro: 'Możesz je robić w dowolnej kolejności. Te cztery czekają na ulicach.',
  },
  underground: {
    heading: 'Pod rynkiem też jest co robić',
    intro: (all: number) =>
      `W ${String(all)} piwnicach czekają kraty, sekrety i kawałki podartego planu. Poświeć i zobacz.`,
    picture:
      'Piwnica z gry: kolorowe drzwi i klucze, dźwignie, beczki, szczury i natrętne wiadomości na nóżkach.',
    light: 'Zapal światło',
    dark: 'Zgaś światło',
  },
  hero: {
    heading: 'Kim będziesz?',
    intro: 'Wybierz wygląd i imię, a potem zdecyduj, w czym Twój bohater jest dobry.',
    change: 'Losuj bohatera',
    growth:
      'Za misje i zagadki zdobywasz poziomy, a z nimi umiejętności: logikę, historię, bezpieczną sieć i pierwszą pomoc.',
  },
  city: {
    heading: 'To miasto istnieje naprawdę',
    intro:
      'Ulice i budynki pochodzą z mapy OpenStreetMap, a jedna kratka to jeden metr. Zabytki i fakty o nich też są prawdziwe. Mieszkańców i tajemnice wymyślamy.',
    source: 'Źródło:',
  },
  notes: {
    heading: 'Zaczęło się od notatek w samochodzie',
    intro:
      'Rozmawialiśmy o grze w drodze, a Mikołaj zapisywał. Gołębie, duchy, szczury i szachy z tych kartek już są w RPGórze. Reklam i płatności nie ma.',
    wishes:
      'Kartka z dwiema listami. Nie chcemy: AFK, przemocy, reklam, płatności, VIP, P2W. Co chcemy: rekordy, kolekcje, minigry, szachy.',
    monsters:
      'Kartka z pomysłami: potwory, czyli gołębie, duchy i szczury, oraz piwnice winiarskie z duchami.',
  },
  studio: {
    heading: 'Robi ją rodzinne studio RUXgame',
    text: 'Marcin, Mikołaj i Kuba wymyślają RPGórę, sprawdzają ją i decydują, co w niej zostaje. Kod, testy i dokumentację pisze Claude, czyli sztuczna inteligencja.',
    team: 'Poznaj studio',
    other: 'Zagraj też w Hacker Dungeon, naszą platformówkę, w której przebudowujesz poziomy.',
    otherLink: 'Hacker Dungeon',
  },
  news: { heading: 'Co nowego', milestone: 'Kamień milowy', plans: 'Co dalej' },
  parents: {
    heading: 'Dla rodziców i szkół',
    points: [
      {
        title: 'Bez reklam, płatności i kont',
        text: 'W grze nie ma czego kupić i nikt nie prosi o dane.',
      },
      {
        title: 'Bez krwi i przemocy',
        text: 'Bronią są bańki mydlane i zabawki. Przeciwnicy się poddają.',
      },
      {
        title: 'Z nauką w środku',
        text: 'Liczenie, logika, historia miasta i bezpieczeństwo w sieci.',
      },
    ],
    adventures: {
      title: 'Własne scenariusze',
      stage: 'Nowość',
      text: 'Nauczyciel albo rodzic opowiada pomysł swojemu AI i dostaje przygodę do gry. Dzieci mogą ją rozwiązać w parach.',
    },
    more: 'Dla rodziców',
    schools: 'Dla szkół',
  },
  end: {
    heading: 'Rynek czeka',
    contact: 'Kontakt',
    map: 'Mapa: © autorzy OpenStreetMap',
    rights: '© 2026 ruxgame.com',
  },
} as const;
