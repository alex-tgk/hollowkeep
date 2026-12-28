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
export const FOUNDATION_TECH = "foundations";
export const foundationRange = 0.2;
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

type Utility = typeof FOUNDATION_TECH | "survey" | "long-sight" | "bulwark-light" | "field-surgery" | "warded-dome" |
  "focused-flak" | "frostfire-grid" | "bodyguard-oath";
export type TechId = keyof typeof damageBonuses | Utility;
export type TechBranch = "foundation" | "marksman" | "artificer" | "architect" | "vanguard" | "aegis" | "crossover";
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

function branch(name: Exclude<TechBranch, "foundation" | "crossover">, root: TechNodeDetails, left: TechNodeDetails,
                right: TechNodeDetails, capstone: TechNodeDetails, extension: TechNodeDetails): TechNode[] {
  return [
    { ...root, branch: name, night: 7, requires: [FOUNDATION_TECH] },
    { ...left, branch: name, night: 10, requires: [root.id], excludes: right.id },
    { ...right, branch: name, night: 10, requires: [root.id], excludes: left.id },
    { ...capstone, branch: name, night: 13, requires: [left.id, right.id] },
    { ...extension, branch: name, night: 16, requires: [capstone.id] }
  ];
}
type TechNodeDetails = Pick<TechNode, "id" | "label" | "info">;

function crossover(id: TechId, label: string, info: string, requires: readonly [TechId, TechId]): TechNode {
  return { id, label, info, branch: "crossover", night: 10, requires, requiresAll: true };
}

const boltTowers = "Bolt Tower, Repeater & Skywatch";
const elementalTowers = "Ember, Cannon, Venom, Storm & Prism";

