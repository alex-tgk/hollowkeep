"use strict";

// Run with node tests/balance.js. These are repeatable scenarios for comparing
// balance changes, not predictions of human win rates.
const assert = require("node:assert/strict");
const { createGame, DIFFICULTIES, CAMPAIGN_LENGTH } = require("./simulation");
const seeds = [0, 1, 2, 3, 4, 5, 6, 7, 42, 89];
const relicPriority = [
  "trail", "turnstile", "thorn", "cinder", "harvest", "crown", "star",
  "gauntlet", "glacier", "storm", "compass", "spring", "talon"
];
const research = ["charcoal", "shatter", "sanctuary", "wildfire"];

function upgrade(col, row) {
  return [[col, row, "upgrade"], [col, row, "upgrade"]];
}

function fence(from, to, row) {
  return Array.from({ length: to - from + 1 }, (_, i) => [from + i, row, "wall"]);
}

const builds = {
  idle: [],
  // Concentrate fire around the beacon without adding any walls.
  cluster: [
    [29, 19, "tower"], [24, 17, "mill"], [27, 20, "ember"], [24, 18, "mill"],
    [27, 21, "frost"], ...upgrade(27, 20), [27, 18, "ember"], ...upgrade(27, 18),
    ...upgrade(27, 21), ...upgrade(29, 19), [25, 19, "tower"], ...upgrade(25, 19),
    [28, 19, "frost"], [26, 19, "frost"], [28, 20, "ember"], ...upgrade(28, 20),
    [26, 20, "ember"], ...upgrade(26, 20)
  ],
  // Force an S-bend inside the south gate, then cover the west and north flights.
  maze: [
    [29, 20, "tower"], [24, 17, "mill"], [28, 22, "ember"], [24, 18, "mill"],
    [29, 22, "frost"], ...fence(27, 34, 23), ...fence(20, 29, 21), ...upgrade(28, 22),
    [27, 20, "ember"], ...upgrade(29, 20), [28, 19, "frost"], ...upgrade(27, 20),
    [24, 19, "frost"], [25, 19, "ember"], ...upgrade(25, 19), [27, 17, "frost"],
    [27, 18, "ember"], ...upgrade(27, 18), [30, 22, "ember"], ...upgrade(30, 22),
    [26, 22, "ember"], ...upgrade(26, 22)
  ]
};

function campaign(seed, level, build) {
  const game = createGame(seed, level);
  const { state } = game;
  let next = 0;
  while (state.phase === "day" && !state.victory) {
    if (state.offers.length) {
      const pick = relicPriority.find(id => state.offers.includes(id));
      assert.ok(game.chooseRelic(pick ?? state.offers[0]));
    }
    if (state.choices.length) {
      const pick = state.choices.find(({ id }) => research.includes(id));
      assert.ok(game.chooseResearch(pick.id));
    }
    state.priority = state.forecast.some(({ kind }) => kind === "wisp") ? "air" : "nearest";
    if (state.wave >= 4) game.switchPower("winter");
    while (next < build.length) {
      const action = build[next];
      const cost = game.buildCost(...action);
      assert.notEqual(cost, null, "Invalid benchmark build: " + action);
      if (state.wood < cost) break;
      assert.ok(game.build(...action));
      next++;
    }
    const forecast = state.forecast.reduce((sum, pack) => sum + pack.count, 0);
    assert.ok(game.startNight());
    game.step(240);
    assert.notEqual(state.phase, "night", "Wave failed to resolve");
    if (state.phase === "day") {
      const { thorns, tower, beacon, ember } = state.report;
      assert.equal(thorns + tower + beacon + ember, forecast);
    }
  }
  return state.wave - 1;
}

const results = [];
for (const level of Object.keys(DIFFICULTIES)) {
  for (const [strategy, build] of Object.entries(builds)) {
    const cleared = seeds.map(seed => campaign(seed, level, build));
    const wins = cleared.filter(n => n === CAMPAIGN_LENGTH).length;
    results.push({ level, strategy, wins, "nights cleared": cleared.join(" ") });
  }
}

console.log("Seeds:", seeds.join(" "));
console.table(results);
for (const level of Object.keys(DIFFICULTIES)) {
  const wins = name => results.find(r => r.level === level && r.strategy === name).wins;
  assert.equal(wins("idle"), 0, "No-build campaign victory: " + level);
  assert.ok(wins("maze") > 0, "No winning maze scenarios: " + level);
}
