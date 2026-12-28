import { BEACON_CELL, inBounds, indexOf } from "./cells.ts";
import type { BuildHistoryEntry, BuildKind, BuildTool, GameState, Structure, Wall } from "./model.ts";
import { BUILD_ITEMS, SPAWNS } from "./rules.ts";

export const UPGRADE_COSTS = [6, 10];
const spawnCells = new Set(SPAWNS.map(({ col, row }) => indexOf(col, row)));

type BuildPlan = { kind: BuildKind; cost: number } & (
  | { action: "place" | "repair" | "replace" | "salvage" }
  | { action: "upgrade"; structure: Structure; level: number }
);

function structurePlan(structure: Structure, tool: BuildTool): BuildPlan | null {
  const { kind, level = 1 } = structure;
  const item = BUILD_ITEMS[kind];
  if (tool === "salvage") {
    const spent = UPGRADE_COSTS.slice(0, level - 1).reduce((sum, cost) => sum + cost, item.cost);
    return { action: "salvage", kind, cost: -Math.floor(spent / 2) };
  }
  if (tool !== "upgrade" || !item.range || level > UPGRADE_COSTS.length) return null;
  return { action: "upgrade", structure, kind, cost: UPGRADE_COSTS[level - 1], level: level + 1 };
}

function isBuildKind(tool: BuildTool): tool is BuildKind {
  return Object.hasOwn(BUILD_ITEMS, tool);
}

function isWall(kind: BuildKind): kind is Wall["kind"] {
  return kind === "wall" || kind === "bulwark";
}

export function createEngineering(state: GameState) {
  function buildPlan(col: number, row: number, tool: BuildTool): BuildPlan | null {
    if (state.phase !== "day" || !Number.isInteger(col) || !Number.isInteger(row) ||
        !inBounds(col, row)) return null;
    const index = indexOf(col, row);
    if (state.terrain.has(index)) return null;
    const structure = state.structures.get(index);
    if (structure) return structurePlan(structure, tool);
    const wall = state.walls.get(index);
    if (wall && tool === "salvage") {
      const refund = wall.hp > 0 ? Math.floor(BUILD_ITEMS[wall.kind].cost / 2) : 0;
      return { action: "salvage", kind: wall.kind, cost: refund ? -refund : 0 };
    }
    if (wall?.kind === "wall" && (tool === "upgrade" || tool === "bulwark")) {
      return { action: "replace", kind: "bulwark", cost: BUILD_ITEMS.bulwark.cost };
    }
    if (index === BEACON_CELL || spawnCells.has(index) || !isBuildKind(tool)) return null;
    if (wall && (tool === "wall" || wall.kind === tool)) {
      if (wall.hp >= wall.maxHp) return null;
      return { action: "repair", kind: wall.kind, cost: BUILD_ITEMS[wall.kind].repairCost };
    }
    const item = BUILD_ITEMS[tool];
    if (wall && wall.hp > 0 && tool !== "bulwark") return null;
    if (item.limit) {
      const built = [...state.structures.values()].filter(structure => structure.kind === tool);
      if (built.length >= item.limit) return null;
    }
    if (item.spacing && !hasRoomForTower(col, row, item.spacing)) return null;
    return { action: "place", kind: tool, cost: item.cost };
  }

  function buildCost(col: number, row: number, tool: BuildTool = "wall") {
    return buildPlan(col, row, tool)?.cost ?? null;
  }

  function hasRoomForTower(col: number, row: number, spacing: number) {
    for (const structure of state.structures.values()) {
      if (structure.kind === "tower" && Math.hypot(col - structure.col, row - structure.row) < spacing) {
        return false;
      }
    }
    return true;
  }

  function canBuild(col: number, row: number, tool: BuildTool = "wall") {
    const cost = buildCost(col, row, tool);
    return cost !== null && state.wood >= cost;
  }

  function build(col: number, row: number, tool: BuildTool = "wall", history: BuildHistoryEntry[] = []) {
    const plan = buildPlan(col, row, tool);
    if (!plan) return false;
    const { kind, cost } = plan;
    if (state.wood < cost) {
      state.notice = "Not enough timber.";
      return false;
    }
    const index = indexOf(col, row);
    const { label } = BUILD_ITEMS[kind];
    // Restoring the map also restores firing order after a salvage is undone.
    const structures = isWall(kind) ? null : new Map(state.structures);
    if (!history.length) state.buildHistory.push(history);
    history.push({ index, wall: state.walls.get(index), structures, cost });
    state.wood -= cost;
    if (plan.action === "salvage") {
      if (isWall(kind)) state.walls.delete(index);
      else state.structures.delete(index);
      state.notice = cost ? `${label} salvaged for ${-cost} timber.` : `${label} removed.`;
    } else if (plan.action === "upgrade") {
      state.structures.set(index, { ...plan.structure, level: plan.level });
      state.notice = `${label} upgraded to level ${plan.level}.`;
    } else if (isWall(kind)) {
      const { hp } = BUILD_ITEMS[kind];
      state.walls.set(index, { col, row, kind, hp, maxHp: hp });
      if (plan.action === "replace") state.notice = "Palisade replaced with a Bulwark.";
      else state.notice = plan.action === "repair" ? `${label} repaired.` : `${label} placed.`;
    } else {
      state.walls.delete(index);
      state.structures.set(index, { col, row, kind, level: 1, cooldown: 0 });
      state.notice = `${label} placed.`;
    }
    return true;
  }

  function undoBuild() {
    if (state.phase !== "day") return false;
    const history = state.buildHistory.pop();
    if (!history) return false;
    let cost = 0;
    for (const change of history.reverse()) {
      const { index, wall, structures } = change;
      if (structures) state.structures = structures;
      if (wall) state.walls.set(index, wall);
      else state.walls.delete(index);
      cost += change.cost;
    }
    state.wood += cost;
    state.notice = cost <= 0 ? "Salvage undone." : `Returned ${cost} timber.`;
    return true;
  }

  return { buildCost, canBuild, build, undoBuild };
}
