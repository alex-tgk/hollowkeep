import type { GameState } from "./model.ts";
import { BEACON_HP } from "./rules.ts";

export const research = {
  3: [
    { id: "salvo", label: "Heavy bolts", info: "Bolt Towers and the beacon deal 30% more damage." },
    { id: "charcoal", label: "Charcoal pits", info: "Gain 5 extra timber at every future dawn." }
  ],
  5: [
    { id: "shatter", label: "Thermal shock", info: "Ember blasts deal double damage to slowed enemies." },
    { id: "pierce", label: "Siege tips", info: "Bolts ignore Warden armor and deal 25% more damage to Brutes." }
  ],
  7: [
    { id: "mend", label: "Stonemasons", info: "Surviving walls restore 40 health every dawn." },
    { id: "sanctuary", label: "Sanctuary", info: "Restore 35 beacon health now and 10 extra each dawn." }
  ],
  9: [
    { id: "wildfire", label: "Wildfire", info: "Ember blast radius increases by 65%." },
    { id: "eagle", label: "Eagle eyes", info: "Towers and the beacon gain 1.5 range." }
  ],
  11: [
    { id: "citadel", label: "Storm Citadel", info: "Relay 60 lightning damage every 1.5s via up to 3 towers, 3.5 tiles per hop. Night 21: Tempest." },
    { id: "bastion", label: "Frost Bastion", info: "Freeze enemies for 0.6s at every bend beside a wall or tower. Stacks with Switchback. Night 21: Blizzard." }
  ],
  13: [
    { id: "shrapnel", label: "Wide embers", info: "Ember blasts reach 0.6 tiles farther from impact." },
    { id: "livewire", label: "Live wire", info: "Storm Spire arcs gain 3-tile base reach and retain 90% damage per jump." }
  ],
  15: [
    { id: "downdraft", label: "Downdraft", info: "Skywatch splashes 25% damage to other flyers within 1.5 tiles. Stacks with Starburst." },
    { id: "barbs", label: "Barbed quarrels", info: "Repeaters deal 60% more damage to Runners and shielded enemies." }
  ],
  19: [
    { id: "volatile", label: "Heavy embers", info: "Ember blasts deal 40% more damage to Brutes and Breakers." },
    { id: "lens", label: "Glacial lens", info: "Prisms build charge twice as fast while locked onto a slowed enemy." }
  ],
  21: [
    { id: "switchfire", label: "Long march", info: "Enemies that have traveled at least 18 tiles take 15% more weapon damage." },
    { id: "sentinel", label: "Inner sanctum", info: "Enemies within 3 tiles of the beacon take 20% more weapon damage." }
  ],
  25: [
    { id: "temper", label: "Tempered springs", info: "Rank III towers fire 10% faster." },
    { id: "rally", label: "Beacon watch", info: "The beacon fires 25% faster." }
  ],
  29: [
    { id: "dethrone", label: "Dethrone", info: "Weapons deal 25% more damage to Wardens." },
    { id: "mercy", label: "Last rites", info: "Enemies at or below 30% health take 35% more weapon damage." }
  ]
} as const;

export const BRACING_HP = 40;
const bracing = {
  id: "reinforce", label: "Steel bracing", info: `New Bulwarks start with ${BRACING_HP} extra health.`
} as const;
export type ResearchChoice = (typeof research)[keyof typeof research][number] | typeof bracing;
export type ResearchId = ResearchChoice["id"];
const byNight: Partial<Record<number, GameState["choices"]>> = research;

export function researchChoices(wave: number, expert: boolean): GameState["choices"] {
  if (expert && wave === 7) return [bracing, research[7][1]];
  return byNight[wave] ?? [];
}

export function createStrategy(state: GameState) {
  function chooseResearch(id: ResearchId) {
    if (state.phase !== "day") return false;
    const choice = state.choices.find(option => option.id === id);
    if (!choice) return false;
    state.research.add(id);
    if (id === "citadel" || id === "bastion") state.fortress = id;
    if (id === "sanctuary") state.beacon.hp = Math.min(BEACON_HP, state.beacon.hp + 35);
    state.choices = [];
    return true;
  }

  function dawn() {
    state.fortressCharge = 0;
    state.choices = researchChoices(state.wave, state.expert);
    if (!state.expert && state.research.has("mend")) {
      for (const wall of state.walls.values()) {
        if (wall.hp > 0) wall.hp = Math.min(wall.hp + 40, wall.maxHp);
      }
    }
  }

  return { chooseResearch, dawn };
}
