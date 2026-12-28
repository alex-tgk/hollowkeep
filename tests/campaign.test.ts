import test from "node:test";
import assert from "node:assert/strict";
import { CAMPAIGN_LENGTH, createGame, planWave, SPAWNS } from "../src/simulation/index.ts";
import { campaignAct } from "../src/simulation/campaign.ts";

test("the campaign visits thirty distinct missions and then enters Endless", () => {
  const { state } = createGame(42);
  const titles = new Set<string>();
  assert.equal(CAMPAIGN_LENGTH, 30);
  for (let wave = 1; wave <= CAMPAIGN_LENGTH; wave++) {
    state.wave = wave;
    const enemies = planWave(state);
    assert.equal(campaignAct(wave).act, Math.ceil(wave / 10));
    assert.ok(enemies.every(({ lane, delay }) => SPAWNS[lane] && delay > 0));
    assert.equal(state.forecast.reduce((sum, foe) => sum + foe.count, 0), enemies.length);
    assert.equal(state.approaches.reduce((sum, lane) => sum + lane.count, 0), enemies.length);
    titles.add(state.mission.title);
  }
  assert.equal(titles.size, CAMPAIGN_LENGTH);
  state.wave++;
  const first = planWave(state);
  assert.equal(state.mission.title, "Endless siege");
  assert.equal(campaignAct(state.wave).boss, null);
  assert.ok(first.length > 0);
});

test("boss traits and lanes match the warnings and Blood Moon cannot duplicate Wardens", () => {
  const { state } = createGame("eclipse");
  for (let wave = 1; wave <= CAMPAIGN_LENGTH; wave++) {
    state.wave = wave;
    state.bloodMoon = false;
    const wardens = planWave(state).filter(foe => foe.kind === "warden");
    assert.equal(!!campaignAct(wave).boss, wave % 5 === 0);
    assert.equal(wardens.length, wave % 5 === 0 ? wave / 5 : 0);
    if (wave === 15) assert.ok(wardens.every(foe => foe.elite === "rime"));
    if (wave === 20) assert.ok(wardens.every(foe => foe.elite === "swift"));
    if (wave === 25) assert.ok(wardens.every(foe => foe.elite === "armored"));
    if (wave === 30) {
      const march = [[2, "rime"], [1, "swift"], [0, "armored"]];
      assert.deepEqual(wardens.map(foe => [foe.lane, foe.elite]), [...march, ...march]);
    }
    state.bloodMoon = true;
    assert.deepEqual(planWave(state).filter(foe => foe.kind === "warden"), wardens);
  }
});
