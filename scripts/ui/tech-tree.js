(() => {
  "use strict";

  const { TECH_TREE, getTechStatus, hasTechChoices, TECH_INTERVAL } = window.FortCore;
  const branches = {
    foundation: "Start",
    marksman: "Ballistics",
    artificer: "Elemental",
    architect: "Maze",
    crossover: "Combos"
  };
  const nodesById = new Map(TECH_TREE.map(node => [node.id, node]));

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
    const hud = elements["tech-status"];

    const title = element("h2", "", "Tech tree");
    title.id = "tech-title";
    const close = element("button", "", "Close (Esc)");
    close.id = "tech-close";
    close.type = "button";
    close.addEventListener("click", () => dialog.close());
    const heading = element("div", "tech-heading");
    heading.append(title, close);

    const milestone = element("strong", "tech-milestone");
    const learned = element("span");
    const totals = element("div", "tech-totals");
    totals.append(milestone, learned);
    const feedback = element("p", "tech-feedback");
    feedback.id = "tech-feedback";
    feedback.setAttribute("role", "status");
    const links = element("nav", "tech-links");
    links.setAttribute("aria-label", "Tech branches");
    const header = element("header", "tech-header");
    header.append(heading, totals, feedback, links);
    dialog.append(header);

    const cards = new Map();
    const branchLinks = new Map();

    function prerequisiteList(node) {
      if (!node.requires.length) return null;
      const prefix = node.requires.length < 2 ? "Requires: " : node.requiresAll ? "Requires all: " : "Requires one: ";
      const list = element("span", "tech-node-prereq");
      list.append(element("span", "tech-sr-only", prefix));
      if (node.branch !== "crossover") list.classList.add("tech-sr-only");
      list.id = "tech-prereq-" + node.id;
      for (const [index, id] of node.requires.entries()) {
        if (index > 0) list.append(node.requiresAll ? " + " : " / ");
        const prerequisite = nodesById.get(id);
        const requirement = element("span", "tech-requirement", prerequisite.label);
        requirement.dataset.branch = prerequisite.branch;
        list.append(requirement);
      }
      return list;
    }

    function card(node) {
      const button = element("button", "tech-node");
      button.type = "button";
      button.dataset.tech = node.id;
      const label = element("strong", "", node.label);
      const info = element("span", "tech-node-copy", node.info);
      const prereqs = prerequisiteList(node);
      const status = element("span", "tech-node-status");
      label.id = "tech-label-" + node.id;
      info.id = "tech-info-" + node.id;
      status.id = "tech-state-" + node.id;
      button.setAttribute("aria-labelledby", label.id);
      button.setAttribute("aria-describedby", [info, prereqs, status].filter(Boolean).map(item => item.id).join(" "));
      button.append(label, info);
      if (prereqs) button.append(prereqs);
      button.append(status);
      button.addEventListener("click", () => {
        if (!game.learnTech(node.id)) return;
        close.textContent = "Done (Esc)";
        feedback.textContent = node.label + " learned.";
        update();
      });
      cards.set(node.id, { button, status });
      return button;
    }

    const graph = element("div", "tech-graph");
    graph.tabIndex = 0;
    graph.setAttribute("role", "region");
    graph.setAttribute("aria-label", "Scrollable prerequisite graph");
    const map = element("div", "tech-map");
    const tiers = [...new Set(TECH_TREE.filter(node => !["foundation", "crossover"].includes(node.branch)).map(node => node.night))]
      .sort((a, b) => a - b);
    map.style.setProperty("--tier-count", tiers.length);
    const tierNames = ["Basics", "Focus", "Mastery"];
    const start = TECH_TREE.find(node => node.branch === "foundation");
    map.append(element("span", "tech-map-caption", "Start · N" + start.night));
    for (const [index, night] of tiers.entries()) {
      const caption = element("span", "tech-map-caption", (tierNames[index] ?? "Tier " + (index + 1)) + " · N" + night);
      caption.style.gridColumn = index + 2;
      map.append(caption);
    }
    const crossoverNight = Math.min(...TECH_TREE.filter(node => node.branch === "crossover").map(node => node.night));
    map.append(element("span", "tech-map-caption", "Combos · N" + crossoverNight + "+"));

    const branchCount = Object.keys(branches).length - 2;
    for (const [index, [branch, label]] of Object.entries(branches).entries()) {
      const nodes = TECH_TREE.filter(node => node.branch === branch);
      if (!nodes.length) continue;
      const section = element("section", "tech-branch");
      section.dataset.branch = branch;
      const crossover = branch === "crossover";
      const foundation = branch === "foundation";
      const side = crossover || foundation;
      section.style.gridRow = side ? "2 / span " + branchCount : index + 1;
      const name = element("h3", "", label);
      name.id = "tech-branch-" + branch;
      name.tabIndex = -1;
      section.setAttribute("aria-labelledby", name.id);
      section.append(name);

      const jump = element("button", "tech-link", label);
      jump.type = "button";
      jump.dataset.branch = branch;
      jump.addEventListener("click", () => {
        name.focus({ preventScroll: true });
        const bounds = section.getBoundingClientRect();
        const scroll = graph.getBoundingClientRect();
        graph.scrollTo({
          left: graph.scrollLeft + bounds.left - scroll.left - 8,
          top: side ? 0 : graph.scrollTop + bounds.top - scroll.top - 8
        });
      });
      links.append(jump);
      branchLinks.set(branch, jump);

      const path = element("div", "tech-path");
      if (side) {
        path.append(...nodes.map(card));
      } else {
        for (const night of tiers) {
          const column = element("div", "tech-tier");
          column.append(...nodes.filter(node => node.night === night).map(card));
          path.append(column);
        }
      }
      section.append(path);
      map.append(section);
    }
    graph.append(map);
    dialog.append(graph);
    const refreshEdges = window.FortTechMap.create(graph, map, cards, TECH_TREE);

    let previousState;
    let previousTech;

    function update(force = false) {
      const current = [state.wave, state.phase, state.techPending, state.tech.size].join("/");
      if (!force && previousState === current && previousTech === state.tech) return;
      previousState = current;
      previousTech = state.tech;

      const ready = state.phase === "day" && state.techPending;
      const next = state.wave + TECH_INTERVAL - 1 - (state.wave - 1) % TECH_INTERVAL;
      const complete = !hasTechChoices({ tech: state.tech, wave: Infinity });
      hud.textContent = ready ? "Pick ready" : complete ? "Complete" : "After N" + next;
      opener.classList.toggle("tech-ready", ready);
      if (!dialog.open) return;

      milestone.textContent = ready ? "Choose one upgrade"
        : complete ? "No choices remaining" : "Next draft: after night " + next;
      const shown = TECH_TREE.filter(node => state.tech.has(node.id)).length;
      const legacy = state.tech.size - shown;
      learned.textContent = shown + " learned" + (legacy ? " · " + legacy + " legacy" : "");
      if (legacy) learned.title = "Retired upgrades in this save still apply.";
      else learned.removeAttribute("title");
      const choices = new Map();
      for (const [id, { button, status }] of cards) {
        const reason = getTechStatus(state, id);
        button.dataset.status = state.tech.has(id) ? "learned" : reason === null ? "available" : "locked";
        button.setAttribute("aria-disabled", String(reason !== null));
        const shortReason = reason?.startsWith("Requires ") ? "Locked"
          : reason === "Available at the next tech draft" ? "Next draft" : reason;
        status.textContent = shortReason ?? "Learn";
        if (reason === null) {
          const { branch } = nodesById.get(id);
          choices.set(branch, (choices.get(branch) ?? 0) + 1);
        }
      }
      refreshEdges();
      for (const [branch, jump] of branchLinks) {
        const count = choices.get(branch) ?? 0;
        jump.dataset.choices = count > 0 ? String(count) : "";
        jump.setAttribute("aria-label", branches[branch] + (count ? `, ${count} available` : ""));
      }
    }

    function open() {
      if (dialog.open) return;
      close.textContent = "Close (Esc)";
      feedback.textContent = state.techPending
        ? "Your choice lasts for this run. Close the tree to inspect your fort."
        : "Earn a choice after every " + TECH_INTERVAL + " cleared nights.";
      dialog.showModal();
      graph.scrollTo({ top: 0, left: 0 });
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
