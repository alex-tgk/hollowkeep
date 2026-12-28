# First watch

Choose **Play tutorial** on the title screen. It starts a repeatable Casual game
(seed 42) with 42 timber. This is a real run: **Skip tutorial** removes the
guide without removing your builds or spending timber. You can keep playing
after the first dawn.

## Build your first switchback

1. Choose any relic (1–3). A relic lasts for this run; duplicates stack.
2. Use Build (b) to fill both gold squares along the south wall. With the
   entrance sealed, the route shows a breach: the enemy must break through.
3. Undo (z) to open the entrance. A single drag counts as one build. If you
   placed the two tiles separately, undo twice.
4. Drag along the lower set of marks. Leave the passage on the left open.
5. Add the upper wall, keeping its right end open. Check the new path length.
   Ground enemies will walk the long way around rather than attack a wall.
6. Place a Bolt Tower (t) beside the marked bend. The longer enemies stay
   within its range, the more often it can fire.
7. Place an Ember Brazier (e) between the two walls. It hits groups without
   blocking the path. Following the guide leaves 7 timber.
8. Start night (n). Weapons fire automatically. Pause (p) to inspect a
   chokepoint, or change speed (1–3). At dawn, choose a new relic and check
   the next wave's forecast.

**What changes later?** From night 3, each turn beside a wall removes a quarter
of a ground enemy’s March Guard. Flying Wisps ignore walls, so keep some
weapons near the beacon.

## Controls and recovery

- Use the guide's tool button to return to the fort and select the right tool.
  Drag, tap tiles individually, or use the arrow keys and Enter. Coordinates
  in the guide count from the upper left, starting at column 1, row 1.
- If a tile is blocked or you overspend, undo recent builds. Guide markers
  update as you build and undo. You can also start the night early.
- Inspecting the fort before drafting a relic is fine. Use Relics (l) to
  reopen the choices. To replay the lesson, choose New run → Play tutorial.

## Maintaining the guide

`scripts/ui/tutorial.js` reads the live routes, walls and structures; it calls
the same controls as the player. It does not simulate extra inputs on the map
or grant resources. Targets are relative to `BEACON` and `FORT` and projected
through the current camera. Keep the overlay transparent to pointer input.

When changing the map, prices or controls, check the eight steps on desktop
and a narrow phone. Verify undo after a drag and after two separate taps,
a misplaced building, skipping, an early night, and starting a fresh run.
