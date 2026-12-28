import { BEACON, ENEMY_TYPES } from "./rules.ts";
import {
  TECH_TREE, LEGACY_TECH_TREE, FOUNDATION_TECH, damageBonuses, foundationRange, surveyRange, longSightRange, focusedFlakRange, frostfireRange,
  corridorTiles, lastLineRadius, gauntletTiles, healthyFraction, fieldSurgeryRepair,
  rekindleRepair, bulwarkLightArmor, wardedDomeArmor, bodyguardArmor,
  type TechId, type TechNode
} from "./tech-catalog.ts";
import { isUtilityKind } from "./utility.ts";
import type { Enemy, GameState, Structure } from "./model.ts";

export { TECH_TREE, type TechBranch, type TechId, type TechNode } from "./tech-catalog.ts";

export const TECH_INTERVAL = 3;

export function isTechMilestone(wave: number) {
  return wave > 1 && (wave - 1) % TECH_INTERVAL === 0;
}

const byId = new Map<string, TechNode>(TECH_TREE.map(node => [node.id, node]));
const legacyById = new Map<string, TechNode>(LEGACY_TECH_TREE.map(node => [node.id, node]));
type TechState = Pick<GameState, "tech" | "techPending" | "phase" | "wave">;
type Progress = Pick<TechState, "tech" | "wave">;

function prerequisitesMet(node: TechNode, learned: ReadonlySet<TechId>) {
  if (!node.requires.length) return true;
  if (node.requiresAll) return node.requires.every(id => learned.has(id));
  return node.requires.some(id => learned.has(id));
}

function progressStatus({ tech, wave }: Progress, node: TechNode, opens = node.night) {
  if (tech.has(node.id)) return "Learned";
  if (wave < opens) return `Opens on night ${opens}`;
  if (node.excludes && tech.has(node.excludes)) return "Other path chosen";
  if (!prerequisitesMet(node, tech)) {
    const names = node.requires.map(required => legacyById.get(required)?.label);
    return `Requires ${names.join(node.requiresAll ? " and " : " or ")}`;
  }
  return null;
}

export function hasTechChoices(state: Progress) {
  return TECH_TREE.some(node => progressStatus(state, node) === null);
}

export function getTechStatus(state: TechState, id: string) {
  const node = byId.get(id);
  if (!node) return legacyById.has(id) ? "Retired upgrade." : "Unknown upgrade.";
  const reason = progressStatus(state, node);
  if (reason !== null) return reason;
  if (state.phase !== "day" || !state.techPending || !isTechMilestone(state.wave)) {
    return "Available at the next tech draft";
  }
  return null;
}

export function purchaseTech(state: TechState, id: string) {
  const node = byId.get(id);
  if (!node || getTechStatus(state, id) !== null) return false;
  state.tech.add(node.id);
  state.techPending = false;
  return true;
}

const legacyGates: Partial<Record<TechId, number>> = {
  fletching: 2, infusion: 2, survey: 2,
  headhunter: 5, "flak-chaser": 5, flashover: 5, cryoconductor: 5,
  "kill-corridors": 5, "last-line": 5
};

function checkpointGate(node: TechNode, hasDescendants: boolean) {
  // Preserve gates used before Foundations, including saves from the XP era.
  if (node.id === FOUNDATION_TECH && hasDescendants) return 2;
  const isDelayedBranch = node.branch !== "crossover" && node.branch !== "foundation" && node.night < 16;
  return legacyGates[node.id] ?? (isDelayedBranch ? node.night - TECH_INTERVAL : node.night);
}

// Old saves may omit the shared root and may contain retired picks. Resaving
// keeps them in order so their old prerequisites and bonuses still apply.
export function validateTech(learned: unknown, wave: number, preFoundation = false, preStreamline = false): Set<TechId> | null {
  if (!Array.isArray(learned)) return null;
  const ids: unknown[] = preFoundation && learned.length ? [FOUNDATION_TECH, ...learned] : learned;
  if (ids.length > LEGACY_TECH_TREE.length) return null;

  const tech = new Set<TechId>();
  const progress = { wave, tech };
  for (const id of ids) {
    if (typeof id !== "string") return null;
    const legacy = legacyById.get(id);
    if (!legacy) return null;

    const current = preStreamline ? undefined : byId.get(id);
    const opens = checkpointGate(legacy, ids.length > 1);
    if ((!current || progressStatus(progress, current) !== null) &&
        progressStatus(progress, legacy, opens) !== null) return null;
    tech.add(legacy.id);
  }
  return tech;
}

