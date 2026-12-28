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

  function besideWall(tile, walls) {
    return CELLS[tile].adjacent.some(index => walls.get(index)?.hp > 0);
  }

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
    const engineering = rules.createEngineering(state);
    let routeCosts;

    function computeCosts(walls) {
      const costs = new Float64Array(CELL_COUNT).fill(Infinity);
      costs[BEACON_CELL] = 0;

      // Reverse Dijkstra. Each cell adds a fixed toll to the cheapest adjacent
      // route. Equal-toll cells discovered in order form a sorted FIFO, so we
      // only need to compare three queue heads instead of searching the grid.
      const ground = { toll: 1, cells: [BEACON_CELL], head: 0 };
      const timber = { toll: CELL_COUNT + BUILD_ITEMS.wall.detour, cells: [], head: 0 };
      const stone = { toll: CELL_COUNT + BUILD_ITEMS.bulwark.detour, cells: [], head: 0 };
      const queues = [ground, timber, stone];
      while (true) {
        let cheapest = null;
        let cost = Infinity;
        for (const queue of queues) {
          if (queue.head >= queue.cells.length) continue;
          const distance = costs[queue.cells[queue.head]];
          if (distance < cost) {
            cheapest = queue;
            cost = distance;
          }
        }
        if (!cheapest) break;
        const current = cheapest.cells[cheapest.head++];
        for (const next of CELLS[current].adjacent) {
          if (costs[next] !== Infinity || state.terrain?.has(next)) continue;
          // Crossing one intact wall outweighs every possible open route.
          const wall = walls.get(next);
          let queue = ground;
          if (wall?.hp > 0) queue = wall.kind === "bulwark" ? stone : timber;
          costs[next] = cost + queue.toll;
          queue.cells.push(next);
        }
      }
      return costs;
    }

    function updateRoutes() {
      routeCosts = computeCosts(state.walls);
    }

    function nextCell(index, type, costs = routeCosts) {
      let nearest = null;
      let cost = Infinity;
      for (const neighbor of CELLS[index].adjacent) {
        const { col, row } = CELLS[neighbor];
        const score = type.flying ? Math.abs(col - BEACON.col) + Math.abs(row - BEACON.row) :
          costs[neighbor];
        if (score < cost) {
          nearest = neighbor;
          cost = score;
        }
      }
      return nearest;
    }

    function projectRoutes(walls = state.walls) {
      // Keep speculative routes (for drag previews) separate from combat.
      const costs = computeCosts(walls);
      if (walls === state.walls) routeCosts = costs;
      return state.approaches.map(({ col, row, label, count }) => {
        const points = [];
        const bends = [];
        let direction = null;
        let breaches = 0;
        let index = indexOf(col, row);
        while (index !== null) {
          const { x, y } = CELLS[index];
          points.push({ x, y });
          if (index === BEACON_CELL) break;
          if (walls.get(index)?.hp > 0) breaches++;
          const next = nextCell(index, rules.ENEMY_TYPES.prowler, costs);
          const heading = next - index;
          if (direction !== null && heading !== direction && besideWall(index, walls)) {
            bends.push({ x, y });
          }
          direction = heading;
          index = next;
        }
        return { points, count, label, bends, breaches, distance: points.length - 1 };
      });
    }

    return { ...engineering, updateRoutes, nextCell, projectRoutes };
  }

  Object.assign(rules, { indexOf, inBounds, BEACON_CELL, CELLS, besideWall, starterWalls, createBattlefield });
})();
