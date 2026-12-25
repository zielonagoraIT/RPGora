import type { Dialogue, Resident } from './clock-quest';

/** The only one in the city who lets the hero share out all points again. */
export const trainer: Resident = {
  id: 'jagoda',
  name: 'Trenerka Jagoda',
  shortName: 'Trenerka',
  action: 'Porozmawiaj z trenerką Jagodą',
  // In sight of where the hero starts and where the shortcut to the square ends.
  x: 5,
  y: 36,
  look: {
    skin: 'bronze',
    hairStyle: 'long',
    hairColour: 'black',
    top: 'red',
    trousers: 'black',
  },
};

export const trainerDialogue = (heroName: string): Dialogue => ({
  speaker: trainer.name,
  lines: [
    `Cześć, ${heroName}! Siła, Wytrzymałość, Energia, Inteligencja: u mnie potrenujesz wszystko.`,
    'Masz ochotę na inny trening? Oddam Ci wszystkie punkty i rozdasz je od nowa. Za darmo!',
  ],
});

export const trainerTexts = {
  question: 'Rozdajemy punkty od nowa?',
  yes: 'Tak, od nowa',
  no: 'Nie, zostaje jak jest',
} as const;
