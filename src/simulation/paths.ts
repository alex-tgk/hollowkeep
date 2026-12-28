import { techRange } from "./tech-tree.ts";
import { BUILD_ITEMS } from "./rules.ts";
import type { GameState, Material, Structure } from "./model.ts";
import { isUtilityKind, signalRangeBonus, type UtilityKind } from "./utility.ts";

export type TowerKind = Exclude<Structure["kind"], "mill" | UtilityKind>;
export function isTowerKind(kind: Structure["kind"]): kind is TowerKind {
  return kind !== "mill" && !isUtilityKind(kind);
}
export type RetiredTowerKind = "cannon" | "venom";

export function isRetiredTower(kind: string): kind is RetiredTowerKind {
  return kind === "cannon" || kind === "venom";
}

export interface PathOption {
  label: string;
  info: string;
  material: Material;
  cost: number;
}

export const PATHS: Record<TowerKind, Record<"a" | "b", PathOption>> = {
  tower: {
    a: { label: "Longbow", info: "+1 range and +25% bolt damage.", material: "iron", cost: 2 },
    b: { label: "Quickdraw", info: "Fire 50% faster.", material: "fang", cost: 5 }
  },
  frost: {
    a: { label: "Snowfield", info: "+1.25 ward radius.", material: "iron", cost: 3 },
    b: { label: "Brittle Ice", info: "Slow flyers. Foes inside take +15% weapon damage.", material: "aether", cost: 2 }
  },
  ember: {
    a: { label: "Firestorm", info: "+0.8 blast radius.", material: "aether", cost: 2 },
    b: { label: "White Heat", info: "Deal +75% damage to the main target.", material: "fang", cost: 4 }
  },
  storm: {
    a: { label: "Conduit", info: "Chain to five enemies instead of three.", material: "aether", cost: 2 },
    b: { label: "Overload", info: "First two strikes deal +75% damage.", material: "iron", cost: 3 }
  },
  cannon: {
    a: { label: "Sunder", info: "Blast strips March Guard before damage.", material: "iron", cost: 4 },
    b: { label: "Salvo", info: "Reload 50% faster.", material: "fang", cost: 6 }
  },
  venom: {
    a: { label: "Contagion", info: "Spread poison to two more foes within 1.5 tiles.", material: "fang", cost: 5 },
    b: { label: "Nightshade", info: "Poison lasts six seconds instead of three.", material: "aether", cost: 2 }
  },
  prism: {
    a: { label: "Sun Lance", info: "Beam gains +100% per pulse up to 5× damage.", material: "iron", cost: 4 },
    b: { label: "Refraction", info: "Split a second beam for 60% of charged damage.", material: "aether", cost: 3 }
  },
  sky: {
    a: { label: "Horizon", info: "+1 range and +25% damage.", material: "fang", cost: 4 },
    b: { label: "Starburst", info: "Air hits splash 60% damage to flyers within 1.5 tiles.", material: "iron", cost: 2 }
  },
  repeater: {
    a: { label: "Deadeye", info: "Every fourth shot deals triple damage.", material: "iron", cost: 3 },
    b: { label: "Twinshot", info: "Shoot a second target for 70% damage.", material: "fang", cost: 4 }
  }
};

// Both rank steps add more same-lane damage per timber than even the
// cheapest new weapon, without taking up another tile in the maze.
const rankDamage = [1, 1.8, 3.1];

// Permanent stats for the inspector and combat. Temporary modifiers are
// resolved on the battlefield.
export function towerStats(structure: Structure, state: GameState, signalBonus?: number) {
  const { kind, level, path } = structure;
  if (!isTowerKind(kind)) return { range: 0, damage: 0, interval: 0 };
  const item = BUILD_ITEMS[kind];
  const rangeBonus = (level - 1) * (kind === "frost" ? 0.75 : 0.5);
  const signal = signalBonus ?? signalRangeBonus(state.structures.values(), structure);
  let range = item.range + rangeBonus + techRange(state.tech, kind) + signal;
  let damage = (item.damage ?? 0) * rankDamage[level - 1];
  let interval = (item.interval ?? 0) / 1.35;
  if (kind === "tower" && state.research.has("eagle")) range += 1.5;
  if (path === "a") {
    if (kind === "tower" || kind === "sky") range += 1;
    if (kind === "tower" || kind === "sky") damage *= 1.25;
    if (kind === "frost") range += 1.25;
  }
  if (path === "b" && (kind === "tower" || kind === "cannon")) interval /= 1.5;
  if (level === 3 && state.research.has("temper")) interval /= 1.1;
  return { range, damage, interval };
}
