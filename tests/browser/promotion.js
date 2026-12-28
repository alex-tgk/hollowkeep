async page => {
  // Run against Hollowkeep in a dedicated Playwright CLI browser session.
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  const el = id => page.locator("#" + id);
  const mentor = el("mentor");
  const forge = el("forge");
  const board = el("battlefield");
  const towerRank = forge.locator(".forge-current strong");
  const iron = el("stockpile").locator('[aria-label^="Iron "]');
  const timber = el("timber-value");
  const action = name => mentor.getByRole("button", { name, exact: true });
  const step = name => mentor.getByRole("heading", { name, exact: true }).waitFor({ state: "visible" });

  await el("show-tutorial").check();
  await el("expert-mode").uncheck();
  await page.locator('button[value="casual"]').click();
  await el("start-daily").click();
  await el("briefing").waitFor({ state: "visible" });
  await el("reply").click();
  await el("reply").click();
  await el("briefing").waitFor({ state: "hidden" });
  await el("vault").waitFor({ state: "visible" });
  await page.keyboard.press("1");
  await el("vault").waitFor({ state: "hidden" });

  async function tile(col, row) {
    const rect = await board.boundingBox();
    return [rect.x + rect.width * (col + 0.5) / 32, rect.y + rect.height * (row + 0.5) / 18];
  }
  async function fence(from, through, row) {
    await page.mouse.move(...await tile(from, row));
    await page.mouse.down();
    await page.mouse.move(...await tile(through, row), { steps: 5 });
    await page.mouse.up();
  }

  await action("Bolt Tower (t)").click();
  await page.getByRole("button", { name: "Build Bolt Tower here", exact: true }).click();
  await action("Timber Mill (m)").click();
  await page.getByRole("button", { name: "Build Timber Mill here", exact: true }).click();
  await step("Test the gate");
  await action("Build (b)").click();
  await fence(20, 21, 14);
  await step("Reopen the gate");
  await action("Undo (z)").click();
  await step("Bend the road");
  await fence(16, 22, 12);
  await step("Double back");
  await fence(11, 15, 10);
  await step("Light the corridor");
  await action("Brazier (e)").click();
  await page.mouse.click(...await tile(16, 10));
  await step("Hold the line");
  await action("Start night (n)").click();
  await action("3× speed (3)").click();

  await el("vault").waitFor({ state: "visible", timeout: 45000 });
  await step("Promote your first tower");
  await page.keyboard.press("1");
  await el("vault").waitFor({ state: "hidden" });

  const beforeTimber = Number(await timber.innerText());
  const beforeIron = Number(await iron.innerText());
  if (beforeTimber < 6 || beforeIron < 2) throw Error("Guided first watch did not earn enough for Longbow");
  await action("Open tower").click();
  await forge.waitFor({ state: "visible" });
  await step("Choose a promotion");
  if ((await towerRank.textContent()) !== "Rank I") throw Error("Promotion opened the wrong tower");
  const longbow = forge.locator('button[data-promotion="a"]');
  const plain = forge.locator('button[data-promotion="plain"]');
  const specialty = forge.locator('button[data-promotion="b"]');
  const longbowText = await longbow.innerText();
  if (!longbowText.includes("Rank II · Longbow") || !longbowText.includes("6 timber") ||
      !longbowText.includes("2 Iron") || !await longbow.isEnabled()) {
    throw Error("Longbow promotion should combine the Rank II timber and specialty material costs");
  }
  if (!(await plain.innerText()).includes("Rank II") || !(await plain.innerText()).includes("6 timber") ||
      (await plain.innerText()).includes("Iron") || !(await specialty.innerText()).includes("Rank II")) {
    throw Error("Forge should offer plain Rank II and both Rank II specialties");
  }
  if (!await longbow.evaluate(card => card.classList.contains("lesson-target"))) {
    throw Error("The tutor did not highlight its recommended specialty");
  }

  await action("Promote to Longbow").click();
  await forge.waitFor({ state: "hidden" });
  await step("Tower promoted");
  if (Number(await timber.innerText()) !== beforeTimber - 6 || Number(await iron.innerText()) !== beforeIron - 2) {
    throw Error("Combined promotion did not charge both resources exactly once");
  }
  await page.mouse.click(...await tile(15, 12));
  await forge.waitFor({ state: "visible" });
  if ((await towerRank.textContent()) !== "Rank II · Longbow") {
    throw Error("Combined promotion did not apply rank and specialty together");
  }

  await page.keyboard.press("Escape");
  await forge.waitFor({ state: "hidden" });
  await page.keyboard.press("z");
  await action("Open tower").click();
  await forge.waitFor({ state: "visible" });
  await step("Choose a promotion");
  if ((await towerRank.textContent()) !== "Rank I" || !await longbow.isEnabled() ||
      Number(await timber.innerText()) !== beforeTimber || Number(await iron.innerText()) !== beforeIron) {
    throw Error("One Undo should restore the original rank, unbound specialty, and both resources");
  }
  if (errors.length) throw Error(errors.join("; "));
  return "Guided Rank II Longbow promotion spends timber and Iron, and a single Undo restores rank and specialty";
}
