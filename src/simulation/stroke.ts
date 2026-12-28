import type { Point, Tile } from "./model.ts";

type Anchor = Tile & Point;

// Use continuous pointer coordinates, not the number of grid lines crossed.
// An almost vertical stroke can cross a column boundary by only a pixel.
export function wallStroke(start: Anchor, end: Anchor, previousAxis?: "x" | "y") {
  const dx = Math.abs(end.x - start.x);
  const dy = Math.abs(end.y - start.y);
  const cols = end.col - start.col;
  const rows = end.row - start.row;
  let axis: "x" | "y";
  if (!rows) axis = "x";
  else if (!cols) axis = "y";
  else if (previousAxis && Math.abs(dx - dy) < 0.22) axis = previousAxis;
  else axis = dx >= dy ? "x" : "y";

  const horizontal = axis === "x";
  const distance = horizontal ? cols : rows;
  const step = Math.sign(distance);
  const tiles = Array.from({ length: Math.abs(distance) + 1 }, (_, i) => ({
    col: start.col + (horizontal ? i * step : 0),
    row: start.row + (horizontal ? 0 : i * step)
  }));
  return { axis, tiles };
}
