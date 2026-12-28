# Hollowkeep playtest log

## 2026-12-28 · The maze update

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
