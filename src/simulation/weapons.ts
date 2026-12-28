import { ENEMY_TYPES, BUILD_ITEMS } from "./rules.ts";
import { CELLS, BEACON_CELL } from "./battlefield.ts";
import type { CombatEffect, Enemy, GameState, Structure } from "./model.ts";

type BoltSource = "beacon" | "tower";
type Weapon = BoltSource | "ember" | "thorns";
type DamageSource = Weapon | "lightning" | "shatter" | "thorn";
type EffectKind = "bolt" | "lightning" | "ember" | "shatter" | "hit" | "damage" | "kill";

export type EmitEffect = (
  kind: EffectKind,
  x: number,
  y: number,
  duration: number,
  details: Omit<CombatEffect, "kind" | "x" | "y" | "duration" | "life">
) => void;

export function createWeapons(state: GameState, effect: EmitEffect) {
  let nextBolt = 0;
  let boltsFired = 0;

  function targetAt(x: number, y: number, range: number): Enemy | null {
    let target = null;
    let best = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      const distance = Math.hypot(enemy.x - x, enemy.y - y);
      if (distance > range) continue;
      let score = distance;
      if (state.priority === "heavy") score = -enemy.maxHp;
      if (state.priority === "air" && ENEMY_TYPES[enemy.kind].flying) score -= range + 1;
      if (state.priority === "support" && enemy.kind === "herald") score -= range + 1;
      if (score < best) {
        target = enemy;
        best = score;
      }
    }
    return target;
  }

  function mazeMultiplier(target: Enemy) {
    if (ENEMY_TYPES[target.kind].flying) return 1;
    const { trail, gauntlet } = state.relics;
    let multiplier = 1 - target.guard / 100;
    if (trail) multiplier *= 1 + Math.min(12, Math.floor(target.steps / 6)) * 0.05 * trail;
    if (gauntlet) {
      const walls = CELLS[target.tile].adjacent.filter(index => (state.walls.get(index)?.hp ?? 0) > 0);
      if (walls.length >= 2) multiplier *= 1 + 0.4 * gauntlet;
    }
    return multiplier;
  }

  function strike(target: Enemy, damage: number, weapon: Weapon, source: DamageSource = weapon) {
    if (target.hp <= 0) return;
    const relics = state.relics;
    if (source !== "shatter" && source !== "thorn") {
      damage *= mazeMultiplier(target);
      if (target.elite === "armored" && weapon === "ember") damage *= 0.5;
      if (target.hasted || ENEMY_TYPES[target.kind].flying) damage *= 1 + (relics.talon ?? 0) * 0.35;
      if (target.kind === "warden" || target.kind === "brute") damage *= 1 + (relics.crown ?? 0) * 0.35;
    }
    const amount = Math.ceil(Math.min(damage, target.hp));
    target.hp -= damage;
    effect("damage", target.x, target.y, 0.85, { amount, source, boss: target.kind === "warden" });
    if (target.hp > 0) return;
    // Relic kills belong to the original weapon in the battle report.
    if (state.report) state.report[weapon]++;
    effect("kill", target.x, target.y, 0.65, { source, boss: target.kind === "warden" });
    if (!target.slowed || !relics.glacier || source === "shatter") return;
    const radius = 1.35;
    effect("shatter", target.x, target.y, 0.55, { radius });
    for (const other of state.enemies) {
      if (Math.hypot(other.x - target.x, other.y - target.y) <= radius) {
        strike(other, relics.glacier * 8, weapon, "shatter");
      }
    }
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

  function applyAuras() {
    const winter = state.power === "winter";
    const herald = ENEMY_TYPES.herald;
    const heralds = state.enemies.filter(enemy => enemy.kind === "herald");
    for (const enemy of state.enemies) {
      enemy.slowed = false;
      enemy.hasted = heralds.some(other => other !== enemy &&
        Math.hypot(other.x - enemy.x, other.y - enemy.y) <= herald.auraRadius);
    }
    for (const [index, ward] of state.structures) {
      if (ward.kind !== "frost") continue;
      const { x, y } = CELLS[index];
      const range = BUILD_ITEMS.frost.range + (ward.level - 1) * 0.5;
      for (const enemy of state.enemies) {
        if (!winter && ENEMY_TYPES[enemy.kind].flying) continue;
        if (Math.hypot(enemy.x - x, enemy.y - y) <= range) enemy.slowed = true;
      }
    }
  }

  function fireStructure(structure: Structure, x: number, y: number, dt: number) {
    if (structure.kind !== "tower" && structure.kind !== "ember") return;
    structure.cooldown = Math.max(0, structure.cooldown - dt);
    if (structure.cooldown > 0) return;
    const item = BUILD_ITEMS[structure.kind];
    const bonus = (structure.level - 1) * 0.5;
    const tower = structure.kind === "tower";
    const range = item.range + bonus + (tower && state.research.has("eagle") ? 1.5 : 0);
    const target = targetAt(x, y, range);
    if (!target) return;
    structure.cooldown = item.interval;
    const damage = item.damage * (1 + bonus);
    if (tower) {
      bolt(target, x, y, damage, "tower");
      return;
    }
    let radius = BUILD_ITEMS.ember.radius + (state.relics.cinder ?? 0) * 0.35;
    if (state.research.has("wildfire")) radius *= 1.65;
    if (state.weather === "rain") radius *= 1.3;
    effect("ember", target.x, target.y, 0.45, { fromX: x, fromY: y, radius });
    for (const enemy of state.enemies) {
      if (enemy.hp > 0 && Math.hypot(enemy.x - target.x, enemy.y - target.y) <= radius) {
        const thermalShock = enemy.slowed && state.research.has("shatter");
        strike(enemy, thermalShock ? damage * 2 : damage, "ember");
      }
    }
  }

  function fire(dt: number) {
    applyAuras();
    let elapsed = state.power === "barrage" ? dt * 1.35 : dt;
    if (state.beacon.hp <= 35) elapsed *= 1 + (state.relics.resolve ?? 0) * 0.35;
    nextBolt -= elapsed;
    if (nextBolt <= 0) {
      const { x, y } = CELLS[BEACON_CELL];
      const target = targetAt(x, y, state.research.has("eagle") ? 5.75 : 4.25);
      if (target) {
        nextBolt = 0.54;
        bolt(target, x, y, 17, "beacon");
      }
    }
    for (const [index, structure] of state.structures) {
      const { x, y } = CELLS[index];
      fireStructure(structure, x, y, elapsed);
    }
  }

  function thorn(enemy: Enemy) {
    strike(enemy, 3 * (state.relics.thorn ?? 0), "thorns", "thorn");
  }

  function reset() {
    nextBolt = 0;
    boltsFired = 0;
    for (const structure of state.structures.values()) structure.cooldown = 0;
  }
  return { fire, reset, thorn };
}
