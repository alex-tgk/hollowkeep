import { BEACON_CELL, CELLS, inBounds, indexOf } from "./cells.ts";
import type { Seed, TerrainKind } from "./model.ts";
import { COLS, FORT, ROWS, SPAWNS } from "./rules.ts";

// Terrain has its own random stream: rerolling relics cannot change a map.
function mapRandom(seed: Seed) {
  let value = 0;
  for (const char of String(seed)) value = Math.imul(value, 31) + (char.codePointAt(0) ?? 0);
  return (min: number, max: number) => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return min + Math.floor(value / 4294967296 * (max - min + 1));
  };
}

export function makeTerrain(seed: Seed) {
  const random = mapRandom(seed);
  const terrain = new Map<number, TerrainKind>();
  const { left, right, top, bottom } = FORT;

  function paint(col: number, row: number, kind: TerrainKind) {
    if (!inBounds(col, row)) return;
    // Leave a broad, buildable apron around the keep and space at each entrance.
    if (col >= left - 2 && col <= right + 2 && row >= top - 2 && row <= bottom + 2) return;
    if (SPAWNS.some(spawn => Math.abs(spawn.col - col) <= 2 && Math.abs(spawn.row - row) <= 2)) return;
    terrain.set(indexOf(col, row), kind);
  }

  function grove(col: number, row: number, width: number, height: number, kind: TerrainKind) {
    for (let dx = -width; dx <= width; dx++) {
      for (let dy = -height; dy <= height; dy++) {
        const distance = (dx / width) ** 2 + (dy / height) ** 2;
        if (distance <= 1 + random(-2, 2) / 10) paint(col + dx, row + dy, kind);
      }
    }
  }

  // Broad stands at the edges, smaller outcrops in the construction lanes.
  for (let col = 2; col < COLS; col += random(6, 10)) {
    grove(col, random(0, 4), random(2, 5), random(2, 4), "forest");
    grove(col, random(ROWS - 4, ROWS - 1), random(2, 4), random(2, 3), "forest");
  }
  for (const [col, row] of [
    [3, top - 1], [5, bottom + 6], [left - 4, top - 5], [left - 4, top + 5],
    [left + 5, top - 6], [right - 3, top - 4], [right + 4, top + 3], [right + 5, bottom + 2],
    [COLS - 9, ROWS - 4], [COLS - 4, 9], [COLS - 4, top + 7], [COLS - 5, bottom + 3],
    [left - 1, bottom + 7], [right - 4, bottom + 7]
  ] as const) {
    grove(col + random(-2, 2), row + random(-2, 2), random(2, 4), random(1, 3),
      random(0, 2) === 0 ? "rock" : "forest");
  }

  function barrier(kind: TerrainKind, center: number, crossings: readonly number[]) {
    const phase = random(0, 6);
    const span = random(2, 3);
    for (let row = 0; row < ROWS; row++) {
      const col = center + Math.round(span * Math.sin(phase + row / 4));
      const width = random(1, 2);
      for (let offset = -width; offset <= 1; offset++) paint(col + offset, row, kind);
    }
    // Leave several distinct passes so closing one redirects a whole lane.
    for (const row of crossings) {
      for (let col = center - span - 2; col <= center + span + 2; col++) {
        terrain.delete(indexOf(col, row));
        terrain.delete(indexOf(col, row + 1));
      }
    }
  }

  const passes = [random(5, top - 4), random(top + 5, bottom - 1), random(bottom + 5, ROWS - 6)] as const;
  const fords = [random(6, top - 2), random(top + 3, bottom - 4), random(bottom + 2, ROWS - 8)] as const;
  barrier("rock", Math.round(left / 2), passes);
  barrier("water", right + 7, fords);

  // A grove can occasionally cut off a pass. Reconnect any isolated spawn,
  // then fill unreachable pockets so players cannot invest in dead ends.
  const reachable = new Set<number>();
  function flood(start: number) {
    const queue = [start];
    reachable.add(start);
    for (const index of queue) {
      for (const next of CELLS[index].adjacent) {
        if (terrain.has(next) || reachable.has(next)) continue;
        reachable.add(next);
        queue.push(next);
      }
    }
  }

  function clearSegment(col: number, row: number, x: number, y: number) {
    while (col !== x || row !== y) {
      terrain.delete(indexOf(col, row));
      col += Math.sign(x - col);
      row += Math.sign(y - row);
    }
  }

  flood(BEACON_CELL);
  for (const { col, row } of SPAWNS) {
    const start = indexOf(col, row);
    if (reachable.has(start)) continue;
    // Route through an existing pass instead of cutting across the map edge.
    const west = col < left;
    const edge = west ? left - 1 : right + 1;
    const lane = west ? col + 2 : Math.min(col, COLS - 3);
    const crossing = west ? passes[1] : row < top ? fords[0] : fords[2];
    clearSegment(col, row, lane, row);
    clearSegment(lane, row, lane, crossing);
    clearSegment(lane, crossing, edge, crossing);
    clearSegment(edge, crossing, edge, top);
    flood(start);
  }
  for (const index of CELLS.keys()) {
    if (!reachable.has(index) && !terrain.has(index)) terrain.set(index, "forest");
  }
  return terrain;
}
