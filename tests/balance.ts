// Run with npm run balance. These are repeatable scenarios for comparing
// balance changes, not predictions of human win rates.
import assert from "node:assert/strict";
import {
  createGame, DIFFICULTIES, CAMPAIGN_LENGTH, BEACON,
  type Difficulty, type BuildTool, type RelicId, type ResearchId
} from "../src/simulation/index.ts";

// Offsets from the beacon: positive x is east and positive y is south.
type Action = [dx: number, dy: number, tool: BuildTool];
const levels = Object.keys(DIFFICULTIES) as Difficulty[];
const seeds = [0, 1, 2, 3, 4, 5, 6, 7, 42, 89];
const relicPriority: RelicId[] = [
  "trail", "turnstile", "thorn", "cinder", "harvest", "crown", "star",
  "gauntlet", "glacier", "storm", "compass", "spring", "talon"
];
const research: ResearchId[] = ["charcoal", "shatter", "sanctuary", "wildfire", "bastion"];

function upgrade(dx: number, dy: number): Action[] {
  return [[dx, dy, "upgrade"], [dx, dy, "upgrade"]];
}

function fence(from: number, to: number, dy: number): Action[] {
  return Array.from({ length: to - from + 1 }, (_, i) => [from + i, dy, "wall"]);
}

function maxRank(dx: number, dy: number, kind: BuildTool): Action[] {
  return [[dx, dy, kind], ...upgrade(dx, dy)];
}

const builds: Record<string, Action[]> = {
  idle: [],
  // Concentrate fire around the beacon without adding any walls.
  cluster: [
    [2, 0, "tower"], [-3, -2, "mill"], [0, 1, "ember"], [-3, -1, "mill"],
    [0, 2, "frost"], ...upgrade(0, 1), [0, -1, "ember"], ...upgrade(0, -1),
    ...upgrade(0, 2), ...upgrade(2, 0), [-2, 0, "tower"], ...upgrade(-2, 0),
    [1, 0, "frost"], [-1, 0, "frost"], [1, 1, "ember"], ...upgrade(1, 1),
    [-1, 1, "ember"], ...upgrade(-1, 1)
  ],
  // Force an S-bend inside the south gate, then cover the west and north flights.
  maze: [
    [2, 1, "tower"], [-3, -2, "mill"], [1, 3, "ember"], [-3, -1, "mill"],
    [2, 3, "frost"], ...fence(0, 7, 4), ...fence(-7, 2, 2), ...upgrade(1, 3),
    [0, 1, "ember"], ...upgrade(2, 1), [1, 0, "frost"], ...upgrade(0, 1),
    [-3, 0, "frost"], [-2, 0, "ember"], ...upgrade(-2, 0), [0, -2, "frost"],
    [0, -1, "ember"], ...upgrade(0, -1), [3, 3, "ember"], ...upgrade(3, 3),
    ...maxRank(-1, 3, "ember"),
    // Act II: replace raw area damage with armor stripping, anti-air and poison.
    ...maxRank(-1, 0, "sky"), ...maxRank(-2, 3, "cannon"), ...maxRank(-1, 1, "venom"),
    ...maxRank(2, 0, "sky"), ...maxRank(0, 3, "prism"), ...maxRank(-3, 3, "cannon"),
    // Act III: overlap specialist coverage along both legs of the maze.
    ...maxRank(3, 2, "frost"), ...maxRank(1, 1, "storm"), ...maxRank(-1, -1, "sky"),
    ...maxRank(4, 3, "venom"), ...maxRank(4, 2, "cannon"), ...maxRank(3, 1, "prism"),
    ...maxRank(-2, -1, "sky"), ...maxRank(5, 3, "cannon"), ...maxRank(-4, 3, "prism"),
    ...maxRank(5, 2, "venom"), ...maxRank(1, -1, "storm"), ...maxRank(3, 0, "sky")
  ]
};

function campaign(seed: number, level: Difficulty, build: Action[]) {
  const game = createGame(seed, level);
  const { state } = game;
  let next = 0;
  while (state.phase === "day" && !state.victory) {
    if (state.offers.length) {
      const pick = relicPriority.find(id => state.offers.includes(id));
      assert.ok(game.chooseRelic(pick ?? state.offers[0]));
    }
    if (state.choices.length) {
      const pick = state.choices.find(({ id }) => research.includes(id)) ?? state.choices[0];
      assert.ok(pick, "Missing benchmark research choice");
      assert.ok(game.chooseResearch(pick.id));
    }
    state.priority = state.forecast.some(({ kind }) => kind === "wisp") ? "air" : "nearest";
    if (state.wave >= 4) game.switchPower("winter");
    while (next < build.length) {
      const [dx, dy, tool] = build[next];
      const col = BEACON.col + dx;
      const row = BEACON.row + dy;
      const cost = game.buildCost(col, row, tool);
      assert.ok(cost !== null, "Invalid benchmark build: " + build[next]);
      if (!game.canBuild(col, row, tool)) break;
      assert.ok(game.build(col, row, tool));
      next++;
    }
    if (build === builds.maze) {
      for (const { col, row, kind, path } of state.structures.values()) {
        if (path || kind === "mill") continue;
        const branch = ["sky", "tower", "frost"].includes(kind) ? "b" : "a";
        game.specialize(col, row, branch);
      }
    }
    const forecast = state.forecast.reduce((sum, pack) => sum + pack.count, 0);
    assert.ok(game.startNight());
    game.step(240);
    assert.notEqual(state.phase, "night", "Wave failed to resolve");
    if (state.phase === "day") {
      assert.ok(state.report);
      const { thorns, tower, beacon, ember } = state.report;
      assert.equal(thorns + tower + beacon + ember, forecast);
    }
  }
  return state.wave - 1;
}

const results: { level: Difficulty; strategy: string; wins: number; "nights cleared": string }[] = [];
for (const level of levels) {
  for (const [strategy, build] of Object.entries(builds)) {
    const cleared = seeds.map(seed => campaign(seed, level, build));
    const wins = cleared.filter(n => n === CAMPAIGN_LENGTH).length;
    results.push({ level, strategy, wins, "nights cleared": cleared.join(" ") });
  }
}

console.log("Seeds:", seeds.join(" "));
console.table(results);
for (const level of levels) {
  function wins(name: string) {
    const result = results.find(r => r.level === level && r.strategy === name);
    assert.ok(result, "Missing result for " + name);
    return result.wins;
  }
  assert.equal(wins("idle"), 0, "No-build campaign victory: " + level);
  assert.ok(wins("maze") > 0, "No winning maze scenarios: " + level);
}
