import type { Dialogue, Resident } from './clock-quest';

/** Welcomes the hero on Wine Hill. She takes no part in the quests. */
export const gardener: Resident = {
  id: 'klara',
  name: 'Pani Klara, ogrodniczka',
  shortName: 'Pani Klara',
  action: 'Porozmawiaj z panią Klarą',
  x: 529,
  y: 44,
  look: {
    skin: 'bronze',
    hairStyle: 'bob',
    hairColour: 'black',
    top: 'green',
    trousers: 'sand',
  },
};

export const gardenerDialogue = (heroName: string): Dialogue => ({
  speaker: gardener.name,
  lines: [
    `Dzień dobry, ${heroName}! To Wzgórze Winne, a ten wielki szklany dach to Palmiarnia.`,
    'Winorośl rośnie na tych zboczach naprawdę, nie tylko w grze. Między rzędami można spacerować.',
    'Uważaj na szczury w winnicy, też lubią winogrona. I rozejrzyj się przy starym domku: ktoś zgubił tam pocztówkę.',
  ],
});
