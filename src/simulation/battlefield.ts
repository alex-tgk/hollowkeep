import { BEACON_CELL, CELL_COUNT, CELLS, indexOf } from "./cells.ts";
import { createEngineering } from "./engineering.ts";
import type { EnemyType, GameState, Point, Route, Wall } from "./model.ts";
import { BEACON, BUILD_ITEMS, ENEMY_TYPES, FORT, WALL_HP } from "./rules.ts";

export { BEACON_CELL, CELLS, inBounds, indexOf } from "./cells.ts";

// Drag previews only need a wall's material and whether it blocks travel.
export type RouteWalls = ReadonlyMap<number, Pick<Wall, "hp" | "kind">>;

export function besideWall(tile: number, walls: RouteWalls) {
  return CELLS[tile].adjacent.some(index => (walls.get(index)?.hp ?? 0) > 0);
}

export function starterWalls() {
  const walls = new Map<number, Wall>();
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

interface RouteQueue {
  toll: number;
  cells: number[];
  head: number;
}

export function createBattlefield(state: GameState) {
  const engineering = createEngineering(state);
  let routeCosts: Float64Array;

  function computeCosts(walls: RouteWalls) {
    const costs = new Float64Array(CELL_COUNT).fill(Infinity);
    costs[BEACON_CELL] = 0;

    // Reverse Dijkstra. Each cell adds a fixed toll to the cheapest adjacent
    // route. Equal-toll cells discovered in order form a sorted FIFO, so we
    // only need to compare three queue heads instead of searching the grid.
    const ground: RouteQueue = { toll: 1, cells: [BEACON_CELL], head: 0 };
    const timber: RouteQueue = { toll: CELL_COUNT + BUILD_ITEMS.wall.detour, cells: [], head: 0 };
    const stone: RouteQueue = { toll: CELL_COUNT + BUILD_ITEMS.bulwark.detour, cells: [], head: 0 };
    const queues = [ground, timber, stone];
    while (true) {
      let cheapest: RouteQueue | null = null;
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
        if (costs[next] !== Infinity || state.terrain.has(next)) continue;
        // Crossing one intact wall outweighs every possible open route.
        const wall = walls.get(next);
        let queue = ground;
        if (wall && wall.hp > 0) queue = wall.kind === "bulwark" ? stone : timber;
        costs[next] = cost + queue.toll;
        queue.cells.push(next);
      }
    }
    return costs;
  }

  function updateRoutes() {
    routeCosts = computeCosts(state.walls);
  }

  function nextCell(index: number, type: EnemyType, costs = routeCosts): number | null {
    let nearest: number | null = null;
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

  function projectRoutes(walls: RouteWalls = state.walls): Route[] {
    // Keep speculative routes (for drag previews) separate from combat.
    const costs = computeCosts(walls);
    if (walls === state.walls) routeCosts = costs;
    return state.approaches.map(({ col, row, label, count }) => {
      const points: Point[] = [];
      const bends: Point[] = [];
      let direction: number | null = null;
      let breaches = 0;
      let index = indexOf(col, row);
      while (true) {
        const { x, y } = CELLS[index];
        points.push({ x, y });
        if (index === BEACON_CELL) break;
        if ((walls.get(index)?.hp ?? 0) > 0) breaches++;
        const next = nextCell(index, ENEMY_TYPES.prowler, costs);
        if (next === null) break;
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

export type Battlefield = ReturnType<typeof createBattlefield>;
