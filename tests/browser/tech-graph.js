async page => {
  // Run in a dedicated Playwright CLI session with Hollowkeep loaded.
  const problems = [];
  page.on("pageerror", error => problems.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  const tree = page.locator("#tech-tree");
  const edges = tree.locator("canvas.tech-edges");

  await page.locator("#show-tutorial").uncheck();
  await page.locator("#expert-mode").uncheck();
  await page.locator('button[value="casual"]').click();
  await page.locator("#start-daily").click();
  await page.locator("#vault").waitFor({ state: "visible" });
  await page.keyboard.press("1");
  await page.locator("#vault").waitFor({ state: "hidden" });
  await page.keyboard.press("F2");
  await tree.waitFor({ state: "visible" });
  await tree.locator(".tech-map [data-tech]").first().waitFor();

  async function checkGraph() {
    const geometry = await tree.evaluate(dialog => {
      const catalogue = window.FortCore.TECH_TREE;
      const graph = dialog.querySelector(".tech-map");
      const cards = new Map([...graph.querySelectorAll("button[data-tech]")]
        .map(button => [button.dataset.tech, button]));
      const overlaps = [];
      for (const node of catalogue) {
        for (const source of node.requires) {
          const before = cards.get(source)?.getBoundingClientRect();
          const after = cards.get(node.id)?.getBoundingClientRect();
          if (!before || !after || before.right >= after.left) {
            overlaps.push(source + " → " + node.id);
          }
        }
      }
      return {
        cards: cards.size,
        edgeCount: catalogue.reduce((sum, node) => sum + node.requires.length, 0),
        overlaps
      };
    });
    if (geometry.cards !== 31 || await tree.locator(".tech-map button[data-tech]").count() !== 31) {
      throw Error("Expected one real card per technology, all 31 in the graph");
    }
    if (geometry.overlaps.length) {
      throw Error("Prerequisites must sit to the left of their targets: " + geometry.overlaps.join(", "));
    }
    const drawn = Number(await edges.getAttribute("data-edge-count"));
    if (drawn !== geometry.edgeCount) throw Error("Not all prerequisite connections were drawn");
  }

  await checkGraph();
  const crossover = tree.locator('button[data-tech="focused-flak"]');
  const requirements = await crossover.locator(".tech-node-prereq").textContent();
  if (!requirements.includes("Flak Chaser") || !requirements.includes("Surveying")) {
    throw Error("Focused Flak no longer shows both cross-branch requirements");
  }
  await crossover.focus();
  await page.waitForFunction(() => ["flak-chaser", "survey"].every(id =>
    document.querySelector(`[data-tech="${id}"]`).classList.contains("tech-connected")
  ));

  await page.setViewportSize({ width: 390, height: 844 });
  const scroll = await tree.locator(".tech-graph").evaluate(graph => {
    const fits = graph.getBoundingClientRect().width <= window.innerWidth;
    graph.scrollLeft = graph.scrollWidth;
    const maxScroll = graph.scrollLeft;
    graph.scrollLeft = 0;
    return { fits, maxScroll };
  });
  if (!scroll.fits || scroll.maxScroll < 50) throw Error("Mobile graph lacks a usable horizontal viewport");
  await tree.locator(".tech-link[data-branch='crossover']").click();
  await page.waitForFunction(() => {
    const graph = document.querySelector("#tech-tree .tech-graph");
    return graph.scrollLeft > 50 && document.activeElement?.id === "tech-branch-crossover";
  });
  await checkGraph();

  await page.keyboard.press("Escape");
  await tree.waitFor({ state: "hidden" });
  await page.waitForFunction(() => document.activeElement?.id === "tech-open");
  if (problems.length) throw Error(problems.join("; "));
  return "Desktop and mobile tech graph preserves all 31 nodes, left-to-right prerequisite links and keyboard focus";
}
