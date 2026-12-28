async page => {
  // Run in a dedicated Playwright CLI session with the launcher loaded.
  const problems = [];
  page.on("pageerror", error => problems.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  const el = id => page.locator("#" + id);
  const tree = el("tech-tree");
  const card = id => tree.locator(`button[data-tech="${id}"]`);
  const status = id => card(id).getAttribute("data-status");
  async function openTech() {
    await page.keyboard.press("F2");
    await tree.waitFor({ state: "visible" });
  }
  async function closeTech() {
    await page.keyboard.press("Escape");
    await tree.waitFor({ state: "hidden" });
  }
  async function chooseRelic() {
    await el("vault").waitFor({ state: "visible", timeout: 45000 });
    await page.keyboard.press("1");
    await el("vault").waitFor({ state: "hidden" });
  }
  async function chooseResearch() {
    const pick = el("blueprints").getByRole("button").last();
    await pick.click({ timeout: 45000 });
    await el("council").waitFor({ state: "hidden" });
  }
  async function startNight() {
    await el("start-night").click();
    await page.keyboard.press("3");
  }

  await el("show-tutorial").uncheck();
  await el("expert-mode").uncheck();
  await page.locator('button[value="casual"]').click();
  await el("start-daily").click();
  await chooseRelic();
  await openTech();
  if (await status("fletching") !== "locked") throw Error("Tech is available before the first milestone");
  const needs = await card("focused-flak").locator(".tech-node-prereq").textContent();
  if (!needs.includes("Flak Chaser") || !needs.includes("Surveying")) {
    throw Error("Crossover card does not show both prerequisites");
  }
  await closeTech();

  const board = await el("battlefield").boundingBox();
  const tile = (col, row) => [
    board.x + board.width * (col + 0.5) / 32,
    board.y + board.height * (row + 0.5) / 18
  ];
  async function place(key, col, row) {
    await page.keyboard.press(key);
    await page.mouse.click(...tile(col, row));
  }
  async function fence(from, through, row) {
    await page.keyboard.press("b");
    await page.mouse.move(...tile(from, row));
    await page.mouse.down();
    await page.mouse.move(...tile(through, row));
    await page.mouse.up();
  }

  // The benchmark switchback starts as the tutorial maze.
  await place("t", 15, 12);
  await place("m", 13, 7);
  await fence(16, 22, 12);
  await fence(11, 15, 10);
  await place("e", 16, 10);
  await startNight();
  await chooseRelic();

  await place("m", 12, 7);
  await place("f", 17, 10);
  await fence(8, 10, 10);
  await startNight();
  await chooseResearch();

  await place("f", 14, 12);
  await startNight();
  await chooseRelic();
  await tree.waitFor({ state: "visible" });
  if (await status("fletching") !== "available") throw Error("Milestone has no starting tech");

  // A deferred pick survives a reload and still gates the next night.
  await page.reload();
  await el("load-dawn").click();
  await chooseRelic();
  await tree.waitFor({ state: "visible" });
  await closeTech();
  await el("start-night").click();
  await tree.waitFor({ state: "visible" });
  if (await status("fletching") !== "available") throw Error("Pending tech did not block Start night");
  await card("fletching").click();
  if (!await tree.isVisible()) await openTech();
  if (await status("fletching") !== "learned" || await status("survey") !== "locked") {
    throw Error("Milestone did not consume exactly one pick");
  }
  await closeTech();

  // The reload starts the same night with the same fort but records the
  // learned node at the next dawn, just like other daytime purchases.
  await place("y", 16, 8);
  await page.keyboard.press("w");
  await startNight();
  await chooseResearch();
  await page.reload();
  await el("load-dawn").click();
  await chooseResearch();
  await openTech();
  if (await status("fletching") !== "learned" || await status("survey") !== "locked") {
    throw Error("Resumed dawn lost its learned tech or granted a second pick");
  }
  await closeTech();
  if (problems.length) throw Error(problems.join("; "));
  return "Tech prompts at night four, shows crossover prerequisites, gates Start night and restores the learned node";
}
