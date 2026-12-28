import assert from "node:assert/strict";
import test from "node:test";
import { BEACON, PATHS, UPGRADE_COSTS, createGame, indexOf } from "../src/simulation/index.ts";

const col = BEACON.col + 1;
const row = BEACON.row;
const cell = indexOf(col, row);

function boltTower(expert = false) {
  const game = createGame(42, "casual", expert);
  game.state.materials = { iron: 25, fang: 25, aether: 25 };
  assert.ok(game.build(col, row, "tower"));
  return game;
}

test("a specialized promotion spends timber and materials in one undoable transaction", () => {
  const game = boltTower(true);
  const before = structuredClone(game.state);
  const recipe = PATHS.tower.a;

  assert.ok(game.promote(col, row, "a"));
  assert.equal(game.state.wood, before.wood - UPGRADE_COSTS[0]);
  assert.equal(game.state.materials[recipe.material], before.materials[recipe.material] - recipe.cost);
  assert.deepEqual(game.state.structures.get(cell), { ...before.structures.get(cell), level: 2, path: "a" });
  assert.equal(game.state.buildHistory.length, before.buildHistory.length + 1);

  assert.ok(game.undoBuild());
  assert.equal(game.state.wood, before.wood);
  assert.deepEqual(game.state.materials, before.materials);
  assert.deepEqual(game.state.structures, before.structures);
  assert.deepEqual(game.state.buildHistory, before.buildHistory);
});

test("ordinary promotions stay unbound or preserve the existing path", () => {
  const game = boltTower();
  const { state } = game;
  const stock = { ...state.materials };
  assert.ok(game.promote(col, row));
  assert.equal(state.structures.get(cell)?.level, 2);
  assert.equal(state.structures.get(cell)?.path, undefined);
  assert.deepEqual(state.materials, stock);

  assert.ok(game.specialize(col, row, "b"));
  const bound = structuredClone(state);
  assert.equal(game.promote(col, row, "a"), false);
  assert.equal(game.promote(col, row, "b"), false);
  assert.deepEqual(state, bound);
  assert.ok(game.promote(col, row));
  assert.equal(state.wood, bound.wood - UPGRADE_COSTS[1]);
  assert.deepEqual(state.materials, bound.materials);
  assert.equal(state.structures.get(cell)?.level, 3);
  assert.equal(state.structures.get(cell)?.path, "b");
});

test("legacy rank III towers bind a path without spending timber", () => {
  const game = boltTower();
  const { state } = game;
  assert.ok(game.build(col, row, "upgrade"));
  assert.ok(game.build(col, row, "upgrade"));
  state.wood = 0;
  const before = structuredClone(state);
  assert.equal(game.promote(col, row), false);
  assert.deepEqual(state, before);
  assert.ok(game.promote(col, row, "b"));
  assert.equal(state.structures.get(cell)?.level, 3);
  assert.equal(state.structures.get(cell)?.path, "b");
  assert.equal(state.wood, 0);
  assert.ok(game.undoBuild());
  assert.deepEqual(state.structures, before.structures);
  assert.deepEqual(state.materials, before.materials);
  assert.equal(state.wood, 0);
});

test("promotion failures leave all resources and undo history untouched", () => {
  const game = boltTower();
  const { state } = game;
  assert.ok(game.build(col + 1, row, "snare"));
  const fails = (x: number, y: number, path?: "a" | "b") => {
    const before = structuredClone(state);
    assert.equal(game.promote(x, y, path), false);
    assert.deepEqual(state, before);
  };

  state.wood = UPGRADE_COSTS[0] - 1;
  fails(col, row);
  fails(col, row, "a");
  state.wood = UPGRADE_COSTS[0];
  const recipe = PATHS.tower.a;
  state.materials[recipe.material] = recipe.cost - 1;
  fails(col, row, "a");
  state.materials[recipe.material] = recipe.cost;
  fails(col + 1, row, "a");
  fails(col + 2, row);
  fails(col + 0.5, row, "a");
  fails(col, row, "c" as "a");
  assert.ok(game.chooseRelic(state.offers[0]));
  assert.ok(game.startNight());
  fails(col, row);
  fails(col, row, "a");
});
