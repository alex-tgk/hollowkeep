import test from "node:test";
import assert from "node:assert/strict";
import { arena, near } from "./arena.ts";
import { BUILD_ITEMS, UPGRADE_COSTS } from "../src/simulation/index.ts";
import { PATHS, towerStats, type TowerKind } from "../src/simulation/paths.ts";

test("paths keep their effect at every rank and upgrading beats copying same-lane weapons", () => {
  assert.equal(Object.keys(PATHS).length, 9);
  for (const kind of Object.keys(PATHS) as TowerKind[]) {
    for (const path of ["a", "b"] as const) {
      const { tower, state } = arena(kind, path);
      const base = towerStats(tower, state);
      let previousDamage = base.damage;
      for (const level of [2, 3]) {
        const stats = towerStats({ ...tower, level }, state);
        near(stats.range, base.range + (kind === "frost" ? 0.75 : 0.5) * (level - 1));
        if (base.damage) {
          const timber = UPGRADE_COSTS[level - 2];
          assert.ok((stats.damage - previousDamage) / timber > base.damage / BUILD_ITEMS[kind].cost,
            `${kind} ${path}: rank ${level} should buy more damage per timber`);
          previousDamage = stats.damage;
        }
        near(stats.interval, base.interval);
      }
    }
  }
});

test("an upgraded Bolt wins the same-lane volley at equal timber cost", () => {
  const focused = arena("tower");
  focused.tower.level = 3;
  const spread = arena("tower");
  spread.addTower("tower");
  spread.addTower("tower");
  assert.equal(BUILD_ITEMS.tower.cost + UPGRADE_COSTS[0] + UPGRADE_COSTS[1], 3 * BUILD_ITEMS.tower.cost);
  const focusedTarget = focused.foe(1);
  const spreadTarget = spread.foe(1);
  focused.fire(0);
  spread.fire(0);
  near(1000 - focusedTarget.hp, 46.5);
  near(1000 - spreadTarget.hp, 45);
});

test("Longbow extends range and power; Quickdraw reduces the cooldown", () => {
  const long = arena("tower", "a");
  const far = long.foe(4.9);
  long.fire(0);
  near(1000 - far.hp, 15 * 1.25);
  const quick = arena("tower", "b");
  quick.foe();
  quick.fire(0);
  near(quick.tower.cooldown, 0.69 / 1.5);
});

test("Snowfield covers distant ground; overlapping Brittle Ice catches air without stacking", () => {
  const snow = arena("frost", "a");
  const ground = snow.foe(2.7);
  const air = snow.foe(1, "wisp");
  snow.fire(0);
  assert.ok(ground.slowed && !air.slowed);
  const ice = arena("frost", "b");
  ice.addTower("frost", "b");
  ice.addTower("tower");
  const flyer = ice.foe(1, "wisp");
  ice.fire(0);
  assert.ok(flyer.slowed);
  near(1000 - flyer.hp, 15 * 1.15);
});

test("Firestorm widens blasts; White Heat boosts only the direct hit", () => {
  for (const path of ["a", "b"] as const) {
    const { fire, foe } = arena("ember", path);
    const targets = [foe(), foe(1.5), foe(2.9)];
    fire(0);
    assert.deepEqual(targets.map(t => 1000 - t.hp), path === "a" ? [14, 14, 14] : [24.5, 14, 0]);
  }
});

test("Storm arcs only to distinct neighbors, decaying by 25% per jump", () => {
  for (const path of [undefined, "a", "b"] as const) {
    const { fire, foe } = arena("storm", path);
    const targets = [1, 2, 3, 4, 5, 6].map(d => foe(d));
    fire(0);
    targets.forEach((target, i) => {
      const damage = 10 * 0.75 ** i * (path === "b" && i < 2 ? 1.75 : 1);
      near(1000 - target.hp, i < (path === "a" ? 5 : 3) ? damage : 0);
    });
  }
});

