---
name: hollowkeep-availability
description: Audit Hollowkeep tower affordability, material drop timing, locked controls and tutorial reachability. Also use for browser or release smoke checks when a game build, asset or feature is unavailable.
---

## Inventory and access

Run npm run availability to compare the first possible construction dawns across seeds. This is a no-spending material ceiling, not a win-rate simulation. Use npm run balance to check survival with competing purchases. For a specific mismatch inspect src/simulation/materials.ts, engineering.ts and scripts/ui/availability.js together. buildCost quotes timber on a legal tile; canBuild includes payment. Upgrading and salvaging an existing tower must not charge the base recipe again.

Test just below, exactly at, and after spending the last required resource. Verify the palette, Arsenal (k), shortfall and keyboard route agree. Retest Undo (z), a failed placement, starting a night, and New run. Separate a resource shortage from an invalid tile. A muted icon must have a text explanation too.

## Playability and delivery

Use the Playwright CLI with a dedicated named session. Follow docs/TUTORIAL.md on a phone-sized viewport and a desktop. Verify that the spotlight hits the actual tile after resizing, Skip removes it, and both the card and keyboard lead to a real purchase. On tutorial day two try Repeater (x), Undo (z), and Longbow on the placed Bolt Tower.

For a blank map check browser exceptions, network failures, and whether the canvas actually draws after leaving the launcher. Run npm run build if sources changed; its asset hashes in index.html and scripts/generated/simulation.js must travel together. Check file:// and an HTTP server from the project root. When checking a published build compare the script hashes served from the Pages subpath against the intended revision, then start a run. Report stale delivery separately from game logic. This skill does not request deployment.
