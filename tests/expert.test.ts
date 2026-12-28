import assert from "node:assert/strict";
import test from "node:test";
import { BUILD_ITEMS, FORT, createGame, createStrategy, indexOf } from "../src/simulation/index.ts";

const { right: col, top: row } = FORT;
const corner = indexOf(col, row);

test("Expert makes every salvage target unavailable without losing upgrades or daytime undo", () => {
  const game = createGame(42, "normal", true);
  const { state } = game;
  assert.ok(game.build(10, 6, "tower"));
  assert.ok(game.build(11, 6, "mill"));
  assert.ok(game.build(12, 6, "bulwark"));
  assert.ok(game.build(10, 6, "upgrade"));
  const wood = state.wood;
  const entries = state.buildHistory.length;
  for (const [x, y] of [[10, 6], [11, 6], [12, 6], [col, row]]) {
    assert.equal(game.buildCost(x, y, "salvage"), null);
    assert.equal(game.canBuild(x, y, "salvage"), false);
    assert.equal(game.build(x, y, "salvage"), false);
  }
  assert.equal(state.wood, wood);
  assert.equal(state.buildHistory.length, entries);
  assert.ok(game.undoBuild());
  assert.equal(state.structures.get(indexOf(10, 6))?.level, 1);
  game.reset(42, "normal", false);
  assert.ok(game.build(col, row, "salvage"));
});

test("Expert leaves damaged walls and breaches alone, even inside a drag", () => {
  for (const tool of ["wall", "bulwark"] as const) {
    const game = createGame(42, "hard", true);
    const { state } = game;
    assert.ok(game.build(11, 6, tool));
    const wall = state.walls.get(indexOf(11, 6))!;
    const wood = state.wood;
    for (const damage of [1, wall.maxHp]) {
      wall.hp = wall.maxHp - damage;
      for (const action of ["wall", "bulwark", "upgrade", "tower", "mill"] as const) {
        assert.equal(game.buildCost(11, 6, action), null);
        assert.equal(game.canBuild(11, 6, action), false);
        assert.equal(game.build(11, 6, action), false);
      }
      assert.ok(game.buildRun([10, 11, 12].map(col => ({ col, row: 6 })), tool));
      assert.equal(state.wood, wood - 2 * BUILD_ITEMS[tool].cost);
      assert.equal(state.walls.get(indexOf(11, 6))?.hp, wall.maxHp - damage);
      assert.ok(game.undoBuild());
      assert.equal(state.wood, wood);
      assert.equal(state.walls.get(indexOf(11, 6)), wall);
    }
  }
});

test("Expert replaces Stonemasons with Steel bracing, only affecting new Bulwarks", () => {
  const game = createGame(42, "hard", true);
  const { state } = game;
  const { dawn } = createStrategy(state);
  assert.ok(game.build(11, 6, "bulwark"));
  const wall = state.walls.get(indexOf(11, 6))!;
  wall.hp = 1;
  state.wave = 7;
  dawn();
  assert.deepEqual(state.choices.map(choice => choice.id), ["reinforce", "sanctuary"]);
  assert.equal(game.chooseResearch("mend"), false);
  assert.ok(game.chooseResearch("reinforce"));
  assert.ok(game.build(col, row, "upgrade"));
  assert.ok(game.build(12, 6, "bulwark"));
  for (const cell of [corner, indexOf(12, 6)]) {
    const braced = state.walls.get(cell)!;
    assert.equal(braced.hp, BUILD_ITEMS.bulwark.hp + 40);
    assert.equal(braced.maxHp, braced.hp);
  }
  state.wave++;
  dawn();
  assert.equal(wall.hp, 1);
  assert.equal(wall.maxHp, BUILD_ITEMS.bulwark.hp);
});

test("standard runs keep dawn repairs and paid repairs", () => {
  const game = createGame(42);
  const { state } = game;
  const { dawn } = createStrategy(state);
  state.wave = 7;
  dawn();
  assert.ok(game.chooseResearch("mend"));
  state.walls.get(corner)!.hp = 1;
  state.wave++;
  dawn();
  assert.equal(state.walls.get(corner)?.hp, 41);
  assert.ok(game.build(col, row, "wall"));
  assert.equal(state.walls.get(corner)?.hp, BUILD_ITEMS.wall.hp);
});
