import type { GameState, Seed } from "./model.ts";

export const RELICS = {
  thorn: {
    label: "Briar Wire", icon: "thorn", type: "Maze",
    info: "Every two tiles walked beside your walls deal 3 damage to ground enemies, ignoring armor."
  },
  turnstile: {
    label: "Switchback", icon: "turnstile", type: "Maze",
    info: "Each bend beside a wall or tower stalls ground enemies for 0.35 seconds."
  },
  trail: {
    label: "Pilgrim’s Toll", icon: "trail", type: "Maze",
    info: "Ground enemies take 5% more weapon damage every 6 tiles traveled, up to 60%."
  },
  gauntlet: {
    label: "Crossfire", icon: "gauntlet", type: "Maze",
    info: "Weapons deal 40% more damage to ground foes next to two or more wall tiles."
  },
  storm: {
    label: "Stormglass", icon: "storm", type: "Offense",
    info: "Each bolt arcs to a second nearby enemy for 25% of its power."
  },
  glacier: {
    label: "Frozen Heart", icon: "glacier", type: "Offense",
    info: "Slowed enemies shatter on death, dealing 8 damage nearby. Ice kills cannot trigger another burst."
  },
  cinder: {
    label: "Cinder Rose", icon: "cinder", type: "Offense",
    info: "Ember blasts reach 0.35 tiles farther from impact."
  },
  resolve: {
    label: "Last Stand", icon: "resolve", type: "Defense",
    info: "At 35% beacon health or less, weapons fire 35% faster."
  },
  harvest: {
    label: "Golden Axe", icon: "harvest", type: "Economy",
    info: "Gain 2 extra timber at every dawn."
  },
  spring: {
    label: "Dawnwell", icon: "spring", type: "Defense",
    info: "Restore 8 extra beacon health at every dawn."
  },
  talon: {
    label: "Kite Talon", icon: "talon", type: "Offense",
    info: "Weapons deal 35% more damage to flying enemies and those boosted by Heralds."
  },
  hourglass: {
    label: "Ghost Sands", icon: "hourglass", type: "Utility",
    info: "Frost Wards slow 6 percentage points more per rank, up to 75%."
  },
  crown: {
    label: "Kingsbane", icon: "crown", type: "Offense",
    info: "Weapons deal 35% more damage to Brutes and Wardens."
  },
  star: {
    label: "Fifth Star", icon: "star", type: "Offense",
    info: "Every fifth bolt fired across the fort deals 100% extra damage. The count resets at dusk."
  },
  compass: {
    label: "Far Horizon", icon: "compass", type: "Offense",
    info: "Bolts fired from at least 3 tiles away deal 30% more damage."
  },
  anvil: {
    label: "Iron Roots", icon: "anvil", type: "Defense",
    info: "Walls take 25% less damage per rank, compounded. Each hit still deals at least 1."
  }
} as const;

export type RelicId = keyof typeof RELICS;
const relicIds = Object.keys(RELICS) as RelicId[];

export function createRelics(state: GameState) {
  let randomState: number;

  function reset(seed: Seed) {
    state.relics = {};
    state.offers = [];
    // Fold both numeric seeds and named runs into a repeatable stream.
    randomState = 2166136261;
    for (const char of String(seed)) {
      randomState = Math.imul(randomState ^ char.codePointAt(0)!, 16777619);
    }
  }

  function draft() {
    const pool = relicIds.filter(id => !state.offers.includes(id));
    state.offers = [];
    for (let i = 0; i < 3; i++) {
      randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0;
      const index = Math.floor(randomState / 4294967296 * pool.length);
      state.offers.push(pool.splice(index, 1)[0]);
    }
    return state.offers;
  }

  function choose(id: RelicId) {
    if (state.phase !== "day" || !state.offers.includes(id)) return false;
    state.relics[id] = (state.relics[id] ?? 0) + 1;
    state.offers = [];
    return true;
  }

  function reward() {
    return (state.relics.harvest ?? 0) * 2;
  }

  function heal() {
    return (state.relics.spring ?? 0) * 8;
  }

  function restoreStream(value: number) {
    randomState = value;
  }

  return { reset, draft, choose, reward, heal, stream: () => randomState, restoreStream };
}
