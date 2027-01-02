import { expect, test } from 'vitest';
import { darkDialogueAt, darkHatch, type DarkStepId } from '../../src/content/dark-cellar';

const hatchSays = (done: readonly DarkStepId[]): string =>
  darkDialogueAt(darkHatch, { done, visited: [] }, 'Łucja').lines.join(' ');

test('the dark hatch says who can lend a light, until the hero has one', () => {
  expect(hatchSays([])).toContain('Może pani Róża obok pożyczy latarkę?');
  expect(hatchSays(['dark-meet'])).not.toContain('pożyczy');
});
