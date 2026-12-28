import test from "node:test";
import assert from "node:assert/strict";
import {
  BEACON, BEACON_CELL, CAMPAIGN_LENGTH, CELLS, ENEMY_TYPES, ROWS, SPAWNS, STEP_SECONDS,
  createBattlefield, createCombat, createGame, indexOf, planWave, type Point, type Wall
} from "../src/simulation/index.ts";

const cell = ({ x, y }: Point) => indexOf(Math.floor(x), Math.floor(y));
const west = 2;
const barrier = (col: number, row: number, kind: Wall["kind"] = "bulwark"): Wall =>
  ({ col, row, kind, hp: 145, maxHp: 145 });

test("forecasts split air and ground per lane, including Blood Moon reinforcements", () => {
  const game = createGame(42);
  const { state } = game;
  for (const bloodMoon of [false, true]) {
    state.bloodMoon = bloodMoon;
    for (let wave = 1; wave <= CAMPAIGN_LENGTH + 1; wave++) {
      state.wave = wave;
      const plan = planWave(state);
      const routes = game.previewRoutes();
      assert.equal(routes.reduce((n, route) => n + route.count, 0), plan.length);
      for (const { label, count, airCount } of state.approaches) {
        const group = plan.filter(({ lane }) => SPAWNS[lane].label === label);
        const flyers = group.filter(({ kind }) => ENEMY_TYPES[kind].flying).length;
        assert.equal(airCount, flyers);
        assert.equal(count, group.length);
        const lane = routes.filter(route => route.label === label);
        assert.deepEqual(lane.map(route => route.count), [count - flyers, flyers].filter(Boolean));
        assert.equal(lane.find(route => route.flying)?.count ?? 0, flyers);
      }
    }
  }
});

function flight() {
  const { state } = createGame(42, "normal");
  state.phase = "night";
  state.wave = 8;
  state.walls.clear();
  state.terrain.clear();
  state.approaches = [{ ...SPAWNS[west], count: 1, airCount: 1 }];
  const field = createBattlefield(state);
  function fly() {
    const combat = createCombat(state, field);
    combat.start([{ lane: west, kind: "wisp", delay: 1, elite: null }]);
    const wisp = state.enemies[0];
    // Isolate movement from beacon fire until the first attack.
    wisp.hp = wisp.maxHp = 100000;
    const path = [wisp.tile];
    for (let t = 0; t < 60 && !state.report?.damage; t += STEP_SECONDS) {
      combat.tick(STEP_SECONDS);
      if (path.at(-1) !== wisp.tile) path.push(wisp.tile);
    }
    assert.ok(state.report?.damage, "Wisp reached and hit the beacon without stalling");
    return [...path, BEACON_CELL];
  }
  return { state, field, fly };
}

test("stone drag preview cannot change a live flight through wood and terrain", () => {
  const { state, field, fly } = flight();
  const { row, col } = SPAWNS[west];
  state.terrain.set(indexOf(1, BEACON.row), "forest");
  state.walls.set(indexOf(2, BEACON.row), barrier(2, BEACON.row, "wall"));
  const [direct] = field.projectRoutes();
  assert.ok(direct.flying);
  assert.equal(direct.distance, BEACON.col - col + row - BEACON.row);
  assert.equal(direct.breaches, 0);
  const preview = new Map(state.walls);
  for (let y = 0; y < ROWS - 1; y++) preview.set(indexOf(3, y), barrier(3, y));
  const [detour] = field.projectRoutes(preview);
  assert.ok(detour.distance > direct.distance);
  assert.equal(detour.breaches, 0);
  assert.ok(detour.points.map(cell).includes(indexOf(3, ROWS - 1)));
  const path = direct.points.map(cell);
  for (const [i, tile] of path.slice(0, -1).entries()) {
    assert.equal(field.nextCell(tile, ENEMY_TYPES.wisp), path[i + 1]);
  }
  assert.deepEqual(fly(), path);
  assert.equal(state.walls.get(indexOf(2, BEACON.row))?.hp, 145);
  state.walls = preview;
  state.enemies = [];
  assert.deepEqual(fly(), detour.points.map(cell));
  assert.equal(state.report?.breaches, 0);
});

test("a sealed flight lane forces one stone breach and refreshes the live routes", () => {
  const { field, state, fly } = flight();
  for (let y = 0; y < ROWS; y++) state.walls.set(indexOf(3, y), barrier(3, y));
  const [sealed] = field.projectRoutes();
  assert.equal(sealed.breaches, 1);
  const tiles = sealed.points.map(cell);
  const stone = tiles.find(index => CELLS[index].col === 3)!;
  assert.deepEqual(fly(), tiles);
  assert.equal(state.walls.get(stone)?.hp, 0);
  assert.equal(state.report?.breaches, 1);
  assert.equal(state.routes[0].breaches, 0);
});
