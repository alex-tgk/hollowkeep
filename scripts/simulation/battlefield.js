(() => {
  "use strict";

  const rules = window.FortSimulation;
  const { COLS, ROWS, WALL_HP, BUILD_ITEMS, FORT, BEACON } = rules;
  const CELL_COUNT = COLS * ROWS;
  const indexOf = (col, row) => row * COLS + col;
  const inBounds = (col, row) => col >= 0 && col < COLS && row >= 0 && row < ROWS;
  const BEACON_CELL = indexOf(BEACON.col, BEACON.row);
  const CELLS = Array.from({ length: CELL_COUNT }, (_, index) => {
    const col = index % COLS;
    const row = Math.floor(index / COLS);
    const adjacent = [[col - 1, row], [col, row - 1], [col, row + 1], [col + 1, row]]
      .filter(([col, row]) => inBounds(col, row))
      .map(([col, row]) => indexOf(col, row));
    return { col, row, x: col + 0.5, y: row + 0.5, adjacent };
  });

  function starterWalls() {
    const walls = new Map();
    const { left, right, top, bottom } = FORT;
    const gaps = new Set([
      indexOf(right - 3, bottom),
      indexOf(right - 2, bottom)
    ]);
    for (const [index, { col, row }] of CELLS.entries()) {
      const horizontal = col >= left && col <= right && (row === top || row === bottom);
      const vertical = row >= top && row <= bottom && (col === left || col === right);
      if ((horizontal || vertical) && !gaps.has(index)) {
        const hp = col === right && row === bottom - 1 ? 25 : WALL_HP;
        walls.set(index, { col, row, kind: "wall", maxHp: WALL_HP, hp });
      }
    }
    return walls;
  }

  function createBattlefield(state) {
    let routeCosts;

    const engineering = rules.createEngineering(state);

    function enterCost(index) {
      // Any simple open path is shorter than CELL_COUNT, so breach only when sealed.
      const wall = state.walls.get(index);
      return wall?.hp > 0 ? CELL_COUNT + BUILD_ITEMS[wall.kind].detour : 1;
    }

    function updateRoutes() {
      const distances = Array(CELL_COUNT).fill(Infinity);
      const visited = Array(CELL_COUNT).fill(false);
      distances[BEACON_CELL] = 0;

      // Search outwards from the beacon; each edge costs what it takes to
      // enter the closer cell when travelling in the opposite direction.
      for (let i = 0; i < CELL_COUNT; i++) {
        let closest = -1;
        let distance = Infinity;
        for (let candidate = 0; candidate < CELL_COUNT; candidate++) {
          if (!visited[candidate] && distances[candidate] < distance) {
            closest = candidate;
            distance = distances[candidate];
          }
        }
        if (closest < 0) break;
        visited[closest] = true;
        const stepCost = distance + enterCost(closest);
        for (const neighbor of CELLS[closest].adjacent) {
          if (stepCost < distances[neighbor]) distances[neighbor] = stepCost;
        }
      }
      routeCosts = distances;
    }

    function nextCell(index, type) {
      let nearest = null;
      let cost = Infinity;
      for (const neighbor of CELLS[index].adjacent) {
        const { col, row } = CELLS[neighbor];
        const score = type.flying ? Math.abs(col - BEACON.col) + Math.abs(row - BEACON.row) :
          routeCosts[neighbor] + enterCost(neighbor);
        if (score < cost) {
          nearest = neighbor;
          cost = score;
        }
      }
      return nearest;
    }

    function projectRoutes() {
      updateRoutes();
      return state.approaches.map(({ col, row, count }) => {
        const points = [];
        let index = indexOf(col, row);
        while (true) {
          const { x, y } = CELLS[index];
          points.push({ x, y });
          if (index === BEACON_CELL) break;
          index = nextCell(index, rules.ENEMY_TYPES.prowler);
        }
        return { points, count };
      });
    }

    return { ...engineering, updateRoutes, nextCell, projectRoutes };
  }

  Object.assign(rules, { indexOf, inBounds, BEACON_CELL, CELLS, starterWalls, createBattlefield });
})();
