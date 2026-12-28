import { BEACON, ENEMY_TYPES } from "./rules.ts";
import type { BattleReport, Enemy, GameState, Structure } from "./model.ts";

export const BASE_CLEAR_XP = 40;
const MAX_KILL_XP = 25;
const CLEAN_XP = 8;
const BLOOD_MOON_XP = 8;
const MAX_CLEAR_XP = BASE_CLEAR_XP + MAX_KILL_XP + CLEAN_XP + BLOOD_MOON_XP;

export function battleXP(report: BattleReport) {
  const kills = report.beacon + report.tower + report.ember + report.thorns;
  return BASE_CLEAR_XP + Math.min(kills, MAX_KILL_XP) +
    (report.damage === 0 ? CLEAN_XP : 0) + (report.bloodMoon ? BLOOD_MOON_XP : 0);
}

const damageBonuses = {
  fletching: 10,
  headhunter: 20,
  "flak-chaser": 20,
  truesight: 12,
  infusion: 8,
  flashover: 15,
  cryoconductor: 20,
  overcharge: 12,
  "kill-corridors": 16,
  "last-line": 14,
  "gauntlet-engineering": 12
} as const;
const surveyRange = 0.4;
const corridorTiles = 4;
const lastLineRadius = 3;
const gauntletTiles = 16;

export type TechId = keyof typeof damageBonuses | "survey";
type Branch = "marksman" | "artificer" | "architect";
type TechNode = {
  id: TechId;
  label: string;
  info: string;
  branch: Branch;
  cost: number;
  night: number;
  requires: readonly TechId[];
  excludes?: TechId;
};

function branch(name: Branch, root: TechNodeDetails, left: TechNodeDetails,
                right: TechNodeDetails, capstone: TechNodeDetails): TechNode[] {
  return [
    { ...root, branch: name, night: 2, cost: 48, requires: [] },
    { ...left, branch: name, night: 5, cost: 200, requires: [root.id], excludes: right.id },
    { ...right, branch: name, night: 5, cost: 200, requires: [root.id], excludes: left.id },
    { ...capstone, branch: name, night: 10, cost: 450, requires: [left.id, right.id] }
  ];
}
type TechNodeDetails = Pick<TechNode, "id" | "label" | "info">;

export const TECH_TREE: readonly TechNode[] = [
  ...branch("marksman",
    { id: "fletching", label: "Master Fletching", info: `Bolt Towers, Repeaters and Skywatch deal +${damageBonuses.fletching}% damage.` },
    { id: "headhunter", label: "Headhunter", info: `Those towers deal +${damageBonuses.headhunter}% damage to enemy supports and Wardens.` },
    { id: "flak-chaser", label: "Flak Chaser", info: `Those towers deal +${damageBonuses["flak-chaser"]}% damage to flying enemies.` },
    { id: "truesight", label: "True Sight", info: `Bolt Towers, Repeaters and Skywatch deal another +${damageBonuses.truesight}% damage.` }),
  ...branch("artificer",
    { id: "infusion", label: "Infusion", info: `Ember, Cannon, Venom, Storm and Prism deal +${damageBonuses.infusion}% damage.` },
    { id: "flashover", label: "Flashover", info: `Ember and Cannon deal another +${damageBonuses.flashover}% damage.` },
    { id: "cryoconductor", label: "Cryoconductor", info: `Infused towers deal +${damageBonuses.cryoconductor}% damage to enemies slowed by Frost Wards.` },
    { id: "overcharge", label: "Overcharge", info: `Infused towers deal another +${damageBonuses.overcharge}% damage.` }),
  ...branch("architect",
    { id: "survey", label: "Surveying", info: `Towers and Frost Wards gain +${surveyRange} range.` },
    { id: "kill-corridors", label: "Kill Corridors", info: `Deal +${damageBonuses["kill-corridors"]}% damage to ground enemies after they pass ${corridorTiles} wall-side tiles.` },
    { id: "last-line", label: "Last Line", info: `Deal +${damageBonuses["last-line"]}% damage to enemies within ${lastLineRadius} tiles of the beacon.` },
    { id: "gauntlet-engineering", label: "Gauntlet Engineering", info: `Deal +${damageBonuses["gauntlet-engineering"]}% damage to ground enemies that have traveled at least ${gauntletTiles} tiles.` })
];

