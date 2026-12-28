import test from "node:test";
import assert from "node:assert/strict";
import type { EnemyKind, EliteKind, GameState, Structure, WavePlan } from "../src/simulation/index.ts";
import {
  createGame, createCombat, planWave, indexOf, BEACON_CELL,
  BEACON, SPAWNS, STEP_SECONDS
} from "../src/simulation/index.ts";

test("the vanguard varies by seed without rerolling on Blood Moon", () => {
  const modifiers = new Set();
  const lanes = new Set();
  for (const seed of [0, 1, 2, 3, 4, 5, 6, 7, 42, 89, 12345, "named"]) {
    const { state } = createGame(seed);
    for (let wave = 1; wave <= 20; wave++) {
      state.wave = wave;
      const plan = planWave(state);
      const { elite } = state.mission;
      assert.equal(state.forecast.reduce((n, type) => n + type.count, 0), plan.length);
      assert.equal(state.approaches.reduce((n, lane) => n + lane.count, 0), plan.length);
      if (wave < 3) {
        assert.equal(elite, null);
      } else {
        assert.ok(elite);
        assert.equal(elite.lane, SPAWNS[plan[0].lane].label);
        assert.equal(elite.kind, plan[0].elite);
        modifiers.add(elite.kind);
        lanes.add(elite.lane);
      }
      const wardens = (enemies: WavePlan) => enemies.filter(enemy => enemy.kind === "warden").length;
      if (wave <= 10) assert.equal(wardens(plan), wave % 5 ? 0 : wave / 5);
      state.bloodMoon = true;
      const blood = planWave(state);
      assert.ok(blood.length > plan.length);
      assert.equal(wardens(blood), wardens(plan));
      assert.deepEqual(state.mission.elite, elite);
      state.bloodMoon = false;
      assert.deepEqual(planWave(state), plan);
    }
  }
  assert.equal(modifiers.size, 4);
  assert.equal(lanes.size, SPAWNS.length);
});

// A compact four-corner path isolates movement and weapon effects from the
// seeded map. Start far enough from the beacon to exclude its automatic fire.
const path = [[8, 8], [9, 8], [9, 9], [10, 9], [10, 10], [11, 10]].map(([x, y]) => indexOf(x, y));

interface Encounter {
  kind?: EnemyKind;
  elite?: EliteKind;
  relics?: GameState["relics"];
  weapon?: Structure["kind"];
  attacking?: boolean;
}

function encounter({ kind = "prowler", elite, relics = {}, weapon, attacking = false }: Encounter) {
  const { state } = createGame(33, "normal");
  state.phase = "night";
  state.wave = 8;
  state.weather = "clear";
  state.relics = relics;
  state.mission.guard = 60;
  for (const [col, row] of [[7, 8], [8, 9], [9, 7], [10, 8], [9, 10], [11, 9]]) {
    state.walls.set(indexOf(col, row), { col, row, maxHp: 100, hp: 100, kind: "wall" });
  }
  if (weapon) state.structures.set(indexOf(8, 7), { col: 8, row: 7, cooldown: 0, kind: weapon, level: 1 });
  const combat = createCombat(state, {
    updateRoutes() {},
    nextCell: tile => attacking ? BEACON_CELL : path[path.indexOf(tile) + 1]
  });
  combat.start([{ kind, lane: 0, delay: 1, elite: elite ?? null }]);
  const enemy = state.enemies[0];
  const { col, row } = attacking ? { col: BEACON.col + 1, row: BEACON.row } : { col: 8, row: 8 };
  Object.assign(enemy, { tile: indexOf(col, row), x: col + 0.5, y: row + 0.5 });
  return { state, enemy, tick: () => combat.tick(STEP_SECONDS) };
}

test("each wall bend strips guard once and stalls; only walkers take thorns", () => {
  for (const kind of ["prowler", "wisp"] as const) {
    const { enemy, tick } = encounter({ kind, relics: { turnstile: 1, thorn: 1 } });
    const guard = new Set();
    let elapsed = 0;
    while (enemy.steps < 5 && elapsed < 10) {
      tick();
      elapsed += STEP_SECONDS;
      guard.add(enemy.guard);
    }
    assert.equal(enemy.steps, 5);
    if (kind === "wisp") {
      assert.deepEqual([...guard], [0]);
      assert.equal(enemy.hp, enemy.maxHp);
      assert.equal(enemy.wallSteps, 0);
    } else {
      assert.deepEqual([...guard], [60, 45, 30, 15, 0]);
      assert.equal(enemy.hp, enemy.maxHp - 6);
      assert.equal(enemy.wallSteps, 5);
      assert.ok(elapsed >= 5 / enemy.speed + 4 * 0.35);
    }
  }
});

test("thorn damage bypasses guard and counts the kill exactly once", () => {
  const { enemy, tick, state } = encounter({ relics: { thorn: 1 } });
  enemy.hp = 3;
  for (let i = 0; i < 240; i++) tick();
  assert.equal(state.report?.thorns, 1);
  assert.equal(state.enemies.length, 0);
});

function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, actual + " != " + expected);
}

test("distance, crossfire, guard and fire resistance stack on ground targets only", () => {
  function damage(kind: EnemyKind, elite?: EliteKind) {
    const { enemy, tick } = encounter({ kind, elite, relics: { trail: 1, gauntlet: 1 }, weapon: "ember" });
    enemy.steps = 90;
    tick();
    return enemy.maxHp - enemy.hp;
  }
  near(damage("prowler", "armored"), 14 * 1.6 * 1.4 * 0.4 * 0.5);
  near(damage("wisp"), 14);
});

test("elite movement and attack modifiers match the forecast", () => {
  function distance(elite?: EliteKind) {
    const { enemy, tick } = encounter({ elite, weapon: "frost" });
    tick();
    return enemy.x - 8.5;
  }
  function damage(elite?: EliteKind) {
    const { state, tick } = encounter({ elite, attacking: true });
    for (let i = 0; i < 40; i++) tick();
    assert.ok(state.report);
    return state.report.damage;
  }
  near(distance("swift") / distance(), 1.35);
  near(distance("rime") / distance(), (1 - 0.48 * 0.35) / 0.52);
  assert.equal(damage("frenzied"), 2 * damage());
});

test("Ghost Sands strengthens Frost Wards without slowing enemies outside them", () => {
  function distance(rank: number, weapon?: Structure["kind"]) {
    const { enemy, tick } = encounter({ relics: { hourglass: rank }, weapon });
    tick();
    return enemy.x - 8.5;
  }

  near(distance(1, "frost") / distance(0, "frost"), 0.46 / 0.52);
  near(distance(10, "frost") / distance(0, "frost"), 0.25 / 0.52);
  near(distance(1), distance(0));
});
