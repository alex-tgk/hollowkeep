export const damageBonuses = {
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
  "gauntlet-engineering": 12,
  "first-volley": 10,
  "arc-relay": 12,
  "vanguard-drill": 10,
  "plate-break": 18,
  graveward: 18,
  frontline: 12,
  standardbreaker: 12,
  "beacon-lens": 15,
  rekindle: 10,
  sleetsplit: 16,
  "furnace-lanes": 16,
  "last-watch": 18
} as const;
export const surveyRange = 0.4;
export const longSightRange = 0.3;
export const focusedFlakRange = 0.5;
export const frostfireRange = 0.3;
export const healthyFraction = 0.75;
export const bulwarkLightArmor = 12;
export const wardedDomeArmor = 10;
export const bodyguardArmor = 15;
export const fieldSurgeryRepair = 5;
export const rekindleRepair = 2;
export const corridorTiles = 4;
export const lastLineRadius = 3;
export const gauntletTiles = 16;

type Utility = "survey" | "long-sight" | "bulwark-light" | "field-surgery" | "warded-dome" |
  "focused-flak" | "frostfire-grid" | "bodyguard-oath";
export type TechId = keyof typeof damageBonuses | Utility;
export type TechBranch = "marksman" | "artificer" | "architect" | "vanguard" | "aegis" | "crossover";
export type TechNode = {
  id: TechId;
  label: string;
  info: string;
  branch: TechBranch;
  night: number;
  requires: readonly TechId[];
  excludes?: TechId;
  requiresAll?: boolean;
};

function branch(name: Exclude<TechBranch, "crossover">, root: TechNodeDetails, left: TechNodeDetails,
                right: TechNodeDetails, capstone: TechNodeDetails, extension: TechNodeDetails): TechNode[] {
  return [
    { ...root, branch: name, night: 4, requires: [] },
    { ...left, branch: name, night: 7, requires: [root.id], excludes: right.id },
    { ...right, branch: name, night: 7, requires: [root.id], excludes: left.id },
    { ...capstone, branch: name, night: 10, requires: [left.id, right.id] },
    { ...extension, branch: name, night: 16, requires: [capstone.id] }
  ];
}
type TechNodeDetails = Pick<TechNode, "id" | "label" | "info">;

function crossover(id: TechId, label: string, info: string, requires: readonly [TechId, TechId]): TechNode {
  return { id, label, info, branch: "crossover", night: 10, requires, requiresAll: true };
}

