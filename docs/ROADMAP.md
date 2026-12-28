# Hollowkeep roadmap

**Design goal:** make the shape of the maze matter more than the number of towers.
Players should see a threat coming, change their plan, and understand why it worked.
Keep combat automatic. The player commands the fort, not a crosshair.

For the next session: read [playtest results](PLAYTESTS.md), then check the current
build against the priorities below. Update this page when a feature lands. A proposal
is not a promise to implement it or a description of the current rules.

## Current build

| Area | Playable now | Still missing |
| --- | --- | --- |
| Battlefield | 32 × 18 seeded 16:9 map, three timber bridges, mountain passes, three approaches and a 17 × 13 central fort | Harvesting, height advantages, starting location choice |
| Mazes | Ground troops prefer open paths and breach sealed defenses. Wisps fly straight through. Preview routes, wall bends, tile counts and breaches while building. | Operable gates, traps and terrain interactions |
| Construction | Drag palisades or bulwarks along either axis. Build also repairs. Replace wood with stone, salvage, upgrade or undo a stroke. | Crews, material logistics and construction time |
| Combat | Bolt Towers, Ember Braziers, Frost Wards, beacon powers and targeting orders. Pause and 1×/2×/3× speed. | Troops, siege engines and multi-stage bosses |
| Threats | Prowlers, Runners, Brutes, Breakers, Wisps, Heralds and Wardens. Forecasts show incoming lanes and enemy abilities. | Enemies adapting to previous nights |
| Progression | Ten campaign nights, then endless. Casual, Normal, Hard and Nightmare. Daily UTC seed, local best scores, achievements and relic discovery. | Resume a run, unlock alternative starting kits, deeper campaigns |
| Presentation | Painted citadel and meadow, compass courtyard, interactive [tutorial](TUTORIAL.md), camera, minimap, nightfall, weather, Blood Moon and combat effects | Full animation sets, building destruction and soundscape |

### What rewards a maze?

- Starting on night 3, grounded attackers gain **March Guard**. Four turns next to
  walls remove it. A sealed box invites a breach; a winding open path buys time.
- **Briar Wire** rewards wall contact, **Switchback** stalls enemies at bends,
  **Pilgrim’s Toll** rewards distance, and **Crossfire** rewards tight corridors.
  Leave coverage near the beacon for flying enemies.
- Seeded elite packs can be Swift, Fireproof, Icebound or Frenzied. Adapt to the
  forecast rather than relying on the same damage type for every lane.
- Draft one of three relics at the start and on even nights. Duplicates stack;
  one reroll is available per run. Research on nights 3, 5, 7 and 9 is a separate
  choice. For example, Thermal shock doubles Ember damage against slowed targets.

## Next playtest priorities

1. **Keep the full map visible.** 100% shows all 32 columns without zooming.
   Keep this as the default on HD screens. Test touch placement, especially on
   the smallest phones, and keep zoom optional.
2. **Teach the first bend.** The [eight-step tutorial](TUTORIAL.md) now guides
   a real switchback. Watch whether first-time players can repeat it unaided.
   Test an optional extra lesson on March Guard and air defense at night 3.
3. **Challenge without a single winning layout.** Compare a tower cluster, a
   switchback and a second viable maze across the same seeds and difficulties.
   Record losses by night and cause, especially flying leaks and elite resistance.
4. **Prototype a gate before adding a full economy.** Preview both gate states.
   Only allow changes by day initially. Check path updates, salvage, undo and
   keyboard placement before testing a version that can move during a wave.

## Longer-term backlog

The six phases group related ideas, not a strict delivery order. Features already
in the game are listed above; unchecked items below are experiments.

### 1. Terrain, resources and a living fortress

- [x] Three passable river bridges with seeded locations and buildable decks.
- [ ] Add mountain firing positions. Compare generated choke
  points with open maps. Offer a choice of fort sites with different trade-offs.
- [ ] Reveal ruins, loot and enemy camps through scouting and fog of war.
- [ ] Make forests harvestable. Cutting a shortcut should affect the next route
  forecast before the player commits.
