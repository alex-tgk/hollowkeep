import { BEACON_CELL, CELL_COUNT, CELLS, indexOf } from "./cells.ts";
import { createEngineering } from "./engineering.ts";
import { isTowerKind } from "./paths.ts";
import type { EnemyType, GameState, Point, Route, Structure, Wall } from "./model.ts";
import { BEACON, BUILD_ITEMS, ENEMY_TYPES, FORT, WALL_HP } from "./rules.ts";

export { BEACON_CELL, CELLS, inBounds, indexOf } from "./cells.ts";

// Drag previews only need a wall's material and whether it blocks travel.
export type RouteWalls = ReadonlyMap<number, Pick<Wall, "hp" | "kind">>;

type RouteStructures = ReadonlyMap<number, Pick<Structure, "kind" | "integrity">>;

export function towerBlocks(tower: Pick<Structure, "kind" | "integrity"> | undefined) {
  return !!tower && isTowerKind(tower.kind) && tower.integrity !== 0;
}

export function towerIntegrity(level: number) {
  return WALL_HP + (level - 1) * 30;
}

export function blocksTravel(wall: Pick<Wall, "hp" | "kind"> | undefined, flying = false) {
  return !!wall && wall.hp > 0 && (!flying || wall.kind === "bulwark");
}

// With no live stone the exact flight field is Manhattan distance. Preserve
// the original tie-breaks and avoid a second flood fill on most builds.
const openSky = Float64Array.from(CELLS, ({ col, row }) =>
  Math.abs(col - BEACON.col) + Math.abs(row - BEACON.row));

export function besideWall(tile: number, walls: RouteWalls, structures?: RouteStructures) {
  return CELLS[tile].adjacent.some(index => blocksTravel(walls.get(index)) || towerBlocks(structures?.get(index)));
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
  let flightCosts = openSky;

  function computeCosts(walls: RouteWalls, structures: RouteStructures, flying = false) {
    const costs = new Float64Array(CELL_COUNT).fill(Infinity);
    costs[BEACON_CELL] = 0;

    // Reverse Dijkstra. Each cell adds a fixed toll to the cheapest adjacent
    // route. Equal-toll cells discovered in order form a sorted FIFO, so we
    // only need to compare the queue heads instead of searching the grid.
    const ground: RouteQueue = { toll: 1, cells: [BEACON_CELL], head: 0 };
    const timber: RouteQueue = { toll: CELL_COUNT + BUILD_ITEMS.wall.detour, cells: [], head: 0 };
    const stone: RouteQueue = { toll: CELL_COUNT + BUILD_ITEMS.bulwark.detour, cells: [], head: 0 };
    const towers: RouteQueue = { toll: CELL_COUNT + 4.2, cells: [], head: 0 };
    const queues = [ground, timber, towers, stone];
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
        if (costs[next] !== Infinity || (!flying && state.terrain.has(next))) continue;
        // Crossing one intact wall outweighs every possible open route.
        const wall = walls.get(next);
        let queue = ground;
        if (wall && blocksTravel(wall, flying)) queue = wall.kind === "bulwark" ? stone : timber;
        else if (!flying && towerBlocks(structures.get(next))) queue = towers;
        costs[next] = cost + queue.toll;
        queue.cells.push(next);
      }
    }
    return costs;
  }

  function updateRoutes() {
    state.routes = projectRoutes();
  }

  function nextCell(index: number, type: EnemyType, costs = type.flying ? flightCosts : routeCosts): number | null {
    let nearest: number | null = null;
    let cost = Infinity;
    for (const neighbor of CELLS[index].adjacent) {
      const score = costs[neighbor];
      if (score < cost) {
        nearest = neighbor;
        cost = score;
      }
    }
    return nearest;
  }

  function projectRoutes(walls: RouteWalls = state.walls, structures: RouteStructures = state.structures): Route[] {
    // Keep speculative routes (for drag previews) separate from combat.
    const ground = computeCosts(walls, structures);
    let air = openSky;
    for (const wall of walls.values()) {
      if (blocksTravel(wall, true)) {
        air = computeCosts(walls, structures, true);
        break;
      }
    }
    if (walls === state.walls && structures === state.structures) {
      routeCosts = ground;
      flightCosts = air;
    }

    function trace(start: number, label: string, count: number, flying: boolean): Route {
      const points: Point[] = [];
      const bends: Point[] = [];
      const type = flying ? ENEMY_TYPES.wisp : ENEMY_TYPES.prowler;
      let direction: number | null = null;
      const breachPoints: Point[] = [];
      let index = start;
      while (true) {
        const { x, y } = CELLS[index];
        points.push({ x, y });
        if (index === BEACON_CELL) break;
        if (blocksTravel(walls.get(index), flying) || (!flying && towerBlocks(structures.get(index)))) {
          breachPoints.push({ x, y });
        }
        const next = nextCell(index, type, flying ? air : ground);
        if (next === null) break;
        const heading = next - index;
        if (!flying && direction !== null && heading !== direction && besideWall(index, walls, structures)) {
          bends.push({ x, y });
        }
        direction = heading;
        index = next;
      }
      return { points, count, label, flying, bends, breachPoints, breaches: breachPoints.length, distance: points.length - 1 };
    }

    const routes: Route[] = [];
    for (const { col, row, label, count, airCount = 0 } of state.approaches) {
      const start = indexOf(col, row);
      if (count > airCount) routes.push(trace(start, label, count - airCount, false));
      if (airCount) routes.push(trace(start, label, airCount, true));
    }
    return routes;
  }

  return { ...engineering, updateRoutes, nextCell, projectRoutes };
}

export type Battlefield = ReturnType<typeof createBattlefield>;
