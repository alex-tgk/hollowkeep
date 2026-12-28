import assert from "node:assert/strict";
import test from "node:test";
import {
  battleXP, createGame, getTechStatus, purchaseTech, techDamage, techRange, validateTech,
  type BattleReport, type TechId
} from "../src/simulation/index.ts";
import { arena, near } from "./arena.ts";

test("dawn XP rewards cleared battles, capped original kills, and optional feats", () => {
  const report: BattleReport = {
    bloodMoon: false, beacon: 4, tower: 3, ember: 2, thorns: 1, breaches: 1, damage: 10,
    drops: { iron: 0, fang: 0, aether: 0 }
  };
  assert.equal(battleXP(report), 50);
  assert.equal(battleXP({ ...report, tower: 100, bloodMoon: true, damage: 0 }), 81);
});

test("XP nodes unlock through either fork, with the other fork permanently closed", () => {
  const { state } = createGame(42);
  assert.equal(getTechStatus(state, "fletching"), "Opens on night 2");
  state.wave = 5;
  state.xp = 47;
  assert.equal(getTechStatus(state, "fletching"), "Needs 1 more XP");
  state.xp = 698;
  assert.equal(getTechStatus(state, "flak-chaser"), "Requires Master Fletching");
  assert.ok(purchaseTech(state, "fletching"));
  assert.ok(purchaseTech(state, "flak-chaser"));
  assert.equal(getTechStatus(state, "headhunter"), "Other path chosen");
  assert.equal(getTechStatus(state, "truesight"), "Opens on night 10");
  state.wave = 12;
  state.phase = "night";
  assert.equal(getTechStatus(state, "truesight"), "Daytime only");
  state.phase = "day";
  assert.ok(purchaseTech(state, "truesight"));
  assert.equal(state.xp, 0);
  assert.equal(getTechStatus(state, "truesight"), "Learned");
  assert.equal(purchaseTech(state, "truesight"), false);
});

test("checkpoint tech validates order, branch exclusivity, days and XP budget", () => {
  const valid = ["fletching", "headhunter", "truesight"];
  assert.deepEqual(validateTech(50, valid, 12), new Set(valid));
  assert.equal(validateTech(50, valid, 9), null);
  assert.equal(validateTech(194, valid, 12), null);
  assert.equal(validateTech(0, ["fletching", "headhunter", "flak-chaser"], 12), null);
  assert.equal(validateTech(0, ["headhunter", "fletching"], 12), null);
  assert.equal(validateTech(0, ["fletching", "fletching"], 12), null);
  assert.equal(validateTech(0, ["unknown"], 12), null);
});

test("weapon XP bonuses respect source, enemy class, and positioning", () => {
  const setup = arena("sky");
  const wisp = setup.foe(2, "wisp");
  const ground = setup.foe(3, "shieldbearer");
  const marksman = new Set<TechId>(["fletching", "flak-chaser", "truesight"]);
  near(techDamage(marksman, wisp, "sky"), 1.42);
  near(techDamage(marksman, ground, "tower"), 1.22);
  near(techDamage(marksman, ground, "ember"), 1);

  const artificer = new Set<TechId>(["infusion", "cryoconductor"]);
  near(techDamage(artificer, ground, "prism"), 1.08);
  ground.slowed = true;
  near(techDamage(artificer, ground, "prism"), 1.28);

  const architect = new Set<TechId>(["survey", "kill-corridors", "gauntlet-engineering"]);
  ground.wallSteps = 4;
  ground.steps = 16;
  near(techDamage(architect, ground, "prism"), 1.28);
  near(techDamage(architect, wisp, "sky"), 1);
  near(techRange(architect, "frost"), 0.4);
  near(techRange(architect, "mill"), 0);
});
