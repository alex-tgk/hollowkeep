import test from "node:test";
import assert from "node:assert/strict";
import {
  BEACON, BEACON_CELL, STEP_SECONDS, createGame, indexOf, towerIntegrity,
  type EnemyKind, type Point, type Structure
} from "../src/simulation/index.ts";

const { col, row } = BEACON;
const cell = ({ x, y }: Point) => indexOf(Math.floor(x), Math.floor(y));

// Place one durable foe on a straight approach inside the starting fort.
// Keep the game's own movement, attack, route refresh and dawn processing.
function approach() {
  const game = createGame(42, "normal");
  const { state } = game;
  assert.ok(game.chooseRelic(state.offers[0]));
  state.relics = {};
  const start = { col, row: row + 5 };
  state.approaches = [{ ...start, label: "South", count: 2, airCount: 1 }];
  state.routes = game.previewRoutes();
  function enter(kind: EnemyKind) {
    assert.ok(game.startNight());
    state.incoming = 0;
    const [enemy] = state.enemies;
    Object.assign(enemy, {
      kind, hp: 100000, maxHp: 100000, tile: indexOf(start.col, start.row),
      x: start.col + 0.5, y: start.row + 0.5
    });
    return enemy;
  }
  function walk(kind: EnemyKind) {
    const enemy = enter(kind);
    const path = [enemy.tile];
    for (let t = 0; t < 20 && !state.report?.damage; t += STEP_SECONDS) {
      game.step(STEP_SECONDS);
      if (path.at(-1) !== enemy.tile) path.push(enemy.tile);
    }
    assert.ok(state.report?.damage);
    assert.equal(state.report.breaches, 0);
    return [...path, BEACON_CELL];
  }
  return { ...game, enter, walk };
}

for (const kind of ["prowler", "wisp"] as const) {
  test(kind + " follows the preview past adjacent towers; undo restores the straight route", () => {
    const game = approach();
    const { state } = game;
    const direct = state.routes;
    const towers = new Map<number, Pick<Structure, "kind">>([
      [indexOf(col, row + 2), { kind: "tower" }],
      [indexOf(col - 1, row + 2), { kind: "frost" }]
    ]);
    const preview = game.previewRoutes(state.walls, towers);
    const [ground, air] = preview;
    assert.ok(ground.distance > direct[0].distance);
    assert.ok(ground.bends.length > 0);
    assert.equal(ground.breaches, 0);
    assert.ok(ground.points.every(point => !towers.has(cell(point))));
    assert.deepEqual(air, direct[1]);
    assert.ok(air.points.some(point => towers.has(cell(point))));
    assert.deepEqual(game.previewRoutes(), direct);
    assert.equal(state.structures.size, 0);

    assert.ok(game.build(col, row + 2, "tower"));
    assert.ok(game.build(col - 1, row + 2, "frost"));
    assert.deepEqual(state.routes, preview);
    assert.ok(game.undoBuild());
    assert.ok(game.undoBuild());
    assert.deepEqual(state.routes, direct);
    assert.ok(game.build(col, row + 2, "tower"));
    assert.ok(game.build(col - 1, row + 2, "frost"));
    assert.deepEqual(game.walk(kind), (kind === "wisp" ? air : ground).points.map(cell));
  });
}

test("a mill on the centerline leaves ground and flight routes open", () => {
  const game = approach();
  const direct = game.state.routes;
  assert.ok(game.build(col, row + 2, "mill"));
  assert.deepEqual(game.state.routes, direct);
  assert.deepEqual(game.walk("prowler"), direct[0].points.map(cell));
});

test("a sealed tower gate falls, stops firing, then returns with its rank and path at dawn", () => {
  const game = approach();
  const { state } = game;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) {
    assert.ok(game.build(col + dx, row + dy, "bulwark"));
  }
  const gate = indexOf(col, row + 1);
  const point = { x: col + 0.5, y: row + 1.5 };
  assert.equal(state.routes[0].breaches, 0);
  state.materials.iron = 2;
  assert.ok(game.build(col, row + 1, "tower"));
  assert.ok(game.build(col, row + 1, "upgrade"));
  assert.ok(game.build(col, row + 1, "upgrade"));
  assert.ok(game.specialize(col, row + 1, "a"));
  assert.deepEqual(state.routes[0].breachPoints, [point]);
  const tower = state.structures.get(gate)!;
  const enemy = game.enter("breaker");
  let hits = 0;
  for (let t = 0; t < 20 && tower.integrity !== 0; t += STEP_SECONDS) {
    game.step(STEP_SECONDS);
    for (const hit of state.effects) {
      if (hit.kind === "hit" && hit.wallKind === "tower" && hit.life === hit.duration) hits += hit.amount!;
    }
  }
  assert.equal(hits, towerIntegrity(3));
  assert.equal(tower.integrity, 0);
  assert.equal(state.report?.breaches, 1);
  assert.equal(state.routes[0].breaches, 0);
  assert.ok(state.routes[0].points.some(p => cell(p) === gate));
  tower.cooldown = 0;
  game.step(1);
  assert.equal(tower.cooldown, 0);
  assert.equal(enemy.tile, gate);
  assert.equal(state.report?.breaches, 1);
  enemy.hp = 0;
  game.step(STEP_SECONDS);
  assert.equal(state.phase, "day");
  const restored = state.structures.get(gate)!;
  assert.equal(restored.integrity, undefined);
  assert.equal(restored.level, 3);
  assert.equal(restored.path, "a");
  assert.deepEqual(state.routes[0].breachPoints, [point]);
});
