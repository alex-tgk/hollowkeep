import assert from "node:assert/strict";
import test from "node:test";
import {
  TECH_TREE, createGame, getTechStatus, hasTechChoices, isTechMilestone, purchaseTech,
  techBeaconArmor, techBeaconRepair, techDamage, techRange, validateTech, type TechId
} from "../src/simulation/index.ts";
import { arena, near } from "./arena.ts";

test("a tech draft is a single pick every three completed nights", () => {
  const { state } = createGame(42);
  assert.deepEqual(Array.from({ length: 13 }, (_, n) => n + 1).filter(isTechMilestone), [4, 7, 10, 13]);
  state.wave = 4;
  assert.equal(hasTechChoices(state), true);
  assert.equal(purchaseTech(state, "fletching"), false);
  state.techPending = true;
  assert.ok(purchaseTech(state, "fletching"));
  assert.equal(state.techPending, false);
  assert.equal(purchaseTech(state, "infusion"), false);

  state.wave = 7;
  state.techPending = true;
  state.phase = "night";
  assert.equal(purchaseTech(state, "flak-chaser"), false);
  state.phase = "day";
  assert.ok(purchaseTech(state, "flak-chaser"));
  assert.equal(getTechStatus(state, "headhunter"), "Other path chosen");
  state.wave = 10;
  state.techPending = true;
  assert.ok(purchaseTech(state, "truesight"));
  assert.equal(getTechStatus(state, "truesight"), "Learned");
});

test("hybrid tech checks both branches and cannot award a second pick", () => {
  const { state } = createGame(42);
  state.wave = 10;
  state.techPending = true;
  state.tech = new Set<TechId>(["fletching", "flak-chaser"]);
  assert.equal(getTechStatus(state, "focused-flak"), "Requires Flak Chaser and Surveying");
  assert.equal(purchaseTech(state, "focused-flak"), false);
  state.tech.add("survey");
  assert.ok(purchaseTech(state, "focused-flak"));
  near(techRange(state.tech, "sky"), 0.9);
  near(techRange(state.tech, "tower"), 0.4);
  assert.equal(state.techPending, false);

  const allReachable = TECH_TREE.filter(node => ![
    "headhunter", "cryoconductor", "last-line", "graveward", "field-surgery",
    "sleetsplit", "last-watch", "frostfire-grid"
  ].includes(node.id));
  state.tech = new Set(allReachable.map(node => node.id));
  state.wave = 100;
  assert.equal(hasTechChoices(state), false);
});

test("checkpoint tech validates order, branch exclusivity and gates while retaining legacy IDs", () => {
  const valid = ["fletching", "headhunter", "truesight"];
  assert.deepEqual(validateTech(valid, 12), new Set(valid));
  assert.deepEqual(validateTech(valid.slice(0, 1), 2), new Set(["fletching"]));
  assert.deepEqual(validateTech(valid.slice(0, 2), 5), new Set(["fletching", "headhunter"]));
  assert.equal(validateTech(valid, 9), null);
  assert.equal(validateTech(["fletching", "headhunter", "flak-chaser"], 12), null);
  assert.equal(validateTech(["headhunter", "fletching"], 12), null);
  assert.equal(validateTech(["fletching", "fletching"], 12), null);
  assert.equal(validateTech(["unknown"], 12), null);
  assert.equal(validateTech(["fletching", "flak-chaser", "focused-flak"], 13), null);
  const hybrid = ["fletching", "flak-chaser", "survey", "focused-flak"];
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
