import { ENEMY_TYPES, SPAWNS } from "./rules.ts";
import type { EliteKind, EnemyKind, GameState, WavePlan } from "./model.ts";
import {
  scouts, rush, heavies, breach, flight, rally, ram, campaign, wardenTrait,
  type Pack, type Mission
} from "./campaign.ts";

const elites: { kind: EliteKind; label: string; info: string }[] = [
  { kind: "swift", label: "Swift", info: "Move 35% faster." },
  { kind: "armored", label: "Fireproof", info: "Take half damage from Ember blasts." },
  { kind: "rime", label: "Icebound", info: "Resist 65% of frost slowing." },
  { kind: "frenzied", label: "Frenzied", info: "Strike twice as often." }
];

export const CAMPAIGN_LENGTH = campaign.length;

function endlessMission(wave: number): Mission {
  const extra = wave - campaign.length;
  const packs = [...campaign[CAMPAIGN_LENGTH - 1].packs];
  const reinforcements = [rally, breach, flight, rush, ram];
  for (let i = 0; i < extra; i++) {
    packs.push([(wave + i) % SPAWNS.length, reinforcements[i % reinforcements.length]]);
  }
  return {
    title: "Endless siege",
    description: "The crowns have fallen. Survive the gathering reinforcements.",
    packs
  };
}

function planVanguard(seed: GameState["seed"], wave: number) {
  let value = 0;
  for (const char of String(seed)) value = Math.imul(value, 31) + char.charCodeAt(0);
  value = Math.imul(value ^ Math.imul(wave, 0x9e3779b1), 0x85ebca6b);
  function pick<T>(items: readonly T[]): T {
    value = (Math.imul(1664525, value) + 1013904223) >>> 0;
    return items[Math.floor(value / 4294967296 * items.length)];
  }

  const lane = pick(SPAWNS);
  const candidates = wave < 4 ? [scouts, rush] : [rush, breach, heavies];
  if (wave >= 6) candidates.push(rally);
  const packs: Pack[] = [];
  for (let i = 0; i < Math.min(3, Math.floor(wave / 3)); i++) {
    packs.push([SPAWNS.indexOf(lane), pick(candidates)]);
  }
  return { ...pick(elites), lane: lane.label, packs };
}

export function planWave(state: GameState): WavePlan {
  const { wave } = state;
  const mission = campaign[wave - 1] ?? endlessMission(wave);
  // Keep the authored boss lanes intact. Rebuilding the forecast for Blood
  // Moon must not reroll the vanguard or consume any future relic draws.
  const elite = wave >= 3 ? planVanguard(state.seed, wave) : null;
  const guard = Math.min(60, Math.max(0, wave - 2) * 12);
  state.mission = { title: mission.title, description: mission.description, guard, elite };
  const enemyCounts = new Map<EnemyKind, number>();
  const laneCounts = new Map<number, { count: number; airCount: number }>();
  const plan: WavePlan = [];
  let warden = 0;
  const spacing = Math.max(0.2, 0.62 - wave * 0.045);
  const regroup = Math.max(0.58, 1.6 - wave * 0.1);
  const vanguard = elite?.packs ?? [];
  const packs = [...vanguard, ...mission.packs];
  // Blood Moon copies the first raider in each group of three, never the boss.
  for (const [index, [lane, basePack]] of packs.entries()) {
    const modifier = elite && index < vanguard.length ? elite.kind : null;
    const pack = state.bloodMoon
      ? basePack.flatMap((kind, i) => i % 3 === 0 && kind !== "warden" ? [kind, kind] : [kind])
      : basePack;
    const laneTotal = laneCounts.get(lane) ?? { count: 0, airCount: 0 };
    laneTotal.count += pack.length;
    laneCounts.set(lane, laneTotal);
    for (const kind of pack) {
      if (ENEMY_TYPES[kind].flying) laneTotal.airCount++;
      enemyCounts.set(kind, (enemyCounts.get(kind) ?? 0) + 1);
      const trait = kind === "warden" ? wardenTrait(wave, warden++) : modifier;
      plan.push({ kind, lane, delay: spacing, elite: trait });
    }
    plan[plan.length - 1].delay = regroup;
  }
  state.forecast = Array.from(enemyCounts, ([kind, count]) => {
    const { label, warning } = ENEMY_TYPES[kind];
    return { kind, label, count, warning };
  });
  state.approaches = Array.from(laneCounts, ([lane, totals]) => ({ ...SPAWNS[lane], ...totals }))
    .sort((a, b) => b.count - a.count);
  return plan;
}