test("cannons ignore air, strip guard before splash or reload faster", () => {
  for (const path of ["a", "b"] as const) {
    const { fire, foe, tower } = arena("cannon", path);
    const wisp = foe(1, "wisp");
    const targets = [foe(1.5), foe(2.5)];
    targets.forEach(enemy => enemy.guard = 50);
    fire(0);
    assert.equal(wisp.hp, 1000);
    near(tower.cooldown, path === "a" ? 1.95 : 1.95 / 1.5);
    assert.ok(targets.every(enemy => enemy.hp === (path === "a" ? 968 : 984)));
  }
});

test("Contagion spreads poison twice; Nightshade keeps ticking after leaving range", () => {
  for (const path of ["a", "b"] as const) {
    const { fire, foe } = arena("venom", path);
    const targets = [foe(), foe(1.2), foe(1.3), foe(1.4)];
    fire(0);
    targets.forEach(enemy => enemy.x = 8);
    fire(6);
    assert.deepEqual(targets.map(t => 1000 - t.hp), path === "a" ? [20, 12, 12, 0] : [32, 0, 0, 0]);
    assert.ok(targets.every(enemy => !enemy.poisoned));
  }
});

test("venom favors fresh targets and a lethal tick awards drops exactly once", () => {
  const { fire, foe, state } = arena("venom");
  const runner = foe(1, "runner");
  runner.hp = 12;
  const second = foe(1.5);
  fire(0);
  fire(0.85);
  assert.equal(second.hp, 992);
  fire(0.2);
  fire(1);
  assert.equal(state.report?.tower, 1);
  assert.equal(state.report?.drops.fang, 2);
  assert.equal(state.materials.fang, 2);
});

test("glacial splash kills credit the originating tower and cannot double-award loot", () => {
  const { fire, foe, state, addTower } = arena("cannon");
  state.relics.glacier = 1;
  addTower("frost");
  foe(1, "brute").hp = 10;
  foe(1.1, "breaker").hp = 8;
  fire(0);
  assert.equal(state.report?.tower, 2);
  assert.equal(state.materials.iron, 3);
  assert.equal(state.effects.filter(e => e.kind === "loot").length, 2);
});

test("prisms maintain focus, split charged damage and reset after switching", () => {
  for (const path of [undefined, "a", "b"] as const) {
    const { fire, foe } = arena("prism", path);
    const first = foe(2);
    fire(0);
    const closer = foe();
    for (let i = 0; i < 5; i++) fire(0.36);
    near(1000 - first.hp, path === "a" ? 80 : 52);
    near(1000 - closer.hp, path === "b" ? 48 * 0.6 : 0);
    first.x = 8;
    const hp = closer.hp;
    fire(0.36);
    near(hp - closer.hp, 4);
  }
});

test("Skywatch only targets flyers; both paths stay air-only", () => {
  const { state, fire, foe } = arena("sky", "b");
  state.priority = "heavy";
  const ground = foe();
  ground.maxHp = 5000;
  const air = [foe(1.5, "wisp"), foe(2, "wisp")];
  fire(0);
  near(ground.hp, 1000);
  near(air[0].hp, 964);
  near(air[1].hp, 1000 - 36 * 0.6);
  const horizon = arena("sky", "a");
  const groundOnly = horizon.foe(1);
  horizon.fire(0);
  near(groundOnly.hp, 1000);
  const far = horizon.foe(5.5, "wisp");
  horizon.fire(0);
  near(far.hp, 955);
});

test("Deadeye triples every fourth shot; Twinshot fires at a second target", () => {
  for (const path of ["a", "b"] as const) {
    const { fire, foe } = arena("repeater", path);
    const targets = [foe(), foe(2)];
    for (let i = 0; i < 4; i++) fire(0.26);
    assert.deepEqual(targets.map(t => 1000 - t.hp), path === "a" ? [30, 0] : [20, 14]);
  }
});
