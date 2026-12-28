import assert from "node:assert/strict";
import test from "node:test";
import {
  BEACON_CELL, BUILD_ITEMS, CELLS, ENEMY_TYPES, FORT, SPAWNS, createBattlefield,
  createGame, indexOf, makeTerrain, type GameState, type Point, type Wall
} from "../src/simulation/index.ts";

const seeds = [...Array.from({ length: 32 }, (_, i) => i), 123456789, "daily-2026-12-28"];
const gate = [FORT.right - 3, FORT.right - 2].map(col => ({ col, row: FORT.bottom }));
const pointCell = ({ x, y }: Point) => indexOf(Math.floor(x), Math.floor(y));

// Independent shortest-path check: an intact wall is never a valid shortcut.
function openDistances({ terrain, walls }: GameState) {
  const queue = [BEACON_CELL];
  const distance = new Map([[BEACON_CELL, 0]]);
  for (const cell of queue) {
    for (const next of CELLS[cell].adjacent) {
      if (terrain.has(next) || walls.has(next) || distance.has(next)) continue;
      distance.set(next, (distance.get(cell) ?? 0) + 1);
      queue.push(next);
    }
  }
  return distance;
}

test("each seeded starter map has a repeatable open route from every spawn", () => {
  for (const seed of seeds) {
    const game = createGame(seed);
    const { state } = game;
    assert.deepEqual(state.terrain, makeTerrain(seed));
    const distances = openDistances(state);
    assert.equal(distances.size + state.terrain.size + state.walls.size, CELLS.length);
    state.approaches = SPAWNS.map(spawn => ({ ...spawn, count: 1 }));
    const routes = game.previewRoutes();
    assert.equal(routes.length, SPAWNS.length);
    for (const [i, route] of routes.entries()) {
      const { col, row, label } = SPAWNS[i];
      const path = route.points.map(pointCell);
      assert.equal(route.label, label);
      assert.equal(path[0], indexOf(col, row));
      assert.equal(path.at(-1), BEACON_CELL);
      assert.equal(route.breaches, 0);
      assert.equal(route.distance, path.length - 1);
      for (const [step, cell] of path.entries()) {
        assert.equal(distances.get(cell), route.distance - step, `seed ${seed}: ${label} step ${step}`);
        if (step) assert.ok(CELLS[path[step - 1]].adjacent.includes(cell));
      }
    }
  }
});

test("gate previews cannot change live paths; one undo reopens a whole wall stroke", () => {
  for (const seed of seeds) {
    const game = createGame(seed);
    const { state } = game;
    const original = new Map(state.walls);
    const startWood = state.wood;
    state.approaches = SPAWNS.map(spawn => ({ ...spawn, count: 1 }));
    const battlefield = createBattlefield(state);
    const open = battlefield.projectRoutes();
    const preview = new Map<number, Pick<Wall, "kind" | "hp">>(original);
    for (const { col, row } of gate) preview.set(indexOf(col, row), { hp: 1, kind: "wall" });
    const sealed = battlefield.projectRoutes(preview);
    for (const route of sealed) assert.equal(route.breaches, 1);
    assert.deepEqual(state.walls, original);
    assert.equal(state.wood, startWood);
    for (const route of open) {
      const path = route.points.map(pointCell);
      for (let step = 1; step < path.length; step++) {
        assert.equal(battlefield.nextCell(path[step - 1], ENEMY_TYPES.prowler), path[step]);
      }
    }

    assert.ok(game.buildRun(gate, "wall"));
    assert.deepEqual(state.routes, sealed);
    assert.equal(state.wood, startWood - gate.length * BUILD_ITEMS.wall.cost);
    assert.ok(game.undoBuild());
    assert.deepEqual(state.routes, open);
    assert.deepEqual(state.walls, original);
    assert.equal(state.wood, startWood);
    assert.equal(game.undoBuild(), false);
  }
});

test("salvage refunds no starter timber and only half the cost of stone; both undo cleanly", () => {
  for (const seed of seeds) {
    const game = createGame(seed);
    const { state } = game;
    const { right: col, top: row } = FORT;
    const startWood = state.wood;
    const index = indexOf(col, row);
    const original = state.walls.get(index);
    assert.equal(original?.kind, "wall");
    assert.ok(game.build(col, row, "salvage"));
    assert.equal(state.walls.has(index), false);
    assert.equal(state.wood, startWood);
    assert.ok(game.undoBuild());
    assert.deepEqual(state.walls.get(index), original);

    const cost = BUILD_ITEMS.bulwark.cost;
    assert.ok(game.build(col, row, "bulwark"));
    assert.ok(game.build(col, row, "salvage"));
    assert.equal(state.wood, startWood - cost + Math.floor(cost / 2));
    assert.ok(game.undoBuild());
    assert.equal(state.walls.get(index)?.kind, "bulwark");
    assert.equal(state.wood, startWood - cost);
    assert.ok(game.undoBuild());
    assert.deepEqual(state.walls.get(index), original);
    assert.equal(state.wood, startWood);
  }
});
