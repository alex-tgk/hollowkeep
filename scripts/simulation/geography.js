(() => {
  "use strict";

  const rules = window.FortSimulation;
  const { COLS, ROWS, FORT, SPAWNS } = rules;

  // Terrain has its own random stream: rerolling relics cannot change a map.
  function mapRandom(seed) {
    let value = 0;
    for (const char of String(seed)) value = Math.imul(value, 31) + char.codePointAt(0);
    return (min, max) => {
      value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
      return min + Math.floor(value / 4294967296 * (max - min + 1));
    };
  }

  function makeTerrain(seed) {
    const { CELLS, BEACON_CELL, indexOf, inBounds } = rules;
    const random = mapRandom(seed);
    const terrain = new Map();

    function paint(col, row, kind) {
      if (!inBounds(col, row)) return;
      // Leave a broad, buildable apron around the keep and space at each entrance.
      if (col >= FORT.left - 2 && col <= FORT.right + 2 &&
          row >= FORT.top - 2 && row <= FORT.bottom + 2) return;
      if (SPAWNS.some(spawn => Math.abs(spawn.col - col) <= 2 && Math.abs(spawn.row - row) <= 2)) return;
      terrain.set(indexOf(col, row), kind);
    }

    function grove(col, row, width, height, kind) {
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
      grove(col, random(36, 39), random(2, 4), random(2, 3), "forest");
    }
    for (const [col, row] of [
      [3, 12], [5, 31], [15, 8], [15, 18], [24, 7], [32, 9], [39, 16],
      [40, 27], [47, 36], [52, 9], [52, 20], [51, 28], [18, 32], [31, 32]
    ]) {
      grove(col + random(-2, 2), row + random(-2, 2), random(2, 4), random(1, 3),
        random(0, 2) === 0 ? "rock" : "forest");
    }

    function barrier(kind, center, crossings) {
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

    const passes = [random(5, 9), random(18, 24), random(30, 34)];
    const fords = [random(6, 11), random(16, 21), random(27, 32)];
    barrier("rock", 10, passes);
    barrier("water", 43, fords);

    // A grove can occasionally cut off a pass. Reconnect any isolated spawn,
    // then fill unreachable pockets so players cannot invest in dead ends.
    const reachable = new Set();
    function flood(start) {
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

    function clearSegment(col, row, x, y) {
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
      const west = col < FORT.left;
      const edge = west ? FORT.left - 1 : FORT.right + 1;
      const lane = west ? col + 2 : Math.min(col, COLS - 3);
      const crossing = west ? passes[1] : row < FORT.top ? fords[0] : fords[2];
      clearSegment(col, row, lane, row);
      clearSegment(lane, row, lane, crossing);
      clearSegment(lane, crossing, edge, crossing);
      clearSegment(edge, crossing, edge, FORT.top);
      flood(start);
    }
    for (const index of CELLS.keys()) {
      if (!reachable.has(index) && !terrain.has(index)) terrain.set(index, "forest");
    }
    return terrain;
  }

  rules.makeTerrain = makeTerrain;
})();
