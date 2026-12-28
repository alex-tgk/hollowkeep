async page => {
  // Run in a dedicated Playwright CLI session with the launcher loaded.
  const problems = [];
  page.on("pageerror", error => problems.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  const el = id => page.locator("#" + id);
  const card = id => el("tech-tree").locator(`button[data-tech="${id}"]`);
  const status = id => card(id).getAttribute("data-status");
  const xp = async () => {
    const budget = await el("tech-xp").innerText();
    const amount = budget.match(/\d[\d,]*/)?.[0];
    if (!amount) throw Error("Missing XP from HUD: " + budget);
    return Number(amount.replaceAll(",", ""));
  };
  async function openTech() {
    await page.keyboard.press("F2");
    await el("tech-tree").waitFor({ state: "visible" });
  }
  async function closeTech() {
    await page.keyboard.press("Escape");
    await el("tech-tree").waitFor({ state: "hidden" });
  }
  async function chooseRelic() {
    await el("vault").waitFor({ state: "visible", timeout: 45000 });
    await page.keyboard.press("1");
    await el("vault").waitFor({ state: "hidden" });
  }

  await el("show-tutorial").uncheck();
  await el("expert-mode").uncheck();
  await page.locator('button[value="casual"]').click();
  await el("start-daily").click();
  await chooseRelic();
  await openTech();
  if (await xp() !== 0 || await status("fletching") !== "locked") {
    throw Error("Expected no XP and locked starter tech before the first battle");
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
    await page.mouse.move(...tile(from, row));
    await page.mouse.down();
    await page.mouse.move(...tile(through, row));
    await page.mouse.up();
  }
  // The same first-night maze as the opening guide.
  await place("t", 15, 12);
  await place("m", 13, 7);
  await page.keyboard.press("b");
  await fence(16, 22, 12);
  await fence(11, 15, 10);
  await place("e", 16, 10);
  await el("start-night").click();
  await page.keyboard.press("3");
  await chooseRelic();

  await openTech();
  const earned = await xp();
  if (earned < 48 || await status("fletching") !== "available") {
    throw Error("First dawn did not fund starter tech: " + earned + " XP");
  }
  await card("fletching").click();
  if (await xp() !== earned - 48 || await status("fletching") !== "learned") {
    throw Error("Purchase did not spend XP and mark Fletching learned");
  }
  if (await status("flak-chaser") !== "locked") throw Error("Fork unlocked too early");
  await closeTech();

  await el("start-night").click();
  await el("council").waitFor({ state: "visible", timeout: 45000 });
  await el("dismiss").click();
  const checkpointXp = await xp();
  if (checkpointXp <= earned - 48) throw Error("Second dawn did not grant XP");
  await page.reload();
  await el("load-dawn").click();
  await el("council").waitFor({ state: "visible" });
  await el("dismiss").click();
  await openTech();
  if (await xp() !== checkpointXp || await status("fletching") !== "learned") {
    throw Error("Resumed dawn lost XP or learned technology");
  }
  await closeTech();
  if (problems.length) throw Error(problems.join("; "));
  return "Tech tree starts locked, earns/spends XP, and resumes the learned node and balance";
}
