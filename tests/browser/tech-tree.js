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
  async function chooseResearch(night) {
    await el("council").waitFor({ state: "visible", timeout: 45000 }).catch(async error => {
      throw Error(`Expected the night ${night} council; run is ${await el("phase-title").innerText()}, night ${await el("round-value").innerText()}: ${error.message}`);
    });
    const pick = el("blueprints").getByRole("button").last();
    await pick.click();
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
  if (await status("foundations") !== "locked") throw Error("Tech is available before the first milestone");
  if (await tree.locator("button[data-tech]").count() !== 12) throw Error("Expected only the 12 active tech choices");
  const rootPrereq = await card("fletching").locator(".tech-node-prereq").textContent();
  if (!rootPrereq.includes("Foundations")) throw Error("Fletching does not require the shared root");
  const needs = await card("focused-flak").locator(".tech-node-prereq").textContent();
  if (!needs.includes("Flak Chaser") || !needs.includes("Surveying")) {
    throw Error("Crossover card does not show both prerequisites");
  }
  await closeTech();

  async function tile(col, row) {
    const battlefield = el("battlefield");
    await battlefield.scrollIntoViewIfNeeded();
    const bounds = await battlefield.boundingBox();
    return [bounds.x + bounds.width * (col + 0.5) / 32, bounds.y + bounds.height * (row + 0.5) / 18];
  }
  async function place(key, col, row) {
    await page.keyboard.press(key);
    await page.mouse.click(...await tile(col, row));
  }
  async function fence(from, through, row) {
    await page.keyboard.press("b");
    const start = await tile(from, row);
    const end = await tile(through, row);
    await page.mouse.move(...start);
    await page.mouse.down();
    await page.mouse.move(...end);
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
  await chooseResearch(3);

  await place("f", 14, 12);
  await startNight();
  await chooseRelic();
  await tree.waitFor({ state: "visible" });
  const picks = tree.locator('[data-tech][data-status="available"]');
  if (await picks.count() !== 1 || await picks.first().getAttribute("data-tech") !== "foundations") {
    throw Error("First milestone must have exactly one choice: Foundations");
  }

  // A deferred pick survives a reload and still gates the next night.
  await page.reload();
  await el("load-dawn").click();
  await chooseRelic();
  await tree.waitFor({ state: "visible" });
  await closeTech();
  await el("start-night").click();
  await tree.waitFor({ state: "visible" });
  if (await status("foundations") !== "available") throw Error("Pending tech did not block Start night");
  await card("foundations").click();
  if (!await tree.isVisible()) await openTech();
  if (await status("foundations") !== "learned" || await picks.count() !== 0) {
    throw Error("Milestone did not consume exactly one pick");
  }
  await closeTech();

  // The reload starts the same night with the same fort but records the
  // learned node at the next dawn, just like other daytime purchases.
  await place("y", 16, 8);
  await startNight();
  await chooseResearch(5);
  await page.reload();
  await el("load-dawn").click();
  await chooseResearch(5);
  await openTech();
  if (await status("foundations") !== "learned" || await picks.count() !== 0) {
    throw Error("Resumed dawn lost its learned tech or granted a second pick");
  }
  await closeTech();
  if (problems.length) throw Error(problems.join("; "));
  return "Foundations is the only first pick, gates Start night, and persists after the next dawn";
}