const bowTowers = new Set<string>(["tower", "repeater", "sky"]);
const infusedTowers = new Set<string>(["ember", "cannon", "venom", "storm", "prism"]);
const supportsOrBosses = new Set<Enemy["kind"]>(["necromancer", "herald", "shieldbearer", "warden"]);
const heavies = new Set<Enemy["kind"]>(["brute", "breaker", "warden"]);

export function techRange(tech: ReadonlySet<TechId>, kind: Structure["kind"]) {
  if (kind === "mill" || isUtilityKind(kind)) return 0;
  let extra = tech.has(FOUNDATION_TECH) ? foundationRange : 0;
  if (tech.has("survey")) extra += surveyRange;
  if (bowTowers.has(kind) && tech.has("long-sight")) extra += longSightRange;
  if (kind === "sky" && tech.has("focused-flak")) extra += focusedFlakRange;
  if (kind === "frost" && tech.has("frostfire-grid")) extra += frostfireRange;
  return extra;
}

export function techBeaconArmor(tech: ReadonlySet<TechId>, enemy: Pick<Enemy, "elite" | "kind">) {
  let reduction = tech.has("bulwark-light") ? bulwarkLightArmor : 0;
  if (tech.has("warded-dome") && ENEMY_TYPES[enemy.kind].flying) reduction += wardedDomeArmor;
  if (tech.has("bodyguard-oath") && enemy.elite) reduction += bodyguardArmor;
  return 1 - reduction / 100;
}

export function techBeaconRepair(tech: ReadonlySet<TechId>) {
  return (tech.has("field-surgery") ? fieldSurgeryRepair : 0) +
    (tech.has("rekindle") ? rekindleRepair : 0);
}

export function techDamage(tech: ReadonlySet<TechId>, target: Enemy, source: string) {
  if (!tech.size) return 1;
  const flying = ENEMY_TYPES[target.kind].flying;
  const inCorridor = !flying && target.wallSteps >= corridorTiles;
  const blast = source === "ember" || source === "cannon";
  const bonus = (id: keyof typeof damageBonuses) => tech.has(id) ? damageBonuses[id] : 0;
  let percent = 0;

  if (bowTowers.has(source)) {
    percent += bonus("fletching") + bonus("truesight");
    if (supportsOrBosses.has(target.kind)) percent += bonus("headhunter");
    if (flying) percent += bonus("flak-chaser");
    if (target.hp >= target.maxHp * healthyFraction) percent += bonus("first-volley");
    if (target.slowed) percent += bonus("sleetsplit");
  }
  if (infusedTowers.has(source)) {
    percent += bonus("infusion") + bonus("overcharge");
    if (blast) {
      percent += bonus("flashover");
      if (inCorridor) percent += bonus("furnace-lanes");
    }
    if (target.slowed) percent += bonus("cryoconductor");
    if (source === "storm" || source === "prism") percent += bonus("arc-relay");
  }
  if (inCorridor) percent += bonus("kill-corridors");
  if (!flying && target.steps >= gauntletTiles) percent += bonus("gauntlet-engineering");
  if (target.elite) percent += bonus("vanguard-drill");
  if (target.guard > 0) percent += bonus("plate-break");
  if (target.shielded || target.revived) percent += bonus("graveward");
  if (heavies.has(target.kind)) percent += bonus("frontline");
  if (target.hasted) percent += bonus("standardbreaker");
  if (source === "beacon") percent += bonus("beacon-lens") + bonus("rekindle");
  if ((tech.has("last-line") || tech.has("last-watch")) &&
      Math.hypot(target.x - BEACON.col - 0.5, target.y - BEACON.row - 0.5) <= lastLineRadius) {
    percent += bonus("last-line");
    if (source === "beacon") percent += bonus("last-watch");
  }
  return 1 + percent / 100;
}
