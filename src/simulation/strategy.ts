import type { GameState } from "./model.ts";
import { BEACON_HP } from "./rules.ts";

export const powers = {
  barrage: { label: "Barrage", key: "a", info: "Weapons fire 35% faster." },
  aegis: { label: "Aegis", key: "g", info: "Halve damage to walls and beacon." },
  winter: { label: "Winter", key: "w", info: "Frost wards slow by 65% and catch flying enemies." }
} as const;

export type Power = keyof typeof powers;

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
  ]
} as const;

export type ResearchChoice = (typeof research)[keyof typeof research][number];
export type ResearchId = ResearchChoice["id"];
const byNight: Partial<Record<number, GameState["choices"]>> = research;

export function createStrategy(state: GameState) {
  function switchPower(mode: Power) {
    if (!Object.hasOwn(powers, mode) || state.phase === "lost" || state.power === mode || state.lockout > 0) return false;
    state.power = mode;
    if (state.phase === "night") state.lockout = 6;
    return true;
  }

  function chooseResearch(id: ResearchId) {
    if (state.phase !== "day") return false;
    const choice = state.choices.find(option => option.id === id);
    if (!choice) return false;
    state.research.add(id);
    if (id === "sanctuary") state.beacon.hp = Math.min(BEACON_HP, state.beacon.hp + 35);
    state.choices = [];
    return true;
  }

  function dawn() {
    state.lockout = 0;
    state.choices = byNight[state.wave] ?? [];
    if (state.research.has("mend")) {
      for (const wall of state.walls.values()) {
        if (wall.hp > 0) wall.hp = Math.min(wall.hp + 40, wall.maxHp);
      }
    }
  }

  return { switchPower, chooseResearch, dawn };
}
