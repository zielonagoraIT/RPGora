import type { SkillId } from '../core/skills';

interface SkillTexts {
  readonly name: string;
  readonly description: string;
}

export const skillTexts: Record<SkillId, SkillTexts> = {
  logic: {
    name: 'Logika',
    description:
      'W każdej zagadce masz dodatkowy przycisk. Odrzuca złą odpowiedź albo sprawdza cyfrę.',
  },
  history: {
    name: 'Historia',
    description: 'W rozmowach pojawia się dodatkowe pytanie o dawne dzieje miasta.',
  },
  'net-safety': {
    name: 'Bezpieczna sieć',
    description: 'Natrętne wiadomości poddają się szybciej i zdradzają, jak się przed nimi bronić.',
  },
  'first-aid': {
    name: 'Pierwsza pomoc',
    description: 'Masz dłuższy pasek życia, a po przegranej dostajesz dobrą radę.',
  },
};

export const heroTexts = {
  open: 'Plecak',
  skillWaiting: 'umiejętność do wybrania',
  pointsWaiting: 'punkty do rozdania',
  level: (level: number) => `Poziom ${String(level)}`,
  points: (points: number, next: number | undefined) =>
    next === undefined
      ? `Punkty: ${String(points)}. To najwyższy poziom!`
      : `Punkty: ${String(points)}. Następny poziom od ${String(next)}.`,
  pointsHint: 'Punkty dają misje, zagadki, pocztówki, bachusiki i skrzynki.',
  skills: 'Umiejętności',
  choose: 'Wybierz nową umiejętność. Z czasem zdobędziesz wszystkie.',
  nextSkill: 'Nową umiejętność wybierzesz na następnym poziomie.',
  allSkills: 'Masz już wszystkie umiejętności. Brawo!',
  learned: 'Masz ją',
  close: 'Wróć do gry',
  newLevel: (level: number) => `Poziom ${String(level)}!`,
  waits: {
    skill: 'Nowa umiejętność czeka pod przyciskiem „Plecak”.',
    point: 'Punkt statystyk czeka pod przyciskiem „Plecak”.',
    both: 'Umiejętność i punkt statystyk czekają pod przyciskiem „Plecak”.',
  },
} as const;

/** Shown in turn when a message gives up, to a hero who knows safety on the internet. */
export const netTips: readonly string[] = [
  'Rada: nie klikaj linków od nieznajomych.',
  'Rada: nikomu nie podawaj hasła, nawet w połowie.',
  'Rada: gdy ktoś Cię pogania, zatrzymaj się i pomyśl.',
  'Rada: dziwną wiadomość pokaż dorosłemu.',
];

/** Shown in turn when life runs out. Sources are in docs/facts.md. */
export const firstAidTips: readonly string[] = [
  'Rada: na stłuczenie przyłóż zimny okład.',
  'Rada: numer alarmowy to 112.',
];
