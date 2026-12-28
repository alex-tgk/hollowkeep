import type { TechId } from "./tech-tree.ts";
import type { RelicId } from "./relics.ts";
import type { Power, ResearchChoice, ResearchId } from "./strategy.ts";
import type { BUILD_ITEMS, DIFFICULTIES, ENEMY_TYPES } from "./rules.ts";

export type Material = "iron" | "fang" | "aether";
export type Inventory = Record<Material, number>;
export type Seed = string | number;
export type Difficulty = keyof typeof DIFFICULTIES;
export type Tile = { col: number; row: number };
export type Point = { x: number; y: number };
export type TerrainKind = "water" | "rock" | "forest";
export type BuildKind = keyof typeof BUILD_ITEMS;
export type BuildTool = BuildKind | "salvage" | "upgrade";
export type Wall = Tile & { kind: "wall" | "bulwark"; hp: number; maxHp: number };
export type Structure = Tile & {
  kind: Exclude<BuildKind, Wall["kind"]>;
  level: number;
  cooldown: number;
  integrity?: number; // Missing means undamaged. Zero disables a tower until dawn.
  path?: "a" | "b";
};
export interface BuildHistoryEntry {
  index: number;
  wall: Wall | undefined;
  structures: Map<number, Structure> | null;
  materials?: Inventory;
  cost: number;
}

export interface Route {
  flying?: boolean;
  points: Point[];
  bends: Point[];
  breachPoints: Point[];
  label: string;
  count: number;
  distance: number;
  breaches: number;
}

export interface EnemyType {
  label: string;
  health: number;
  speed: number;
  attack: number;
  siege: number;
  interval: number;
  warning?: string;
  flying?: boolean;
  boltMultiplier?: number;
  auraRadius?: number;
  haste?: number;
}

export type EnemyKind = keyof typeof ENEMY_TYPES;
export type EliteKind = "swift" | "armored" | "rime" | "frenzied";
export type WavePlan = { kind: EnemyKind; lane: number; delay: number; elite: EliteKind | null }[];
export interface Enemy extends Point {
  id: number;
  kind: EnemyKind;
  elite: EliteKind | null;
  tile: number;
  destination: number | null;
  direction: number | null;
  steps: number;
  wallSteps: number;
  stall: number;
  guard: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowed: boolean;
  snare?: number;
  hasted?: boolean;
  shielded?: boolean;
  raises?: number;
  revived?: boolean;
  poisoned?: boolean;
  attackDelay: number;
}

export interface CombatEffect extends Point {
  kind: string;
  duration: number;
  life: number;
  amount?: number;
  source?: string;
  boss?: boolean;
  radius?: number;
  fromX?: number;
  fromY?: number;
  wallKind?: string;
  broken?: boolean;
  material?: Material;
}

export interface BattleReport {
  drops: Inventory;
  bloodMoon: boolean;
  beacon: number;
  tower: number;
  ember: number;
  thorns: number;
  breaches: number;
  damage: number;
}

export interface GameState {
  seed: Seed;
  difficulty: Difficulty;
  expert: boolean;
  difficultyMultiplier: number;
  phase: "day" | "night" | "lost";
  wave: number;
  score: number;
  victory: boolean;
  notice: string;
  rerolls: number;
  offers: RelicId[];
  relics: Partial<Record<RelicId, number>>;
  research: Set<ResearchId>;
  techPending: boolean;
  tech: Set<TechId>;
  fortress: "citadel" | "bastion" | null;
  fortressCharge: number;
  choices: readonly ResearchChoice[];
  power: Power;
  priority: "air" | "support" | "heavy" | "nearest";
  lockout: number;
  weather: "clear" | "rain" | "snow" | "blood";
  bloodMoon: boolean;
  wood: number;
  materials: Inventory;
  lastReward: number;
  beacon: Tile & { hp: number };
  terrain: Map<number, TerrainKind>;
  walls: Map<number, Wall>;
  structures: Map<number, Structure>;
  buildHistory: BuildHistoryEntry[][];
  showRoutes: boolean;
  routes: Route[];
  approaches: (Tile & { label: string; count: number; airCount?: number })[];
  mission: {
    title: string;
    description: string;
    guard: number;
    elite: { kind: EliteKind; label: string; info: string; lane: string; packs: [number, EnemyKind[]][] } | null;
  };
  forecast: { kind: EnemyKind; label: string; count: number; warning?: string }[];
  enemies: Enemy[];
  effects: CombatEffect[];
  incoming: number;
  report: BattleReport | null;
}
