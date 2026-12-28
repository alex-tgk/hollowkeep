async page => {
  // Open the launcher in a new Playwright CLI session before running this.
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  const el = id => page.locator("#" + id);
  await el("show-tutorial").uncheck();
  await el("expert-mode").check();
  await page.locator('button[value="casual"]').click();
  await el("start-daily").click();
  await page.keyboard.press("1");
  await el("vault").waitFor({ state: "hidden" });
  const box = await el("battlefield").boundingBox();
  await page.keyboard.press("t");
  await page.mouse.click(box.x + box.width * 15.5 / 32, box.y + box.height * 12.5 / 18);
  await el("priority").selectOption("support");
  await el("start-night").click();
  await page.keyboard.press("3");
  await el("vault").waitFor({ timeout: 60000 });
  const snapshot = async () => page.evaluate(() => {
    const fields = ["difficulty", "round-value", "relic-cards", "timber-value", "beacon-value",
      "score", "run-mode", "enemy-forecast"];
    return fields.map(id => document.getElementById(id).textContent).join("/");
  });
  const expected = await snapshot();
  if (!expected.includes("Expert") || !expected.includes("Daily challenge")) throw Error(expected);
  await el("reroll").click();
  const rerolled = await snapshot();
  if (expected === rerolled) throw Error("Reroll did not change draft");
  await page.reload();
  await el("load-dawn").click();
  await el("vault").waitFor();
  if (expected !== await snapshot()) throw Error("Resumed dawn differs from original");
  if (await el("priority").inputValue() !== "support") throw Error("Wrong targeting");
  await el("reroll").click();
  if (rerolled !== await snapshot()) throw Error("Reroll changed on reload");
  await page.keyboard.press("1");
  if (!await page.locator('[data-tool="salvage"]').isDisabled()) throw Error("Expert lock lost");
  if (errors.length) throw Error(errors.join("; "));
  return "Daily Expert dawn, draft, reroll, HUD, targeting and controls restored";
}
