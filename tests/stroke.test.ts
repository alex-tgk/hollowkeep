import assert from "node:assert/strict";
import test from "node:test";
import { createGame, wallStroke } from "../src/simulation/index.ts";

function point(x: number, y: number) {
  return { x, y, col: Math.floor(x), row: Math.floor(y) };
}

test("a vertical drag near a column edge stays vertical, including in reverse", () => {
  const a = point(10.92, 6.2);
  const b = point(11.08, 7.42);
  assert.deepEqual(wallStroke(a, b).tiles, [{ col: 10, row: 6 }, { col: 10, row: 7 }]);
  assert.deepEqual(wallStroke(b, a).tiles, [{ col: 11, row: 7 }, { col: 11, row: 6 }]);
  assert.equal(wallStroke(a, point(12.4, 7.65), "y").axis, "y");
  assert.equal(wallStroke(a, point(14.4, 7.65), "y").axis, "x");
});

test("fast horizontal and vertical strokes fill skipped tiles and undo together", () => {
  const game = createGame(42);
  for (const tool of ["wall", "bulwark"] as const) {
    const original = game.state.wood;
    for (const end of [point(10, 4), point(18, 4), point(18, 12)]) {
      const start = end.row === 12 ? point(18, 4) : point(end.col === 10 ? 18 : 10, 4);
      const { tiles } = wallStroke(start, end);
      assert.equal(tiles.length, 9);
      assert.ok(game.buildRun(tiles, tool));
      assert.equal(game.state.wood, original - (tool === "wall" ? 9 : 36));
      assert.ok(game.undoBuild());
      assert.equal(game.state.wood, original);
    }
  }
});
