import type { Point, Tile } from "./model.ts";
import { BEACON, COLS, ROWS } from "./rules.ts";

export const CELL_COUNT = COLS * ROWS;
export const indexOf = (col: number, row: number) => row * COLS + col;
export const inBounds = (col: number, row: number) =>
  col >= 0 && col < COLS && row >= 0 && row < ROWS;
export const BEACON_CELL = indexOf(BEACON.col, BEACON.row);

interface Cell extends Tile, Point {
  adjacent: number[];
}

// Neighbor order breaks ties between equally short routes. Keep this stable
// so route previews, combat and seeded runs agree.
const offsets = [[-1, 0], [0, -1], [0, 1], [1, 0]] as const;
export const CELLS: Cell[] = Array.from({ length: CELL_COUNT }, (_, index) => {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  const adjacent = offsets
    .filter(([dx, dy]) => inBounds(col + dx, row + dy))
    .map(([dx, dy]) => indexOf(col + dx, row + dy));
  return { col, row, x: col + 0.5, y: row + 0.5, adjacent };
});
