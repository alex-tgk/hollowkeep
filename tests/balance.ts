// Run with npm run balance. These are repeatable scenarios for comparing
// balance changes, not predictions of human win rates.
import assert from "node:assert/strict";
import {
  createGame, DIFFICULTIES, CAMPAIGN_LENGTH, BEACON, TECH_TREE, getTechStatus, towerLocked,
  type Difficulty, type BuildTool, type RelicId, type ResearchId, type TechId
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
  // Start with the guided switchback. Keep rows +5, +3 and +1 open.
  maze: [
    [0, 4, "tower"], [-2, -1, "mill"], ...fence(1, 7, 4), ...fence(-4, 0, 2), [1, 2, "ember"],
    // Extend the ends with Frost Wards. Walkers turn at (-2,4) then (3,2).
    [-3, -1, "mill"], [2, 2, "frost"], [-1, 4, "frost"], ...fence(-7, -5, 2),
    [1, 2, "upgrade"], [1, 0, "sky"], [-1, 0, "frost"], [1, 2, "upgrade"],
    ...upgrade(1, 0), ...maxRank(-2, 0, "ember"), ...upgrade(0, 4),
    ...maxRank(0, -1, "sky"), ...upgrade(-1, 0), ...maxRank(2, 0, "ember"),
    // Cover the approach from outside the bends, never inside the corridor.
    ...maxRank(-3, 4, "ember"), ...maxRank(-3, 3, "tower"), ...maxRank(4, 2, "ember"),
    ...maxRank(-1, -1, "sky"), ...maxRank(4, 3, "prism"), ...upgrade(-1, 4), ...upgrade(2, 2),
    ...maxRank(1, -1, "storm"), ...maxRank(4, 1, "tower"), ...maxRank(3, 0, "prism"),
    ...maxRank(-3, 0, "ember"), ...maxRank(0, -2, "sky"), ...maxRank(2, -1, "prism"),
    ...maxRank(-1, -2, "storm"), ...maxRank(5, 3, "ember"), ...maxRank(5, 2, "tower")
  ]
};

type CampaignOptions = { millLimit?: number; techPlan?: readonly TechId[]; oldTimber?: boolean };

function campaign(seed: number, level: Difficulty, build: Action[], options: CampaignOptions = {}) {
  const { millLimit = 2, techPlan = [], oldTimber = false } = options;
  const game = createGame(seed, level);
  const { state } = game;
  const pending = [...build];
  const priorDawn = level === "hard" ? 2 : level === "nightmare" ? 3 : 0;
  const dawnBonus = oldTimber ? DIFFICULTIES[level].dawnTimber - priorDawn : 0;
  let damage = 0;
  let towers = 0;
  let mills = 0;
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
    if (state.techPending && !techPlan.length) {
      // Control: isolate tech bonuses while keeping the same layout and choices.
      state.techPending = false;
    } else if (state.techPending) {
      const preferred = techPlan.find(id => getTechStatus(state, id) === null);
      const fallback = TECH_TREE.find(node => getTechStatus(state, node.id) === null);
      const pick = preferred ?? fallback?.id;
      assert.ok(pick && game.learnTech(pick), "No eligible benchmark tech at night " + state.wave);
    }
    // Keep locked tower orders (and their own upgrades) queued for the next
    // dawn instead of treating a milestone lock as a depleted timber budget.
    const deferredTiles = new Set<string>();
    for (let next = 0; next < pending.length;) {
      const [dx, dy, tool] = pending[next];
      if (tool === "mill" && mills >= millLimit) {
        pending.splice(next, 1);
        continue;
      }
      const tile = dx + "," + dy;
      if (deferredTiles.has(tile) || (tool !== "upgrade" && tool !== "salvage" && towerLocked(state, tool))) {
        deferredTiles.add(tile);
        next++;
        continue;
      }
      const col = BEACON.col + dx;
      const row = BEACON.row + dy;
      const cost = game.buildCost(col, row, tool);
      assert.ok(cost !== null, "Invalid benchmark build: " + pending[next]);
      if (!game.canBuild(col, row, tool)) break;
      assert.ok(game.build(col, row, tool));
      if (tool === "mill") mills++;
      pending.splice(next, 1);
    }
    if (build === builds.maze) {
      assert.ok(state.routes.every(route => !route.breaches), "Maze sealed on night " + state.wave);
      for (const { col, row, kind, path } of state.structures.values()) {
        if (path || kind === "mill") continue;
        const branch = ["sky", "tower", "frost"].includes(kind) ? "b" : "a";
        game.specialize(col, row, branch);
      }
    }
    const forecast = state.forecast.reduce((sum, pack) => sum + pack.count, 0);
    if (state.wave === 10) towers = state.structures.size - mills;
    assert.ok(game.startNight());
    game.step(240);
    assert.notEqual(state.phase, "night", "Wave failed to resolve");
    if (state.phase === "day") {
      state.wood -= dawnBonus;
      state.lastReward -= dawnBonus;
      assert.ok(state.report);
      damage += state.report.damage;
      const { thorns, tower, beacon, ember } = state.report;
      assert.equal(thorns + tower + beacon + ember, forecast);
    }
  }
  return { cleared: state.wave - 1, damage, towers, timber: state.wood, tech: state.tech };
}

