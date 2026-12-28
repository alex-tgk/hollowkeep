import assert from "node:assert/strict";
import test from "node:test";
import {
  BEACON, createCombat, createGame, planWave, STEP_SECONDS, type EnemyKind
} from "../src/simulation/index.ts";
import { createDamage } from "../src/simulation/damage.ts";
import { arena } from "./arena.ts";

const supports = ["shieldbearer", "necromancer"] as const;

test("support packs debut on nights 7 and 9 and are forecast even under Blood Moon", () => {
  const { state } = createGame(42);
  for (const bloodMoon of [false, true]) {
    state.bloodMoon = bloodMoon;
    const first = new Map();
    for (let wave = 1; wave <= 31; wave++) {
      state.wave = wave;
      const plan = planWave(state);
      for (const kind of supports) {
        const count = plan.filter(foe => foe.kind === kind).length;
        const entry = state.forecast.find(foe => foe.kind === kind);
        assert.equal(entry?.count ?? 0, count);
        if (!count) continue;
        assert.match(entry!.warning!, /Support/);
        if (!first.has(kind)) first.set(kind, wave);
      }
    }
    assert.equal(first.get("shieldbearer"), 7);
    assert.equal(first.get("necromancer"), 9);
  }
});

test("Support targeting picks a bearer or active caster over a closer escort", () => {
  for (const kind of supports) {
    const { state, foe, fire } = arena("tower");
    state.priority = "support";
    const near = foe(1);
    const support = foe(2, kind);
    fire(STEP_SECONDS);
    assert.ok(support.hp < support.maxHp);
    assert.equal(near.hp, near.maxHp);
  }
});

test("both supports take the open detour without attacking buildings", () => {
  for (const kind of supports) {
    const game = createGame(42);
    const { state } = game;
    assert.ok(game.chooseRelic(state.offers[0]));
    assert.ok(game.build(BEACON.col, BEACON.row + 1, "tower"));
    assert.ok(game.build(BEACON.col + 1, BEACON.row + 1, "wall"));
    const walls = structuredClone(state.walls);
    assert.ok(game.startNight());
    state.incoming = 0;
    Object.assign(state.enemies[0], { kind, hp: 100000, maxHp: 100000 });
    game.step(90);
    assert.ok(state.report?.damage);
    assert.equal(state.report.breaches, 0);
    assert.deepEqual(state.walls, walls);
    for (const tower of state.structures.values()) assert.equal(tower.integrity, undefined);
  }
});

test("shields cover nearby ground allies once and drop when the last bearer dies", () => {
  const { state, foe } = arena("tower");
  const ally = foe(1);
  const bearer = foe(2, "shieldbearer");
  const other = foe(2, "shieldbearer");
  const wisp = foe(1, "wisp");
  const distant = foe(5);
  const { applyAuras, strike } = createDamage(state, () => {});
  applyAuras();
  for (const target of [ally, bearer, other, wisp, distant]) strike(target, 100, "tower");
  assert.equal(ally.hp, 940);
  for (const target of [bearer, other, wisp, distant]) assert.equal(target.hp, 900);
  strike(bearer, 999, "tower");
  assert.ok(ally.shielded);
  strike(other, 999, "tower");
  strike(ally, 100, "tower");
  assert.equal(ally.hp, 840);
  assert.equal(state.materials.iron, 2);
});

// Stationary troops at a spawn stay out of beacon range. Resolve real kills
// inside the fixed-step update, including simultaneous caster and escort deaths.
function encounter(...kinds: EnemyKind[]) {
  const { state } = createGame(42);
  state.phase = "night";
  const combat = createCombat(state, { updateRoutes() {}, nextCell: () => null });
  combat.start(kinds.map(kind => ({ kind, lane: 0, elite: null, delay: 0 })));
  const tick = () => combat.tick(STEP_SECONDS);
  while (state.incoming) tick();
  const { strike } = createDamage(state, () => {});
  const kill = (index: number) => strike(state.enemies[index], 100000, "tower");
  return { state, tick, kill };
}

test("a Necromancer spends two charges; second lives give no extra kills, score or loot", () => {
  const { state, kill, tick } = encounter("necromancer", "brute", "runner", "breaker");
  const [caster, brute] = state.enemies;
  kill(1);
  tick();
  const raised = state.enemies[1];
  assert.ok(raised.revived);
  assert.equal(raised.hp, Math.ceil(brute.maxHp * .4));
  assert.equal(raised.x, brute.x);
  assert.equal(raised.y, brute.y);
  kill(1);
  tick();
  assert.equal(caster.raises, 1);
  assert.equal(state.enemies.length, 3);
  kill(1);
  kill(2);
  tick();
  assert.equal(caster.raises, 0);
  assert.equal(state.enemies.length, 2);
  assert.equal(state.effects.filter(effect => effect.kind === "revive").length, 2);
  kill(1);
  kill(0);
  tick();
  assert.equal(state.enemies.length, 0);
  assert.equal(state.report?.tower, 4);
  assert.deepEqual(state.materials, { iron: 3, fang: 2, aether: 2 });
});

test("casters cannot raise support, bosses, flyers, distant troops or allies after death", () => {
  const { state, kill, tick } = encounter("necromancer", "wisp", "warden", "shieldbearer", "herald", "runner", "brute");
  state.enemies[5].x -= 4;
  for (let i = 1; i <= 5; i++) kill(i);
  tick();
  assert.equal(state.enemies.length, 2);
  kill(0);
  kill(1);
  tick();
  assert.equal(state.enemies.length, 0);
});