// Older checkpoints can still contain these upgrades, including former forks.
export const LEGACY_TECH_TREE: readonly TechNode[] = [
  { id: FOUNDATION_TECH, label: "Foundations", info: `+${foundationRange} tower & ward range`,
    branch: "foundation", night: 4, requires: [] },
  ...branch("marksman",
    { id: "fletching", label: "Master Fletching", info: `+${damageBonuses.fletching}% ${boltTowers} damage` },
    { id: "headhunter", label: "Headhunter", info: `+${damageBonuses.headhunter}% ${boltTowers} damage vs. supports & Wardens` },
    { id: "flak-chaser", label: "Flak Chaser", info: `+${damageBonuses["flak-chaser"]}% ${boltTowers} damage vs. flyers` },
    { id: "truesight", label: "True Sight", info: `+${damageBonuses.truesight}% ${boltTowers} damage` },
    { id: "first-volley", label: "First Volley", info: `+${damageBonuses["first-volley"]}% ${boltTowers} damage vs. targets at ≥${healthyFraction * 100}% HP` }),
  ...branch("artificer",
    { id: "infusion", label: "Infusion", info: `+${damageBonuses.infusion}% ${elementalTowers} damage` },
    { id: "flashover", label: "Flashover", info: `+${damageBonuses.flashover}% Ember & Cannon damage` },
    { id: "cryoconductor", label: "Cryoconductor", info: `+${damageBonuses.cryoconductor}% elemental damage vs. frost-slowed foes` },
    { id: "overcharge", label: "Overcharge", info: `+${damageBonuses.overcharge}% ${elementalTowers} damage` },
    { id: "arc-relay", label: "Arc Relay", info: `+${damageBonuses["arc-relay"]}% Storm & Prism damage` }),
  ...branch("architect",
    { id: "survey", label: "Surveying", info: `+${surveyRange} tower & ward range` },
    { id: "kill-corridors", label: "Kill Corridors", info: `+${damageBonuses["kill-corridors"]}% damage vs. ground foes after ${corridorTiles} wall-side tiles` },
    { id: "last-line", label: "Last Line", info: `+${damageBonuses["last-line"]}% damage within ${lastLineRadius} tiles of the beacon` },
    { id: "gauntlet-engineering", label: "Gauntlet Engineering", info: `+${damageBonuses["gauntlet-engineering"]}% damage vs. ground foes after ${gauntletTiles} tiles traveled` },
    { id: "long-sight", label: "Long Sight", info: `+${longSightRange} ${boltTowers} range` }),
  ...branch("vanguard",
    { id: "vanguard-drill", label: "Vanguard Drill", info: `+${damageBonuses["vanguard-drill"]}% damage vs. elites` },
    { id: "plate-break", label: "Plate Break", info: `+${damageBonuses["plate-break"]}% damage vs. March Guard` },
    { id: "graveward", label: "Graveward", info: `+${damageBonuses.graveward}% damage vs. shielded or revived foes` },
    { id: "frontline", label: "Frontline Doctrine", info: `+${damageBonuses.frontline}% damage vs. Brutes, Breakers & Wardens` },
    { id: "standardbreaker", label: "Standardbreaker", info: `+${damageBonuses.standardbreaker}% damage vs. Herald-boosted foes` }),
  ...branch("aegis",
    { id: "beacon-lens", label: "Beacon Lens", info: `+${damageBonuses["beacon-lens"]}% beacon bolt damage` },
    { id: "bulwark-light", label: "Bulwark Light", info: `−${bulwarkLightArmor}% damage taken by the beacon` },
    { id: "field-surgery", label: "Field Surgery", info: `+${fieldSurgeryRepair} beacon HP at dawn` },
    { id: "rekindle", label: "Rekindle", info: `+${damageBonuses.rekindle}% beacon bolt damage · +${rekindleRepair} beacon HP at dawn` },
    { id: "warded-dome", label: "Warded Dome", info: `−${wardedDomeArmor}% damage to beacon from flyers` }),
  crossover("sleetsplit", "Sleetsplit Bolts",
    `+${damageBonuses.sleetsplit}% ${boltTowers} damage vs. frost-slowed foes`, ["fletching", "cryoconductor"]),
  crossover("focused-flak", "Focused Flak", `+${focusedFlakRange} Skywatch range`, ["flak-chaser", "survey"]),
  crossover("furnace-lanes", "Furnace Lanes",
    `+${damageBonuses["furnace-lanes"]}% Ember & Cannon damage vs. ground foes after ${corridorTiles} wall-side tiles`, ["flashover", "kill-corridors"]),
  crossover("last-watch", "Last Watch",
    `+${damageBonuses["last-watch"]}% beacon bolt damage within ${lastLineRadius} tiles`, ["last-line", "beacon-lens"]),
  crossover("frostfire-grid", "Frostfire Grid", `+${frostfireRange} Frost Ward range`, ["cryoconductor", "survey"]),
  crossover("bodyguard-oath", "Bodyguard’s Oath",
    `−${bodyguardArmor}% damage to beacon from elites`, ["vanguard-drill", "bulwark-light"])
];

const legacyById = new Map(LEGACY_TECH_TREE.map(node => [node.id, node]));

function activeNode(id: TechId, night: number, requires: readonly TechId[] = []): TechNode {
  const { label, info, branch } = legacyById.get(id)!;
  return { id, label, info, branch, night, requires, requiresAll: requires.length > 1 };
}

export const TECH_TREE: readonly TechNode[] = [
  activeNode(FOUNDATION_TECH, 4),

  activeNode("fletching", 7, [FOUNDATION_TECH]),
  activeNode("flak-chaser", 10, ["fletching"]),
  activeNode("truesight", 13, ["flak-chaser"]),

  activeNode("infusion", 7, [FOUNDATION_TECH]),
  activeNode("cryoconductor", 10, ["infusion"]),
  activeNode("overcharge", 13, ["cryoconductor"]),

  activeNode("survey", 7, [FOUNDATION_TECH]),
  activeNode("kill-corridors", 10, ["survey"]),
  activeNode("gauntlet-engineering", 13, ["kill-corridors"]),

  activeNode("focused-flak", 13, ["flak-chaser", "survey"]),
  activeNode("frostfire-grid", 13, ["cryoconductor", "survey"])
];
