import type { StatId } from '../core/stats';

interface StatTexts {
  readonly name: string;
  readonly description: string;
}

export const statTexts: Record<StatId, StatTexts> = {
  strength: { name: 'Siła', description: 'Zabawki trafiają mocniej.' },
  endurance: { name: 'Wytrzymałość', description: 'Masz więcej życia.' },
  energy: { name: 'Energia', description: 'Szybciej biegasz i częściej rzucasz.' },
  intelligence: {
    name: 'Inteligencja',
    description:
      'Przeciwnicy później Cię zauważają, a winogrona dłużej zajmują szczury. Od 3 punktów masz pomoc w zagadkach.',
  },
};

export const statsTexts = {
  heading: 'Statystyki',
  left: (points: number) =>
    points > 0 ? `Punkty do rozdania: ${String(points)}` : 'Wszystkie punkty rozdane.',
  value: (value: number, highest: number) => `${String(value)} z ${String(highest)}`,
  add: (name: string) => `${name}: dodaj punkt`,
  take: (name: string) => `${name}: zabierz punkt`,
  shareOut: 'Rozdaj za mnie',
  startAgain: 'Zacznij od nowa',
  /** Takes back only the points given since the window was opened. */
  undo: 'Cofnij',
  limitAtStart: 'Na początku można dojść do 3. Wyżej od poziomu 2.',
  forGood:
    'Rozdane punkty zostają na stałe. Od nowa rozdasz je tylko u trenerki Jagody na Starym Rynku.',
  give: (points: number) => `Rozdaj punkty: ${String(points)}`,
  notInFight: 'W czasie walki nie da się rozdawać punktów.',
  news: 'Nowość w grze! Twój bohater ma teraz cztery statystyki. Za zdobyte poziomy czekają punkty.',
  done: 'Gotowe',
} as const;
