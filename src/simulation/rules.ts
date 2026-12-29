import type { Difficulty, EnemyType } from "./model.ts";
import { UTILITY_BUILDINGS } from "./utility.ts";

interface Item {
  label: string;
  description: string;
  cost: number;
  repairCost?: number;
  hp?: number;
  range?: number;
  damage?: number;
  radius?: number;
  interval?: number;
  income?: number;
  limit?: number;
}

function defineItems<T extends Record<string, Item>>(items: T): { [K in keyof T]: T[K] & Item } {
  return items;
}

function defineEnemies<T extends Record<string, EnemyType>>(types: T): { [K in keyof T]: T[K] & EnemyType } {
  return types;
}

export const DIFFICULTIES = {
  casual:    { label: "Casual",    strength: 0.72, timber: 42, dawnTimber: 0 },
  normal:    { label: "Normal",    strength: 1,    timber: 36, dawnTimber: 0 },
  hard:      { label: "Hard",      strength: 1.3,  timber: 42, dawnTimber: 2 },
  nightmare: { label: "Nightmare", strength: 1.9,  timber: 48, dawnTimber: 3 }
};

export function enemyStrength(difficulty: Difficulty, night: number) {
  const peak = DIFFICULTIES[difficulty].strength;
  if (difficulty !== "hard") return peak;
  const opening = 1.15;
  const progress = Math.min(1, (night - 1) / 14);
  return opening + (peak - opening) * progress;
}

export const COLS = 32;
export const ROWS = 18;
export const WALL_HP = 60;
export const BEACON_HP = 300;
export const BEACON_CRITICAL_HP = BEACON_HP * 0.35;
export const WALL_COST = 1;
export const REPAIR_COST = 1;
export const STEP_SECONDS = 1 / 60;
export const BUILD_ITEMS = defineItems({
  wall: { label: "Palisade", cost: WALL_COST, repairCost: REPAIR_COST, description: "Build a palisade or repair a wall", hp: WALL_HP, detour: 3.2 },
  bulwark: { label: "Bulwark", cost: 4, repairCost: 2, description: "Route ground troops and Wisps. Replaces wooden fences", hp: 145, detour: 5.2 },
  frost: { label: "Frost Ward", cost: 5, description: "Slows nearby ground enemies", range: 1.55 },
  tower: { label: "Bolt Tower", cost: 8, description: "Long-range shots against a single target", range: 4, damage: 15, interval: 0.69 },
  ember: { label: "Ember Brazier", cost: 9, description: "Short-range damage to groups", range: 2.7, radius: 1.22, damage: 14, interval: 1.12 },
  storm: { label: "Storm Spire", cost: 12, description: "Chains up to 3 hits. Prefers frost-slowed foes and jumps +0.75 tiles farther to them", range: 3.25, damage: 10, interval: 1.05 },
  cannon: { label: "Siege Cannon", cost: 13, description: "Heavy area damage against ground troops only", range: 4.6, radius: 1.45, damage: 32, interval: 1.95 },
  venom: { label: "Venom", cost: 9, description: "Poisons foes for 3 seconds. Favors fresh targets", range: 3.2, damage: 8, interval: 0.85 },
  prism: { label: "Prism", cost: 11, description: "Sustained beams ramp up to triple damage on one target", range: 3.3, damage: 4, interval: 0.36 },
  sky: { label: "Skywatch", cost: 9, description: "Fires heavy bolts at flying enemies only", range: 4.7, damage: 36, interval: 0.8 },
  repeater: { label: "Repeater", cost: 8, description: "Each follow-up shot at the same target cuts reload by 10%, up to 20%", range: 2.8, damage: 5, interval: 0.26 },
  mill: { label: "Timber Mill", cost: 7, description: "+3 timber at dawn, up to 2 mills", income: 3, limit: 2 },
  ...UTILITY_BUILDINGS
});
export const ENEMY_TYPES = defineEnemies({
  prowler: { label: "Prowler", health: 27, speed: 1.4, attack: 1, siege: 1, interval: 0.7 },
  brute: { label: "Brute", health: 54, speed: 0.94, attack: 1.45, siege: 1, interval: 0.93 },
  runner: { label: "Runner", health: 18, speed: 2.35, attack: 0.65, siege: 0.6, interval: 0.6 },
  breaker: { label: "Breaker", health: 42, speed: 1.13, attack: 0.9, siege: 2.4, interval: 0.85, warning: "Breakers breach sealed paths quickly. Leave a route open." },
  wisp: { label: "Wisp", health: 26, speed: 1.49, attack: 0.7, siege: 0.8, interval: 0.74, flying: true, warning: "Wisps cross wood and terrain. Bulwarks redirect them, but sealed routes invite a breach." },
  herald: {
    label: "Herald", health: 45, speed: 1.55, attack: 0.8, siege: 0.7, interval: 0.8,
    auraRadius: 2.5, haste: 1.4, warning: "Heralds speed up nearby foes."
  },
  shieldbearer: {
    label: "Shield Bearer", health: 62, speed: 1.09, attack: 0.85, siege: 0.8, interval: 0.95,
    auraRadius: 2.3, warning: "Shield Bearers cut weapon damage to nearby ground allies by 40%."
  },
  necromancer: {
    label: "Necromancer", health: 34, speed: 1.02, attack: 0.7, siege: 0.6, interval: 0.9,
    auraRadius: 3.25, warning: "Necromancers raise two nearby fallen troops at 40% health."
  },
  warden: {
    label: "Warden", health: 320, speed: 0.85, attack: 2.6, siege: 3.4, interval: 1.1,
    boltMultiplier: 0.5, warning: "Wardens halve bolt damage unless you research Siege tips."
  }
});
export const BEACON = { col: Math.floor((COLS - 1) / 2), row: Math.floor((ROWS - 1) / 2) };
export const FORT = {
  left: BEACON.col - 8, right: BEACON.col + 8,
  top: BEACON.row - 6, bottom: BEACON.row + 6
};
export const RIVER_COL = FORT.right + 4;
export const SPAWNS = [
  { col: COLS - 1, row: ROWS - 3, label: "Southeast" },
  { col: COLS - 2, row: 0, label: "Northeast" },
  { col: 0, row: BEACON.row + 2, label: "West" }
];
