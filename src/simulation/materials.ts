import type { BuildKind, Enemy, EnemyKind, GameState, Material } from "./model.ts";

export const MATERIALS = {
  iron: { label: "Iron", color: "#bcdcff" },
  fang: { label: "Fang", color: "#ffbc81" },
  aether: { label: "Aether", color: "#d8afff" }
};

// Paid once per placement. These compete with path costs from the same inventory.
export const RECIPES: Partial<Record<BuildKind, { material: Material; amount: number }>> = {
  repeater: { material: "fang", amount: 4 },
  sky:      { material: "iron", amount: 8 },
  storm:    { material: "aether", amount: 24 },
  prism:    { material: "aether", amount: 80 }
};

// These costs are only used to refund placements from older dawn saves.
export const RETIRED_TOWER_RECIPES = {
  cannon: { material: "iron", amount: 30 },
  venom: { material: "fang", amount: 16 }
} as const;

export function constructionCost(state: GameState, kind: BuildKind) {
  const recipe = RECIPES[kind];
  if (!recipe) return;
  const { material, amount } = recipe;
  return { material, amount, missing: Math.max(0, amount - state.materials[material]) };
}

export const DROPS: Partial<Record<EnemyKind, { material: Material; amount: number }>> = {
  runner:  { material: "fang",   amount: 2 },
  brute:   { material: "iron",   amount: 1 },
  breaker: { material: "iron",   amount: 2 },
  wisp:    { material: "aether", amount: 1 },
  herald:  { material: "aether", amount: 2 },
  shieldbearer: { material: "iron", amount: 1 },
  necromancer: { material: "aether", amount: 2 },
  warden:  { material: "aether", amount: 3 }
};

// Called once on the lethal hit. This includes indirect kills from relics and poison.
export function awardDrops(state: GameState, enemy: Enemy) {
  const drop = DROPS[enemy.kind];
  if (!drop || !state.report) return;
  const { material, amount } = drop;
  state.materials[material] += amount;
  state.report.drops[material] += amount;
  state.effects.push({
    kind: "loot", material, amount, x: enemy.x, y: enemy.y,
    duration: 1.05, life: 1.05
  });
}
