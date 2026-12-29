import assert from "node:assert/strict";
import test from "node:test";
import { BEACON, COLS, DIFFICULTIES, FORT, type Difficulty, RIVER_COL, ROWS, createGame, indexOf } from "../src/simulation/index.ts";

test("the compact 16:9 map keeps the fort and exactly three usable river crossings", () => {
  assert.equal(COLS * 9, ROWS * 16);
  assert.equal(FORT.right - FORT.left + 1, 17);
  assert.equal(FORT.bottom - FORT.top + 1, 13);
  for (let seed = 0; seed < 100; seed++) {
    const game = createGame(seed);
    const crossings = Array.from({ length: ROWS }, (_, row) => row)
      .filter(row => !game.state.terrain.has(indexOf(RIVER_COL, row)));
    assert.equal(crossings.length, 3, "seed " + seed);
    for (const row of crossings) {
      for (const col of [RIVER_COL - 1, RIVER_COL, RIVER_COL + 1]) {
        assert.ok(game.canBuild(col, row, "wall"));
      }
    }
  }
});

function line(start: number, end: number, row: number) {
  return Array.from({ length: end - start + 1 }, (_, i) => ({ col: start + i, row }));
}

for (const level of Object.keys(DIFFICULTIES) as Difficulty[]) {
  test("guided switchback works for all first picks on " + level, () => {
    for (const seed of [42, 8, 20261228]) for (const relic of createGame(seed, level).state.offers) {
      const game = createGame(seed, level);
      const { state } = game;
      const { col, row } = BEACON;
      const initial = state.routes[0].distance;
      assert.ok(game.chooseRelic(relic));
      const crosses = (x: number, y: number) => state.routes[0].points.some(
        point => point.x === x + 0.5 && point.y === y + 0.5
      );
      assert.ok(crosses(col, row + 4));
      assert.ok(game.build(col, row + 4, "tower"));
      assert.ok(!crosses(col, row + 4));
      assert.ok(game.build(col - 2, row - 1, "mill"));
      assert.ok(game.buildRun(line(FORT.right - 3, FORT.right - 2, FORT.bottom), "wall"));
      assert.equal(state.routes[0].breaches, 1);
      assert.ok(game.undoBuild());
      assert.ok(game.buildRun(line(col + 1, FORT.right - 1, row + 4), "wall"));
      assert.ok(game.buildRun(line(col - 4, col, row + 2), "wall"));
      assert.ok(state.routes[0].distance > initial);
      assert.equal(state.routes[0].breaches, 0);
      const beforeBrazier = state.routes[0].distance;
      assert.ok(crosses(col + 1, row + 2));
      assert.ok(game.build(col + 1, row + 2, "ember"));
      assert.ok(!crosses(col + 1, row + 2));
      assert.equal(state.routes[0].distance, beforeBrazier + 2);
      assert.equal(state.routes[0].breaches, 0);
      assert.equal(state.wood, DIFFICULTIES[level].timber - 36);
      assert.ok(game.startNight());
      game.step(90);
      assert.equal(state.wave, 2);
      assert.equal(state.phase, "day");
      assert.equal(state.report?.damage, 0);
      const dawnBonus = level === "hard" ? 2 : level === "nightmare" ? 3 : 0;
      assert.equal(state.lastReward, 12 + 2 * (state.relics.harvest ?? 0) + dawnBonus);
      assert.equal(state.offers.length, 3);
      assert.deepEqual(state.materials, { iron: 2, fang: 4, aether: 0 });
      assert.ok(game.chooseRelic(state.offers[0]));
      const timber = state.wood;
      assert.ok(game.promote(col, row + 4, "a"));
      assert.equal(state.wood, timber - 6);
      const boltCell = indexOf(col, row + 4);
      assert.equal(state.structures.get(boltCell)?.level, 2);
      assert.equal(state.structures.get(boltCell)?.path, "a");
      assert.equal(state.materials.iron, 0);
      assert.ok(game.undoBuild());
      assert.equal(state.wood, timber);
      assert.equal(state.structures.get(boltCell)?.level, 1);
      assert.equal(state.materials.iron, 2);
    }
  });
}
