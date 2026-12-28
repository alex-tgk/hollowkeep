import { BEACON_CELL, inBounds, indexOf } from "./cells.ts";
import type { BuildHistoryEntry, BuildKind, BuildTool, GameState, Structure, Wall } from "./model.ts";
import { constructionCost, MATERIALS } from "./materials.ts";
import { isRetiredTower, isTowerKind, PATHS, type PathOption } from "./paths.ts";
import { BUILD_ITEMS, SPAWNS } from "./rules.ts";
import { BRACING_HP } from "./strategy.ts";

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
  if (tool !== "upgrade" || isRetiredTower(kind) || !item.range || level > UPGRADE_COSTS.length) return null;
  return { action: "upgrade", structure, kind, cost: UPGRADE_COSTS[level - 1], level: level + 1 };
}

function isBuildKind(tool: BuildTool): tool is BuildKind {
  return Object.hasOwn(BUILD_ITEMS, tool);
}

function isWall(kind: BuildKind): kind is Wall["kind"] {
  return kind === "wall" || kind === "bulwark";
}

export function createEngineering(state: GameState) {
  function canEdit(col: number, row: number) {
    return state.phase === "day" && Number.isInteger(col) && Number.isInteger(row) && inBounds(col, row);
  }

  function buildPlan(col: number, row: number, tool: BuildTool): BuildPlan | null {
    if (!canEdit(col, row) || isRetiredTower(tool)) return null;
    if (state.expert && tool === "salvage") return null;
    const index = indexOf(col, row);
    if (state.terrain.has(index)) return null;
    const structure = state.structures.get(index);
    if (structure) return structurePlan(structure, tool);
    const wall = state.walls.get(index);
    // A damaged wall, even rubble, cannot be restored by upgrading or building over it.
    if (state.expert && wall && wall.hp < wall.maxHp) return null;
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
    return { action: "place", kind: tool, cost: item.cost };
  }

  function buildCost(col: number, row: number, tool: BuildTool = "wall") {
    return buildPlan(col, row, tool)?.cost ?? null;
  }

  function canBuild(col: number, row: number, tool: BuildTool = "wall") {
    const plan = buildPlan(col, row, tool);
    return !!plan && state.wood >= plan.cost &&
      (plan.action !== "place" || !constructionCost(state, plan.kind)?.missing);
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
    const recipe = plan.action === "place" ? constructionCost(state, kind) : undefined;
    if (recipe?.missing) {
      state.notice = `Need ${recipe.missing} more ${MATERIALS[recipe.material].label}.`;
      return false;
    }
    const { label } = BUILD_ITEMS[kind];
    // Restoring the map also restores firing order after a salvage is undone.
    const structures = isWall(kind) ? null : new Map(state.structures);
    if (!history.length) state.buildHistory.push(history);
    const materials = recipe ? { ...state.materials } : undefined;
    history.push({ index, wall: state.walls.get(index), structures, cost, materials });
    if (recipe) state.materials[recipe.material] -= recipe.amount;
    state.wood -= cost;
    if (plan.action === "salvage") {
      if (isWall(kind)) state.walls.delete(index);
      else state.structures.delete(index);
      state.notice = cost ? `${label} salvaged for ${-cost} timber.` : `${label} removed.`;
    } else if (plan.action === "upgrade") {
      state.structures.set(index, { ...plan.structure, level: plan.level });
      state.notice = `${label} upgraded to level ${plan.level}.`;
    } else if (isWall(kind)) {
      const braced = kind === "bulwark" && state.research.has("reinforce");
      const hp = BUILD_ITEMS[kind].hp + (braced ? BRACING_HP : 0);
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

  function commitTowerChange(
    index: number, tower: Structure, timber: number, recipe?: Pick<PathOption, "material" | "cost">
  ) {
    state.buildHistory.push([{
      index, wall: state.walls.get(index), structures: new Map(state.structures),
      cost: timber, materials: recipe ? { ...state.materials } : undefined
    }]);
    state.wood -= timber;
    if (recipe) state.materials[recipe.material] -= recipe.cost;
    state.structures.set(index, tower);
  }

  function specialize(col: number, row: number, path: "a" | "b"): boolean {
    if (!canEdit(col, row) || (path !== "a" && path !== "b")) return false;
    const index = indexOf(col, row);
    const structure = state.structures.get(index);
    if (!structure || !isTowerKind(structure.kind) || isRetiredTower(structure.kind) || structure.path) return false;
    const recipe = PATHS[structure.kind][path];
    if (state.materials[recipe.material] < recipe.cost) {
      state.notice = `Not enough ${recipe.material}.`;
      return false;
    }

    commitTowerChange(index, { ...structure, path }, 0, recipe);
    state.notice = `${BUILD_ITEMS[structure.kind].label} specialized: ${recipe.label}.`;
    return true;
  }

  function promote(col: number, row: number, path?: Structure["path"]): boolean {
    if (!canEdit(col, row) || (path !== undefined && path !== "a" && path !== "b")) return false;
    const index = indexOf(col, row);
    const structure = state.structures.get(index);
    if (!structure || !isTowerKind(structure.kind) || isRetiredTower(structure.kind) || (path && structure.path)) return false;

    const plan = structurePlan(structure, "upgrade");
    const upgrade = plan?.action === "upgrade" ? plan : null;
    const recipe = path ? PATHS[structure.kind][path] : undefined;
    if (!upgrade && !recipe) return false;
    const timber = upgrade?.cost ?? 0;
    if (state.wood < timber || (recipe && state.materials[recipe.material] < recipe.cost)) return false;

    const level = upgrade?.level ?? structure.level;
    const tower = { ...structure, level };
    if (path) tower.path = path;
    commitTowerChange(index, tower, timber, recipe);
    const label = BUILD_ITEMS[structure.kind].label;
    if (upgrade && recipe) state.notice = `${label} promoted to level ${level}: ${recipe.label}.`;
    else if (upgrade) state.notice = `${label} upgraded to level ${level}.`;
    else if (recipe) state.notice = `${label} specialized: ${recipe.label}.`;
    return true;
  }

  function undoBuild() {
    if (state.phase !== "day") return false;
    const history = state.buildHistory.pop();
    if (!history) return false;
    let cost = 0;
    for (const change of history.reverse()) {
      const { index, wall, structures, materials } = change;
      if (structures) state.structures = structures;
      if (materials) Object.assign(state.materials, materials);
      if (wall) state.walls.set(index, wall);
      else state.walls.delete(index);
      cost += change.cost;
    }
    state.wood += cost;
    if (history[0].materials) state.notice = cost ? "Timber and materials returned." : "Specialization undone.";
    else state.notice = cost <= 0 ? "Salvage undone." : `Returned ${cost} timber.`;
    return true;
  }

  return { buildCost, canBuild, build, specialize, promote, undoBuild };
}
