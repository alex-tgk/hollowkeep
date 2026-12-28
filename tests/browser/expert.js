async page => {
  // Run on the game URL in a clean Playwright CLI profile.
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  const start = async expert => {
    await page.locator("#show-tutorial").uncheck();
    await page.locator("#expert-mode").setChecked(expert);
    await page.locator("#start-run").click();
    await page.keyboard.press("1");
    await page.locator("#vault").waitFor({ state: "hidden" });
    await page.locator("#battlefield.wall-brush").waitFor();
  };
  const salvage = page.locator('[data-tool="salvage"]');
  const selected = tool => page.locator('[data-tool="' + tool + '"]').getAttribute("aria-pressed");
  const timber = async () => Number(await page.locator("#timber-value").innerText());

  await start(true);
  if (!await salvage.isDisabled()) throw Error("Salvage enabled in Expert");
  await page.keyboard.press("s");
  if (await selected("wall") !== "true") throw Error("Salvage hotkey escaped Expert lock");
  const initial = await timber();
  const box = await page.locator("#battlefield").boundingBox();
  const point = col => [box.x + box.width * (col + .5) / 32, box.y + box.height * 6.5 / 18];
  await page.mouse.move(...point(10));
  await page.mouse.down();
  await page.mouse.move(...point(16));
  await page.mouse.up();
  if (await timber() !== initial - 7) throw Error("Expert drag failed");
  await page.keyboard.press("z");
  if (await timber() !== initial) throw Error("Expert undo failed");

  await page.locator("#restart").click();
  await start(false);
  if (await salvage.isDisabled()) throw Error("Standard mode retained Expert lock");
  await page.keyboard.press("s");
  if (await selected("salvage") !== "true") throw Error("Standard salvage hotkey failed");
  return "Expert salvage lock, drag, undo and standard restart passed";
}
