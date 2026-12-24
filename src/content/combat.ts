import type { OpponentKind, OpponentPost } from '../core/combat';

/**
 * Where opponents wait in today's city. They stay clear of the start by the town hall, where the
 * hero rests after a lost fight, and of the places used by the quest.
 */
export const cityOpponents: readonly OpponentPost[] = [
  // South of the market square, on the way to the tower
  { kind: 'pigeon', x: -6, y: 45 },
  { kind: 'pigeon', x: 21, y: 43 },
  { kind: 'spam', x: 44, y: 48 },
  { kind: 'pigeon', x: 60, y: 59 },
  { kind: 'spam', x: -10, y: 71 },
  // North, along the promenade
  { kind: 'pigeon', x: -17, y: -4 },
  { kind: 'pigeon', x: 20, y: -14 },
  { kind: 'spam', x: 19, y: -45 },
  { kind: 'pigeon', x: 66, y: 3 },
];

export const fightTexts = {
  throwBubble: 'Bańka!',
  /** Shown only on devices with a keyboard. */
  throwKey: 'spacja',
  strength: (left: number, all: number) => `Siły: ${String(left)} z ${String(all)}`,
  tired: 'Brak sił! Krótki odpoczynek przy ratuszu i można próbować dalej.',
  gaveUp: {
    pigeon: 'Gołąb obraził się i odleciał.',
    spam: 'Natrętna wiadomość zmieniła się w papierowy samolocik.',
    impostor: 'Maska spadła!',
  } satisfies Record<OpponentKind, string>,
} as const;