export const TECH_TREE: readonly TechNode[] = [
  ...branch("marksman",
    { id: "fletching", label: "Master Fletching", info: `Bolt Towers, Repeaters and Skywatch deal +${damageBonuses.fletching}% damage.` },
    { id: "headhunter", label: "Headhunter", info: `Those towers deal +${damageBonuses.headhunter}% damage to enemy supports and Wardens.` },
    { id: "flak-chaser", label: "Flak Chaser", info: `Those towers deal +${damageBonuses["flak-chaser"]}% damage to flying enemies.` },
    { id: "truesight", label: "True Sight", info: `Bolt Towers, Repeaters and Skywatch deal another +${damageBonuses.truesight}% damage.` },
    { id: "first-volley", label: "First Volley", info: `Those towers deal +${damageBonuses["first-volley"]}% damage at ${healthyFraction * 100}% target health or higher.` }),
  ...branch("artificer",
    { id: "infusion", label: "Infusion", info: `Ember, Cannon, Venom, Storm and Prism deal +${damageBonuses.infusion}% damage.` },
    { id: "flashover", label: "Flashover", info: `Ember and Cannon deal another +${damageBonuses.flashover}% damage.` },
    { id: "cryoconductor", label: "Cryoconductor", info: `Infused towers deal +${damageBonuses.cryoconductor}% damage to enemies slowed by Frost Wards.` },
    { id: "overcharge", label: "Overcharge", info: `Infused towers deal another +${damageBonuses.overcharge}% damage.` },
    { id: "arc-relay", label: "Arc Relay", info: `Storm and Prism deal another +${damageBonuses["arc-relay"]}% damage.` }),
  ...branch("architect",
    { id: "survey", label: "Surveying", info: `Towers and Frost Wards gain +${surveyRange} range.` },
    { id: "kill-corridors", label: "Kill Corridors", info: `Deal +${damageBonuses["kill-corridors"]}% weapon damage to ground enemies after they pass ${corridorTiles} wall-side tiles.` },
    { id: "last-line", label: "Last Line", info: `Deal +${damageBonuses["last-line"]}% weapon damage to enemies within ${lastLineRadius} tiles of the beacon.` },
    { id: "gauntlet-engineering", label: "Gauntlet Engineering", info: `Deal +${damageBonuses["gauntlet-engineering"]}% weapon damage to ground enemies that have traveled at least ${gauntletTiles} tiles.` },
    { id: "long-sight", label: "Long Sight", info: `Bolt Towers, Repeaters and Skywatch gain another +${longSightRange} range.` }),
  ...branch("vanguard",
    { id: "vanguard-drill", label: "Vanguard Drill", info: `Deal +${damageBonuses["vanguard-drill"]}% weapon damage to elite enemies.` },
    { id: "plate-break", label: "Plate Break", info: `Deal +${damageBonuses["plate-break"]}% weapon damage to enemies with March Guard.` },
    { id: "graveward", label: "Graveward", info: `Deal +${damageBonuses.graveward}% weapon damage to shielded or revived enemies.` },
    { id: "frontline", label: "Frontline Doctrine", info: `Deal +${damageBonuses.frontline}% weapon damage to Brutes, Breakers and Wardens.` },
    { id: "standardbreaker", label: "Standardbreaker", info: `Deal +${damageBonuses.standardbreaker}% weapon damage to enemies hastened by Heralds.` }),
  ...branch("aegis",
    { id: "beacon-lens", label: "Beacon Lens", info: `Beacon bolts deal +${damageBonuses["beacon-lens"]}% damage.` },
    { id: "bulwark-light", label: "Bulwark Light", info: `The beacon takes ${bulwarkLightArmor}% less damage.` },
    { id: "field-surgery", label: "Field Surgery", info: `Recover +${fieldSurgeryRepair} beacon health each dawn.` },
    { id: "rekindle", label: "Rekindle", info: `Beacon bolts deal another +${damageBonuses.rekindle}% damage. Recover +${rekindleRepair} beacon health each dawn.` },
    { id: "warded-dome", label: "Warded Dome", info: `The beacon takes ${wardedDomeArmor}% less damage from flyers.` }),
  crossover("sleetsplit", "Sleetsplit Bolts",
    `Bolt Towers, Repeaters and Skywatch deal +${damageBonuses.sleetsplit}% damage to enemies slowed by Frost Wards.`, ["fletching", "cryoconductor"]),
  crossover("focused-flak", "Focused Flak", `Skywatch towers gain +${focusedFlakRange} range.`, ["flak-chaser", "survey"]),
  crossover("furnace-lanes", "Furnace Lanes",
    `Ember and Cannon deal +${damageBonuses["furnace-lanes"]}% damage to ground foes after they pass ${corridorTiles} wall-side tiles.`, ["flashover", "kill-corridors"]),
  crossover("last-watch", "Last Watch",
    `Beacon bolts deal +${damageBonuses["last-watch"]}% damage within ${lastLineRadius} tiles of the beacon.`, ["last-line", "beacon-lens"]),
  crossover("frostfire-grid", "Frostfire Grid", `Frost Wards gain +${frostfireRange} range.`, ["cryoconductor", "survey"]),
  crossover("bodyguard-oath", "Bodyguard’s Oath",
    `The beacon takes ${bodyguardArmor}% less damage from elite enemies.`, ["vanguard-drill", "bulwark-light"])
];
