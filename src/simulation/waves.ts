import { ENEMY_TYPES, SPAWNS } from "./rules.ts";
import type { EliteKind, EnemyKind, GameState, WavePlan } from "./model.ts";

type Pack = [lane: number, foes: EnemyKind[]];
interface Mission {
  title: string;
  description: string;
  packs: Pack[];
}

const southeast = 0;
const northeast = 1;
const west = 2;

// Each pack arrives together. Faster units at the back catch up with their escorts.
const scouts: EnemyKind[] = ["prowler", "prowler", "runner"];
const rush: EnemyKind[] = ["prowler", "runner", "runner", "runner"];
const heavies: EnemyKind[] = ["brute", "prowler", "brute"];
const breach: EnemyKind[] = ["breaker", "breaker", "brute", "runner"];
const flight: EnemyKind[] = ["wisp", "wisp", "wisp", "wisp"];
const rally: EnemyKind[] = ["prowler", "herald", "prowler", "runner", "runner"];
const ram: EnemyKind[] = ["brute", "warden", "breaker", "brute", "breaker"];
const elites: { kind: EliteKind; label: string; info: string }[] = [
  { kind: "swift", label: "Swift", info: "Move 35% faster." },
  { kind: "armored", label: "Fireproof", info: "Take half damage from Ember blasts." },
  { kind: "rime", label: "Icebound", info: "Resist 65% of frost slowing." },
  { kind: "frenzied", label: "Frenzied", info: "Strike twice as often." }
];

const campaign: Mission[] = [
  {
    title: "First tracks",
    description: "Leave a gate open. Drag walls to bend the gold path past your towers.",
    packs: [[southeast, scouts], [southeast, heavies], [southeast, scouts]]
  },
  {
    title: "The fork",
    description: "Slow the northeast rush. Keep a guard on the south road.",
    packs: [[northeast, rush], [southeast, scouts], [northeast, rush]]
  },
  {
    title: "Splinter line",
    description: "Leave a gap to draw Breakers into a fire trap.",
    packs: [[west, breach], [west, rush], [northeast, scouts], [west, breach]]
  },
  {
    title: "Ghost lights",
    description: "Cover the beacon with bolts against westbound wisps.",
    packs: [[southeast, flight], [northeast, flight], [west, heavies], [southeast, rush], [northeast, scouts]]
  },
  {
    title: "The Iron March",
    description: "A Warden leads the western siege. Stack frost and fire.",
    packs: [[northeast, scouts], [west, ram], [west, breach], [southeast, rush], [west, heavies]]
  },
  {
    title: "The hunt",
    description: "Break up the Herald packs with overlapping wards and fire.",
    packs: [[southeast, rally], [west, rush], [southeast, rally], [northeast, rush], [west, rally]]
  },
  {
    title: "Shattered gate",
    description: "Funnel the northern packs. Save bolts for the southern flight.",
    packs: [
      [northeast, breach], [northeast, heavies], [southeast, flight],
      [northeast, breach], [west, rally], [southeast, flight], [northeast, breach]
    ]
  },
  {
    title: "Black wings",
    description: "Wisps cross every wall. Focus your damage near the beacon.",
    packs: [
      [west, flight], [southeast, flight], [northeast, rally], [west, flight],
      [southeast, rush], [northeast, flight], [west, rally], [northeast, flight]
    ]
  },
  {
    title: "Three fires",
    description: "Three fronts converge. Slow the rush at your gates.",
    packs: [
      [northeast, breach], [west, breach], [southeast, breach], [northeast, rally],
      [west, rally], [southeast, rush], [northeast, rush], [west, heavies], [southeast, rally]
    ]
  },
  {
    title: "Twin crowns",
    description: "Wardens march from west and northeast. Hold both fronts.",
    packs: [
      [northeast, ram], [west, ram], [southeast, flight], [northeast, rally],
      [west, rally], [northeast, breach], [west, breach], [southeast, flight], [west, rush]
    ]
  }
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
  const laneCounts = new Map<number, number>();
  const plan: WavePlan = [];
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
    laneCounts.set(lane, (laneCounts.get(lane) ?? 0) + pack.length);
    for (const kind of pack) {
      enemyCounts.set(kind, (enemyCounts.get(kind) ?? 0) + 1);
      plan.push({ kind, lane, delay: spacing, elite: modifier });
    }
    plan[plan.length - 1].delay = regroup;
  }
  state.forecast = Array.from(enemyCounts, ([kind, count]) => {
    const { label, warning } = ENEMY_TYPES[kind];
    return { kind, label, count, warning };
  });
  state.approaches = Array.from(laneCounts, ([lane, count]) => ({ ...SPAWNS[lane], count }))
    .sort((a, b) => b.count - a.count);
  return plan;
}
