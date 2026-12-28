import type { Enemy, Structure } from "./model.ts";

export const SNARE_DURATION = 0.8;
export const SNARE_SPEED = 0.6;
export const SIGNAL_RADIUS = 2.5;
export const SIGNAL_BONUS = 0.6;

export const UTILITY_BUILDINGS = {
  snare: {
    label: "Snare Bed", cost: 4, limit: 3,
    description: `Ground enemies that cross it move ${Math.round((1 - SNARE_SPEED) * 100)}% slower for ${SNARE_DURATION}s. Non-blocking; limit 3.`
  },
  signal: {
    label: "Signal Post", cost: 6, limit: 2,
    description: `Weapons within ${SIGNAL_RADIUS} tiles gain +${SIGNAL_BONUS} range. Non-blocking; limit 2. Does not stack.`
  },
  waystone: {
    label: "Waystone", cost: 5, limit: 2,
    description: "Ground enemies that cross it lose a quarter of their initial March Guard. Non-blocking; limit 2."
  }
} as const;

export type UtilityKind = keyof typeof UTILITY_BUILDINGS;

export function isUtilityKind(kind: string): kind is UtilityKind {
  return Object.hasOwn(UTILITY_BUILDINGS, kind);
}

type Placement = Pick<Structure, "col" | "row" | "kind">;

export function signalRangeBonus(posts: Iterable<Placement>, weapon: Placement) {
  if (weapon.kind === "frost" || weapon.kind === "mill" || isUtilityKind(weapon.kind) ||
      !Number.isInteger(weapon.col) || !Number.isInteger(weapon.row)) return 0;

  for (const post of posts) {
    if (post.kind !== "signal") continue;
    const dx = post.col - weapon.col;
    const dy = post.row - weapon.row;
    if (dx * dx + dy * dy <= SIGNAL_RADIUS * SIGNAL_RADIUS) return SIGNAL_BONUS;
  }
  return 0;
}

export function triggerGroundUtility(enemy: Enemy, structure: Structure | undefined, marchGuard: number) {
  if (structure?.kind === "snare") {
    enemy.snare = SNARE_DURATION;
    return "snare";
  }
  if (structure?.kind === "waystone" && enemy.guard > 0 && marchGuard > 0) {
    enemy.guard = Math.max(0, enemy.guard - marchGuard / 4);
    return "waystone";
  }
}
