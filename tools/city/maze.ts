import type { Position } from '../../src/core/city-map.ts';
import type { Visit } from './raster.ts';

/**
 * The hedge maze on Wine Hill, redrawn from its hedges in OpenStreetMap (way 640611375). Its ways
 * are about two metres wide and run diagonally, so hedges drawn along the real lines would close
 * some of them and leave holes in others. Here every hedge keeps its place among the others.
 *
 * Seen from the north: a wall every second sign, a way between them. The emergency exit beside the
 * entrance is closed, as on other days in the real maze.
 */
const PLAN = [
  '#########################',
  '#                       #',
  '# ##################### #',
  '# #         #         # #',
  '# #   # ### # ####### # #',
  '# #   # #   #       # # #',
  '# ### # #   #   ### # # #',
  '# #   # #   #   #   # # #',
  '# #   # ####### #   # # #',
  '#     #       #     # # #',
  '###########   # #   # # #',
  '          #   # #   #   #',
  '######### #   # #########',
  '#     # # #   #     #   #',
  '# #   # # #   # #   # # #',
  '# #   # # #   # #   # # #',
  '# ### # # ##### ### # # #',
  '# #   # #   #   #   # # #',
  '# # # # #   #   #   # # #',
  '# # #   #   #   #   # # #',
  '# # ### ### # ### ### # #',
  '# #         #         # #',
  '# ##################### #',
  '#                       #',
  '#########################',
] as const;

/** The northern corner, in metres from the anchor. */
const CORNER: Position = { x: 544, y: -21 };
/** Steps of the plan along each side. */
const LAST = PLAN.length - 1;
/**
 * A step of the plan to the right leads this far south-east, and a step down this far south-west.
 * Two steps then put three tiles between hedges, which is about the real distance.
 */
const STEP = 0.75;

/** True when a wall runs along the line through this point, in steps of the plan. */
function hasWall(right: number, down: number): boolean {
  const between = (value: number) => [Math.floor(value), Math.ceil(value)];
  return (
    between(right).every((column) => PLAN[down]?.[column] === '#') ||
    between(down).every((row) => PLAN[row]?.[right] === '#')
  );
}

/** Visits every tile of the maze, first all of the ground and then the hedges. */
export function drawMaze(ground: Visit, hedge: Visit): void {
  const reach = LAST * STEP;
  for (let y = 0; y <= reach * 2; y += 1) {
    for (let x = -reach; x <= reach; x += 1) {
      const right = (y + x) / (2 * STEP);
      const down = (y - x) / (2 * STEP);
      if (Math.min(right, down) < 0 || Math.max(right, down) > LAST) continue;
      (hasWall(right, down) ? hedge : ground)(CORNER.x + x, CORNER.y + y);
    }
  }
}

export const isInMaze = ({ x, y }: Position): boolean =>
  Math.abs(x - MAZE_MIDDLE.x) + Math.abs(y - MAZE_MIDDLE.y) <= LAST * STEP;

/** The tile in the middle, where the longest way ends. */
export const MAZE_MIDDLE: Position = { x: CORNER.x, y: CORNER.y + LAST * STEP };
