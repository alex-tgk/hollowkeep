import type { BuildKind, GameState } from "./model.ts";

// The wave number is the upcoming night. Unlocks are derived from progress,
// so retry, loading a dawn and returning to the build menu agree naturally.
export const TOWER_UNLOCKS = {
  repeater: 2,
  sky: 4,
  storm: 7,
  prism: 10
} as const satisfies Partial<Record<BuildKind, number>>;

const unlockNights: Readonly<Partial<Record<BuildKind, number>>> = TOWER_UNLOCKS;

export function towerUnlockNight(kind: BuildKind): number {
  return unlockNights[kind] ?? 1;
}

export function towerLocked(state: Pick<GameState, "wave">, kind: BuildKind): boolean {
  return state.wave < towerUnlockNight(kind);
}
