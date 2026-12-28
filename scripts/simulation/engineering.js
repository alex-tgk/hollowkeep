(() => {
  "use strict";

  const rules = window.FortSimulation;
  const { BUILD_ITEMS, SPAWNS } = rules;
  const UPGRADE_COSTS = [6, 10];

  function structurePlan(structure, tool) {
    const { kind, level = 1 } = structure;
    const item = BUILD_ITEMS[kind];
    if (tool === "salvage") {
      const spent = UPGRADE_COSTS.slice(0, level - 1).reduce((sum, cost) => sum + cost, item.cost);
      return { kind, cost: -Math.floor(spent / 2) };
    }
    if (tool !== "upgrade" || !item.range || level > UPGRADE_COSTS.length) return null;
    return { kind, cost: UPGRADE_COSTS[level - 1], level: level + 1 };
  }

  function createEngineering(state) {
    const { indexOf, inBounds, BEACON_CELL } = rules;
    const spawnCells = new Set(SPAWNS.map(({ col, row }) => indexOf(col, row)));

    function buildPlan(col, row, kind) {
      if (state.phase !== "day" || !Number.isInteger(col) || !Number.isInteger(row) ||
          !inBounds(col, row)) {
        return null;
      }
      const index = indexOf(col, row);
      if (state.terrain?.has(index)) return null;
      const structure = state.structures.get(index);
      if (structure) return structurePlan(structure, kind);
      const wall = state.walls.get(index);
      if (wall && kind === "salvage") {
        const refund = wall.hp > 0 ? Math.floor(BUILD_ITEMS[wall.kind].cost / 2) : 0;
        return { kind: wall.kind, cost: refund ? -refund : 0 };
      }
      if (wall?.kind === "wall" && (kind === "upgrade" || kind === "bulwark")) {
        return { kind: "bulwark", cost: BUILD_ITEMS.bulwark.cost, replace: true };
      }
      if (index === BEACON_CELL || spawnCells.has(index) || !Object.hasOwn(BUILD_ITEMS, kind)) {
        return null;
      }
      if (wall && (kind === "wall" || wall.kind === kind)) {
        if (wall.hp >= wall.maxHp) return null;
        return { kind: wall.kind, cost: BUILD_ITEMS[wall.kind].repairCost, repair: true };
      }
      const item = BUILD_ITEMS[kind];
      if (wall?.hp > 0 && kind !== "bulwark") return null;
      if (item.limit) {
        const built = [...state.structures.values()].filter(structure => structure.kind === kind);
        if (built.length >= item.limit) return null;
      }
      if (item.spacing && !hasRoomForTower(col, row, item.spacing)) return null;
      return { kind, cost: item.cost, repair: false };
    }

    function buildCost(col, row, kind = "wall") {
      return buildPlan(col, row, kind)?.cost ?? null;
    }

    function hasRoomForTower(col, row, spacing) {
      for (const structure of state.structures.values()) {
        if (structure.kind === "tower" && Math.hypot(col - structure.col, row - structure.row) < spacing) {
          return false;
        }
      }
      return true;
    }

    function canBuild(col, row, kind = "wall") {
      const cost = buildCost(col, row, kind);
      return cost !== null && state.wood >= cost;
    }

    function build(col, row, tool = "wall", history = []) {
      const plan = buildPlan(col, row, tool);
      if (!plan) return false;
      const { kind, cost, repair, level } = plan;
      if (state.wood < cost) {
        state.notice = "Not enough timber.";
        return false;
      }
      const index = indexOf(col, row);
      const item = BUILD_ITEMS[kind];
      // Restoring the map also restores firing order after a salvage is undone.
      const structures = item.hp ? null : new Map(state.structures);
      if (!history.length) state.buildHistory.push(history);
      history.push({ index, wall: state.walls.get(index), structures, cost });
      state.wood -= cost;
      if (tool === "salvage") {
        if (item.hp) state.walls.delete(index);
        else state.structures.delete(index);
        state.notice = cost ? `${item.label} salvaged for ${-cost} timber.` : `${item.label} removed.`;
      } else if (tool === "upgrade" && !plan.replace) {
        state.structures.set(index, { ...state.structures.get(index), level });
        state.notice = `${item.label} upgraded to level ${level}.`;
      } else if (item.hp) {
        state.walls.set(index, { col, row, kind, hp: item.hp, maxHp: item.hp });
        if (plan.replace) state.notice = "Palisade replaced with a Bulwark.";
        else state.notice = repair ? `${item.label} repaired.` : `${item.label} placed.`;
      } else {
        state.walls.delete(index);
        state.structures.set(index, { col, row, kind, level: 1, cooldown: 0 });
        state.notice = `${item.label} placed.`;
      }
      return true;
    }

    function undoBuild() {
      if (state.phase !== "day" || !state.buildHistory.length) return false;
      let cost = 0;
      for (const change of state.buildHistory.pop().reverse()) {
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

  Object.assign(rules, { createEngineering, UPGRADE_COSTS });
})();
