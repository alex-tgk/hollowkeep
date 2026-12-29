async page => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.reload();
  await page.locator("#show-tutorial").uncheck();
  await page.locator("#start-daily").click();
  await page.locator("#vault").waitFor();
  await page.keyboard.press("1");
  await page.locator("#vault").waitFor({ state: "hidden" });

  if (await page.locator(".board-footer").count()) throw Error("Removed footer still exists");
  if (await page.locator(".command-panel #game-notice[role=status]").count() !== 1) {
    throw Error("Build feedback must remain in the command panel");
  }

  const sizes = [[1920, 1080], [1600, 900], [1280, 720], [2560, 1440], [2560, 1080], [390, 844]];
  const results = [];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.waitForFunction(() => {
      const board = document.querySelector("#battlefield").getBoundingClientRect();
      return board.width > 0 && Math.abs(board.width / board.height - 16 / 9) < 0.018;
    });
    const layout = await page.evaluate(() => {
      const { width, height } = document.querySelector(".game-shell").getBoundingClientRect();
      return [Math.round(width), Math.round(height), document.documentElement.scrollWidth];
    });
    if (layout[0] > 1920 || layout[2] > width) throw Error("Layout exceeds width cap: " + layout);
    if (width >= 841 && (layout[0] < Math.min(1920, width) - 20 || Math.abs(layout[1] - height) > 20)) {
      throw Error(`Shell does not fill ${width}×${height}: ${layout}`);
    }
    results.push([width, height, ...layout.slice(0, 2)]);
  }

  // The keyboard zoom should continue to fit and restore the square-tile map.
  await page.keyboard.press("q");
  if (await page.locator("#zoom").getAttribute("aria-pressed") !== "true") throw Error("Zoom failed");
  await page.keyboard.press("q");
  if (await page.locator("#zoom").getAttribute("aria-pressed") !== "false") throw Error("Fit map failed");
  if (errors.length) throw Error(errors.join("; "));
  return results;
}
