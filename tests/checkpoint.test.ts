import assert from "node:assert/strict";
import test from "node:test";
import { createGame, readDawn, indexOf, research, researchChoices, type Difficulty } from "../src/simulation/index.ts";

function firstDawn(difficulty: Difficulty = "casual") {
  const game = createGame(42, difficulty, true);
  const { state } = game;
  assert.equal(game.saveDawn(), null);
  game.chooseRelic(state.offers[0]);
  game.build(15, 12, "tower");
  game.build(16, 10, "ember");
  game.build(13, 7, "mill");
  game.build(15, 12, "upgrade");
  state.priority = "support";
  state.showRoutes = false;
  assert.ok(game.startNight());
  assert.equal(game.saveDawn(), null);
  game.step(240);
  assert.equal(state.wave, 2);
  return game;
}

test("dawn restores the same fort, next draft and battle without paying rewards twice", () => {
  const original = firstDawn("hard");
  assert.ok(original.state.difficultyMultiplier > 1.15 && original.state.difficultyMultiplier < 1.3);
  const saved = original.saveDawn()!;
  const loaded = createGame("different");
  const reference = loaded.state;
  assert.ok(loaded.resumeDawn(saved));
  assert.equal(loaded.state, reference);
  assert.deepEqual(loaded.state, original.state);
  assert.equal(loaded.undoBuild(), false);
  assert.equal(loaded.canBuild(15, 12, "salvage"), false);
  for (const game of [original, loaded]) {
    assert.ok(game.reroll());
    assert.ok(game.chooseRelic(game.state.offers[0]));
    assert.ok(game.startNight());
    game.step(240);
    assert.equal(game.state.wave, 3);
  }
  assert.deepEqual(loaded.state, original.state);
  assert.ok(loaded.resumeDawn(original.saveDawn()!));
  assert.deepEqual(loaded.state.choices, research[3]);
});

test("late Expert dawn preserves bracing, bound paths, fortress and pending research", () => {
  const game = firstDawn();
  const { state } = game;
  state.research = new Set(Object.keys(research).map(Number).filter(n => n < 21)
    .map(n => researchChoices(n, true)[0].id));
  state.wave = 21;
  state.offers = [];
  state.wood = 100;
  state.materials.iron = 60;
  assert.ok(game.build(11, 6, "bulwark"));
  assert.ok(game.specialize(15, 12, "a"));
  const resumed = createGame();
  assert.ok(resumed.resumeDawn(game.saveDawn()!));
  assert.equal(resumed.state.fortress, "citadel");
  assert.deepEqual(resumed.state.choices, research[21]);
  assert.deepEqual(resumed.state.research, state.research);
  assert.equal(resumed.state.structures.get(indexOf(15, 12))?.path, "a");
  assert.equal(resumed.state.walls.get(indexOf(11, 6))?.maxHp, 185);
  assert.deepEqual(resumed.state.materials, state.materials);
});

test("bad or incompatible saves never partially replace a live run", () => {
  const game = firstDawn();
  const raw = game.saveDawn()!;
  const save = JSON.parse(raw);
  const corrupt = [
    { version: 99 }, { wave: -2 }, { difficulty: "missing" }, { walls: [save.walls[0], save.walls[0]] },
    { structures: [{ ...save.structures[0], kind: "missing" }] }, { offers: ["invalid"] }, { report: null }
  ];
  for (const data of ["", "{", "null", ...corrupt.map(patch => JSON.stringify({ ...save, ...patch }))]) {
    assert.equal(readDawn(data), null);
    assert.equal(game.resumeDawn(data), false);
    assert.equal(game.saveDawn(), raw);
  }
});
