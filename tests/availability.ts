import assert from "node:assert/strict";
import {
  BEACON, BUILD_ITEMS, CAMPAIGN_LENGTH, DROPS, MATERIALS, RECIPES,
  createGame, planWave, type BuildKind
} from "../src/simulation/index.ts";

// Isolate drop timing from combat strength. Assume a full clear with no
// previous spending and ample timber; each recipe is considered separately.
const kinds = Object.keys(RECIPES) as BuildKind[];
function firstDawns(seed: number) {
  const game = createGame(seed);
  const { state } = game;
  state.wood = Infinity;
  const first = new Map<BuildKind, number>();
  for (state.wave = 1; state.wave <= CAMPAIGN_LENGTH; state.wave++) {
    for (const kind of kinds) {
      if (!first.has(kind) && game.canBuild(BEACON.col + 1, BEACON.row, kind)) first.set(kind, state.wave);
    }
    if (first.size === kinds.length) break;
    for (const foe of planWave(state)) {
      const drop = DROPS[foe.kind];
      if (drop) state.materials[drop.material] += drop.amount;
    }
  }
  return first;
}

const runs = Array.from({ length: 100 }, (_, seed) => firstDawns(seed));
console.log("First day with enough materials · 100 seeds · no spending, no Blood Moon");
console.table(kinds.map(kind => {
  const days = runs.map((run, seed) => {
    const day = run.get(kind);
    assert.ok(day, kind + " never affordable on seed " + seed);
    return day;
  });
  const { amount, material } = RECIPES[kind]!;
  return {
    tower: BUILD_ITEMS[kind].label, timber: BUILD_ITEMS[kind].cost,
    materials: amount + " " + MATERIALS[material].label,
    earliest: Math.min(...days), latest: Math.max(...days)
  };
}));
