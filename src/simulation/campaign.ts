import type { EliteKind, EnemyKind } from "./model.ts";

export type Pack = [lane: number, foes: EnemyKind[]];
export interface Mission {
  title: string;
  description: string;
  packs: Pack[];
}

const chapters = [
  { act: 1, name: "The Wildwood" },
  { act: 2, name: "Frostfall" },
  { act: 3, name: "Black Eclipse" }
] as const;

// Warden traits appear in arrival order. Ordinary vanguard rolls never
// change a boss's route or its counterplay, including on a Blood Moon.
const sieges: Partial<Record<number, { name: string; traits: EliteKind[] }>> = {
  5: { name: "The Gatebreaker", traits: [] },
  10: { name: "The Twin Kings", traits: [] },
  15: { name: "The Rime Court", traits: ["rime", "rime", "rime"] },
  20: { name: "The Wild Hunt", traits: ["swift", "swift", "swift", "swift"] },
  25: { name: "The Ashen Guard", traits: Array(5).fill("armored") },
  30: { name: "The Six Crowns", traits: ["rime", "swift", "armored", "rime", "swift", "armored"] }
};

export function campaignAct(wave: number) {
  const chapter = chapters[wave <= 10 ? 0 : wave <= 20 ? 1 : 2];
  return { ...chapter, boss: sieges[wave]?.name ?? null };
}

export function wardenTrait(wave: number, index: number) {
  return sieges[wave]?.traits[index] ?? null;
}

// Each group moves as a unit. Fast troops at the rear catch up to their escort.
export const scouts: EnemyKind[] = ["prowler", "prowler", "runner"];
export const rush: EnemyKind[] = ["prowler", "runner", "runner", "runner"];
export const heavies: EnemyKind[] = ["brute", "prowler", "brute"];
export const breach: EnemyKind[] = ["breaker", "breaker", "brute", "runner"];
export const flight: EnemyKind[] = ["wisp", "wisp", "wisp", "wisp"];
export const rally: EnemyKind[] = ["prowler", "herald", "prowler", "runner", "runner"];
export const ram: EnemyKind[] = ["brute", "warden", "breaker", "brute", "breaker"];

const riders: EnemyKind[] = ["runner", "herald", "runner", "runner", "herald", "runner"];
const column: EnemyKind[] = ["brute", "brute", "herald", "breaker", "breaker", "brute"];
const veil: EnemyKind[] = ["herald", "wisp", "wisp", "wisp", "wisp", "herald"];

const flank = (lane: number) => (...groups: EnemyKind[][]): Pack[] => groups.map(group => [lane, group]);
const south = flank(0);
const north = flank(1);
const west = flank(2);

function mission(title: string, description: string, ...fronts: Pack[][]): Mission {
  return { title, description, packs: fronts.flat() };
}

const wildwood = [
  mission("First tracks", "Leave a gate open. Drag walls to bend the gold path past your towers.",
    south(scouts, heavies, scouts)),
  mission("The fork", "Slow the northeast rush. Keep a guard on the south road.",
    north(rush), south(scouts), north(rush)),
  mission("Splinter line", "Leave a gap to draw Breakers into a fire trap.",
    west(breach, rush), north(scouts), west(breach)),
  mission("Ghost lights", "Wisps fly over wood. Use Bulwarks to steer them past Skywatch towers.",
    south(flight), north(flight), west(heavies), south(rush), north(scouts)),
  mission("The Iron March", "A Warden leads the western siege. Stack frost and fire.",
    north(scouts), west(ram, breach), south(rush), west(heavies)),
  mission("The hunt", "Break up the Herald packs with overlapping wards and fire.",
    south(rally), west(rush), south(rally), north(rush), west(rally)),
  mission("Shattered gate", "Funnel the northern packs. Save bolts for the southern flight.",
    north(breach, heavies), south(flight), north(breach), west(rally), south(flight), north(breach)),
  mission("Black wings", "Leave a gap in the stone maze. Slow Wisps with Winter or Brittle Ice.",
    west(flight), south(flight), north(rally), west(flight), south(rush), north(flight), west(rally), north(flight)),
  mission("Three fires", "Three fronts converge. Slow the rush at your gates.",
    north(breach), west(breach), south(breach), north(rally), west(rally), south(rush), north(rush), west(heavies), south(rally)),
  mission("Twin crowns", "Wardens march from west and northeast. Hold both fronts.",
    north(ram), west(ram), south(flight), north(rally), west(rally), north(breach), west(breach), south(flight), west(rush))
];

