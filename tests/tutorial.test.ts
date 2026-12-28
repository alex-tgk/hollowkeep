import assert from "node:assert/strict";
import test from "node:test";
import { BEACON, COLS, FORT, RIVER_COL, ROWS, createGame, indexOf } from "../src/simulation/index.ts";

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

test("every starting relic lets the player finish the guided switchback and reach dawn", () => {
  for (const relic of createGame(42, "casual").state.offers) {
    const game = createGame(42, "casual");
    const { state } = game;
    const { col, row } = BEACON;
    const initial = state.routes[0].distance;
    assert.ok(game.chooseRelic(relic));
    assert.ok(game.buildRun(line(FORT.right - 3, FORT.right - 2, FORT.bottom), "wall"));
    assert.equal(state.routes[0].breaches, 1);
    assert.ok(game.undoBuild());
    assert.ok(game.buildRun(line(col, FORT.right - 1, row + 4), "wall"));
    assert.ok(game.buildRun(line(FORT.left + 1, col + 2, row + 2), "wall"));
    assert.ok(state.routes[0].distance > initial);
    assert.equal(state.routes[0].breaches, 0);
    assert.ok(game.build(col + 2, row + 1, "tower"));
    assert.ok(game.build(col + 1, row + 3, "ember"));
    assert.equal(state.wood, 7);
    assert.ok(game.startNight());
    game.step(90);
    assert.equal(state.wave, 2);
    assert.equal(state.phase, "day");
    assert.equal(state.offers.length, 3);
  }
});
