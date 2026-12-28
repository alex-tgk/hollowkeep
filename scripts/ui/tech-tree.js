(() => {
  "use strict";

  const { TECH_TREE, getTechStatus } = window.FortCore;
  const branches = {
    marksman: ["Marksman", "Bolt, Repeater and Skywatch"],
    artificer: ["Artificer", "Elemental towers and area damage"],
    architect: ["Architect", "Maze bends and tower coverage"]
  };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function create(game, elements) {
    const { state } = game;
    const dialog = elements["tech-tree"];
    const opener = elements["tech-open"];
    const hud = elements["tech-xp"];

    const title = element("h2", "", "Tech tree");
    title.id = "tech-title";
    const close = element("button", "", "Close (Esc)");
    close.id = "tech-close";
    close.type = "button";
    close.addEventListener("click", () => dialog.close());
    const heading = element("div", "tech-heading");
    heading.append(title, close);

    const budget = element("strong");
    budget.id = "tech-budget";
    const spent = element("span");
    const totals = element("div", "tech-totals");
    totals.append(budget, spent);
    const meter = element("meter", "tech-meter");
    meter.setAttribute("aria-label", "Share of earned XP spent");
    const feedback = element("p", "tech-feedback", "Earn XP at dawn. Choose one route through each fork.");
    feedback.id = "tech-feedback";
    feedback.setAttribute("role", "status");
    const header = element("header", "tech-header");
    header.append(heading, totals, meter, feedback);
    dialog.append(header);

    const cards = new Map();
    const graph = element("div", "tech-graph");
    for (const [branch, [label, summary]] of Object.entries(branches)) {
      const section = element("section", "tech-branch");
      section.dataset.branch = branch;
      const name = element("h3", "", label);
      name.id = "tech-branch-" + branch;
      section.setAttribute("aria-labelledby", name.id);
      section.append(name, element("p", "tech-branch-copy", summary));
      const path = element("div", "tech-path");
      for (const [position, node] of TECH_TREE.filter(node => node.branch === branch).entries()) {
        const button = element("button", "tech-node");
        button.type = "button";
        button.dataset.tech = node.id;
        button.dataset.position = position === 0 ? "root" : position === 3 ? "capstone" : "fork";
        const label = element("strong", "", node.label);
        const price = element("span", "tech-node-price", node.cost + " XP");
        const info = element("span", "tech-node-copy", node.info);
        const status = element("span", "tech-node-status");
        label.id = "tech-name-" + node.id;
        info.id = "tech-copy-" + node.id;
        price.id = "tech-price-" + node.id;
        status.id = "tech-status-" + node.id;
        button.setAttribute("aria-labelledby", label.id);
        button.setAttribute("aria-describedby", [info, price, status].map(item => item.id).join(" "));
        button.append(label, price, info, status);
        button.addEventListener("click", () => {
          if (getTechStatus(state, node.id) !== null || !game.learnTech(node.id)) return;
          feedback.textContent = node.label + " learned · −" + node.cost + " XP";
          update();
        });
        cards.set(node.id, { button, status });
        path.append(button);
      }
      section.append(path);
      graph.append(section);
    }
    dialog.append(graph);

    let previousXP;
    let previousWave;
    let previousPhase;
    let previousTech;
    let previousSize;

    function update(force = false) {
      if (!force && previousXP === state.xp && previousWave === state.wave &&
          previousPhase === state.phase && previousTech === state.tech && previousSize === state.tech.size) return;
      previousXP = state.xp;
      previousWave = state.wave;
      previousPhase = state.phase;
      previousTech = state.tech;
      previousSize = state.tech.size;

      const available = TECH_TREE.some(node => getTechStatus(state, node.id) === null);
      hud.textContent = state.xp + " XP";
      opener.classList.toggle("tech-ready", available);
      if (!dialog.open) return;

      const spentXP = TECH_TREE.reduce((total, node) => total + (state.tech.has(node.id) ? node.cost : 0), 0);
      budget.textContent = state.xp + " XP available";
      spent.textContent = spentXP + " XP invested";
      meter.max = Math.max(1, spentXP + state.xp);
      meter.value = spentXP;
      for (const [id, { button, status }] of cards) {
        const reason = getTechStatus(state, id);
        button.dataset.status = state.tech.has(id) ? "learned" : reason === null ? "available" : "locked";
        button.setAttribute("aria-disabled", String(reason !== null));
        status.textContent = reason ?? "Learn upgrade";
      }
    }

    function open() {
      if (dialog.open) return;
      feedback.textContent = state.phase === "day"
        ? "Earn XP at dawn. Choose one route through each fork."
        : "Browse the tree now. Spend XP at dawn.";
      dialog.showModal();
      update(true);
      close.focus({ preventScroll: true });
    }

    opener.addEventListener("click", open);
    dialog.addEventListener("close", () => opener.focus({ preventScroll: true }));
    dialog.addEventListener("keydown", event => {
      if (event.key !== "F2" || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
    });
    update();
    return { open, update };
  }

  window.FortTechTree = { create };
})();
