import type { StatId } from '../core/stats';

interface StatTexts {
  readonly name: string;
  readonly description: string;
}

/** Read by new players on the hero creation screen, so nothing here may need knowledge of the game. */
export const statTexts: Record<StatId, StatTexts> = {
  strength: {
    name: 'Siła',
    description: 'Mocniej rzucasz zabawkami, więc przeciwnicy szybciej się poddają.',
  },
  endurance: { name: 'Wytrzymałość', description: 'Masz więcej życia, więc trudniej Cię zmęczyć.' },
  energy: { name: 'Energia', description: 'Szybciej biegasz i częściej rzucasz zabawkami.' },
  intelligence: {
    name: 'Inteligencja',
    description: 'Trudniej Cię zauważyć. Od 3 z 5 dostajesz też pomoc w zagadkach.',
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
  limitAtStart: 'Na początku każda z nich może mieć najwyżej 3 z 5. Więcej dodasz od poziomu 2.',
  forGood:
    'Rozdane punkty zostają na stałe. Od nowa rozdasz je tylko u trenerki Jagody na Starym Rynku.',
  points: (points: number) => `Punkty: ${String(points)}`,
  addOne: 'Dodaj punkt',
  addedForGood: 'Punkt zostaje na stałe.',
  shareAgain: 'Punkty rozdasz od nowa u trenerki Jagody na Starym Rynku.',
  notInFight: 'W czasie walki nie da się rozdawać punktów.',
  news: 'Nowość w grze! Twój bohater ma teraz cztery statystyki. Za zdobyte poziomy czekają punkty.',
  done: 'Gotowe',
} as const;
