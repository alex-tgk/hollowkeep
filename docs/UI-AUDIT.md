# Hollowkeep UI audit and redesign brief

**Baseline:** `c07e520`, before the tech-tree pruning. **Design goal:** keep a
beautiful battlefield and give the player one clear next action. Simplify the
interface, not the maze. This is a redesign proposal, not a claim that every
recommendation has shipped.

## Prototype

[Open the command-room prototype](design/hollowkeep-ui-command-prototype.png).
It keeps the game's map, sprites, routes, colors, and typography and gives
the board a slimmer command rail: campaign progress, the next wave, the
selected tower and its next rank, route summaries, and battle orders.
Construction still uses one categorized tray; Start night stays next to the
board. The rail shows decision-making context rather than another full palette.

[Compare the sparser map-first version](design/hollowkeep-ui-prototype.png).
Both are screenshots from a real Day 2 run with a temporary layout overlay.
Neither layout is shipped.

## Measured baseline

One guided Casual Daily played on local Chromium, with keyboard and mouse;
1440×900 desktop and a 390×844 viewport. The run reached Day 3, chose a
council upgrade and resumed from its dawn save without browser exceptions.
The 390px result came from a viewport resize, not a physical touchscreen.

| Sample | Observed |
| --- | --- |
| Desktop Day 2 after tutorial | 36 rendered controls; 1,147×645 map. The command panel scrolls separately. |
| Mobile Day 2 at top | 23 of 36 controls intersect the viewport; 376×212 map. **Start night** ends around **y=1,368** on an 844px viewport. |
| Mobile Day 3 after council | 23 of 39 controls in view; **Start night** ends around **y=1,456**. |
| Paused combat with tutorial | 18 rendered controls, including speed controls in both HUD and the active tutorial hint. |
| Baseline tech dialog | 40 controls (32 upgrade cards, seven branch shortcuts, close); 13 intersect the initial mobile viewport. Upgrade count is for the audited baseline, not the pruned tree. |

The browser session also visited launcher, briefing, relic draft, collection,
Day 1 placement, breach-and-Undo, forge, Arsenal, tech (desktop and mobile),
council, and Resume. Counts include displayed but locked controls; “in view”
means viewport intersection, not that every control is unobstructed or tabbable.
Loss and victory overlays, alternate difficulties, full touch input and
screen-reader behavior are not validated by this run. Code inspection covers
their UI where present.

## Findings, in priority order

| Priority | Finding | Change |
| --- | --- | --- |
| P0 | The day screen splits attention among a top toolbar, three bands beneath the map, and a permanent command column. Construction alone has 12 wall/tower/mill cards and 3 utility cards. Gold outlines and the big night button compete with equally strong headings elsewhere. | Put a single **Build** tray beside or below the map. Tabs: **Walls**, **Towers**, **Utility**. The tray remembers the active tab and accepts the existing hotkeys across tabs. Keep one primary CTA: **Start night**. |
| P0 | On a narrow screen the map sits above the control column, so planning can require moving between the battlefield and a distant tool/forecast section. Zoom improves tile precision but adds another mode. | Keep a compact sticky action dock and open **Build** and **Next wave** as small sheets that leave the board visible. Preserve zoom/pan and alternatives to dragging. Don't implement an uncloseable full-screen build menu. |
| P0 | Dawn rewards, relic drafts, council research, and milestone tech are separate surfaces; the player can dismiss a required choice and encounter it again when trying to start the night. | Club pending decisions into a **Camp** queue: “2 choices left,” one at a time. Previewing the fort is allowed; **Start night** names the pending decision it will open. Maintain current rules and cadence until deliberately rebalanced. |
| P1 | Resource totals live in the HUD, unlock costs in cards/Arsenal, and placement outcomes in both the tool help and the board footer. | Keep timber and beacon health in the HUD. Show relevant stock, price, and a shortfall on the selected action. Announce action outcomes in one stable status area, including partial success and Undo. Inventory/source details belong in Arsenal, not in every panel. |
| P1 | Battle speed, power, targeting, map commands, wave progress and forecast don't occupy a consistent “now” zone. Some are shown during both phases. | Build for **day**; Pause/Resume, speed, beacon and wave progress for **night**. Keep power/target controls under **Battle orders**, with current selections on the collapsed control. |
| P1 | Map features can be hard to understand independently of the explanatory UI: long-form route summaries, angle hints, build errors, shadow warnings and overlapping ground/air routes. | Display one readable on-map route; label the threatening entrance, and show “+8 tiles” or “Sealed — breach” next to the active preview. Ground/air should remain distinguishable without hue. Keep the exact route numbers in an expandable forecast. |
| P1 | The portrait layout puts Arsenal, route measurements, Relics/Tech and battle orders between the board and the first build row. This compounds the screen-size constraint, leaving only a portion of the Towers list visible. | Remove these bands from the main scroll column. Preserve same-screen **Build** and **Start night** access while optional menus remain dismissible. |
| P2 | Forge has already fixed the major interaction problem: plain rank and rank+specialty promotions share a selector; cost/shortfall is explicit. | **Keep that behavior and grouped Undo.** Fit it in the contextual inspector on desktop and a focused sheet on phone. Avoid rebuilding a separate spec and rank menu. |

