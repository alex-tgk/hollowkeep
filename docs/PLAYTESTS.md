# Hollowkeep playtest log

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
