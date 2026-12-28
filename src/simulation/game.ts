import type { BuildHistoryEntry, BuildTool, Difficulty, GameState, Seed, Tile, WavePlan } from "./model.ts";
import { DIFFICULTIES, enemyStrength, BEACON_HP, BEACON, BUILD_ITEMS, STEP_SECONDS } from "./rules.ts";
import { CAMPAIGN_LENGTH, planWave } from "./waves.ts";
import { starterWalls, createBattlefield } from "./battlefield.ts";
import { makeTerrain } from "./geography.ts";
import { createRelics } from "./relics.ts";
import { createStrategy } from "./strategy.ts";
import { encodeDawn, readDawn } from "./checkpoint.ts";
import { hasTechChoices, isTechMilestone, purchaseTech, techBeaconRepair } from "./tech-tree.ts";
import { createCombat } from "./combat.ts";

function randomSeed() {
  return Math.floor(Math.random() * 0x100000000);
}

function initialState(runSeed: Seed, level: Difficulty, expert: boolean): GameState {
  const settings = DIFFICULTIES[level];
  return {
    materials: { iron: 0, fang: 0, aether: 0 },
    offers: [],
    relics: {},
    weather: "clear",
    routes: [],
    forecast: [],
    approaches: [],
    mission: { title: "", description: "", guard: 0, elite: null },
    phase: "day",
    wave: 1,
    seed: runSeed,
    rerolls: 1,
    score: 0,
    bloodMoon: false,
    research: new Set(),
    techPending: false,
    tech: new Set(),
    fortress: null,
    fortressCharge: 0,
    choices: [],
    power: "barrage",
    priority: "nearest",
    lockout: 0,
    showRoutes: true,
    victory: false,
    report: null,
    wood: settings.timber,
    difficulty: level,
    expert,
    difficultyMultiplier: enemyStrength(level, 1),
    terrain: makeTerrain(runSeed),
    beacon: { ...BEACON, hp: BEACON_HP },
    walls: starterWalls(),
    structures: new Map(),
    buildHistory: [],
    enemies: [],
    effects: [],
    incoming: 0,
    lastReward: 0,
    notice: ""
  };
}

export function createGame(seed: Seed = randomSeed(), difficulty: Difficulty = "hard", expert = false) {
  const state = initialState(seed, difficulty, expert);
  const battlefield = createBattlefield(state);
  const combat = createCombat(state, battlefield);
  const { buildCost, canBuild } = battlefield;
  const strategy = createStrategy(state);
  const relics = createRelics(state);
  const { switchPower, chooseResearch } = strategy;
  let timeBank: number;
  let wavePlan: WavePlan;

  function reset(runSeed: Seed = randomSeed(), level = state.difficulty, expertMode = state.expert) {
    Object.assign(state, initialState(runSeed, level, expertMode));
    startRun();
  }

  function saveDawn() {
    return encodeDawn(state, relics.stream());
  }

  function resumeDawn(data: string) {
    const saved = readDawn(data);
    if (!saved) return false;
    const { seed, difficulty, expert } = saved.run;
    Object.assign(state, initialState(seed, difficulty, expert), saved.run);
    timeBank = 0;
    relics.restoreStream(saved.stream);
    prepareWave();
    return true;
  }

  function startRun() {
    timeBank = 0;
    relics.reset(state.seed);
    relics.draft();
    prepareWave();
  }

  function reroll() {
    if (state.phase !== "day" || !state.offers.length || !state.rerolls) return false;
    state.rerolls--;
    relics.draft();
    return true;
  }

  function toggleBloodMoon() {
    if (state.phase !== "day") return false;
    state.bloodMoon = !state.bloodMoon;
    prepareWave();
    return true;
  }

  function prepareWave() {
    state.difficultyMultiplier = enemyStrength(state.difficulty, state.wave);
    const climates = ["clear", "rain", "snow", "clear"] as const;
    const climate = (Number(state.seed) + state.wave) >>> 0;
    state.weather = state.bloodMoon ? "blood" : climates[climate % climates.length];
    wavePlan = planWave(state);
    state.routes = battlefield.projectRoutes();
  }

  function build(col: number, row: number, kind: BuildTool) {
    if (!battlefield.build(col, row, kind)) return false;
    state.routes = battlefield.projectRoutes();
    return true;
  }

  function buildRun(tiles: Tile[], kind: BuildTool) {
    if (kind !== "wall" && kind !== "bulwark") return false;
    const history: BuildHistoryEntry[] = [];
    const before = state.wood;
    for (const { col, row } of tiles) battlefield.build(col, row, kind, history);
    if (!history.length) return false;
    state.routes = battlefield.projectRoutes();
    state.notice = `${history.length} wall tiles · ${before - state.wood} timber spent.`;
    return true;
  }

  function specialize(col: number, row: number, path: "a" | "b") {
    if (!battlefield.specialize(col, row, path)) return false;
    state.routes = battlefield.projectRoutes();
    return true;
  }

  function promote(col: number, row: number, path?: "a" | "b") {
    if (!battlefield.promote(col, row, path)) return false;
    state.routes = battlefield.projectRoutes();
    return true;
  }

  function undoBuild() {
    if (!battlefield.undoBuild()) return false;
    state.routes = battlefield.projectRoutes();
    return true;
  }

  function startNight() {
    if (state.phase !== "day" || state.choices.length || state.offers.length || state.techPending) return false;
    state.phase = "night";
    state.buildHistory.length = 0;
    state.notice = "";
    timeBank = 0;
    combat.start(wavePlan);
    return true;
  }

  function finishNight() {
    if (state.phase !== "night" || state.incoming || state.enemies.length || !state.report) return;
    state.phase = "day";
    const kills = state.report.tower + state.report.beacon + state.report.ember + state.report.thorns;
    const healthScore = Math.round(100 * state.beacon.hp / BEACON_HP);
    state.score += 100 * state.wave + 10 * kills + healthScore;
    state.lastReward = 8 + Math.min(state.wave, 6) + relics.reward();
    if (state.bloodMoon) {
      state.lastReward += 6;
      state.score += 250;
    }
    if (state.research.has("charcoal")) state.lastReward += 5;
    for (const structure of state.structures.values()) {
      delete structure.integrity;
      state.lastReward += BUILD_ITEMS[structure.kind].income ?? 0;
    }
    state.wood += state.lastReward;
    const recovery = relics.heal() + techBeaconRepair(state.tech) + (state.research.has("sanctuary") ? 16 : 6);
    state.beacon.hp = Math.min(BEACON_HP, state.beacon.hp + recovery);
    state.wave += 1;
    state.techPending = isTechMilestone(state.wave) && hasTechChoices(state);
    state.notice = "";
    state.victory = state.wave === CAMPAIGN_LENGTH + 1;
    state.bloodMoon = false;
    strategy.dawn();
    if (state.wave % 2 === 0) relics.draft();
    prepareWave();
  }

  function step(dt: number) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    timeBank += dt;
    while (timeBank + 1e-9 >= STEP_SECONDS && (state.phase === "night" || state.effects.length)) {
      combat.tick(STEP_SECONDS);
      finishNight();
      timeBank -= STEP_SECONDS;
    }
    if (state.phase !== "night" && !state.effects.length) timeBank = 0;
  }

  startRun();
  return {
    state, saveDawn, resumeDawn, buildCost, canBuild, previewRoutes: battlefield.projectRoutes, build, buildRun, specialize, promote, undoBuild, switchPower, chooseResearch,
    learnTech: (id: string) => purchaseTech(state, id),
    chooseRelic: relics.choose, reroll, toggleBloodMoon, startNight, step, reset
  };
}