- [ ] Start with timber and one extra resource (stone for masonry). Test iron for
  weapons, food for population and essence for magic separately before combining.
- [ ] Give a limited crew visible gathering, building and repair jobs. Let refugees
  bring specialist abilities; give injured villagers somewhere to heal.

### 2. Gates, traps and defenders

- [ ] Test drawbridges, moats, deployable barricades and spike traps. Keep the
  difference between a slowing tile and an impassable tile obvious.
- [ ] Add ballistae for lines, catapults for clusters, barracks for patrols and
  archers on walls. Compare their roles with existing towers before adding more.
- [ ] Try oil + fire, frost + cannon, lightning + water, wind + spikes, poison +
  fire, and shield generators protecting nearby walls. Show each interaction in
  placement previews and the battle report.

### 3. Enemy plans, sieges and bosses

- [ ] Telegraph counters to yesterday’s layout: explosive Sappers, boulder-throwing
  Siege Giants, tunnel-marking Burrowers and Assassins targeting the economy.
- [ ] Try Necromancers raising fallen troops and Shieldbearers covering a formation.
  Give each an identifiable silhouette and a counter the player can afford.
- [ ] Prototype a Dragon and a Swarm Queen with distinct phase changes. Expand
  toward 30 nights only when later bosses demand genuinely different plans.

### 4. Relics and events

- [ ] Compare the current Blood Moon (extra raiders, +6 timber and +250 points)
  with an opt-in extreme variant: double enemies and triple rewards.
- [ ] Prototype Architect’s Hammer (every fifth eligible build free). Test grouped
  drag, salvage and undo to prevent repeatedly claiming the free build.
- [ ] Try a bounded Chain Reaction alongside Frozen Heart, Last Stand and Golden
  Axe. Keep Frozen Heart’s current no-recursive-shatter rule unless testing a
  deliberate exception.
- [ ] Add between-night decisions with visible costs: accept refugees, salvage a
  ruin or risk an expedition instead of repairing.

### 5. Animation, light, weather and audio

- [ ] Add walk, attack, injury and defeat animations; show damage, fire, collapse
  and lingering debris on structures. Keep path and selection markers readable.
- [ ] Test local torchlight, lightning flashes and quieter effects at 3× speed.
  Include reduced-motion and combat-number controls.
- [ ] Layer original day/night music, positional attack sounds, breach alarms and
  wave cues. Give music and effects independent volume and mute controls.

### 6. Saves, factions and replayability

- [ ] Save at dawn with a versioned format. Restore the seed, difficulty, map,
  draft state, research and economy. Check that reloading cannot reroll a draft.
- [ ] Introduce factions with distinct tech trees and unlockable starting kits.
  Keep daily challenges comparable by fixing the permitted starting loadout.
- [ ] Expand achievement rewards and personal records without making permanent
  stat bonuses necessary to win a fresh run.

## TypeScript migration

- [x] Move the simulation and tests into strict TypeScript. Export named modules
  and keep the existing browser interface through `src/simulation/browser.ts`.
  The simulation no longer needs a DOM to run in tests.
- [x] Generate the static browser bundle and version local scripts and styles
  by content. Play still works directly from disk and on GitHub Pages.
- [ ] Port the camera, build previews and key bindings next. Reuse the shared
  tile, route, state and item types. Check high-DPI and wide-screen input.
- [ ] Port rendering and remaining dialogs. Once the last classic script is
  gone, replace the two global namespaces with direct imports.

## Working agreements

- Keep play dependency-free. Separate rules in `src/simulation/`,
  art and effects in `scripts/rendering/`, and controls in `scripts/ui/`.
  Prefer focused modules around 100–200 lines; split before 400 where practical.
- Extend data registries for items, enemies and relics. Keep seeded gameplay
  independent of visual randomness. Add repeatable simulations for new mechanics.
- Run `npm run build`, `npm test` and `npm run balance` after gameplay changes. Check
  keyboard hints, mouse and touch in a browser. Record the tested revision,
  scenarios, failures and open questions in the playtest log.
- Commit and push substantial, verified changes to `main`; check the published
  [GitHub Pages game](https://alex-tgk.github.io/hollowkeep/) after deployment.
