import test from "node:test";
import assert from "node:assert/strict";
import {
  BEACON, STEP_SECONDS, createGame, findRelays, indexOf, towerBlocks, towerStats,
  SIGNAL_BONUS, SNARE_DURATION, SNARE_SPEED, type EnemyKind
} from "../src/simulation/index.ts";
import { arena, near } from "./arena.ts";

test("utility buildings preserve routes, enforce caps, and support ordinary edit history", () => {
  const game = createGame(42, "normal");
  const { state } = game;
  const baseline = state.routes;
  assert.ok(game.build(12, 10, "snare"));
  assert.ok(game.build(13, 10, "snare"));
  assert.ok(game.build(14, 10, "snare"));
  assert.equal(game.build(15, 10, "snare"), false);
  assert.ok(game.build(15, 10, "signal"));
  assert.ok(game.build(16, 10, "signal"));
  assert.equal(game.build(17, 10, "signal"), false);
  assert.ok(game.build(17, 10, "waystone"));
  assert.ok(game.build(18, 10, "waystone"));
  assert.equal(game.build(19, 10, "waystone"), false);
  assert.deepEqual(state.routes, baseline);

  for (const entry of state.structures.values()) {
    assert.equal(towerBlocks(entry), false);
    assert.equal(game.build(entry.col, entry.row, "upgrade"), false);
    assert.equal(game.specialize(entry.col, entry.row, "a"), false);
  }
  assert.deepEqual(findRelays(state), []);
  const beforeSalvage = state.wood;
  assert.ok(game.build(15, 10, "salvage"));
  assert.equal(state.wood, beforeSalvage + 3);
  assert.ok(game.undoBuild());
  assert.equal(state.wood, beforeSalvage);
  assert.equal(state.structures.get(indexOf(15, 10))?.kind, "signal");
  state.expert = true;
  assert.equal(game.build(15, 10, "salvage"), false);
  assert.ok(game.undoBuild());
  assert.equal(state.structures.has(indexOf(18, 10)), false);
});

test("Signal Posts extend weapon range, do not stack, and do not affect wards", () => {
  const { state, tower, addTower, foe, fire, reset } = arena("tower");
  const target = foe(4.5);
  fire(0);
  assert.equal(target.hp, 1000);

  for (const col of [2, 3]) {
    const row = 2;
    state.structures.set(indexOf(col, row), { col, row, kind: "signal", level: 1, cooldown: 0 });
  }
  const ward = addTower("frost");
  near(towerStats(tower, state).range, 4 + SIGNAL_BONUS);
  near(towerStats(ward, state).range, 1.55);
  reset();
  fire(0);
  assert.equal(target.hp, 985);
});

function throughUtilities(kind: EnemyKind) {
  const game = createGame(42, "normal");
  const { state } = game;
  const { col, row } = BEACON;
  const first = indexOf(col, row + 4);
  const second = indexOf(col, row + 3);
  assert.ok(game.build(col, row + 4, "snare"));
  assert.ok(game.build(col, row + 3, "waystone"));
  assert.ok(game.chooseRelic(state.offers[0]));
  state.relics = {};
  assert.ok(game.startNight());
  state.weather = "clear";
  state.mission.guard = 60;
  state.incoming = 0;
  const [enemy] = state.enemies;
  Object.assign(enemy, {
    kind, guard: 60, hp: 100000, maxHp: 100000, x: col + 0.5, y: row + 5.5,
    tile: indexOf(col, row + 5)
  });
  function reach(index: number) {
    for (let i = 0; i < 120 && enemy.tile !== index; i++) game.step(STEP_SECONDS);
    assert.equal(enemy.tile, index, "enemy traversed utility tile");
  }
  reach(first);
  return { game, state, enemy, reach, second };
}

test("a Snare Bed briefly slows ground movement without setting Frost Ward status", () => {
  const { game, enemy, state, reach, second } = throughUtilities("prowler");
  assert.equal(enemy.snare, SNARE_DURATION);
  assert.equal(enemy.slowed, false);
  const y = enemy.y;
  game.step(STEP_SECONDS);
  near(y - enemy.y, enemy.speed * SNARE_SPEED * STEP_SECONDS);
  reach(second);
  assert.equal(enemy.guard, 45);
  assert.equal(state.report?.breaches, 0);
});

test("flying enemies ignore both path utilities", () => {
  const { enemy, state, reach, second } = throughUtilities("wisp");
  assert.equal(enemy.snare, undefined);
  reach(second);
  assert.equal(enemy.guard, 60);
  assert.equal(state.report?.breaches, 0);
});

test("dawn checkpoints retain utility buildings but cannot forge a utility tower", () => {
  const game = createGame(42, "casual");
  const { state } = game;
  assert.ok(game.build(12, 10, "snare"));
  assert.ok(game.build(13, 10, "signal"));
  assert.ok(game.build(14, 10, "waystone"));
  assert.ok(game.chooseRelic(state.offers[0]));
  assert.ok(game.startNight());
  game.step(240);
  const save = game.saveDawn();
  assert.ok(save);
  const loaded = createGame();
  assert.ok(loaded.resumeDawn(save));
  assert.deepEqual(loaded.state.structures, state.structures);

  const invalid = JSON.parse(save);
  invalid.structures[0].path = "a";
  assert.equal(loaded.resumeDawn(JSON.stringify(invalid)), false);
});
