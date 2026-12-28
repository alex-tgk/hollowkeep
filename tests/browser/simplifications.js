async page => {
  // Run against Hollowkeep in a dedicated Playwright CLI browser session.
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  const el = id => page.locator("#" + id);
  const toggle = el("wave-toggle");
  const details = el("wave-details");
  const forecast = el("scout-intel");
  const report = el("report");
  async function pickRelic() {
    await el("vault").waitFor({ state: "visible", timeout: 45000 });
    await page.keyboard.press("1");
    await el("vault").waitFor({ state: "hidden" });
  }
  async function expectIntel(open) {
    await details.waitFor({ state: open ? "visible" : "hidden" });
    if (await toggle.getAttribute("aria-expanded") !== String(open)) {
      throw Error("Wave details does not announce its expanded state");
    }
    if (await forecast.isVisible() !== open) throw Error("Next-wave forecast escaped its disclosure");
  }

  await el("show-tutorial").uncheck();
  await el("expert-mode").uncheck();
  await page.locator('button[value="casual"]').click();
  await el("start-daily").click();
  await pickRelic();

  for (const retired of ["#power-modes", "#power-info", "#priority", "#route-meter",
    '[data-tool="cannon"]', '[data-tool="venom"]']) {
    if (await page.locator(retired).count()) throw Error("Retired control remains: " + retired);
  }
  const retained = page.locator('#build-tools [data-tool][aria-pressed="true"]');
  const tool = await retained.getAttribute("data-tool");
  for (const key of ["c", "o"]) {
    await page.keyboard.press(key);
    if (await retained.getAttribute("data-tool", { timeout: 3000 }) !== tool) {
      throw Error("Retired tower shortcut still selects a tool: " + key);
    }
  }
  await el("stockpile").click();
  await el("forge").waitFor({ state: "visible" });
  if (/Siege Cannon|Venom/i.test(await el("forge-body").innerText())) {
    throw Error("A retired tower remains in the Arsenal");
  }
  await page.keyboard.press("Escape");
  await el("forge").waitFor({ state: "hidden" });

  // Keep both route display and zoom controls even without the route strip.
  const pathsOn = await el("routes").getAttribute("aria-pressed");
  await page.keyboard.press("r");
  if (await el("routes").getAttribute("aria-pressed") === pathsOn) throw Error("Paths shortcut does not toggle");
  await el("routes").click();
  if (await el("routes").getAttribute("aria-pressed") !== pathsOn) throw Error("Paths button does not toggle");
  await page.keyboard.press("q");
  if (await el("zoom").getAttribute("aria-pressed") !== "true") throw Error("Zoom is unavailable");
  await page.keyboard.press("q");
  if (await el("zoom").getAttribute("aria-pressed") !== "false") throw Error("Fit map is unavailable");

  if (await toggle.getAttribute("aria-controls") !== "wave-details") throw Error("Wave details lacks its panel reference");
  await expectIntel(false);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expectIntel(true);
  if (!(await el("enemy-forecast").innerText()).trim()) throw Error("Forecast is empty before night one");
  if (await report.isVisible()) throw Error("Report appeared before the first night");
  await toggle.click();
  await expectIntel(false);

  await el("battlefield").scrollIntoViewIfNeeded();
  const board = await el("battlefield").boundingBox();
  await page.keyboard.press("t");
  await page.mouse.click(board.x + board.width * 15.5 / 32, board.y + board.height * 12.5 / 18);
  await page.keyboard.press("e");
  await page.mouse.click(board.x + board.width * 16.5 / 32, board.y + board.height * 10.5 / 18);
  await el("start-night").click();
  await page.keyboard.press("3");
  await pickRelic();

  await expectIntel(false);
  if (await report.isVisible()) throw Error("Last night's report escaped Wave details");
  await toggle.click();
  await expectIntel(true);
  await report.waitFor({ state: "visible" });
  await el("report-kills").waitFor({ state: "visible" });
  if (!(await el("report-kills").innerText()).includes("Kills")) throw Error("Last night's report is empty");
  if (!(await el("enemy-forecast").innerText()).trim()) throw Error("Next-wave forecast is empty after dawn");
  await toggle.click();
  await expectIntel(false);
  if (await report.isVisible()) throw Error("Closing Wave details left the report visible");
  if (errors.length) throw Error(errors.join("; "));
  return "Wave details reveal forecast and report on demand; retired controls and towers are absent; Paths and Zoom still work";
}
