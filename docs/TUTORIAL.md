# First watch

**Show tutorial** starts checked in a new browser profile. Starting a run,
even with the box unchecked, marks that browser as returning. Existing relic
discoveries count too. Check it again on the title screen for a single replay.
There is no account requirement. If persistent storage is blocked, the game
tries session storage, then remembers only until the page reloads.

Captain Rowan's opening conversation introduces a real run. Both **Start run**
and **Daily challenge** respect your chosen difficulty and seed. Skip tutorial
removes the dialogue and spotlights without restarting the game.

1. Choose any relic (1–3). It lasts for this run.
2. Select Bolt Tower (t). The rest of the game dims. Tap the gold tile,
   click **Build here** or press Enter to place it in the road. Ground troops must go around it.
3. Select Timber Mill (m) and place it on the next mark for +3 timber each dawn.
4. Choose Build (b). Seal both gold squares in the south gate.
5. The breach warning means the attackers will smash through. Undo (z) once
   per drag or tap until the gate is open again.
6. Extend the Bolt Tower's row across the seven lower marks to bend the road left.
7. Drag across the five upper marks. The attackers have to turn back.
8. Place an Ember Brazier (e) at the right end of the upper row. The whole plan costs 36 timber.
9. Start night (n). Weapons fire automatically. Pause (p) to inspect the
   ambush or change speed (1–3). At dawn the first wave has earned you 2 Iron
   and 4 Fang.
10. Pick a relic, then click **Open tower** or the marked Bolt Tower.
    Choose **Rank II · Longbow (1)** for 6 timber and 2 Iron. It raises the
    rank and binds Longbow together. **Promote (u)** raises the rank without
    binding a path. See the [Arsenal](ARSENAL.md).

For either wall type, drag from the first tile to the last and release. Or turn
on **Two taps (j)** and click the two ends separately. Esc cancels a pending
line. Undo (z) removes the whole line in one step.

From night 3, turns beside walls or towers strip March Guard from ground enemies.
Violet wings mark flying paths. Bulwarks (u) divert flyers; timber doesn't.

## Maintaining the lesson

The guide in scripts/ui/tutorial.js reads real placements and routes. The
spotlights follow the board camera. Dialogue and the placement buttons use
the same controls and payment rules as normal play. Keep tests/tutorial.test.ts
in sync with the real build plan. Check a first visit, opting out, a reload,
opting back in, and Skip. Include keyboard and a narrow touch viewport.
