# Hollowkeep playtest log

## Taller desktop layout and extra dawn timber

The map footer is gone; build feedback is next to the tools. Chromium
kept the full map visible at 1280×720, 1600×900, and 1920×1080, capped
the frame at 1920px on wider displays, and preserved the phone layout.

Hard now gets +4 timber at dawn (was +2), and Nightmare gets +6 (was
+3). In 80 paired simulations with the same starting timber, the switchback
still cleared all ten seeds on each difficulty with no beacon damage.
The cluster still did not clear a campaign; on Nightmare, it lasted one
night longer on two seeds. The additional timber gives players more
room to build without reducing enemy strength.

## Milestone towers and revised timber budgets (previous pass)

Repeater, Skywatch, Storm Spire, and Prism unlock after Nights 1, 3, 6, and 9.
Construction no longer consumes drops; specialty promotions still do.
The Repeater winds up on sustained targets and Storm Spire chains can reach
Frost-slowed enemies farther away. The Chromium run confirmed the locked
Repeater could not be placed, then cost only timber at its dawn unlock.
Its Twinshot promotion still spent Fang.

`npm run balance -- --timber` paired the old budget (36 start, no bonus) with
the new Hard (42, +2 at dawn) and Nightmare (48, +3) budgets, both using the
updated roster. Across ten matched seeds per difficulty, the switchback
cleared 10/10 at either budget with zero damage. The cluster cleared no full
campaigns and its median stayed at 9.5 nights on Hard and 7 on Nightmare.
These scripted build queues isolate the budget change; extra timber gives
players options but does not guarantee a better route.

## Less on screen

The existing layout remains. Wave details collapses the forecast and report
by default. Paths still draws ground and air lanes on the map; the summary
strip is gone. Towers target automatically. Beacon modes are gone, with
the former default firing cadence now built into weapon and beacon stats.
Base Frost Wards affect ground troops; their Brittle Ice path can catch flyers.

The adapted switchback benchmark uses Ember and Bolt in place of the retired
Cannon and Venom. On seeds 0, 1, 2, and 89 all five tech plans (including
no-tech) cleared Hard and Nightmare, with zero beacon damage. All intended
tech plans completed. This is an adapted build, not a claim of unchanged
difficulty. Recipe availability passed across 100 seeds. Checkpoint tests
cover removing retired towers and refunding both construction and promotion.

## Twelve-node tech tree

Foundations leads to three linear branches (Ballistics, Elemental, Maze) and
two unlockable combos. Retired bonuses still apply to saves that earned them.
Tested the sole first pick, 12-node graph, combo links, keyboard focus,
and dawn reload in Chromium at desktop and phone widths.

Repeated `npm run balance -- --tech` on seeds 0, 1, 2 and 89. The no-tech,
Ballistics, Elemental, Maze and two-combo plans each cleared 4/4 on Hard and
Nightmare. Every invested run completed its selected plan. Hard runs took
no beacon damage. Nightmare took mean damage 6 without tech and 3 with
each investing plan. These are matched builds, not a general difficulty rating.

## Shared tech root and tower promotions

The first milestone offers Foundations only; all 32 nodes are reachable from
that root. Repeated `npm run balance -- --tech` on seeds 0, 1, 2, and 89.
Every plan cleared all four Hard and Nightmare runs; each invested run
completed its intended branch or crossover. The Hard runs took no beacon
damage. On Nightmare, mean damage was 6 without tech and 3 in each tech plan.
These are matched switchbacks, not general win rates.

The tutorial test now promotes the guided Bolt to Rank II Longbow at dawn
across the same seeds and difficulties. One Undo restores rank, path, timber,
and Iron. The promotion suite also covers rejected purchases, promotions on
bound paths, and material-only binding for unbound rank III towers.

## Tower ranks favor upgrading

The same two rank upgrades still cost 6 and 10 timber. Offensive damage
scales 1×, 1.8×, 3.1×; Frost Ward range grows by 0.75 tiles per rank. On
one shared target, an unmodified rank III Bolt Tower delivers 46.5 damage per
volley for 24 timber, versus 45 from three rank I Bolt Towers for the same
cost. Extra towers still give separate coverage and separate firing targets.

