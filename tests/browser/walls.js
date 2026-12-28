async page => {
  // Run via playwright-cli run-code --filename=tests/browser/walls.js on the game URL.
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await page.locator("#show-tutorial").uncheck();
  await page.locator("#start-run").click();
  await page.keyboard.press("1");
  await page.locator("#vault").waitFor({ state: "hidden" });
  await page.locator("#battlefield.wall-brush").waitFor();

  // Fire down and up in the same JS task. No moves, animation frames or
  // native click events are available to finish or correct the stroke.
  await page.evaluate(() => {
    const board = document.querySelector("#battlefield");
    const timber = () => Number(document.querySelector("#timber-value").innerText);
    const initial = timber();
    function send(type, [col, row], pointerType, target = board) {
      const rect = board.getBoundingClientRect();
      target.dispatchEvent(new PointerEvent(type, {
        clientX: rect.left + (col + .5) * rect.width / 32,
        clientY: rect.top + (row + .5) * rect.height / 18,
        pointerId: 82, isPrimary: true, pointerType,
        buttons: type === "pointerdown" ? 1 : 0, bubbles: true, cancelable: true
      }));
    }
    for (let i = 0; i < 50; i++) {
      const kind = i % 2 ? "bulwark" : "wall";
      document.querySelector("[data-tool=" + kind + "]").click();
      const ends = i % 3 ? [[10, 6], [16, 6]] : [[18, 11], [18, 5]];
      if (i % 4 >= 2) ends.reverse();
      const pointer = i % 5 ? "mouse" : "touch";
      send("pointerdown", ends[0], pointer);
      if (i % 4 === 1) send("lostpointercapture", ends[0], pointer);
      send("pointerup", ends[1], pointer, i % 7 ? board : window);
      const cost = 7 * (kind === "wall" ? 1 : 4);
      if (initial - timber() !== cost) throw Error("Missed " + kind + " stroke " + i);
      document.querySelector("#undo").click();
      if (timber() !== initial) throw Error("Undo failed on stroke " + i);
    }
    send("pointerdown", [11, 7], "touch");
    send("pointercancel", [11, 7], "touch");
    send("pointerup", [14, 7], "touch");
    if (timber() !== initial) throw Error("Canceled stroke spent timber");
  });

  const amount = async () => Number(await page.locator("#timber-value").innerText());
  const initial = await amount();
  const box = await page.locator("#battlefield").boundingBox();
  const clickTile = col => page.mouse.click(
    box.x + box.width * (col + .5) / 32, box.y + box.height * 6.5 / 18
  );
  await page.keyboard.press("b");
  await page.keyboard.press("j");
  await clickTile(10);
  if (await amount() !== initial) throw Error("First tap spent timber");
  await clickTile(16);
  if (await amount() !== initial - 7) throw Error("Two taps did not build seven tiles");
  await page.keyboard.press("z");
  if (await amount() !== initial) throw Error("Two-tap undo failed");
  if (errors.length) throw Error(errors.join("; "));
  return "50 fast strokes, cancellation, two taps and undo passed";
}
