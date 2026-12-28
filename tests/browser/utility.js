async page => {
  // Run on the game URL in a dedicated browser session.
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  const el = id => page.locator("#" + id);
  const tile = [15, 12];
  const board = el("battlefield");
  const tool = kind => page.locator(`[data-tool="${kind}"]`);
  const timber = async () => Number(await el("timber-value").innerText());

  await el("show-tutorial").uncheck();
  await el("expert-mode").uncheck();
  await page.locator('button[value="casual"]').click();
  await el("start-daily").click();
  await el("vault").waitFor({ state: "visible" });
  await page.keyboard.press("1");
  await el("vault").waitFor({ state: "hidden" });
  const base = await timber();

  const render = () => page.evaluate(() => new Promise(resolve =>
    requestAnimationFrame(() => requestAnimationFrame(resolve))));
  async function place([col, row]) {
    const bounds = await board.boundingBox();
    await page.mouse.click(bounds.x + bounds.width * (col + 0.5) / 32, bounds.y + bounds.height * (row + 0.5) / 18);
    await page.mouse.move(0, 0);
    await render();
  }
  async function expectTimber(amount, context) {
    if (await timber() !== amount) throw Error(`${context}: expected ${amount} timber`);
  }

  // The simulation utility suite asserts exact path geometry. The browser
  // covers the controls and the visible costs without a route-summary strip.
  const utilities = [
    { kind: "snare", key: "6", cost: 4, limit: 3 },
    { kind: "signal", key: "7", cost: 6, limit: 2 },
    { kind: "waystone", key: "8", cost: 5, limit: 2 }
  ];
  for (const { kind, key, cost, limit } of utilities) {
    const control = tool(kind);
    if ((await control.getAttribute("aria-keyshortcuts")) !== key) throw Error(`Missing key hint for ${kind}`);
    await page.keyboard.press(key);
    if (await control.getAttribute("aria-pressed") !== "true") throw Error(`Key did not select ${kind}`);
    await place(tile);
    await expectTimber(base - cost, `Build ${kind}`);

    await page.keyboard.press("s");
    await place(tile);
    await expectTimber(base - cost + Math.floor(cost / 2), `Salvage ${kind}`);
    await page.keyboard.press("z");
    await expectTimber(base - cost, `Undo ${kind} salvage`);
    await page.keyboard.press("z");
    await expectTimber(base, `Undo ${kind} build`);

    await page.keyboard.press(key);
    for (let i = 0; i < limit; i++) await place([12 + i, 11]);
    await expectTimber(base - cost * limit, `Fill ${kind} cap`);
    await place([12 + limit, 11]);
    await expectTimber(base - cost * limit, `Reject excess ${kind}`);
    for (let i = 0; i < limit; i++) await page.keyboard.press("z");
    await expectTimber(base, `Undo all ${kind}`);
  }
  if (errors.length) throw Error(errors.join("; "));
  return "Utility keybinds, placement, salvage, undo and limits passed";
}