In the fixed switchback across seeds 0, 1, 2 and 89, all five Hard plans
again cleared 4/4 with no beacon damage. The Nightmare no-tech control went
from 3/4 to 4/4; all tech plans still cleared 4/4. This tests one maze with
an upgrade-heavy build order, not equal performance across different layouts.

## Milestone tech and 300 HP beacon

`npm run balance -- --tech`: 40 matched runs, seeds 0, 1, 2 and 89. All
plans used the same switchback, 300 HP cap and tower priorities. The no-tech
control bypasses mandatory choices only in the benchmark. Each of the five
Hard plans cleared 4/4 with zero beacon damage. On Nightmare, the control
cleared 3/4 and the Marksman, Artificer, Architect and Focused Flak plans
each cleared 4/4. Every invested run completed its selected tech plan.
This compares choices with the new shared health cap, not against old runs
with 100 HP or the earlier XP system.

Chromium regression covered automatic first draft after night 3, closing to
inspect, the Start night gate, the two named crossover requirements, and
reloading both a pending draft and a learned pick.

## Historical: run XP and branching tech

On revision `77dc3ab` (before tech milestones and 300 beacon HP),
`npm run balance -- --tech` used a fixed switchback and the same build order on seeds
0, 1, 2, 89. Invest in one branch per run without changing the fort.

| Plan | Hard clears | Nightmare clears |
| --- | ---: | ---: |
| No tech | 4/4 | 2/4 |
| Marksman · Flak Chaser | 4/4 | 2/4 |
| Artificer · Cryoconductor | 4/4 | 4/4 |
| Architect · Kill Corridors | 4/4 | 4/4 |

The ground-heavy maze benefits most from ground and frost synergies. This is
a four-seed comparison of one layout, not a ranking across all strategies.
The browser regression covers first-dawn XP, purchase, and reload after the
next dawn. The recipe availability windows are unchanged.

## A gentler Hard opening

Hard no longer starts at 145% enemy health and damage. It starts at 115%,
rises to 130% by night 15, and holds that multiplier thereafter. Wave
composition, base per-night growth, and starting timber are unchanged.

Against c123d95 on the same ten seeds (0–7, 42, 89), the basic Hard cluster
cleared a median of seven nights, up from four, but still won 0/10. The
switchback still won 10/10. Casual, Normal, and Nightmare results were
unchanged. The dawn checkpoint test covers restoring Hard's current scaling.

## Skywatch: dedicated anti-air

Rank I deals 36 damage to flyers per shot (was 24), but never fires at ground
targets. Horizon boosts range and damage; Starburst and Downdraft splash
only flyers. The air-only role makes ground coverage a separate purchase.

On the same 10 benchmark seeds, idle and cluster results were unchanged.
The switchback still cleared 10/10 on each of Casual, Normal and Hard; on
Nightmare it went from 10/10 to 8/10, with seeds 0 and 1 falling on night 15.
This holds the build order fixed; it does not test adapting ground coverage.

## 2026-12-28 · Mill comparison, support enemies and Expert

Run `npm run balance -- --mills` on the support-enemy build. Standard rules,
no Blood Moon, same ten seeds (0–7, 42, 89), same switchback build queue,
draft priorities, Winter and research including Charcoal pits. Skip purchases
over the mill limit and spend remaining timber on the next build in order.

| Mills | Hard clears | Nightmare clears | Mean timber after Hard victory |
| --- | ---: | ---: | ---: |
| 0 | 10/10 | 9/10 | 48.2 |
| 1 | 6/10 | 1/10 | 128.7 |
| 2 | 10/10 | 10/10 | 198.2 |

The one-mill failures were all on night two, before the mill pays for itself.
On Hard seed 1, buying a second Frost Ward without completing the three-tile
western wall opened a bypass: the southeast path had three bends instead of
six and the beacon took 100 damage. Zero mills funded the full wall. Two mills
delayed the second ward, preserving the original switchback. This tests purchase
timing in one scripted layout, not the intrinsic value of owning one mill.
The build queue also ends: surplus timber is not proof a human would never
spend it. Compare another maze before tuning base income.

