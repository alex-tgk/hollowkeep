import type { EmitEffect, Strike } from "./damage.ts";
import type { Enemy, GameState, Point, Structure } from "./model.ts";
import { BUILD_ITEMS, ENEMY_TYPES } from "./rules.ts";

type Dose = { damage: number; ticks: number; untilTick: number };
type Focus = { target: Enemy; pulses: number };

export function createSpecialists(state: GameState, effect: EmitEffect, strike: Strike) {
  const doses = new Map<Enemy, Map<Structure, Dose>>();
  const beams = new Map<Structure, Focus>();
  const volleys = new Map<Structure, number>();
  const windups = new Map<Structure, Focus>();

  function reset() {
    doses.clear();
    beams.clear();
    volleys.clear();
    windups.clear();
  }

  function nearby(origin: Point, radius: number, excluded: Set<Enemy>, frostReach = 0) {
    let nearest: Enemy | null = null;
    let best = Infinity;
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0 || excluded.has(enemy)) continue;
      const chilled = frostReach > 0 && enemy.slowed;
      const gap = Math.hypot(origin.x - enemy.x, origin.y - enemy.y);
      if (gap > radius + (chilled ? frostReach : 0)) continue;
      const preferred = frostReach > 0 && nearest?.slowed;
      if (preferred && !chilled) continue;
      if (gap <= best || (chilled && !preferred)) {
        nearest = enemy;
        best = gap;
      }
    }
    return nearest;
  }

  function storm(tower: Structure, origin: Point, target: Enemy, damage: number) {
    const hit = new Set<Enemy>();
    let previous = origin;
    let next: Enemy | null = target;
    const count = tower.path === "a" ? 5 : 3;
    const live = state.research.has("livewire");
    for (let i = 0; next && i < count; i++) {
      hit.add(next);
      const source = i === 0 ? "storm" : next.slowed ? "frost-arc" : "lightning";
      effect("lightning", next.x, next.y, 0.36, { fromX: previous.x, fromY: previous.y, source });
      const overload = tower.path === "b" && i < 2;
      strike(next, damage * (overload ? 1.75 : 1), "tower", "storm");
      damage *= live ? 0.9 : 0.75;
      previous = next;
      next = nearby(previous, live ? 3 : 2.25, hit, 0.75);
    }
  }

  function cannon(tower: Structure, origin: Point, target: Enemy, damage: number) {
    const radius = BUILD_ITEMS.cannon.radius;
    effect("cannon", target.x, target.y, 0.45, { fromX: origin.x, fromY: origin.y, radius, source: "cannon" });
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0 || ENEMY_TYPES[enemy.kind].flying) continue;
      if (Math.hypot(target.x - enemy.x, target.y - enemy.y) > radius) continue;
      if (tower.path === "a") enemy.guard = 0;
      strike(enemy, damage, "tower", "cannon");
    }
  }

  // Each tower maintains its own poison. Refresh duration without restarting
  // the timer, so rapid fire cannot indefinitely delay the first tick.
  function venom(tower: Structure, origin: Point, target: Enemy, damage: number) {
    effect("bolt", target.x, target.y, 0.26, { fromX: origin.x, fromY: origin.y, source: "venom" });
    strike(target, damage, "tower", "venom");
    const spread = new Set([target]);
    if (tower.path === "a") {
      while (spread.size < 3) {
        const neighbor = nearby(target, 1.5, spread);
        if (!neighbor) break;
        spread.add(neighbor);
      }
    }
    for (const enemy of spread) {
      if (enemy.hp <= 0) continue;
      enemy.poisoned = true;
      const active = doses.get(enemy) ?? new Map<Structure, Dose>();
      const untilTick = active.get(tower)?.untilTick ?? 1;
      active.set(tower, { damage: damage / 2, ticks: tower.path === "b" ? 6 : 3, untilTick });
      doses.set(enemy, active);
    }
  }

  function tickPoison(dt: number) {
    for (const [enemy, active] of doses) {
      for (const [tower, dose] of active) {
        dose.untilTick -= dt;
        while (dose.untilTick <= 0 && dose.ticks && enemy.hp > 0) {
          strike(enemy, dose.damage, "tower", "venom");
          dose.ticks--;
          dose.untilTick++;
        }
        if (!dose.ticks) active.delete(tower);
      }
      if (!active.size || enemy.hp <= 0) {
        doses.delete(enemy);
        enemy.poisoned = false;
      }
    }
  }

  function focused(tower: Structure, origin: Point, range: number) {
    const target = beams.get(tower)?.target;
    if (target && target.hp > 0 && Math.hypot(target.x - origin.x, target.y - origin.y) <= range) return target;
    beams.delete(tower);
    return null;
  }

  function prism(tower: Structure, origin: Point, target: Enemy, damage: number, second: Enemy | null) {
    const previous = beams.get(tower);
    const gain = target.slowed && state.research.has("lens") ? 2 : 1;
    const pulses = previous?.target === target ? Math.min(4, previous.pulses + gain) : 0;
    beams.set(tower, { target, pulses });
    const charged = damage * (1 + pulses * (tower.path === "a" ? 1 : 0.5));
    function beam(enemy: Enemy, amount: number) {
      effect("prism", enemy.x, enemy.y, 0.34, { fromX: origin.x, fromY: origin.y, source: "prism" });
      strike(enemy, amount, "tower", "prism");
    }
    beam(target, charged);
    if (second) beam(second, charged * 0.6);
  }

  function sky(tower: Structure, origin: Point, target: Enemy, damage: number) {
    const shot = { fromX: origin.x, fromY: origin.y, source: "sky" };
    effect("bolt", target.x, target.y, 0.26, shot);
    strike(target, damage, "tower", "sky");
    const splash = (tower.path === "b" ? 0.6 : 0) + (state.research.has("downdraft") ? 0.25 : 0);
    if (!splash) return;
    const radius = 1.5;
    effect("flak", target.x, target.y, 0.42, { ...shot, radius });
    for (const enemy of state.enemies) {
      if (enemy === target || Math.hypot(enemy.x - target.x, enemy.y - target.y) > radius) continue;
      if (ENEMY_TYPES[enemy.kind].flying) strike(enemy, damage * splash, "tower", "sky");
    }
  }

  function repeater(tower: Structure, origin: Point, target: Enemy, damage: number, second: Enemy | null) {
    const volley = (volleys.get(tower) ?? 0) + 1;
    volleys.set(tower, volley);
    const focus = windups.get(tower);
    const pulses = focus?.target === target ? Math.min(3, focus.pulses + 1) : 1;
    windups.set(tower, { target, pulses });
    const source = pulses > 1 ? "repeater-wound" : "repeater";
    function arrow(enemy: Enemy, amount: number) {
      effect("bolt", enemy.x, enemy.y, 0.21, { fromX: origin.x, fromY: origin.y, source });
      if ((enemy.shielded || enemy.kind === "runner") && state.research.has("barbs")) amount *= 1.6;
      strike(enemy, amount, "tower", "repeater");
    }
    arrow(target, tower.path === "a" && volley % 4 === 0 ? damage * 3 : damage);
    if (second) arrow(second, damage * 0.7);
    return 1 - (pulses - 1) * 0.1;
  }

  function clearRepeater(tower: Structure) {
    windups.delete(tower);
  }

  return { reset, tickPoison, focused, storm, cannon, venom, prism, sky, repeater, clearRepeater };
}
