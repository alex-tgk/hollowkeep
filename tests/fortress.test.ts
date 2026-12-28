import test from "node:test";
import assert from "node:assert/strict";
import { BEACON, createCombat, createGame, createStrategy, indexOf } from "../src/simulation/index.ts";
import { arena, near } from "./arena.ts";

test("the night 11 council commits to one fortress until a new run", () => {
  for (const form of ["bastion", "citadel"] as const) {
    const game = createGame(13, "normal");
    const { state } = game;
    state.wave = 11;
    createStrategy(state).dawn();
    assert.ok(game.chooseResearch(form));
    assert.equal(state.fortress, form);
    assert.ok(!game.chooseResearch(form === "bastion" ? "citadel" : "bastion"));
    state.fortressCharge = 0.8;
    game.reset();
    assert.equal(state.fortress, null);
    assert.equal(state.fortressCharge, 0);
  }
});

test("Storm Citadel needs a chain of up to three non-mill relays and respects cooldown", () => {
  const { state, fire, foe, reset } = arena("frost");
  state.wave = 11;
  state.fortress = "citadel";
  state.structures.clear();
  const row = BEACON.row;
  for (const offset of [3, 6, 9, 12]) {
    const col = BEACON.col + offset;
    state.structures.set(indexOf(col, row), { kind: "frost", level: 1, col, row, cooldown: 0 });
  }
  const far = foe();
  far.x = BEACON.col + 15.5;
  far.y = row + 0.5;
  const target = foe();
  target.x = BEACON.col + 12.5;
  target.y = row + 0.5;
  reset();
  fire(0);
  near(target.hp, 940);
  near(far.hp, 1000);
  assert.equal(state.effects.filter(item => item.kind === "lightning").length, 4);
  fire(1);
  near(target.hp, 940);
  fire(0.5);
  near(target.hp, 880);
  state.structures.get(indexOf(BEACON.col + 6, row))!.kind = "mill";
  reset();
  fire(2);
  near(target.hp, 880);
});

test("Frost Bastion freezes once per wall-side turn and stacks with Switchback", () => {
  const { state } = createGame(14, "normal");
  state.wave = 11;
  state.phase = "night";
  state.fortress = "bastion";
  state.relics.turnstile = 1;
  const combat = createCombat(state, { updateRoutes() {}, nextCell: index => index - 1 });
  combat.start([{ kind: "runner", lane: 0, delay: 1, elite: null }]);
  const [enemy] = state.enemies;
  enemy.direction = 1;
  const col = Math.floor(enemy.x);
  const row = Math.floor(enemy.y) - 1;
  state.walls.set(indexOf(col, row), { kind: "wall", col, row, hp: 80, maxHp: 80 });
  combat.tick(0.01);
  near(enemy.stall, 0.95);
  assert.equal(state.effects.filter(item => item.kind === "freeze").length, 1);
  for (let i = 0; i < 96; i++) combat.tick(0.01);
  near(enemy.stall, 0);
  assert.equal(state.effects.filter(item => item.kind === "freeze").length, 0);
  assert.ok(enemy.destination !== null);
});

test("ascended signatures hold a full charge for nearby enemies, then strike once", () => {
  for (const form of ["bastion", "citadel"] as const) {
    const { state, fire, foe, reset } = arena("frost");
    state.fortress = form;
    state.wave = 20;
    reset();
    const target = foe();
    target.x = BEACON.col + 6.5;
    target.y = BEACON.row + 0.5;
    fire(10);
    near(state.fortressCharge, 0);
    near(target.hp, 1000);

    state.wave = 21;
    target.x += 0.01;
    fire(4);
    near(state.fortressCharge, 0.5);
    fire(4);
    near(state.fortressCharge, 1);
    target.x -= 0.01;
    const distant = foe();
    fire(0.01);
    near(state.fortressCharge, 0);
    near(target.hp, form === "bastion" ? 930 : 820);
    near(target.stall, form === "bastion" ? 1.25 : 0);
    near(distant.hp, 1000);
    const name = form === "bastion" ? "blizzard" : "tempest";
    assert.equal(state.effects.filter(item => item.kind === name).length, 1);
  }
});
