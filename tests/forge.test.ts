import assert from "node:assert/strict";
import test from "node:test";
import { BEACON, BUILD_ITEMS, COLS, FORT, UPGRADE_COSTS, createGame, indexOf } from "../src/simulation/index.ts";
import { isRetiredTower, PATHS, type TowerKind } from "../src/simulation/paths.ts";

const col = BEACON.col + 1;
const row = BEACON.row;
const cell = indexOf(col, row);
const stock = { iron: 12, fang: 12, aether: 12 };

test("adjacent bolt towers can forge separate paths, locked until undo", () => {
  const game = createGame(42);
  const { state } = game;
  state.materials = { ...stock };
  assert.ok(game.build(col, row, "tower"));
  assert.equal(game.canBuild(col, row, "tower"), false);
  assert.equal(game.buildCost(col + 1, row, "tower"), BUILD_ITEMS.tower.cost);
  assert.ok(game.build(col + 1, row, "tower"));
  assert.ok(game.specialize(col, row, "a"));
  const remaining = { ...state.materials };
  assert.equal(game.specialize(col, row, "a"), false);
  assert.equal(game.specialize(col, row, "b"), false);
  assert.deepEqual(state.materials, remaining);
  assert.ok(game.specialize(col + 1, row, "b"));
  assert.equal(state.structures.get(cell)?.path, "a");
  assert.equal(state.structures.get(cell + 1)?.path, "b");
  assert.ok(game.undoBuild());
  assert.deepEqual(state.materials, remaining);
  assert.equal(state.structures.get(cell + 1)?.path, undefined);
  assert.ok(game.undoBuild());
  assert.deepEqual(state.materials, stock);
  assert.ok(game.specialize(col, row, "b"));
});

test("every weapon and ward can specialize at each rank for its quoted material alone", () => {
  for (const kind of (Object.keys(PATHS) as TowerKind[]).filter(kind => !isRetiredTower(kind))) {
    for (const path of ["a", "b"] as const) {
      const { cost, material } = PATHS[kind][path];
      const game = createGame(12);
      const { state } = game;
      state.materials = { iron: 100, fang: 100, aether: 100 };
      assert.ok(game.build(col, row, kind));
      for (let rank = 1; rank <= 3; rank++) {
        const before = state.structures.get(cell);
        assert.equal(before?.level, rank);
        state.wood = 0;
        state.materials = { ...stock, [material]: cost - 1 };
        assert.equal(game.specialize(col, row, path), false);
        assert.deepEqual(state.materials, { ...stock, [material]: cost - 1 });
        assert.equal(state.structures.get(cell)?.path, undefined);

        state.materials[material] = cost;
        assert.ok(game.specialize(col, row, path), `${kind} ${path} rank ${rank}`);
        assert.deepEqual(state.materials, { ...stock, [material]: 0 });
        assert.equal(state.wood, 0);
        assert.deepEqual(state.structures.get(cell), { ...before, path });
        assert.ok(game.undoBuild());
        assert.deepEqual(state.materials, { ...stock, [material]: cost });
        assert.deepEqual(state.structures.get(cell), before);

        if (rank < 3) {
          state.wood = UPGRADE_COSTS[rank - 1];
          assert.ok(game.build(col, row, "upgrade"));
        }
      }
    }
  }
});

test("timber upgrades preserve a path and salvage only refunds timber", () => {
  const game = createGame(22);
  const { state } = game;
  const startWood = state.wood;
  state.materials = { ...stock };
  assert.ok(game.build(col, row, "frost"));
  assert.ok(game.specialize(col, row, "b"));
  const spent = { ...state.materials };
  for (const price of UPGRADE_COSTS) {
    assert.equal(game.buildCost(col, row, "upgrade"), price);
    assert.ok(game.build(col, row, "upgrade"));
    assert.equal(state.structures.get(cell)?.path, "b");
  }
  assert.equal(game.build(col, row, "upgrade"), false);
  const total = UPGRADE_COSTS.reduce((sum, price) => sum + price, BUILD_ITEMS.frost.cost);
  assert.ok(game.build(col, row, "salvage"));
  assert.equal(state.structures.has(cell), false);
  assert.equal(state.wood, startWood - total + Math.floor(total / 2));
  assert.deepEqual(state.materials, spent);

  assert.ok(game.undoBuild());
  assert.equal(state.structures.get(cell)?.path, "b");
  assert.equal(state.structures.get(cell)?.level, 3);
  assert.equal(state.wood, startWood - total);
  assert.deepEqual(state.materials, spent);
});

test("forge rejects invalid cells, mills, walls and nighttime actions; reset clears the forge", () => {
  const game = createGame(91);
  const { state } = game;
  const opening = { ...state.materials };
  state.materials = { ...stock };
  assert.equal(game.specialize(col, row, "a"), false);
  assert.ok(game.build(col, row, "tower"));
  assert.ok(game.build(col + 1, row, "mill"));
  assert.equal(game.specialize(col + 1, row, "a"), false);
  assert.equal(game.specialize(FORT.left, FORT.top, "a"), false);
  assert.equal(game.specialize(col + COLS, row - 1, "b"), false);
  assert.equal(game.specialize(col + 0.5, row - 0.5 / COLS, "a"), false);
  assert.deepEqual(state.materials, stock);
  assert.equal(state.buildHistory.length, 2);

  assert.ok(game.chooseRelic(state.offers[0]));
  assert.ok(game.startNight());
  const atNight = { ...state.materials };
  assert.equal(game.specialize(col, row, "a"), false);
  assert.deepEqual(state.materials, atNight);
  assert.equal(state.buildHistory.length, 0);

  game.reset(91);
  assert.ok(game.build(col, row, "tower"));
  state.materials = { ...stock };
  assert.ok(game.specialize(col, row, "a"));
  game.reset(91);
  assert.deepEqual(state.materials, opening);
  assert.equal(state.structures.size, 0);
  assert.equal(game.undoBuild(), false);
});
