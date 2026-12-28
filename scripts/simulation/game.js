(() => {
  "use strict";

  const {
    COLS, ROWS, WALL_HP, BEACON_HP, WALL_COST, REPAIR_COST, STEP_SECONDS,
    BUILD_ITEMS, BEACON, CAMPAIGN_LENGTH, planWave, createStrategy, createRelics,
    starterWalls, createBattlefield, createCombat
  } = window.FortSimulation;

  const DIFFICULTIES = {
    casual:    { label: "Casual",    strength: 0.72, timber: 42 },
    normal:    { label: "Normal",    strength: 1,    timber: 36 },
    hard:      { label: "Hard",      strength: 1.45, timber: 36 },
    nightmare: { label: "Nightmare", strength: 2.1,  timber: 36 }
  };

  function createGame(seed, difficulty) {
    const state = {};
    const battlefield = createBattlefield(state);
    const combat = createCombat(state, battlefield);
    const { buildCost, canBuild } = battlefield;
    const strategy = createStrategy(state);
    const relics = createRelics(state);
    const { switchPower, chooseResearch } = strategy;
    let timeBank;
    let wavePlan;

    function reset(runSeed = Math.floor(Math.random() * 0x100000000), level = state.difficulty ?? "hard") {
      const settings = DIFFICULTIES[level];
      Object.assign(state, {
        phase: "day",
        wave: 1,
        seed: runSeed,
        rerolls: 1,
        score: 0,
        bloodMoon: false,
        research: new Set(),
        choices: [],
        power: "barrage",
        priority: "nearest",
        lockout: 0,
        showRoutes: true,
        victory: false,
        report: null,
        wood: settings.timber,
        difficulty: level,
        difficultyMultiplier: settings.strength,
        terrain: window.FortSimulation.makeTerrain(runSeed),
        beacon: { ...BEACON, hp: BEACON_HP },
        walls: starterWalls(),
        structures: new Map(),
        buildHistory: [],
        enemies: [],
        effects: [],
        incoming: 0,
        lastReward: 0,
        notice: ""
      });
      timeBank = 0;
      relics.reset(runSeed);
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
      const climates = ["clear", "rain", "snow", "clear"];
      const climate = (Number(state.seed) + state.wave) >>> 0;
      state.weather = state.bloodMoon ? "blood" : climates[climate % climates.length];
      wavePlan = planWave(state);
      state.routes = battlefield.projectRoutes();
    }

    function build(col, row, kind) {
      if (!battlefield.build(col, row, kind)) return false;
      state.routes = battlefield.projectRoutes();
      return true;
    }

    function buildRun(tiles, kind) {
      if (kind !== "wall" && kind !== "bulwark") return false;
      const history = [];
      const before = state.wood;
      for (const { col, row } of tiles) battlefield.build(col, row, kind, history);
      if (!history.length) return false;
      state.routes = battlefield.projectRoutes();
      state.notice = `${history.length} wall tiles · ${before - state.wood} timber spent.`;
      return true;
    }

    function undoBuild() {
      if (!battlefield.undoBuild()) return false;
      state.routes = battlefield.projectRoutes();
      return true;
    }

    function startNight() {
      if (state.phase !== "day" || state.choices.length || state.offers.length) return false;
      state.phase = "night";
      state.buildHistory.length = 0;
      state.notice = "";
      timeBank = 0;
      combat.start(wavePlan);
      return true;
    }

    function finishNight() {
      if (state.phase !== "night" || state.incoming || state.enemies.length) return;
      state.phase = "day";
      const kills = state.report.tower + state.report.beacon + state.report.ember + state.report.thorns;
      state.score += 100 * state.wave + 10 * kills + state.beacon.hp;
      state.lastReward = 8 + Math.min(state.wave, 6) + relics.reward();
      if (state.bloodMoon) {
        state.lastReward += 6;
        state.score += 250;
      }
      if (state.research.has("charcoal")) state.lastReward += 5;
      for (const { kind } of state.structures.values()) {
        state.lastReward += BUILD_ITEMS[kind].income ?? 0;
      }
      state.wood += state.lastReward;
      state.beacon.hp = Math.min(BEACON_HP, state.beacon.hp + relics.heal() + (state.research.has("sanctuary") ? 16 : 6));
      state.wave += 1;
      state.notice = "";
      state.victory = state.wave === CAMPAIGN_LENGTH + 1;
      state.bloodMoon = false;
      strategy.dawn();
      if (state.wave % 2 === 0) relics.draft();
      prepareWave();
    }

    function step(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      timeBank += dt;
      while (timeBank + 1e-9 >= STEP_SECONDS && (state.phase === "night" || state.effects.length)) {
        combat.tick(STEP_SECONDS);
        finishNight();
        timeBank -= STEP_SECONDS;
      }
      if (state.phase !== "night" && !state.effects.length) timeBank = 0;
    }

    reset(seed, difficulty);
    return {
      state, buildCost, canBuild, previewRoutes: battlefield.projectRoutes, build, buildRun, undoBuild, switchPower, chooseResearch,
      chooseRelic: relics.choose, reroll, toggleBloodMoon, startNight, step, reset
    };
  }

  window.FortCore = {
    COLS, ROWS, WALL_HP, BEACON_HP, WALL_COST, REPAIR_COST, BUILD_ITEMS,
    DIFFICULTIES, createGame
  };
})();
