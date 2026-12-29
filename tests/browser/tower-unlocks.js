async page => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  const el = id => page.locator("#" + id);
  const tool = kind => page.locator('[data-tool="' + kind + '"]');
  const timber = async () => Number(await el("timber-value").innerText());
  const fang = async () => Number(await el("stockpile").locator('[aria-label^="Fang "] strong').innerText());
  const board = el("battlefield");

  await el("show-tutorial").uncheck();
  await el("expert-mode").uncheck();
  await page.locator('button[value="casual"]').click();
  await el("start-daily").click();
  await el("vault").waitFor();
  await page.keyboard.press("1");
  await el("vault").waitFor({ state: "hidden" });

  for (const [kind, night] of [["repeater", 1], ["sky", 3], ["storm", 6], ["prism", 9]]) {
    const card = tool(kind);
    if (await card.getAttribute("data-locked") !== "true" ||
        !(await card.getAttribute("title"))?.includes("Unlocks after night " + night) ||
        !(await card.getAttribute("aria-label"))?.includes("Unlocks after night " + night)) {
      throw Error("Milestone lock is missing or inaccessible: " + kind);
    }
  }

  async function tile(col, row) {
    await board.scrollIntoViewIfNeeded();
    const rect = await board.boundingBox();
    return [rect.x + rect.width * (col + .5) / 32, rect.y + rect.height * (row + .5) / 18];
  }
  async function place(key, col, row) {
    await page.keyboard.press(key);
    await page.mouse.click(...await tile(col, row));
  }
  async function fence(start, end, row) {
    await page.keyboard.press("b");
    const from = await tile(start, row);
    const to = await tile(end, row);
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 5 });
    await page.mouse.up();
  }

  // Legal empty test tile. A locked hotkey cannot buy a tower here.
  const initial = await timber();
  await page.keyboard.press("x");
  if (!(await el("game-notice").innerText()).includes("Unlocks after night 1")) {
    throw Error("A locked tower hotkey should explain its milestone");
  }
  await page.mouse.click(...await tile(10, 6));
  if (await timber() !== initial || await fang() !== 0) throw Error("A locked tower spent resources");

  await place("t", 15, 12);
  await place("m", 13, 7);
  await fence(16, 22, 12);
  await fence(11, 15, 10);
  await place("e", 16, 10);
  await el("start-night").click();
  await page.keyboard.press("3");

  await el("vault").waitFor({ timeout: 45000 });
  await page.keyboard.press("1");
  await el("vault").waitFor({ state: "hidden" });
  const beforeWood = await timber();
  const beforeFang = await fang();
  if (!(await el("phase-copy").innerText()).includes("Repeater unlocked") ||
      await tool("repeater").getAttribute("data-locked") === "true" ||
      (await tool("repeater").getAttribute("aria-label"))?.includes("Fang") ||
      await tool("sky").getAttribute("data-locked") !== "true") {
    throw Error("Dawn 2 should unlock only Repeater construction and charge timber alone");
  }

  await place("x", 10, 6);
  if (await timber() !== beforeWood - 8 || await fang() !== beforeFang) {
    throw Error("Building an unlocked Repeater should cost 8 timber and no Fang");
  }
  await page.mouse.click(...await tile(10, 6));
  const forge = el("forge");
  await forge.waitFor();
  const twinshot = forge.locator('[data-promotion="b"]');
  if (!(await twinshot.innerText()).includes("4 Fang")) throw Error("Specialty cost was not shown");
  await twinshot.click();
  await forge.waitFor({ state: "hidden" });
  if (await timber() !== beforeWood - 8 - 6 || await fang() !== beforeFang - 4) {
    throw Error("Twinshot should still charge rank timber and its Fang specialty cost");
  }

  if (errors.length) throw Error(errors.join("; "));
  return "Day 1 gates block advanced towers; Day 2 Repeater costs timber only, Twinshot still spends Fang";
}