**Follow-up on a05f060:** In a temporary copy of the same benchmark, replace
`charcoal` with `salvo` (Heavy bolts) in the research priority list and repeat
the zero-mill case on the same seeds. Hard still cleared 10/10, but Nightmare
fell from 9/10 to 3/10 (seeds 3, 7, 89). This swaps income for damage, not a
pure income reduction. If removing mills, check that the economy choice has
not just moved to the night-three council. Test a second build before deciding
whether to change base income. Mills remain playable for now.

With both mills, all 40 standard switchbacks won without sealing a route in
`npm run balance`. Idle and basic clusters won 0/40 each. No extra kills from
revivals. The material availability windows below are unchanged.

Browser checks: `tests/browser/expert.js` covers disabled salvage, keyboard,
wall dragging, undo and return to standard play. `tests/browser/dawn.js`
checks a Casual Expert Daily across reload, including draft, reroll, score,
targeting and the salvage lock. Launcher fits 1280×720 and 390×844.

## 2026-12-28 · Tower mazes and fast wall placement

The old switchback put towers in its own corridor. With towers blocking ground
troops, the revised benchmark uses the tutorial's two tower-ended walls and
leaves the travel lanes open. Across the same ten seeds on each difficulty,
the new switchback cleared all 40 runs without a breach. Idle and basic cluster
each cleared 0/40. These are scripted results, not player win rates. The
Nightmare 6/10 below is from before towers affected routes.

On a Hard first watch, the Bolt preview added a bend, placement matched the
preview and salvage reversed it. The guided maze reached dawn. Check that
Wisps still fly over towers and divert around Bulwarks.

To retest fast walls, open the game in a fresh Playwright CLI session, then run
`playwright-cli run-code --filename=tests/browser/walls.js` from the repo.
It sends 50 synthetic mouse/touch strokes without a movement event or rendered
frame, including capture loss and release outside the canvas. It checks costs,
cancellation, two-click placement and one-step undo. Also try physical drags
on a trackpad or touchscreen; simulated events can't test device behavior.

## 2026-12-28 · Thirty nights, strongholds and the Arsenal

The previous ten-night results below are historical. The benchmark now runs
30 nights across ten seeds (0–7, 42, 89) and all four difficulties. No Blood
Moon. Run `npm run balance` for exact nights cleared.

| Strategy | Casual | Normal | Hard | Nightmare |
| --- | ---: | ---: | ---: | ---: |
| Idle | 0/10 | 0/10 | 0/10 | 0/10 |
| Basic cluster | 0/10 | 0/10 | 0/10 | 0/10 |
| Winter switchback | 10/10 | 10/10 | 10/10 | 6/10 |

The maze uses early economy, Frost Bastion and specialized towers; the cluster
does not buy the same upgrades. This checks campaign viability, not human win
rates or the isolated effect of either fortress. Compare equal-spend Citadel
and Bastion layouts in the next balance pass.

- `npm run availability`: across seeds 0–99, if all enemies die and no prior
  materials are spent, Repeater first has enough drops on day 2, Venom on 3,
  Skywatch on 4, Cannon on 6–8, Storm on 8, and Prism on 11–12. No Blood Moon.
- Simulation tests cover one-time recipe charges, refunds, path/rank combinations,
  damage interactions, 30 missions, air/ground counts, air detours and sealed
  breaches. The real tutorial build survives for all three picks across three
  seeds and all four difficulty settings.
- Browser checks: first-run checkbox, opt-in replay and Skip; a Hard daily run
  through the guided first dawn; collection, spending and undo for Longbow
  and Repeater; desktop and narrow-screen spotlights. Checked all 81 combinations
  of tower, rank and path (including unbound) in the renderer. Used staged
  nights for the fortress choice and ascension visuals.
- Fence regression cases: short vertical stroke crossing a column boundary,
  viewport resize during construction, Shift at 100%, dragging in both directions,
  changing axis, and grouped undo. Dragged both ways on four screen widths,
  checked a zoomed Bulwark stroke, and enclosed three sides of the beacon
  with stone. Both Night 4 air routes changed from 23 to 27 tiles.

## 2026-12-28 · Citadel, tutorial and full-map view

The new **32 × 18** map fits a 16:9 field at 100% zoom. The 17 × 13 fort
is unchanged. Three buildable bridges cross the eastern river, with approach
lanes now closer to the gate. The same benchmark lost 10/10 Nightmare maze
runs at 210% during the resize. After tuning to 190%, the final 120 runs gave:

