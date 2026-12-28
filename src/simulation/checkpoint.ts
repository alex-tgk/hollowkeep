import type { GameState, Inventory, Structure, Wall } from "./model.ts";
import { isRetiredTower, isTowerKind, PATHS } from "./paths.ts";
import { RETIRED_TOWER_RECIPES } from "./materials.ts";
import { UPGRADE_COSTS } from "./engineering.ts";
import { BEACON, BEACON_HP, BUILD_ITEMS, DIFFICULTIES } from "./rules.ts";
import { inBounds, indexOf, BEACON_CELL } from "./cells.ts";
import { RELICS } from "./relics.ts";
import { BRACING_HP, research, researchChoices } from "./strategy.ts";
import { CAMPAIGN_LENGTH } from "./waves.ts";

import { hasTechChoices, isTechMilestone, validateTech } from "./tech-tree.ts";

const VERSION = 6;
const STREAMLINED_VERSION = 5;
const FOUNDATION_VERSION = 4;
const MILESTONE_VERSION = 3;
const LEGACY_BEACON_HP = 100;

// A dawn is a single point in the run, before the player spends the reward.
// Never save render effects, past undo entries or computed route caches.
function snapshot(state: GameState, stream: number) {
  const { seed, difficulty, expert, wave, score, wood, materials, lastReward, report,
    showRoutes, rerolls, relics, offers } = state;
  return {
    version: VERSION, seed, difficulty, expert, wave, score, wood, materials, lastReward,
    report, showRoutes, rerolls, relics, offers, stream,
    beaconHp: state.beacon.hp,
    research: [...state.research],
    techPending: state.techPending,
    tech: [...state.tech],
    walls: [...state.walls.values()],
    structures: [...state.structures.values()]
  };
}

export function encodeDawn(state: GameState, stream: number) {
  if (state.phase !== "day" || state.wave < 2 || !state.report) return null;
  return JSON.stringify(snapshot(state, stream));
}

type Save = ReturnType<typeof snapshot>;
const count = (value: number) => Number.isSafeInteger(value) && value >= 0;
const inventory = (bag: Inventory) => [bag.iron, bag.fang, bag.aether].every(count);

function validRun(data: Save) {
  const { wave, report, research: learned, offers, relics, seed } = data;
  if (![1, 2, MILESTONE_VERSION, FOUNDATION_VERSION, STREAMLINED_VERSION, VERSION].includes(data.version) || !report || !count(wave) || wave < 2 || wave > 10000 ||
      !(typeof seed === "string" || Number.isFinite(seed)) ||
      !Object.hasOwn(DIFFICULTIES, data.difficulty) || typeof data.expert !== "boolean" ||
      typeof data.showRoutes !== "boolean") return false;

  if (![data.score, data.wood, data.lastReward, data.rerolls, data.beaconHp, data.stream,
      report.beacon, report.damage, report.breaches, report.tower, report.ember, report.thorns].every(count) ||
      data.beaconHp < 1 || data.beaconHp > (data.version < MILESTONE_VERSION ? LEGACY_BEACON_HP : BEACON_HP) || data.stream > 0xffffffff ||
      typeof report.bloodMoon !== "boolean" || !inventory(data.materials) || !inventory(report.drops)) return false;

  if (!Array.isArray(offers) || offers.length !== (wave % 2 === 0 ? 3 : 0) ||
      new Set(offers).size !== offers.length || !offers.every(id => Object.hasOwn(RELICS, id)) ||
      !Object.entries(relics).every(([id, rank]) => Object.hasOwn(RELICS, id) && count(rank))) return false;
  const nights = Object.keys(research).map(Number).filter(n => n < wave);
  return Array.isArray(learned) && learned.length === nights.length &&
    nights.every((night, i) => researchChoices(night, data.expert).some(choice => choice.id === learned[i]));
}

