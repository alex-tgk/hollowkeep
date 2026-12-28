import assert from "node:assert/strict";
import test from "node:test";
import {
  TECH_TREE, createGame, getTechStatus, hasTechChoices, isTechMilestone, purchaseTech,
  techBeaconArmor, techBeaconRepair, techDamage, techRange, validateTech, type TechId
} from "../src/simulation/index.ts";
import { arena, near } from "./arena.ts";

test("the first draft starts from one shared root, then fans out", () => {
  const { state } = createGame(42);
  assert.equal(TECH_TREE.length, 12);
  assert.deepEqual(TECH_TREE.filter(node => !node.requires.length).map(node => node.id), ["foundations"]);
  assert.deepEqual(Array.from({ length: 13 }, (_, n) => n + 1).filter(isTechMilestone), [4, 7, 10, 13]);
  state.wave = 4;
  assert.equal(hasTechChoices(state), true);
  assert.equal(purchaseTech(state, "foundations"), false);
  state.techPending = true;
  assert.deepEqual(TECH_TREE.filter(node => getTechStatus(state, node.id) === null).map(node => node.id), ["foundations"]);
  assert.ok(purchaseTech(state, "foundations"));
  assert.equal(state.techPending, false);
  near(techRange(state.tech, "frost"), 0.2);
  near(techRange(state.tech, "signal"), 0);

  state.wave = 7;
  state.techPending = true;
  assert.deepEqual(TECH_TREE.filter(node => getTechStatus(state, node.id) === null).map(node => node.id),
    ["fletching", "infusion", "survey"]);
  state.phase = "night";
  assert.equal(purchaseTech(state, "fletching"), false);
  state.phase = "day";
  assert.ok(purchaseTech(state, "fletching"));
  state.wave = 10;
  state.techPending = true;
  assert.ok(purchaseTech(state, "flak-chaser"));
  assert.equal(getTechStatus(state, "headhunter"), "Retired upgrade.");
  assert.equal(purchaseTech(state, "headhunter"), false);
  state.wave = 13;
  state.techPending = true;
  assert.ok(purchaseTech(state, "truesight"));
  assert.equal(getTechStatus(state, "truesight"), "Learned");
});

test("hybrid tech checks both branches and cannot award a second pick", () => {
  const { state } = createGame(42);
  state.wave = 13;
  state.techPending = true;
  state.tech = new Set<TechId>(["foundations", "fletching", "flak-chaser"]);
  assert.equal(getTechStatus(state, "focused-flak"), "Requires Flak Chaser and Surveying");
  assert.equal(purchaseTech(state, "focused-flak"), false);
  state.tech.add("survey");
  assert.ok(purchaseTech(state, "focused-flak"));
  near(techRange(state.tech, "sky"), 1.1);
  near(techRange(state.tech, "tower"), 0.6);
  assert.equal(state.techPending, false);

  state.tech = new Set(TECH_TREE.map(node => node.id));
  state.wave = 100;
  assert.equal(hasTechChoices(state), false);
});

test("checkpoint tech validates root, order, branch exclusivity and legacy gates", () => {
  const valid = ["foundations", "fletching", "headhunter", "truesight"];
  assert.deepEqual(validateTech(valid, 12), new Set(valid));
  assert.deepEqual(validateTech(["fletching"], 2, true), new Set(valid.slice(0, 2)));
  assert.deepEqual(validateTech(["fletching", "headhunter"], 5, true), new Set(valid.slice(0, 3)));
  assert.deepEqual(validateTech(valid.slice(0, 2), 2), new Set(valid.slice(0, 2)));
  assert.equal(validateTech(["fletching"], 13), null);
  assert.equal(validateTech(valid, 9), null);
  assert.equal(validateTech(["foundations"], 2), null);
  const both = ["foundations", "fletching", "headhunter", "flak-chaser"];
  assert.equal(validateTech(both, 12, false, true), null);
  assert.deepEqual(validateTech(both, 12), new Set(both));
  assert.equal(validateTech(["foundations", "headhunter", "fletching"], 12), null);
  assert.equal(validateTech(["foundations", "fletching", "fletching"], 12), null);
  assert.equal(validateTech(["foundations", "unknown"], 12), null);
  assert.equal(validateTech(["foundations", "fletching", "flak-chaser", "focused-flak"], 13), null);
  const hybrid = ["foundations", "fletching", "flak-chaser", "survey", "focused-flak"];
  assert.deepEqual(validateTech(hybrid, 13), new Set(hybrid));
});

test("tech bonuses respect weapon source, enemy traits and position", () => {
  const setup = arena("sky");
  const wisp = setup.foe(2, "wisp");
  const ground = setup.foe(3, "shieldbearer");
  const marksman = new Set<TechId>(["fletching", "flak-chaser", "truesight"]);
  near(techDamage(marksman, wisp, "sky"), 1.42);
  near(techDamage(marksman, ground, "tower"), 1.22);
  near(techDamage(marksman, ground, "ember"), 1);

  const hybrid = new Set<TechId>(["infusion", "cryoconductor", "fletching", "sleetsplit"]);
  near(techDamage(hybrid, ground, "prism"), 1.08);
  ground.slowed = true;
  near(techDamage(hybrid, ground, "prism"), 1.28);
  near(techDamage(hybrid, ground, "tower"), 1.26);

  const architect = new Set<TechId>(["survey", "kill-corridors", "gauntlet-engineering"]);
  ground.wallSteps = 4;
  ground.steps = 16;
  near(techDamage(architect, ground, "prism"), 1.28);
  near(techDamage(architect, wisp, "sky"), 1);
  near(techRange(architect, "frost"), 0.4);
  near(techRange(architect, "mill"), 0);
});

test("defensive tech modifies only beacon durability and recovery", () => {
  const tech = new Set<TechId>(["bulwark-light", "warded-dome", "bodyguard-oath", "rekindle"]);
  near(techBeaconArmor(tech, { kind: "wisp", elite: "swift" }), 0.63);
  near(techBeaconArmor(tech, { kind: "runner", elite: null }), 0.88);
  near(techBeaconRepair(tech), 2);
});
