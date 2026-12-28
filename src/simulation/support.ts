import { ENEMY_TYPES } from "./rules.ts";
import type { EmitEffect } from "./damage.ts";
import type { Enemy } from "./model.ts";

function nearby(a: Enemy, b: Enemy, radius: number) {
  return Math.hypot(a.x - b.x, a.y - b.y) <= radius;
}

export function refreshShields(enemies: Enemy[]) {
  const bearers = enemies.filter(enemy => enemy.kind === "shieldbearer" && enemy.hp > 0);
  const radius = ENEMY_TYPES.shieldbearer.auraRadius;
  for (const enemy of enemies) {
    // Overlapping shields never stack or allow two bearers to protect each other.
    enemy.shielded = enemy.kind !== "shieldbearer" && !ENEMY_TYPES[enemy.kind].flying &&
      bearers.some(bearer => nearby(bearer, enemy, radius));
  }
}

export function raiseFallen(enemies: Enemy[], effect: EmitEffect) {
  const radius = ENEMY_TYPES.necromancer.auraRadius;
  for (const [i, fallen] of enemies.entries()) {
    if (fallen.hp > 0 || fallen.revived) continue;
    if (fallen.kind !== "brute" && fallen.kind !== "runner" &&
        fallen.kind !== "breaker" && fallen.kind !== "prowler") continue;
    const caster = enemies.find(foe => foe.kind === "necromancer" && foe.hp > 0 &&
      foe.raises && nearby(foe, fallen, radius));
    if (!caster?.raises) continue;
    caster.raises--;
    // Preserve the exact point along the path. A new object keeps the dead
    // unit's poison stacks and beam locks from following it into its second life.
    const hp = Math.ceil(fallen.maxHp * 0.4);
    enemies[i] = {
      ...fallen, revived: true, hp, maxHp: hp, poisoned: false, shielded: false,
      slowed: false, hasted: false, snare: 0, stall: 0.6, attackDelay: 0.8
    };
    effect("revive", fallen.x, fallen.y, 0.85, { fromX: caster.x, fromY: caster.y });
  }
}
