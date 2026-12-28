import type { EnemyType } from "./model.ts";

interface Item {
  label: string;
  description: string;
  cost: number;
  repairCost?: number;
  hp?: number;
  range?: number;
  spacing?: number;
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

export const COLS = 32;
export const ROWS = 18;
export const WALL_HP = 60;
export const BEACON_HP = 100;
export const WALL_COST = 1;
export const REPAIR_COST = 1;
export const STEP_SECONDS = 1 / 60;
export const BUILD_ITEMS = defineItems({
  wall: { label: "Palisade", cost: WALL_COST, repairCost: REPAIR_COST, description: "Build a palisade or repair a wall", hp: WALL_HP, detour: 3.2 },
  bulwark: { label: "Bulwark", cost: 4, repairCost: 2, description: "Build a stone wall or replace a wooden fence", hp: 145, detour: 5.2 },
  frost: { label: "Frost Ward", cost: 5, description: "Slows nearby ground enemies", range: 1.55 },
  tower: { label: "Bolt Tower", cost: 8, description: "Long-range fire; place towers 4 tiles apart", spacing: 4, range: 4, damage: 15, interval: 0.69 },
  ember: { label: "Ember Brazier", cost: 9, description: "Short-range damage to groups", range: 2.7, radius: 1.22, damage: 14, interval: 1.12 },
  mill: { label: "Timber Mill", cost: 7, description: "+3 timber at dawn, up to 2 mills", income: 3, limit: 2 }
});
export const ENEMY_TYPES = defineEnemies({
  prowler: { label: "Prowler", health: 27, speed: 1.4, attack: 1, siege: 1, interval: 0.7 },
  brute: { label: "Brute", health: 54, speed: 0.94, attack: 1.45, siege: 1, interval: 0.93 },
  runner: { label: "Runner", health: 18, speed: 2.35, attack: 0.65, siege: 0.6, interval: 0.6 },
  breaker: { label: "Breaker", health: 42, speed: 1.13, attack: 0.9, siege: 2.4, interval: 0.85, warning: "Breakers deal heavy damage to walls." },
  wisp: { label: "Wisp", health: 26, speed: 1.49, attack: 0.7, siege: 0, interval: 0.74, flying: true, warning: "Wisps bypass walls. Only Winter-powered wards slow them." },
  herald: {
    label: "Herald", health: 45, speed: 1.55, attack: 0.8, siege: 0.7, interval: 0.8,
    auraRadius: 2.5, haste: 1.4, warning: "Heralds speed up nearby foes."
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