## Surface-by-surface review

**Browser-tested** means inspected at least one real Chromium state or exercised
a control. **Code review** means markup, handlers, layout, and existing browser
scenarios were read, not that each variant was run or assistive technology used.

| Surface | Review and recommended disposition |
| --- | --- |
| Launcher, difficulty, Expert, Daily | **Browser-tested** launcher and Casual Daily start. Keep the large cover artwork. On return put **Resume · Day N** first, and group Normal/Daily, difficulty, tutorial and Expert under **New run**. Keep starting a different run distinct from resuming. |
| Resume, autosave, defeat | **Browser-tested** Resume · Day 3 and restored pending council draft. Retain the current dawn-only checkpoint semantics. A new run replaces the previous checkpoint at its first successful dawn; the active defeat can clear its own save. State that where it matters: **Saved at dawn** or **Not saved** and **Resume · Day N**. Keep Retry and return-to-menu explicit. Full storage failure and defeat edge cases are **code-reviewed**. |
| Intro and teaching | **Browser-tested** dialogue, relic choice, placement spotlight and seal/Undo lesson. Keep one exact action with a highlighted tool or tile and a plain-language reason. Keep skip visible everywhere; never force the player into a separate help encyclopedia. Move the current teaching hint into the same tray/inspector rather than shrinking the map for a second fixed panel. Retain the Day 2 promotion lesson. |
| Day HUD and map | Combine Day/Night counter and forecast heading so they don't repeat. Put score/best, realm timeline and run records in **Camp**. Keep map, timber, beacon and Start night. Preserve Beacon's absolute health as well as its meter. Avoid putting a duplicate minimap on screens where the full map already fits. |
| Construction and repair | **Browser-tested** the tutorial's tower, mill, wall drag, blocked route and Undo. Keep Build for both placing/repairing palisades, the Bulwark tool, preview-before-commit, Two taps, hold/drag, and keyboard cursor placement. Move upgrade to the selected tower and salvage to a clearly named edit action; don't hide Expert restrictions behind grey icons alone. Standard repair, touch and Expert lockouts were **code-reviewed**. |
| Tower build selection | Show reachable tower roles first within the Towers tab, with meaningful locked rows as progression hints. No extra requirement to visit Arsenal just to build. Costs stay visible on cards, both material and timber if applicable. A grey card still explains what is missing. |
| Utilities | Keep Snare, Signal, Waystone under one Utility tab; they do not block routes, so distinguish them from barriers in icon, preview and descriptions. Preserve their caps and Undo. |
| Arsenal and inventory | Keep optional index of all towers, recipes, material sources and an active **Select build tool** link. Remove the mandatory-looking separate top-level inventory route; open the catalogue from the Towers tab or Camp. Do not remove the information. |
| Forge/selected building | **Browser-tested** opening the Day 2 Bolt Tower, buying its Longbow promotion, opening Arsenal and returning to play. Keep compact current rank + stats and the next available promotions. Plain price, total specialty price, and explicit shortfall are more useful than a full stockpile panel. Preserve bound path indicators, max-rank explanation, keyboard hints and exactly one Undo for rank plus specialty. |
| Forecast, report, Blood Moon | Consolidate into one context card: primary threats and entrances before dusk, enemies left at night, reward and damage after dawn. Blood Moon stays an optional wager off the forecast, never styled as the primary action. Keep report numbers in detail. |
| Combat controls and loss | **Browser-tested** night transition, Pause/Resume and 3×. Pause and speed belong together. Keep keyboard, click and touch entry points. Non-combat dialogs already pause elapsed battle time in code; label that paused state if the player opens one during battle. Don't prompt the player to manually fire. On defeat clearly show end of run, score, Retry and return to menu. |
| Relics and collection | **Browser-tested** the initial draft and Collection toggle. Keep the three side-by-side picks where space allows. Separate **Collection** into a Camp tab; do not replace choice content with a gallery in the middle of a required decision. Put active relic effects in a collapsed summary when planning. |
| Research, fortress, tech | **Browser-tested** tech browsing at both widths and the Night 3 council (including resume). Keep all current requirements, previews and acquired state visible where relevant. Collapse related choices into one Camp entry with subheadings for the one outstanding choice, not separate permanent HUD buttons. Tech can show a compact path preview during a draft; retain an optional full graph and text prerequisites when browsing. |
| Camera and responsive layout | Provide **Fit map** and explicit zoom affordances near the canvas, with Pan only when needed. Don't require knowledge of Shift-drag; keep keyboard cursor reveal while zoomed and a touch-friendly pan control. Board and primary controls should be adjacent in narrow and wide layouts. |
| Accessibility and feedback | Preserve native dialogs, named controls, visible focus, disabled reasons, the live board status, and keyboard tile feedback. A redesign must keep selected/locked/current understandable without relying only on color. Key tips alone don't guarantee operability on touch or assistive technology. |