const frostfall = [
  mission("Whiteout", "Riders rush both eastern roads. Hunt the Heralds first.",
    north(riders, rush), west(rally, breach), north(riders, heavies), south(rally, rush, riders)),
  mission("Glass lake", "Wisps follow Heralds across the ice. Set your priority to air.",
    west(veil, flight), north(heavies, breach), south(veil, flight), west(rally, column, rally)),
  mission("Grinding teeth", "The western column is tightly packed. Aim siege blasts at the bends.",
    west(column, breach, column), south(rush, riders), west(column, rally, column), north(rush, riders)),
  mission("Wind shear", "Riders and wisps race on opposite flanks. Leave a reserve by the beacon.",
    north(riders, riders), west(veil, flight), south(breach, rally), north(riders, rush), west(veil, flight)),
  mission("Frozen thrones", "Three Icebound Wardens shrug off slowing. Burn them down with Prisms.",
    south(ram, rally), north(ram, breach), west(ram, column), north(flight, rally), south(riders, flight)),
  mission("Wolf moon", "A string of Heralds drives runners through the south. Chain lightning across the pack.",
    south(riders, rush, riders), north(veil, flight), west(rally, rush), south(riders, rally, riders, rush)),
  mission("Glacier wall", "Heavy columns on both eastern roads. Strip their guard with Sunder.",
    north(column, breach, column), south(column, breach, column), west(veil, flight), north(column, rally), south(column, rally)),
  mission("Silver swarm", "Massed flights from all roads. Starburst Skywatch towers catch the whole flock.",
    west(veil, flight), north(veil, flight), south(veil, flight), west(column, breach), north(veil, flight), south(veil, flight)),
  mission("The thaw", "Riders catch the vanguard from behind. Blanket the crossings with frost.",
    south(column, column, riders), west(column, rally, riders), north(column, breach, riders), west(veil, rally, riders)),
  mission("Hooves on ice", "Four Swift Wardens in two pairs. Keep them under frost as long as possible.",
    west(ram, ram, riders), north(veil, flight, column), south(ram, ram, riders), west(veil, flight, rally))
];

const eclipse = [
  mission("Sunfall", "Flights distract from the southeast siege. Keep ground cannons on duty.",
    west(veil, flight), north(veil, flight), south(column, column, breach, riders), west(riders, rally), south(column, riders)),
  mission("Ember flood", "Every road brings Breakers. Keep a winding route open through the fort.",
    north(breach, column, breach), south(breach, column, breach), west(breach, column, breach), north(riders, riders), south(riders, riders)),
  mission("Ash dancers", "Alternating flights and sprints. Let Skywatch handle air while you target support.",
    south(riders, veil, riders), west(veil, riders, veil), north(riders, veil, riders), south(veil, riders), west(veil, riders)),
  mission("Obsidian", "Brutes march in file from the west. Poison the head of the column.",
    west(column, column, column), south(riders, veil), west(column, column, rally), north(veil, riders), west(column, column, riders)),
  mission("Into the forge", "Five Fireproof Wardens halve Ember damage. Line up cannons and beams.",
    west(ram, ram, column), south(veil, riders), north(ram, ram, column), west(veil, riders), south(ram, column, riders)),
  mission("Falling stars", "Wisps dive from both eastern roads. Keep Winter active over the beacon.",
    north(veil, flight, veil), south(veil, flight, veil), west(column, riders, column), north(veil, flight), south(veil, flight), west(riders, riders)),
  mission("Cinder gale", "Heralds mass on all fronts. Switch to support targeting and break their haste.",
    west(riders, riders, column), north(riders, riders, column), south(riders, riders, column), west(veil, riders), north(veil, riders), south(veil, riders)),
  mission("The caldera", "Three heavy columns, then a rush down the west road. Cover the last bend.",
    south(column, column, breach), west(column, column, breach), north(column, column, breach), south(veil, flight), north(veil, flight), west(riders, riders, riders)),
  mission("Last light", "Six waves of wings lead an army of Breakers. Save room for final upgrades.",
    west(veil, flight), north(veil, flight), south(veil, flight), west(column, breach, column), north(column, breach, column), south(column, breach, column), west(riders, riders)),
  mission("Totality", "Two royal marches: Icebound west, Swift north, Fireproof south. Hold until dawn.",
    west(ram, column), north(ram, riders), south(ram, column), west(veil, flight), north(veil, flight), south(veil, flight),
    west(ram, riders), north(ram, riders), south(ram, column))
];

export const campaign = [...wildwood, ...frostfall, ...eclipse];
