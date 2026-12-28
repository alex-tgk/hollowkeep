import assert from "node:assert/strict";
import test from "node:test";
import { BEACON, createGame, DIFFICULTIES, type Difficulty } from "../src/simulation/index.ts";

test("difficulty changes enemy strength, not the daily map or draft", () => {
  const seed = 20261228;
  const baseline = createGame(seed);
  assert.equal(baseline.state.difficulty, "hard");

  let previousHp = 0;
  for (const level of Object.keys(DIFFICULTIES) as Difficulty[]) {
    const game = createGame(seed, level);
    const { state } = game;
    assert.deepEqual(state.terrain, baseline.state.terrain);
    assert.deepEqual(state.offers, baseline.state.offers);
    assert.equal(state.wood, DIFFICULTIES[level].timber);
    assert.equal(state.beacon.hp, 300);
    assert.equal(game.startNight(), false);
    assert.ok(game.chooseRelic(state.offers[0]));
    assert.ok(game.startNight());
    assert.ok(state.enemies[0].hp > previousHp);
    previousHp = state.enemies[0].hp;
  }
});

test("retry restores the same seed, difficulty and opening choices in place", () => {
  const seed = 73;
  const game = createGame(seed, "nightmare");
  const { state } = game;
  const initial = structuredClone(state);
  assert.ok(game.reroll());
  assert.ok(game.chooseRelic(state.offers[0]));
  assert.ok(game.build(BEACON.col + 1, BEACON.row, "tower"));
  assert.ok(game.toggleBloodMoon());
  assert.ok(game.startNight());
  game.step(1);
  game.reset(seed);
  assert.equal(state, game.state);
  assert.deepEqual(state, initial);
});
