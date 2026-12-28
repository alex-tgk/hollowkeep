---
name: hollowkeep-gameplay
description: Design, implement or rebalance a Hollowkeep wave, tower, enemy, relic, stronghold or maze tactic. Use for gameplay changes and simulation playtests, not unrelated website styling.
---

Start with the player decision: what can be seen before committing, what is spent or given up, which placement or timing exploits the mechanic, and what counters it? Compare at least two plausible strategies for a balance change. Check docs/ROADMAP.md for intent and docs/PLAYTESTS.md for past benchmarks.

## Implement in the right layer

- Follow the simulation exports from src/simulation/index.ts. The browser consumes that same module as FortSimulation and FortCore. Never patch the generated bundle by hand.
- For a new weapon trace rules → paths → weapons/specialists → damage. Use the normal lethal-hit path so poison, shatter, relics and signature attacks count drops and kills exactly once. Adjust the recipe in materials.ts, not in a UI handler.
- For a new encounter edit campaign.ts and inspect waves.ts. Match the forecast, lanes, boss traits and Blood Moon variant. Keep seeded drafts independent of wave previews; use simulation time, not rendering frames, for combat.
- Pair a tactic with a visible tell. Check the palette and Arsenal preview, the occupied tile and range indicator, and the actual combat at 1× and 3×. Art belongs under scripts/rendering; input and dialogs belong under scripts/ui. Keep pointer, keyboard and touch usable.

## Prove the change

Use tests/arena.ts for isolated shots and tests/fortress.test.ts for relay and signature examples. For full runs, compare identical seeds with npm run balance. Look at nights cleared, not only wins. An idle fort, a basic cluster and a specialized maze have different budgets and choices; their difference does not isolate the strength of a single perk. Add a matched scenario if that is the question.

Run npm run build and npm test. Record meaningful changes in docs/PLAYTESTS.md with the seed, difficulty and strategy. If only documenting or reviewing, report the evidence without changing the game.
