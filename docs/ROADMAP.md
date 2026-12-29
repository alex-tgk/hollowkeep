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
| Mazes | Ground troops go around walls and towers and breach sealed defenses. Violet paths show Wisps detouring around Bulwarks, ignoring wood. Preview routes, wall bends, tile counts and breaches while building. | Operable gates and terrain interactions |
| Construction | Drag palisades or bulwarks along either axis or use Two taps (j). Build also repairs. Replace wood with stone, salvage, upgrade or undo a stroke. Non-blocking Snare Beds, Signal Posts, and Waystones support the maze. | Crews, material logistics and construction time |
| Combat | [Seven towers](ARSENAL.md), 14 material paths, visible ranks, Storm Citadel and Frost Bastion. Pause and 1×/2×/3× speed. | Troops, siege engines and multi-stage bosses |
| Threats | Prowlers, Runners, Brutes, Breakers, Wisps, Heralds, Shield Bearers, Necromancers and Wardens. Forecasts show incoming lanes and enemy abilities. | Enemies adapting to previous nights |
| Progression | Thirty nights in three realms with six boss encounters, then Endless. Casual, Normal, Hard and Nightmare. 12-node tech tree with milestone drafts and combos, optional Expert (no salvage or wall repairs), dawn saves, Daily UTC seed, local best scores, achievements and relic discovery. | Multiple save slots, deeper campaigns |
| Presentation | Painted citadel and meadow, compass courtyard, interactive [tutorial](TUTORIAL.md), camera, minimap, nightfall, weather, Blood Moon and combat effects | Full animation sets, building destruction and soundscape |

### What rewards a maze?

- Starting on night 3, grounded attackers gain **March Guard**. Four turns next to
  walls or towers remove it. A sealed box invites a breach; a winding open path buys time.
- **Briar Wire** rewards wall contact, **Switchback** stalls enemies at bends,
  **Pilgrim’s Toll** rewards distance, and **Crossfire** rewards tight corridors.
  Leave coverage near the beacon for flying enemies.
- Seeded elite packs can be Swift, Fireproof, Icebound or Frenzied. Adapt to the
  forecast rather than relying on the same damage type for every lane.
- Draft one of three relics at the start and on even nights. Duplicates stack;
  one reroll is available per run. Research and fortress choices appear on nights 3, 5, 7, 9, 11,
  13, 15, 19, 21, 25 and 29. For example, Thermal shock doubles Ember damage against slowed targets.
- The first draft grants Foundations; later drafts let you specialize. Choose
  one free tech after every third night. Three linear branches and two
  combos replace the larger tree. Tech is separate from council
  choices and does not carry into new runs.

## Interface redesign

The [UI audit](UI-AUDIT.md) and [command-room prototype](design/hollowkeep-ui-command-prototype.png)
are historical explorations. Keep the current layout. Simplify by removing
beacon power switching, manual targeting, and the route summary strip. The
map still shows routes; **Wave details** reveals the forecast and report.
Siege Cannon and Venom were retired.

## Design boundaries

- Building damage is only a fallback when the player seals all paths. No
  building hunters, ranged demolition or extra structure damage on open routes.
- Factions are on hold. Keep replayability focused on maze and tower choices.
- **Timber Mills under review.** Test dropping the purchase and using the freed
  seven timber to teach a second route choice. Do not automatically pay the
  full mill income: [the no-mill benchmark](PLAYTESTS.md) still clears most runs.
  Check Charcoal pits and other recurring bonuses for the same problem.

## More excitement, fewer rules

- **Boss phase changes:** at half health, use an unmistakable visual tell and
  one familiar mechanic. For example, a Warden calls a pack from a forecasted
  second entrance. No new building-targeting attacks or structure damage.
- **A useful dawn replay:** mark where leaks happened and spotlight the tower
  that stopped the most enemies. One optional map overlay, not a stats dashboard.
- **One optional wager:** rotate the existing Blood Moon slot between simple
  forecasted challenges, such as extra flyers or a second entrance, for a
  visible one-time timber reward. No new currencies or passive income.

Test one idea per build. Keep route changes legible and combat automatic.

## Next playtest priorities

1. **Keep the full map visible.** 100% shows all 32 columns without zooming.
   Keep this as the default on HD screens. Test touch placement, especially on
   the smallest phones, and keep zoom optional.
2. **Teach the first bend.** The [nine-step tutorial](TUTORIAL.md) now guides
   a tower, mill and switchback with Captain Rowan. Watch whether first-time players can repeat it unaided.
   Test an optional extra lesson on March Guard and air defense at night 3.
3. **Challenge without a single winning layout.** Compare a tower cluster, a
   switchback and a second viable maze across the same seeds and difficulties.
   Record losses by night and cause, especially flying leaks and elite resistance.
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
- [x] Spend Iron, Fang and Aether from enemy drops on construction and tower paths.
- [ ] Compare late-run stockpiles with additional sinks before introducing new resources.
- [ ] Give a limited crew visible gathering, building and repair jobs. Let refugees
  bring specialist abilities; give injured villagers somewhere to heal.

### 2. Gates, traps and defenders

- [ ] Test drawbridges, moats, deployable barricades and spike traps. Keep the
  difference between a slowing tile and an impassable tile obvious.
- [ ] Add ballistae for lines, catapults for clusters, barracks for patrols and
  archers on walls. Compare their roles with existing towers before adding more.
- [ ] Try oil + fire, lightning + water, wind + spikes, and shield generators protecting nearby walls. Show each interaction in
  placement previews and the battle report.

### 3. Enemy plans, sieges and bosses

- [x] Necromancers raise fallen troops and Shield Bearers cover a formation.
  Both have visible tells and reward overlapping weapon coverage.
- [x] Thirty nights with Warden formations and different traits every fifth night.
- [ ] Prototype a Dragon and a Swarm Queen with distinct phase changes.

### 4. Relics and events

- [ ] **Milestone towers:** prototype Repeater after Night 1, Skywatch after
  Night 3 (before Wisps), Storm Spire after Night 6, and Prism after Night 9.
  Make the unlock automatic, not another draft. Test timber-only construction
  with materials reserved for specialty promotions so a new unlock is usable.
  Keep base towers worth upgrading; advanced towers should solve different
  tactical problems rather than replace them.

- [ ] **Bargain relics (first prototype):** occasionally replace one of the
  three existing draft offers with a unique upside/downside relic. Keep two
  ordinary alternatives and use the existing seeded draft; no extra prompt
  or persistent power. Test Close Quarters (+30% tower damage within 2.5
  tiles, −15% farther away) and Glass Lantern (+60% beacon bolt damage,
  +25% beacon damage taken). Check whether each leads to a different maze.
- [ ] **Seeded starting layouts:** test a few recognizable approaches (a broad
  front, one obvious choke, or split lanes) rather than changing every tile.
  Keep Daily layouts reproducible and check each has an affordable opening.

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

- [x] Save at dawn with a versioned format. Restore the seed, difficulty, map,
  draft state, tech tree, research and economy. Check that reloading cannot reroll a draft.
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
- Repo agents: `game_designer` and `availability_tester` under .codex/agents.
  The paired skills are `$hollowkeep-gameplay` and `$hollowkeep-availability`.
  Run `npm run availability` to see first affordable days across 100 seeds.
- Run `npm run build`, `npm test` and `npm run balance` after gameplay changes. Check
  keyboard hints, mouse and touch in a browser. Record the tested revision,
  scenarios, failures and open questions in the playtest log.
- Commit and push substantial, verified changes to `main`; check the published
  [GitHub Pages game](https://alex-tgk.github.io/hollowkeep/) after deployment.
