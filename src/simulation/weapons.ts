import { ENEMY_TYPES, BUILD_ITEMS, BEACON_CRITICAL_HP } from "./rules.ts";
import { CELLS, BEACON_CELL } from "./cells.ts";
import { createDamage, type EmitEffect, type BoltSource } from "./damage.ts";
import { createSpecialists } from "./specialists.ts";
import { createFortress } from "./fortress.ts";
import { isTowerKind, towerStats } from "./paths.ts";
import { signalRangeBonus } from "./utility.ts";
import type { Enemy, GameState, Point, Structure } from "./model.ts";

export type { EmitEffect } from "./damage.ts";

export function createWeapons(state: GameState, effect: EmitEffect) {
  const { applyAuras, strike } = createDamage(state, effect);
  const specialists = createSpecialists(state, effect, strike);
  const fortress = createFortress(state, effect, strike);
  let nextBolt = 0;
  let signalPosts: Structure[] | undefined;
  let boltsFired = 0;

  function targetAt(origin: Point, range: number, kind?: Structure["kind"], exclude?: Enemy): Enemy | null {
    const { x, y } = origin;
    let hasPreferred = false;
    let target = null;
    let best = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0 || enemy === exclude) continue;
      const flying = ENEMY_TYPES[enemy.kind].flying;
      if ((kind === "cannon" && flying) || (kind === "sky" && !flying)) continue;
      const distance = Math.hypot(enemy.x - x, enemy.y - y);
      if (distance > range) continue;
      // Specialist priorities take precedence over player preferences.
      // Apply the usual targeting rule within the preferred group.
      const preferred = kind === "venom" && !enemy.poisoned;
      if (hasPreferred && !preferred) continue;
      let score = distance;
      if (state.priority === "heavy") score = -enemy.maxHp;
      if (state.priority === "air" && ENEMY_TYPES[enemy.kind].flying) score -= range + 1;
      if (state.priority === "support" && (enemy.kind === "herald" || enemy.kind === "shieldbearer" ||
          (enemy.kind === "necromancer" && enemy.raises !== 0))) score -= range + 1;
      if (score < best || (preferred && !hasPreferred)) {
        hasPreferred = preferred;
        target = enemy;
        best = score;
      }
    }
    return target;
  }

  function boltDamage(target: Enemy, damage: number) {
    if (state.research.has("pierce")) return damage * (target.kind === "brute" ? 1.25 : 1);
    return damage * (ENEMY_TYPES[target.kind].boltMultiplier ?? 1);
  }

  function bolt(target: Enemy, x: number, y: number, damage: number, source: BoltSource) {
    const relics = state.relics;
    boltsFired++;
    if (state.research.has("salvo")) damage *= 1.3;
    if (boltsFired % 5 === 0) damage *= 1 + (relics.star ?? 0);
    if (Math.hypot(target.x - x, target.y - y) >= 3) damage *= 1 + (relics.compass ?? 0) * 0.3;
    effect("bolt", target.x, target.y, 0.26, { fromX: x, fromY: y, source });
    strike(target, boltDamage(target, damage), source);
    if (!relics.storm) return;
    let distance = 2.25;
    let arc: Enemy | undefined;
    for (const enemy of state.enemies) {
      if (enemy === target || enemy.hp <= 0) continue;
      const gap = Math.hypot(target.x - enemy.x, target.y - enemy.y);
      if (gap <= distance) {
        distance = gap;
        arc = enemy;
      }
    }
    if (arc) {
      effect("lightning", arc.x, arc.y, 0.36, { fromX: target.x, fromY: target.y });
      strike(arc, boltDamage(arc, damage) * 0.25 * relics.storm, source, "lightning");
    }
  }

  function ember(structure: Structure, { x, y }: Point, target: Enemy, damage: number) {
    let radius = BUILD_ITEMS.ember.radius + (state.relics.cinder ?? 0) * 0.35;
    if (structure.path === "a") radius += 0.8;
    if (state.research.has("wildfire")) radius *= 1.65;
    if (state.weather === "rain") radius *= 1.3;
    effect("ember", target.x, target.y, 0.45, { fromX: x, fromY: y, radius });
    for (const enemy of state.enemies) {
      if (enemy.hp > 0 && Math.hypot(enemy.x - target.x, enemy.y - target.y) <= radius) {
        const thermalShock = enemy.slowed && state.research.has("shatter");
        const core = structure.path === "b" && target === enemy;
        strike(enemy, damage * (thermalShock ? 2 : 1) * (core ? 1.75 : 1), "ember");
      }
    }
  }

  function fireStructure(structure: Structure, origin: Point, dt: number) {
    const { kind } = structure;
    if (!isTowerKind(kind) || kind === "frost") return;
    structure.cooldown = Math.max(0, structure.cooldown - dt);
    if (structure.cooldown > 0) return;
    // Posts are immobile and cannot be damaged during a battle.
    const signal = signalPosts && signalRangeBonus(signalPosts, structure);
    const { range, damage, interval } = towerStats(structure, state, signal);
    const focus = kind === "prism" ? specialists.focused(structure, origin, range) : null;
    const target = focus ?? targetAt(origin, range, kind);
    if (!target) return;
    structure.cooldown = interval;
    switch (kind) {
      case "tower":
        return bolt(target, origin.x, origin.y, damage, "tower");
      case "ember":
        return ember(structure, origin, target, damage);
      case "prism":
      case "repeater": {
        const second = structure.path === "b" ? targetAt(origin, range, kind, target) : null;
        return specialists[kind](structure, origin, target, damage, second);
      }
      default:
        return specialists[kind](structure, origin, target, damage);
    }
  }

  function fire(dt: number) {
    applyAuras();
    specialists.tickPoison(dt);
    if (state.fortress) fortress.fire(dt);
    let elapsed = state.power === "barrage" ? dt * 1.35 : dt;
    if (state.beacon.hp <= BEACON_CRITICAL_HP) elapsed *= 1 + (state.relics.resolve ?? 0) * 0.35;
    nextBolt -= elapsed;
    if (nextBolt <= 0) {
      const { x, y } = CELLS[BEACON_CELL];
      const target = targetAt(CELLS[BEACON_CELL], state.research.has("eagle") ? 5.75 : 4.25);
      if (target) {
        nextBolt = 0.54;
        bolt(target, x, y, 17, "beacon");
      }
    }
    for (const [index, structure] of state.structures) {
      if (structure.integrity !== 0) fireStructure(structure, CELLS[index], elapsed);
    }
  }

  function thorn(enemy: Enemy) {
    strike(enemy, 3 * (state.relics.thorn ?? 0), "thorns", "thorn");
  }

  function reset() {
    signalPosts = [...state.structures.values()].filter(structure => structure.kind === "signal");
    specialists.reset();
    fortress.reset();
    nextBolt = 0;
    boltsFired = 0;
    for (const structure of state.structures.values()) structure.cooldown = 0;
  }
  return { fire, reset, thorn, relink: fortress.relink };
}
