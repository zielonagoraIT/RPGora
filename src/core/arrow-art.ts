/**
 * The arrow that leads to a mission, beside the hero and on the minimap. It points to the right,
 * which is where an angle of 0 leads, and turns around the middle of its box.
 */
export const leadingArrow = {
  width: 16,
  height: 12,
  /** Corners of the head and the shaft. The outline goes around them, within the box. */
  corners: [
    [1, 4.5],
    [8, 4.5],
    [8, 1],
    [15, 6],
    [8, 11],
    [8, 7.5],
    [1, 7.5],
  ],
  outline: 1.5,
  colours: { fill: '#ffd24a', outline: '#2e1d1d' },
} as const;