const byId = new Map<string, TechNode>(TECH_TREE.map(node => [node.id, node]));
type TechState = Pick<GameState, "xp" | "tech" | "phase" | "wave">;

export function getTechStatus(state: TechState, id: string): string | null {
  const node = byId.get(id);
  if (!node) return "Unknown upgrade.";
  if (state.tech.has(node.id)) return "Learned";
  if (state.phase !== "day") return "Daytime only";
  if (state.wave < node.night) return `Opens on night ${node.night}`;
  if (node.excludes && state.tech.has(node.excludes)) return "Other path chosen";
  if (node.requires.length && !node.requires.some(required => state.tech.has(required))) {
    return `Requires ${node.requires.map(required => byId.get(required)?.label).join(" or ")}`;
  }
  if (state.xp < node.cost) return `Needs ${node.cost - state.xp} more XP`;
  return null;
}

export function purchaseTech(state: TechState, id: string) {
  const node = byId.get(id);
  if (!node || getTechStatus(state, id) !== null) return false;
  state.tech.add(node.id);
  state.xp -= node.cost;
  return true;
}

// Verify the tree can be reconstructed in purchase order without treating
// serialized IDs, stage gates, or remaining XP as trusted state.
export function validateTech(xp: unknown, learned: unknown, wave: number): Set<TechId> | null {
  if (typeof xp !== "number" || !Number.isSafeInteger(xp) || xp < 0 ||
      !Array.isArray(learned) || learned.length > TECH_TREE.length) return null;
  const budget = MAX_CLEAR_XP * (wave - 1);
  if (xp > budget) return null;
  const state: TechState = { xp: budget, wave, phase: "day", tech: new Set() };
  for (const id of learned) {
    if (typeof id !== "string" || !purchaseTech(state, id)) return null;
  }
  return state.xp >= xp ? state.tech : null;
}

export function techRange(tech: ReadonlySet<TechId>, kind: Structure["kind"]) {
  return kind !== "mill" && tech.has("survey") ? surveyRange : 0;
}

const bow = new Set(["tower", "repeater", "sky"]);
const infused = new Set(["ember", "cannon", "venom", "storm", "prism"]);
const support = new Set<Enemy["kind"]>(["necromancer", "herald", "shieldbearer", "warden"]);

export function techDamage(tech: ReadonlySet<TechId>, target: Enemy, source: string) {
  if (!tech.size) return 1;
  const flying = ENEMY_TYPES[target.kind].flying;
  const bonus = (id: keyof typeof damageBonuses) => tech.has(id) ? damageBonuses[id] : 0;
  let percent = 0;
  if (bow.has(source)) {
    percent += bonus("fletching") + bonus("truesight");
    if (support.has(target.kind)) percent += bonus("headhunter");
    if (flying) percent += bonus("flak-chaser");
  }
  if (infused.has(source)) {
    percent += bonus("infusion") + bonus("overcharge");
    if (source === "ember" || source === "cannon") percent += bonus("flashover");
    if (target.slowed) percent += bonus("cryoconductor");
  }
  if (!flying && target.wallSteps >= corridorTiles) percent += bonus("kill-corridors");
  if (!flying && target.steps >= gauntletTiles) percent += bonus("gauntlet-engineering");
  if (tech.has("last-line") && Math.hypot(target.x - BEACON.col - 0.5, target.y - BEACON.row - 0.5) <= lastLineRadius) {
    percent += damageBonuses["last-line"];
  }
  return 1 + percent / 100;
}
