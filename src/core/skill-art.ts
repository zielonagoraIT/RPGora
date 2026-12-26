import type { Drawing } from './drawing';
import type { SkillId } from './skills';

/* Little signs of the skills, drawn as text like everything else. Our own drawings. */

export const skillColours: Readonly<Record<string, string>> = {
  y: '#ffd24a',
  b: '#e8b48a',
  n: '#7fb6f0',
  r: '#ff8d7a',
};

export const skillIcons: Record<SkillId, Drawing> = {
  // A question mark
  logic: [
    '..yyyy..',
    '.yy..yy.',
    '.....yy.',
    '....yy..',
    '...yy...',
    '...yy...',
    '........',
    '...yy...',
  ],
  // An hourglass
  history: [
    'bbbbbbbb',
    '.b....b.',
    '.bb..bb.',
    '...bb...',
    '...bb...',
    '..b..b..',
    '.bbbbbb.',
    'bbbbbbbb',
  ],
  // A shield
  'net-safety': [
    '.nnnnnn.',
    'nnnnnnnn',
    'nn.nn.nn',
    'nnnnnnnn',
    'nnnnnnnn',
    '.nnnnnn.',
    '..nnnn..',
    '...nn...',
  ],
  // A plus
  'first-aid': [
    '..rrrr..',
    '..rrrr..',
    'rrrrrrrr',
    'rrrrrrrr',
    'rrrrrrrr',
    'rrrrrrrr',
    '..rrrr..',
    '..rrrr..',
  ],
};
