import assert from "node:assert/strict";
import { BEACON, BUILD_ITEMS, TOWER_UNLOCKS, createGame, type BuildKind } from "../src/simulation/index.ts";

// The gate is a milestone, not a drop ceiling: check legal placement on
// 100 seeds with empty material inventories and just enough timber.
const kinds = Object.entries(TOWER_UNLOCKS) as [BuildKind, number][];
console.log("Milestone tower availability · 100 seeds · no materials");
console.table(kinds.map(([kind, night]) => {
  const { cost, label } = BUILD_ITEMS[kind];
  const col = BEACON.col + 1;
  const row = BEACON.row;
  for (let seed = 0; seed < 100; seed++) {
    const game = createGame(seed);
    const { state } = game;
    state.wood = cost;
    state.wave = night - 1;
    assert.equal(game.canBuild(col, row, kind), false, label + " unlocked early on seed " + seed);
    state.wave = night;
    assert.ok(game.canBuild(col, row, kind), label + " unavailable at unlock on seed " + seed);
  }
  return { tower: label, timber: cost, after: "Night " + (night - 1) };
}));
