import test from "node:test";
import assert from "node:assert/strict";
import {
  BEACON, BUILD_ITEMS, RECIPES, createGame, type BuildKind
} from "../src/simulation/index.ts";

const col = BEACON.col + 1;
const row = BEACON.row;
const kinds = Object.keys(RECIPES) as BuildKind[];

test("advanced towers require both payments and cannot charge a failed build", () => {
  assert.equal(kinds.length, 4);
  for (const kind of kinds) {
    const game = createGame(42);
    const { state } = game;
    const { amount, material } = RECIPES[kind]!;
    const { cost } = BUILD_ITEMS[kind];
    for (const [timber, stock] of [[cost, amount - 1], [cost - 1, amount]]) {
      state.wood = timber;
      state.materials[material] = stock;
      assert.equal(game.buildCost(col, row, kind), cost);
      assert.equal(game.canBuild(col, row, kind), false);
      assert.equal(game.build(col, row, kind), false);
      assert.equal(state.wood, timber);
      assert.equal(state.materials[material], stock);
      assert.equal(state.structures.size, 0);
      assert.equal(state.buildHistory.length, 0);
    }
  }
});

test("recipes charge once, even with upgrades; undo restores both costs, salvage only timber", () => {
  for (const kind of kinds) {
    const game = createGame(42);
    const { state } = game;
    const { amount, material } = RECIPES[kind]!;
    const { cost } = BUILD_ITEMS[kind];
    const wood = state.wood;
    state.materials[material] = amount;
    assert.ok(game.canBuild(col, row, kind));
    assert.ok(game.build(col, row, kind));
    assert.equal(state.wood, wood - cost);
    assert.equal(state.materials[material], 0);
    assert.equal(game.canBuild(col + 1, row, kind), false);
    assert.ok(game.build(col, row, "upgrade"));
    assert.ok(game.build(col, row, "salvage"));
    assert.equal(state.materials[material], 0);
    assert.ok(game.undoBuild());
    assert.ok(game.undoBuild());
    assert.equal(state.materials[material], 0);
    assert.ok(game.undoBuild());
    assert.equal(state.wood, wood);
    assert.equal(state.materials[material], amount);
    assert.equal(state.structures.size, 0);
  }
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
  assert.equal(state.wood, 101);
  assert.deepEqual(state.materials, { iron: 99, fang: 99, aether: 99 });
  assert.equal(state.structures.size, 0);
  assert.equal(state.buildHistory.length, 0);
});
