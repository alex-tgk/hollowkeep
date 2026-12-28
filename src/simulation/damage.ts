import { ENEMY_TYPES } from "./rules.ts";
import { BEACON_CELL, CELLS } from "./cells.ts";
import { awardDrops } from "./materials.ts";
import { towerStats } from "./paths.ts";
import { techDamage } from "./tech-tree.ts";
import { refreshShields } from "./support.ts";
import type { CombatEffect, Enemy, GameState } from "./model.ts";

export type BoltSource = "beacon" | "tower";
type Weapon = BoltSource | "ember" | "thorns";
type DamageSource = Weapon | "lightning" | "shatter" | "thorn" | "storm" | "cannon" | "venom" | "prism" | "sky" | "repeater";
type EffectKind = "bolt" | "lightning" | "ember" | "shatter" | "hit" | "damage" | "kill"
  | "cannon" | "prism" | "flak" | "freeze" | "tempest" | "blizzard" | "revive" | "snare" | "waystone";

export type EmitEffect = (
  kind: EffectKind,
  x: number,
  y: number,
  duration: number,
  details: Omit<CombatEffect, "kind" | "x" | "y" | "duration" | "life">
) => void;

export function createDamage(state: GameState, effect: EmitEffect) {
  // Brittle Ice is an aura, not a stacking debuff. Rebuild it every tick.
  const brittle = new Set<Enemy>();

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
      damage *= mazeMultiplier(target) * techDamage(state.tech, target, source);
      if (target.shielded) damage *= 0.6;
      const research = state.research;
      if (target.poisoned && (source === "cannon" || source === "ember") && research.has("volatile")) damage *= 1.4;
      if (target.steps >= 18 && research.has("switchfire")) damage *= 1.15;
      if (research.has("sentinel")) {
        const beacon = CELLS[BEACON_CELL];
        if (Math.hypot(target.x - beacon.x, target.y - beacon.y) <= 3) damage *= 1.2;
      }
      if (target.kind === "warden" && research.has("dethrone")) damage *= 1.25;
      if (target.hp <= target.maxHp * 0.3 && research.has("mercy")) damage *= 1.35;
      if (brittle.has(target)) damage *= 1.15;
      if (target.elite === "armored" && weapon === "ember") damage *= 0.5;
      if (target.hasted || ENEMY_TYPES[target.kind].flying) damage *= 1 + (relics.talon ?? 0) * 0.35;
      if (target.kind === "warden" || target.kind === "brute") damage *= 1 + (relics.crown ?? 0) * 0.35;
    }
    const amount = Math.ceil(Math.min(damage, target.hp));
    target.hp -= damage;
    effect("damage", target.x, target.y, 0.85, { amount, source, boss: target.kind === "warden" });
    if (target.hp > 0) return;
    if (target.kind === "shieldbearer") refreshShields(state.enemies);
    // A second life is worth no extra loot, score, or kills in the report.
    if (!target.revived) {
      if (state.report) state.report[weapon]++;
      awardDrops(state, target);
    }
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

  function applyAuras() {
    brittle.clear();
    refreshShields(state.enemies);
    const winter = state.power === "winter";
    const herald = ENEMY_TYPES.herald;
    const heralds = state.enemies.filter(enemy => enemy.kind === "herald");
    for (const enemy of state.enemies) {
      enemy.slowed = false;
      enemy.hasted = heralds.some(other => other !== enemy &&
        Math.hypot(other.x - enemy.x, other.y - enemy.y) <= herald.auraRadius);
    }
    for (const [index, ward] of state.structures) {
      if (ward.kind !== "frost" || ward.integrity === 0) continue;
      const { x, y } = CELLS[index];
      const { range } = towerStats(ward, state);
      for (const enemy of state.enemies) {
        if (!winter && ward.path !== "b" && ENEMY_TYPES[enemy.kind].flying) continue;
        if (Math.hypot(enemy.x - x, enemy.y - y) > range) continue;
        enemy.slowed = true;
        if (ward.path === "b") brittle.add(enemy);
      }
    }
  }

  return { strike, applyAuras };
}

export type Strike = ReturnType<typeof createDamage>["strike"];
