import test from "node:test";
import assert from "node:assert/strict";
import { BEACON, BUILD_ITEMS, createGame, createStrategy, towerStats } from "../src/simulation/index.ts";
import { arena, near } from "./arena.ts";

test("each later council offers a permanent, exclusive choice before nightfall", () => {
  const game = createGame(12, "normal");
  const { state } = game;
  const strategy = createStrategy(state);
  assert.ok(game.chooseRelic(state.offers[0]));
  for (const wave of [11, 13, 15, 19, 21, 25, 29]) {
    state.wave = wave;
    strategy.dawn();
    const [first, second] = state.choices;
    assert.equal(state.choices.length, 2);
    assert.ok(!game.startNight());
    assert.ok(game.chooseResearch(first.id));
    assert.ok(!game.chooseResearch(second.id));
    assert.ok(state.research.has(first.id));
    state.wave++;
    strategy.dawn();
    assert.equal(state.choices.length, 0);
  }
  assert.equal(state.research.size, 7);
});

test("Shrapnel widens cannon blasts while Live wire crosses gaps without losing much voltage", () => {
  const cannon = arena("cannon");
  cannon.state.research.add("shrapnel");
  cannon.foe();
  const edge = cannon.foe(3);
  const outside = cannon.foe(3.1);
  cannon.fire(0);
  near(1000 - edge.hp, BUILD_ITEMS.cannon.damage);
  near(outside.hp, 1000);

  const storm = arena("storm");
  storm.state.research.add("livewire");
  storm.foe();
  const distant = storm.foe(4);
  storm.fire(0);
  near(1000 - distant.hp, BUILD_ITEMS.storm.damage * 0.9);
});

test("Downdraft works alongside Starburst; barbs do not stack twice against poisoned Runners", () => {
  const sky = arena("sky", "b");
  sky.state.research.add("downdraft");
  sky.foe(1, "wisp");
  const air = sky.foe(2, "wisp");
  const ground = sky.foe(1.5);
  sky.fire(0);
  near(1000 - air.hp, BUILD_ITEMS.sky.damage * 2 * 0.6);
  near(1000 - ground.hp, BUILD_ITEMS.sky.damage * 2 * 0.4);

  const repeater = arena("repeater", "b");
  repeater.state.research.add("barbs");
  const runner = repeater.foe(1, "runner");
  runner.poisoned = true;
  const healthy = repeater.foe(2);
  repeater.fire(0);
  near(1000 - runner.hp, BUILD_ITEMS.repeater.damage * 1.6);
  near(1000 - healthy.hp, BUILD_ITEMS.repeater.damage * 0.7);
});

test("Volatile venom only boosts blast damage on poisoned targets; Glacial lens doubles charge gain", () => {
  for (const kind of ["ember", "cannon"] as const) {
    const { state, foe, fire } = arena(kind);
    state.research.add("volatile");
    const primary = foe();
    const poisoned = foe(1.5);
    poisoned.poisoned = true;
    fire(0);
    near(1000 - poisoned.hp, (1000 - primary.hp) * 1.4);
  }
  const prism = arena("prism");
  prism.addTower("frost");
  prism.state.research.add("lens");
  const target = prism.foe();
  for (let i = 0; i < 4; i++) prism.fire(0.4);
  near(1000 - target.hp, BUILD_ITEMS.prism.damage * (1 + 2 + 3 + 3));
});

test("Long march rewards detours; Inner sanctum covers the last three tiles", () => {
  const march = arena("tower");
  march.state.research.add("switchfire");
  const distant = march.foe();
  distant.steps = 18;
  march.fire(0);
  near(1000 - distant.hp, BUILD_ITEMS.tower.damage * 1.15);

  const keep = arena("tower");
  keep.state.research.add("sentinel");
  const nearby = keep.foe();
  nearby.x = BEACON.col + 3.5;
  nearby.y = BEACON.row + 0.5;
  keep.fire(0);
  near(1000 - nearby.hp, 17 * 1.2);
});

test("Tempered springs applies at rank III only; Rallying cry respects power lockout", () => {
  const { tower, state } = arena("cannon", "b");
  const base = towerStats(tower, state);
  state.research.add("temper");
  tower.level = 2;
  near(towerStats(tower, state).interval, base.interval);
  tower.level = 3;
  near(towerStats(tower, state).interval, base.interval / 1.1);
  state.research.clear();
  state.research.add("rally");
  const strategy = createStrategy(state);
  tower.cooldown = 1;
  assert.ok(strategy.switchPower("winter"));
  near(tower.cooldown, 0);
  tower.cooldown = 1;
  assert.ok(!strategy.switchPower("barrage"));
  near(tower.cooldown, 1);
});

test("Dethrone targets Wardens; Last rites boosts finishing blows only", () => {
  const cannon = arena("cannon");
  cannon.state.research.add("dethrone");
  const boss = cannon.foe(1, "warden");
  const grunt = cannon.foe(1.5);
  cannon.fire(0);
  near(1000 - boss.hp, (1000 - grunt.hp) * 1.25);

  const ember = arena("ember");
  ember.state.research.add("mercy");
  const wounded = ember.foe();
  wounded.hp = 300;
  const healthy = ember.foe(1.5);
  ember.fire(0);
  near(300 - wounded.hp, (1000 - healthy.hp) * 1.35);
});
