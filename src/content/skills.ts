import type { SkillId } from '../core/skills';

interface SkillTexts {
  readonly name: string;
  readonly description: string;
  /** What the upgrade adds. */
  readonly upgrade: string;
}

export const skillTexts: Record<SkillId, SkillTexts> = {
  logic: {
    name: 'Logika',
    description:
      'W każdej zagadce masz dodatkowy przycisk. Odrzuca złą odpowiedź albo sprawdza cyfrę.',
    upgrade: 'Przycisk pomaga dwa razy w jednej zagadce.',
  },
  history: {
    name: 'Historia',
    description: 'W rozmowach pojawia się dodatkowe pytanie o dawne dzieje miasta.',
    upgrade: 'Można zadać jeszcze jedno pytanie i usłyszeć więcej.',
  },
  'net-safety': {
    name: 'Bezpieczna sieć',
    description: 'Natrętne wiadomości poddają się szybciej i zdradzają, jak się przed nimi bronić.',
    upgrade: 'Wiadomości poddają się od razu i zdradzają nowe rady.',
  },
  'first-aid': {
    name: 'Pierwsza pomoc',
    description: 'Masz dłuższy pasek życia, a po przegranej dostajesz dobrą radę.',
    upgrade: 'Owoce i warzywa przywracają o połowę więcej życia.',
  },
};

export const heroTexts = {
  open: 'Plecak',
  skillWaiting: 'umiejętność do wybrania',
  upgradeWaiting: 'ulepszenie do wybrania',
  pointsWaiting: 'punkty do rozdania',
  tabs: { backpack: 'Plecak', hero: 'Postać', collections: 'Kolekcje', game: 'Gra' },
  title: (name: string, level: number) => `${name}, poziom ${String(level)}`,
  level: (level: number) => `Poziom ${String(level)}`,
  points: (points: number, next: number | undefined) =>
    next === undefined
      ? `Punkty: ${String(points)}. To najwyższy poziom!`
      : `Punkty: ${String(points)}. Następny poziom od ${String(next)}.`,
  pointsHint:
    'Punkty dają misje, zagadki, pocztówki, bachusiki, skrzynki i pierwsza wygrana z każdym rodzajem przeciwników.',
  skills: 'Umiejętności',
  toChoose: (count: number) => `Do wyboru: ${String(count)}`,
  toUpgrade: (count: number) => `Do ulepszenia: ${String(count)}`,
  learn: 'Wybierz',
  improve: 'Ulepsz',
  nextSkill: 'Nową umiejętność wybierzesz na następnym poziomie.',
  learned: (name: string) => `${name}, masz ją`,
  upgraded: (name: string) => `${name}, ulepszona`,
  upgrade: (text: string) => `Ulepszenie: ${text}`,
  close: 'Wróć do gry',
  newLevel: (level: number) => `Poziom ${String(level)}!`,
  waits: {
    skill: 'Nowa umiejętność czeka pod przyciskiem „Plecak”.',
    upgrade: 'Ulepszenie umiejętności czeka pod przyciskiem „Plecak”.',
    point: 'Punkt statystyk czeka pod przyciskiem „Plecak”.',
    skillAndPoint: 'Umiejętność i punkt statystyk czekają pod przyciskiem „Plecak”.',
    upgradeAndPoint: 'Ulepszenie i punkt statystyk czekają pod przyciskiem „Plecak”.',
  },
} as const;

/** Shown in turn when a message gives up, to a hero who knows safety on the internet. */
export const netTips: readonly string[] = [
  'Rada: nie klikaj linków od nieznajomych.',
  'Rada: nikomu nie podawaj hasła, nawet w połowie.',
  'Rada: gdy ktoś Cię pogania, zatrzymaj się i pomyśl.',
  'Rada: dziwną wiadomość pokaż dorosłemu.',
];

/** Come first after the upgrade. The free number 8080 has its source in docs/facts.md. */
export const betterNetTips: readonly string[] = [
  'Rada: podejrzany SMS możesz za darmo przesłać na numer 8080.',
  'Rada: do każdego konta miej inne hasło.',
  'Rada: kogoś, kto Cię zaczepia, możesz zablokować i zgłosić.',
  'Rada: nie wysyłaj swoich zdjęć osobom znanym tylko z internetu.',
];

/** Shown in turn when life runs out. Sources are in docs/facts.md. */
export const firstAidTips: readonly string[] = [
  'Rada: na stłuczenie przyłóż zimny okład.',
  'Rada: numer alarmowy to 112.',
];