| Difficulty | Enemy health and damage | No buildings | Beacon cluster | Switchback |
| --- | ---: | ---: | ---: | ---: |
| Casual | 72% | 0/10 | 7/10 | 10/10 |
| Normal | 100% | 0/10 | 3/10 | 10/10 |
| Hard | 145% | 0/10 | 0/10 | 9/10 |
| Nightmare | 190% | 0/10 | 0/10 | 2/10 |

- Chrome desktop: checked all 32 columns at 100% in regular and tutorial play
  at 1280×720, 1366×768, 1440×900, 1600×900, 1920×1080, 2560×1080 and 3840×1080.
  No vertical page scrolling was needed for the opening day on those displays.
- Played the [tutorial](TUTORIAL.md) from the draft through dawn. The gate seal
  warns of a breach, undo reopens it, the maze adds eight tiles, and the two
  weapons leave seven timber. Tested handoff to regular play at the next draft.
- Regression tests cover all three initial tutorial picks and the three
  buildable crossings on 100 seeds. Use `npm test` and `npm run balance`.

## 2026-12-28 · Smaller battlefield and TypeScript (6b90c8e)

The map is now 52 × 38, down from 56 × 40. The fort remains 17 × 13 including
its perimeter. Grove and crossing placement now follows the map and fort bounds.
The scenarios below use beacon-relative construction coordinates.

- Ran the same 120 campaigns with `npm run balance`. Only the Normal cluster
  result changed: 4/10 instead of 3/10. Both Nightmare maze wins remain.
- Checked the three approaches on 700 seeds after resizing. Run `npm test` for
  the smaller repeatable suite covering paths, previews, breaches, undo, salvage,
  combat, relics and elite behavior.
- In Chrome, drafted a daily relic and verified zoom, gate-drag previews,
  spending and grouped undo at widths 390, 1221, 1920, 2560 and 3840. Placed a
  tower and played through to the second draft using pause and 3× speed.
- At 225% zoom the new map shows about 32 columns at 1920×1080 and 46 at
  2560×1080, both at 47.5px per tile. At 3840×1080 it shows 49 at 59.4px.

## 2026-12-28 · The maze update (6bca825, 56 × 40)

**Question:** Can the same pool of timber win by concentrating weapons near the
beacon, or does routing ground enemies through a switchback matter?

Ten fixed seeds (0–7, 42, 89) × four difficulties × three scripted strategies.
A win means surviving all ten campaign nights. No Blood Moon. The maze script
covers the south gate with a switchback and later invests in anti-air defenses.
These are repeatable regression scenarios, not estimates of player win rates or
a controlled test of walls alone.

| Difficulty | Enemy health and damage | No buildings | Beacon cluster | Switchback |
| --- | ---: | ---: | ---: | ---: |
| Casual | 72% | 0/10 | 6/10 | 10/10 |
| Normal | 100% | 0/10 | 3/10 | 10/10 |
| Hard (default) | 145% | 0/10 | 0/10 | 9/10 |
| Nightmare | 210% | 0/10 | 0/10 | 2/10 |

Casual starts with 42 timber; other modes start with 36. Nightmare wins were on
seeds 7 and 89. Before further increases, test at least one different maze and
watch first-time players learn to leave a gate open.

### Map and browser checks

- 700 generated maps: all three ground approaches reached the beacon without
  breaching the starting perimeter. Closing the openings forced a breach.
  Compared routes on 81 dense layouts with an independent shortest-path search.
- Started a daily run, drafted a relic, checked overview and fort scale, dragged
  across the south entrance, checked the breach warning, then undid the stroke.
- At 1080px height, 1920px and 2560px widths showed about 34 and 48 columns
  respectively at 225%, both at 45px per tile. At 3840×1080 the overview docks
  to the left, freeing the full height for roughly 51 columns at 56px per tile.
  Also checked a 390×844 phone layout.
- Mixed cached scripts from the original release can leave a blank canvas.
  Reproduced in WebKit with stale renderer and game scripts; fresh versioned
  assets rendered the map at 1221×865 and 2560×1440 at twice pixel density.

For future entries record the revision, seeds, build order, difficulty,
viewport, failure mode and what changed as a result. See [roadmap](ROADMAP.md).