if (process.argv.includes("--timber")) {
  // Change only the dawn timber bonus; keep starting timber, tower rules,
  // build order, seed, relics and research identical across the two runs.
  console.log("Timber comparison · matched seeds:", seeds.join(" "));
  for (const level of ["hard", "nightmare"] as const) {
    for (const strategy of ["cluster", "maze"] as const) {
      for (const oldTimber of [true, false]) {
        const runs = seeds.map(seed => campaign(seed, level, builds[strategy], { oldTimber }));
        const wins = runs.filter(run => run.cleared === CAMPAIGN_LENGTH);
        console.log(level, strategy, oldTimber ? "prior budget" : "new budget", {
          wins: wins.length,
          nightsCleared: runs.map(run => run.cleared).join(" "),
          meanDamageInWins: wins.length ? wins.reduce((total, run) => total + run.damage, 0) / wins.length : null
        });
      }
    }
  }
  process.exit(0);
}

if (process.argv.includes("--tech")) {
  // Same layouts and tower priorities in every run. Each plan prioritizes a
  // path through the tree, then takes the first available node.
  const techSeeds = [0, 1, 2, 89];
  const plans = {
    none: [],
    ballistics: ["foundations", "fletching", "flak-chaser", "truesight"],
    elemental: ["foundations", "infusion", "cryoconductor", "overcharge"],
    maze: ["foundations", "survey", "kill-corridors", "gauntlet-engineering"],
    combos: ["foundations", "survey", "fletching", "flak-chaser", "focused-flak",
      "infusion", "cryoconductor", "frostfire-grid"]
  } as const satisfies Record<string, readonly TechId[]>;
  console.log("Tech tree comparison · matched seeds:", techSeeds.join(" "));
  for (const level of ["hard", "nightmare"] as const) {
    for (const [branch, plan] of Object.entries(plans)) {
      const runs = techSeeds.map(seed => campaign(seed, level, builds.maze, { techPlan: plan }));
      const wins = runs.filter(run => run.cleared === CAMPAIGN_LENGTH);
      console.log(level, branch, {
        nights: runs.map(run => run.cleared).join(" "),
        completedPlans: plan.length ? runs.filter(run => plan.every(id => run.tech.has(id))).length : 0,
        meanDamageInWins: wins.length ? wins.reduce((total, run) => total + run.damage, 0) / wins.length : null
      });
    }
  }
  process.exit(0);
}

// Hold build order, draft, research and seeds constant; spend any saved
// timber on the next defense in the same queue instead of hoarding it.
if (process.argv.includes("--mills")) {
  for (const level of ["hard", "nightmare"] as const) {
    for (const mills of [0, 1, 2]) {
      const runs = seeds.map(seed => campaign(seed, level, builds.maze, { millLimit: mills }));
      const wins = runs.filter(run => run.cleared === CAMPAIGN_LENGTH);
      const avg = (key: "damage" | "towers" | "timber") =>
        wins.length ? wins.reduce((sum, r) => sum + r[key], 0) / wins.length : null;
      console.log(level, mills, { nights: runs.map(r => r.cleared).join(" "), wins: wins.length,
        winningRuns: { meanDamage: avg("damage"),
        meanTowersAt10: avg("towers"), meanFinalTimber: avg("timber") } });
    }
  }
  process.exit(0);
}

const results: { level: Difficulty; strategy: string; wins: number; "nights cleared": string }[] = [];
for (const level of levels) {
  for (const [strategy, build] of Object.entries(builds)) {
    const cleared = seeds.map(seed => campaign(seed, level, build).cleared);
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
