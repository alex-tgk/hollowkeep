import assert from "node:assert/strict";
import {
  createCombat, createGame, createWeapons, indexOf,
  type EnemyKind, type Structure
} from "../src/simulation/index.ts";
import type { TowerKind } from "../src/simulation/paths.ts";

// Hold foes outside beacon range to isolate tower targeting and cooldowns.
export function arena(kind: TowerKind, path?: Structure["path"]) {
  const { state } = createGame(11, "normal");
  state.phase = "night";
  state.power = "aegis";
  state.weather = "clear";
  const combat = createCombat(state, { updateRoutes() {}, nextCell: () => null });
  combat.start([{ kind: "prowler", lane: 0, delay: 1, elite: null }]);
  const [base] = state.enemies.splice(0);
  const weapons = createWeapons(state, (kind, x, y, duration, details) => {
    state.effects.push({ kind, x, y, duration, life: duration, ...details });
  });
  function addTower(kind: TowerKind, path?: Structure["path"]) {
    const col = 1;
    const row = 1 + state.structures.size;
    const tower: Structure = { col, row, kind, path, level: 1, cooldown: 0 };
    state.structures.set(indexOf(col, row), tower);
    return tower;
  }
  function foe(distance = 1, kind: EnemyKind = "prowler") {
    const x = 1.5 + distance;
    const enemy = {
      ...base, kind, x, y: 1.5, tile: indexOf(Math.floor(x), 1),
      id: state.enemies.length, hp: 1000, maxHp: 1000
    };
    state.enemies.push(enemy);
    return enemy;
  }
  return { state, tower: addTower(kind, path), addTower, foe, fire: weapons.fire, reset: weapons.reset };
}

export function near(actual: number, expected: number) {
  assert.ok(Math.abs(actual - expected) < 1e-6, actual + " != " + expected);
}
