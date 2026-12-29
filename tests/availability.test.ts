import test from "node:test";
import assert from "node:assert/strict";
import {
  BEACON, BUILD_ITEMS, PATHS, TOWER_UNLOCKS, UPGRADE_COSTS, createGame, indexOf, towerLocked, towerUnlockNight
} from "../src/simulation/index.ts";

const col = BEACON.col + 1;
const row = BEACON.row;
const cell = indexOf(col, row);
const schedule = { repeater: 2, sky: 4, storm: 7, prism: 10 } as const;
const kinds = Object.keys(schedule) as (keyof typeof schedule)[];

test("advanced towers unlock at the agreed dawn and cost only timber", () => {
  assert.deepEqual(TOWER_UNLOCKS, schedule);
  assert.equal(towerUnlockNight("tower"), 1);
  for (const kind of kinds) {
    const game = createGame(42);
    const { state } = game;
    const night = schedule[kind];
    const { cost } = BUILD_ITEMS[kind];
    state.wood = cost;
    state.wave = night - 1;
    const beforeUnlock = structuredClone(state);
    assert.equal(towerLocked(state, kind), true);
    assert.equal(game.buildCost(col, row, kind), null);
    assert.equal(game.canBuild(col, row, kind), false);
    assert.equal(game.build(col, row, kind), false);
    assert.deepEqual(state, beforeUnlock);

    state.wave = night;
    assert.equal(towerLocked(state, kind), false);
    assert.equal(game.buildCost(col, row, kind), cost);
    assert.ok(game.canBuild(col, row, kind));
    state.wood--;
    assert.equal(game.canBuild(col, row, kind), false);
    assert.equal(game.build(col, row, kind), false);
    assert.equal(state.wood, cost - 1);
    state.wood++;
    assert.ok(game.build(col, row, kind));
    assert.equal(state.wood, 0);
    assert.deepEqual(state.materials, { iron: 0, fang: 0, aether: 0 });
    assert.ok(game.undoBuild());
    assert.equal(state.wood, cost);
    assert.equal(state.structures.size, 0);
  }
});

test("an early tower from an older run can still promote or salvage", () => {
  const game = createGame(42);
  const { state } = game;
  state.wave = towerUnlockNight("sky");
  assert.ok(game.build(col, row, "sky"));
  state.wave -= 1; // Older rules could award a tower before the new milestone.
  const wood = state.wood;
  const { material, cost } = PATHS.sky.a;
  assert.equal(game.promote(col, row, "a"), false); // Materials still apply to specialties.
  state.materials[material] = cost;
  assert.ok(game.promote(col, row, "a"));
  assert.equal(state.wood, wood - UPGRADE_COSTS[0]);
  assert.equal(state.materials[material], 0);
  assert.equal(state.structures.get(cell)?.path, "a");
  assert.ok(game.undoBuild());
  assert.equal(state.wood, wood);
  assert.equal(state.materials[material], cost);
  assert.ok(game.build(col, row, "salvage"));
  assert.equal(state.structures.has(cell), false);
  assert.ok(game.undoBuild());
  assert.equal(state.structures.get(cell)?.kind, "sky");
});

test("retired Cannon and Venom cannot be placed even with ample stock", () => {
  const game = createGame(42);
  const { state } = game;
  state.wood = 101;
  state.materials = { iron: 99, fang: 99, aether: 99 };
  for (const kind of ["cannon", "venom"] as const) {
    assert.equal(game.buildCost(col, row, kind), null);
    assert.equal(game.canBuild(col, row, kind), false);
    assert.equal(game.build(col, row, kind), false);
  }
  assert.equal(state.structures.size, 0);
  assert.equal(state.buildHistory.length, 0);
  assert.equal(state.wood, 101);
  assert.deepEqual(state.materials, { iron: 99, fang: 99, aether: 99 });
});
