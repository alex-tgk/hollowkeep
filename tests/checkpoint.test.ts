import assert from "node:assert/strict";
import test from "node:test";
import { createGame, readDawn, indexOf, research, researchChoices, BEACON_HP, type Difficulty } from "../src/simulation/index.ts";

function firstDawn(difficulty: Difficulty = "casual") {
  const game = createGame(42, difficulty, true);
  const { state } = game;
  assert.equal(game.saveDawn(), null);
  assert.equal(state.beacon.hp, 300);
  assert.equal(state.techPending, false);
  game.chooseRelic(state.offers[0]);
  game.build(15, 12, "tower");
  game.build(16, 10, "ember");
  game.build(13, 7, "mill");
  game.build(15, 12, "upgrade");
  state.showRoutes = false;
  assert.ok(game.startNight());
  assert.equal(game.saveDawn(), null);
  game.step(240);
  assert.equal(state.wave, 2);
  assert.equal(state.techPending, false);
  return game;
}

test("dawn restores the same fort, next draft and battle without paying rewards twice", () => {
  const original = firstDawn("hard");
  assert.ok(original.state.difficultyMultiplier > 1.15 && original.state.difficultyMultiplier < 1.3);
  assert.equal(original.learnTech("fletching"), false);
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


test("legacy dawns keep beacon health percentage and any purchased tech", () => {
  const save = JSON.parse(firstDawn().saveDawn()!);
  for (const version of [1, 2, 3]) {
    const game = createGame();
    assert.ok(game.resumeDawn(JSON.stringify({ ...save, version, beaconHp: version === 3 ? 165 : 55, xp: 100, tech: ["fletching"] })));
    assert.equal(game.state.beacon.hp, BEACON_HP * 0.55);
    assert.deepEqual([...game.state.tech], version === 1 ? [] : ["foundations", "fletching"]);
    assert.equal(game.state.techPending, false);
    const reloaded = createGame();
    assert.ok(reloaded.resumeDawn(game.saveDawn()!));
    assert.deepEqual(reloaded.state, game.state);
  }
});

test("a milestone choice survives reload and only one upgrade can be picked", () => {
  const save = JSON.parse(firstDawn().saveDawn()!);
  const raw = JSON.stringify({ ...save, wave: 4, research: ["salvo"], techPending: true });
  const game = createGame();
  assert.ok(game.resumeDawn(raw));
  assert.equal(game.state.techPending, true);
  assert.ok(game.chooseRelic(game.state.offers[0]));
  assert.equal(game.startNight(), false);
  assert.equal(game.learnTech("fletching"), false);
  assert.ok(game.learnTech("foundations"));
  assert.equal(game.state.techPending, false);
  assert.equal(game.learnTech("survey"), false);
  assert.ok(game.startNight());
  assert.equal(game.learnTech("survey"), false);
});

test("an older night-four draft with branch tech already learned can continue", () => {
  const save = JSON.parse(firstDawn().saveDawn()!);
  const raw = JSON.stringify({
    ...save, version: 3, wave: 4, research: ["salvo"], techPending: true, tech: ["fletching"]
  });
  const game = createGame();
  assert.ok(game.resumeDawn(raw));
  assert.deepEqual([...game.state.tech], ["foundations", "fletching"]);
  assert.equal(game.state.techPending, false);
  assert.ok(game.chooseRelic(game.state.offers[0]));
  assert.ok(game.startNight());
});

test("version-four saves keep retired tech and can learn the surviving path", () => {
  const save = JSON.parse(firstDawn().saveDawn()!);
  const wave = 16;
  const learned = ["foundations", "fletching", "headhunter", "truesight"];
  const raw = JSON.stringify({
    ...save, version: 4, wave, beaconHp: 238, techPending: true, tech: learned,
    research: Object.keys(research).map(Number).filter(n => n < wave)
      .map(n => researchChoices(n, true)[0].id)
  });
  const game = createGame();
  assert.ok(game.resumeDawn(raw));
  assert.equal(game.state.beacon.hp, 238);
  assert.deepEqual([...game.state.tech], learned);
  assert.equal(game.learnTech("vanguard-drill"), false);
  assert.ok(game.learnTech("flak-chaser"));
  const reloaded = createGame();
  assert.ok(reloaded.resumeDawn(game.saveDawn()!));
  assert.deepEqual(reloaded.state.tech, game.state.tech);
});

test("legacy Cannon and Venom are refunded once with rank and specialty costs", () => {
  const save = JSON.parse(firstDawn().saveDawn()!);
  const cannon = { col: 14, row: 8, kind: "cannon", level: 3, cooldown: 0, path: "a" };
  const venom = { col: 16, row: 8, kind: "venom", level: 2, cooldown: 0, path: "b" };
  const legacy = {
    ...save, version: 5, power: "winter", priority: "air",
    structures: [...save.structures, cannon, venom]
  };
  const game = createGame();
  assert.ok(game.resumeDawn(JSON.stringify(legacy)));
  assert.equal(game.state.wood, save.wood + 13 + 6 + 10 + 9 + 6);
  assert.deepEqual(game.state.materials, {
    iron: save.materials.iron + 30 + 4,
    fang: save.materials.fang + 16,
    aether: save.materials.aether + 2
  });
  const upgraded = game.saveDawn()!;
  const saved = JSON.parse(upgraded);
  assert.deepEqual(saved.structures, save.structures);
  assert.equal("power" in saved, false);
  assert.equal("priority" in saved, false);
  const resumed = createGame();
  assert.ok(resumed.resumeDawn(upgraded));
  assert.equal(resumed.state.wood, game.state.wood);
  assert.deepEqual(resumed.state.materials, game.state.materials);
  assert.equal(readDawn(JSON.stringify({ ...saved, structures: legacy.structures })), null);
  assert.equal(readDawn(JSON.stringify({ ...legacy, structures: [...legacy.structures, cannon] })), null);
});