## Prototype hierarchy

**Desktop:** compact top strip (Day · Night N, timber, beacon, Camp/settings).
A large map is the dominant image. A short labeled Build tray shares one plane
with the map. One narrow status card carries the next threat. **Start night** stays
in its own stable position when selecting a tile temporarily swaps the card's
context.

**Mobile:** full-width map, sticky compact action row with Build, Next wave
and the primary phase action. Small dismissible sheets for the tray and context,
no horizontal device scroll. Zoom and pan remain reachable. During battle
replace Build with Pause/Resume and speed; put orders in secondary disclosure.

**Dawn:** show rewards/checkpoint briefly near the phase label. Camp handles
required decisions before combat begins. Keep the preview fortress accessible
without losing choices. No new currency, new damage mechanics, or manual fire
is implied by this prototype.

## Interaction and accessibility notes

- The board has a labeled focus target and supports arrows plus Enter or
  Space by day. Route geometry is canvas; retain a short text summary and let
  keyboard feedback state the tile, action, cost and result.
- Native dialogs provide a strong base. Tech explicitly returns focus to its
  opener; the sampled council selection and resume left focus on the page
  rather than a meaningful tile or button. Test return focus per entry point
  (keyboard, tap, auto-open), including stacked tutorial/choice dialogs.
- Repeated keys are intentional by context: 1–3 set speed in play or select a
  draft in its modal; promotion uses U/1/2. Keep visible labels, scope bindings
  to the active surface and don't capture letter shortcuts in text fields.
- Keep affordance text for **unfunded**, **tech locked**, **maximum rank**,
  **blocked**, **repair**, **critical beacon**, and **Expert restrictions**.
  Distinguish approach routes by dash/pattern or markers plus hue. If a single
  footer status is replaced by on-map feedback, provide an equivalent live
  region with useful, non-repetitive updates.

## Acceptance checklist before replacing the live UI

- Launch/Resume/Retry in Normal, Daily and Expert, including unavailable or
  old saves; distinguish modal dismissal from making a required decision.
- At Day 1, identify how to build a tower and how to start night without
  opening secondary menus. Test the guided build, seal/undo, and Day 2
  promotion before judging tutorial completion.
- Verify single-tile and drag, Two taps, keyboard placement, upgrades,
  disabled materials/costs, salvage, bridge/terrain rules, and Undo. Check the
  preview and actual path coincide for both ground and air.
- Verify all pause/speed/orders controls in combat, visible progress, a
  live announcement for meaningful errors and the exact checkpoint rule.
- Verify relic/research/tech order, pending-action indicator, cancel/return
  focus, switching Arsenal ↔ forge, no hidden duplicate actions, and
  restoration of tech and tower ranks after reload.
- Test 1440×900 and 390×844 plus short desktop and landscape phone; keep the
  play area and primary action close, with no document-level horizontal
  scroll. On touch use forgiving, well-separated targets.
- Test full keyboard traversal, 200% zoom, reduced motion, contrast,
  focus restoration, and screen-reader reading order with a real reader.
  An automated Chromium pass is not a substitute for those checks.
