import assert from "node:assert/strict";
import test from "node:test";
import { indexOf, towerStats } from "../src/simulation/index.ts";
import { arena, near } from "./arena.ts";

test("Repeater winds up on its primary target and loses it on a swap or idle reload", () => {
  const { state, tower, foe, fire } = arena("repeater");
  const first = foe(2);
  const { interval } = towerStats(tower, state);

  for (const multiplier of [1, 0.9, 0.8, 0.8]) {
    fire(interval);
    near(tower.cooldown, interval * multiplier);
    assert.equal(state.effects.filter(effect => effect.kind === "bolt").at(-1)?.source,
      multiplier === 1 ? "repeater" : "repeater-wound");
  }
  const closer = foe(1);
  fire(interval);
  near(tower.cooldown, interval);
  assert.equal(closer.hp, 995);
  fire(interval);
  near(tower.cooldown, interval * 0.9);

  state.enemies = [];
  fire(interval);
  state.enemies = [closer];
  fire(interval);
  near(tower.cooldown, interval);
  assert.equal(first.hp, 980);
});

test("Storm prefers a Frost-slowed follow-up target and can reach it from farther away", () => {
  const { state, foe, fire } = arena("storm");
  state.structures.set(indexOf(5, 2), { col: 5, row: 2, kind: "frost", level: 1, cooldown: 0 });
  const first = foe(1);
  const warm = foe(2);
  const chilled = foe(3.75); // 2.75 from the first hit, beyond the normal 2.25 jump.
  fire(0);
  near(first.hp, 990);
  near(chilled.hp, 992.5);
  near(warm.hp, 994.375);
  assert.equal(state.effects.filter(effect => effect.kind === "lightning")[1]?.source, "frost-arc");

  const noWard = arena("storm");
  noWard.foe(1);
  const distant = noWard.foe(3.75);
  noWard.fire(0);
  assert.equal(distant.hp, 1000);
});
