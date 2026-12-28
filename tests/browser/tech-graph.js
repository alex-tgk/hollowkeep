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
      const root = catalogue.filter(node => node.requires.length === 0).map(node => node.id);
      const reached = new Set(root);
      for (let pass = 0; pass < catalogue.length; pass++) {
        for (const node of catalogue) {
          if (node.requires.every(id => reached.has(id))) reached.add(node.id);
        }
      }
      return {
        root, reached: reached.size, cards: cards.size,
        edgeCount: catalogue.reduce((sum, node) => sum + node.requires.length, 0),
        overlaps
      };
    });
    if (geometry.cards !== 12 || await tree.locator(".tech-map button[data-tech]").count() !== 12) {
      throw Error("Expected one real card per technology, all 12 in the graph");
    }
    if (geometry.root.join() !== "foundations" || geometry.reached !== geometry.cards) {
      throw Error("Every node must branch from the one Foundations root");
    }
    if (geometry.overlaps.length) {
      throw Error("Prerequisites must sit to the left of their targets: " + geometry.overlaps.join(", "));
    }
    const drawn = Number(await edges.getAttribute("data-edge-count"));
    if (drawn !== geometry.edgeCount) throw Error("Not all prerequisite connections were drawn");
  }

  await checkGraph();
  const branchNames = await tree.locator(".tech-branch h3").allTextContents();
  if (branchNames.join("|") !== "Start|Ballistics|Elemental|Maze|Combos") {
    throw Error("Expected three streamlined branches and no retired branch cards: " + branchNames.join(", "));
  }
  if (await tree.locator('[data-tech="headhunter"], [data-tech="beacon-lens"]').count()) {
    throw Error("Retired upgrades are still drawn in the graph");
  }
  const copy = await tree.locator('button[data-tech="fletching"] .tech-node-copy').textContent();
  if (!copy.startsWith("+10%") || !copy.includes("Bolt") || copy.length > 65) {
    throw Error("Fletching should use a compact stat line instead of a paragraph: " + copy);
  }
  const frostfire = await tree.locator('[data-tech="frostfire-grid"] .tech-node-prereq').textContent();
  if (!frostfire.includes("Cryoconductor") || !frostfire.includes("Surveying")) {
    throw Error("Frostfire Grid no longer shows both prerequisites");
  }
  const crossover = tree.locator('button[data-tech="focused-flak"]');
  const requirements = await crossover.locator(".tech-node-prereq").textContent();
  if (!requirements.includes("Flak Chaser") || !requirements.includes("Surveying")) {
    throw Error("Focused Flak no longer shows both cross-branch requirements");
  }
  // Isolate keyboard focus from any card underneath the current pointer.
  await page.mouse.move(15, 15);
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
  return "Desktop and mobile tech graph shows 12 nodes stemming from Foundations, concise stat lines and keyboard focus";
}