function rebuildFort(data: Save) {
  const walls = new Map<number, Wall>();
  const structures = new Map<number, Structure>();
  const occupied = new Set<number>();
  const materials = { ...data.materials };
  let wood = data.wood;
  let retired = 0;
  function location({ col, row }: Wall | Structure) {
    const cell = indexOf(col, row);
    if (!count(col) || !count(row) || !inBounds(col, row) || cell === BEACON_CELL ||
        occupied.has(cell)) throw Error("Invalid fort tile");
    occupied.add(cell);
    return cell;
  }
  for (const wall of data.walls) {
    const { kind, hp, maxHp } = wall;
    if ((kind !== "wall" && kind !== "bulwark") || !count(hp) || hp > maxHp ||
        (maxHp !== BUILD_ITEMS[kind].hp && !(kind === "bulwark" && data.research.includes("reinforce") && maxHp === BUILD_ITEMS.bulwark.hp + BRACING_HP))) return null;
    walls.set(location(wall), wall);
  }
  for (const tower of data.structures) {
    const { kind, level, cooldown, path } = tower;
    if (!Object.hasOwn(BUILD_ITEMS, kind) || BUILD_ITEMS[kind].hp || ![1, 2, 3].includes(level) ||
        !Number.isFinite(cooldown) || (path !== undefined && path !== "a" && path !== "b")) return null;
    if (!isTowerKind(kind) && (level !== 1 || path !== undefined || tower.integrity !== undefined)) return null;
    const index = location(tower);
    if (isRetiredTower(kind)) {
      if (data.version >= VERSION) return null;
      const base = RETIRED_TOWER_RECIPES[kind];
      const specialty = path ? PATHS[kind][path] : null;
      wood += UPGRADE_COSTS.slice(0, level - 1).reduce((total, cost) => total + cost, BUILD_ITEMS[kind].cost);
      materials[base.material] += base.amount;
      if (specialty) materials[specialty.material] += specialty.cost;
      retired++;
    } else {
      structures.set(index, tower);
    }
  }
  if (!count(wood) || !inventory(materials)) return null;
  return { walls, structures, materials, wood, retired };
}

// Check the entire payload before mutating a live game. Recurring rewards and
// Stonemasons were already applied at dawn, so rebuild choices without replaying it.
export function readDawn(raw: string) {
  try {
    const data: Save = JSON.parse(raw);
    if (!validRun(data) || !Array.isArray(data.walls) || !Array.isArray(data.structures)) return null;
    const rebuilt = rebuildFort(data);
    if (!rebuilt) return null;
    const { retired, ...fort } = rebuilt;
    const { seed, difficulty, expert, wave, score, lastReward, report,
      showRoutes, rerolls, relics, offers } = data;
    const research = new Set(data.research);
    const tech = validateTech(data.version === 1 ? [] : data.tech, wave, data.version < FOUNDATION_VERSION, data.version < STREAMLINED_VERSION);
    if (!tech) return null;
    const canDraft = isTechMilestone(wave) && hasTechChoices({ wave, tech });
    const savedDraft = data.version >= MILESTONE_VERSION;
    if (savedDraft && (typeof data.techPending !== "boolean" || (data.techPending && !isTechMilestone(wave)))) return null;
    if (data.version >= STREAMLINED_VERSION && data.techPending && !canDraft) return null;
    // An old draft may no longer offer a pick once the new tier gates apply.
    const techPending = canDraft && (!savedDraft || data.techPending);
    const beaconHp = data.version < MILESTONE_VERSION ? data.beaconHp * BEACON_HP / LEGACY_BEACON_HP : data.beaconHp;
    const run = {
      seed, difficulty, expert, wave, score, lastReward, report,
      showRoutes, rerolls, relics, offers, research, techPending, tech, ...fort,
      notice: retired ? "Retired Cannon and Venom towers were removed and refunded." : "",
      beacon: { ...BEACON, hp: beaconHp }, victory: wave === CAMPAIGN_LENGTH + 1,
      choices: researchChoices(wave, expert),
      fortress: data.research.find(id => id === "citadel" || id === "bastion") ?? null
    } satisfies Partial<GameState>;
    return { run, stream: data.stream };
  } catch {
    return null;
  }
}
