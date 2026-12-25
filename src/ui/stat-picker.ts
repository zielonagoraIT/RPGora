import { statsTexts, statTexts } from '../content/stats';
import {
  canLower,
  canRaise,
  HIGHEST_STAT,
  lowerStat,
  plainStats,
  pointsLeft,
  raiseStat,
  shareOutPoints,
  STAT_IDS,
  statLimit,
  type StatId,
  type Stats,
} from '../core/stats';
import { button, element } from './dom';

export interface StatPickerOptions {
  readonly stats: Stats;
  readonly level: number;
  /** What cannot be taken back any more. Without it all points can be shared out again. */
  readonly kept?: Stats;
  readonly onChange: (stats: Stats) => void;
}

/** Little boxes, one for each point. The number beside them says the same to screen readers. */
export function statBoxes(value: number): HTMLElement {
  const boxes = element('span', { className: 'stat-boxes' });
  boxes.setAttribute('aria-hidden', 'true');
  for (let point = 1; point <= HIGHEST_STAT; point += 1) {
    boxes.append(element('span', { className: point <= value ? 'full' : '' }));
  }
  return boxes;
}

/** Shares out points between the statistics: for a new hero and after every new level. */
export function createStatPicker({
  stats: first,
  level,
  kept = plainStats,
  onChange,
}: StatPickerOptions) {
  let stats = first;
  const left = element('p', { className: 'tagline' });
  left.setAttribute('role', 'status');
  const change = (next: Stats): void => {
    stats = next;
    refresh();
    onChange(stats);
  };

  const row = (id: StatId) => {
    const { name, description } = statTexts[id];
    const value = element('span', { className: 'stat-value' });
    const take = button('−', () => {
      change(lowerStat(stats, id, kept));
      // A disabled button would drop the keyboard focus.
      if (take.disabled) add.focus();
    });
    const add = button('+', () => {
      change(raiseStat(stats, id, level));
      if (add.disabled) take.focus();
    });
    take.setAttribute('aria-label', statsTexts.take(name));
    add.setAttribute('aria-label', statsTexts.add(name));
    const line = element(
      'div',
      { className: 'stat' },
      element('strong', { text: name }),
      take,
      value,
      add,
      element('span', { className: 'hint', text: description }),
    );
    line.setAttribute('role', 'group');
    line.setAttribute('aria-label', name);
    return {
      line,
      refresh() {
        value.replaceChildren(
          statBoxes(stats[id]),
          element('span', { text: statsTexts.value(stats[id], HIGHEST_STAT) }),
        );
        take.disabled = !canLower(stats, id, kept);
        add.disabled = !canRaise(stats, id, level);
      },
    };
  };
  const rows = STAT_IDS.map(row);
  const shareOut = button(statsTexts.shareOut, () => {
    change(shareOutPoints(stats, level));
    if (shareOut.disabled) startAgain.focus();
  });
  const startAgain = button(kept === plainStats ? statsTexts.startAgain : statsTexts.undo, () => {
    change(kept);
    shareOut.focus();
  });

  function refresh(): void {
    const points = pointsLeft(stats, level);
    left.textContent = statsTexts.left(points);
    for (const line of rows) line.refresh();
    shareOut.disabled = points === 0;
    startAgain.disabled = !STAT_IDS.some((id) => canLower(stats, id, kept));
  }
  refresh();
  return element(
    'div',
    { className: 'stats' },
    left,
    // Above the rows, because on a phone they reach below the edge of the screen.
    element('div', { className: 'actions' }, shareOut, startAgain),
    ...rows.map(({ line }) => line),
    ...(statLimit(level) < HIGHEST_STAT
      ? [element('p', { className: 'hint', text: statsTexts.limitAtStart })]
      : []),
  );
}
