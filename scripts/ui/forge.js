(() => {
  "use strict";
  const { BUILD_ITEMS, PATHS, MATERIALS, COLS, UPGRADE_COSTS, towerStats, isRetiredTower } = window.FortCore;
  const { availability } = window.FortAvailability;
  const { badge, sources, ids } = window.FortMaterials;
  const ranks = ["", "I", "II", "III"];

  function node(tag, text, cls) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }

  function art({ kind, level, path }) {
    const canvas = node("canvas");
    canvas.width = canvas.height = 180;
    canvas.setAttribute("aria-hidden", "true");
    window.FortToolArt.draw(canvas, kind, level, path);
    return canvas;
  }

  function create(game, elements, refresh) {
    const { state } = game;
    const { forge, stockpile } = elements;
    const body = elements["forge-body"];
    const title = elements["forge-title"];
    const back = elements["forge-back"];
    const close = () => forge.close();
    const counter = window.FortMaterials.createCounter(stockpile, state);
    const controls = new Map();

    function button(label, action, key) {
      const el = node("button", label);
      el.type = "button";
      el.addEventListener("click", action);
      if (key) {
        controls.set(key, el);
        el.setAttribute("aria-keyshortcuts", key);
      }
      return el;
    }

    function open(heading, preview, cell) {
      controls.clear();
      if (cell === undefined) delete forge.dataset.towerCell;
      else forge.dataset.towerCell = String(cell);
      back.hidden = !preview;
      title.textContent = heading;
      body.replaceChildren();
      if (!forge.open) forge.showModal();
      forge.scrollTop = 0;
      elements["forge-exit"].focus({ preventScroll: true });
    }

    function deposits() {
      const inventory = node("div", "", "forge-stock");
      for (const id of ids) {
        const item = node("div");
        item.append(badge(id, state.materials[id] + " " + MATERIALS[id].label), node("small", sources(id)));
        inventory.append(item);
      }
      return inventory;
    }

    function catalog() {
      open("Tower arsenal", false);
      body.append(node("p", "Towers unlock by surviving nights and cost timber to build. Spend materials from enemies on specialties."), deposits());
      const grid = node("div", "", "tower-catalog");
      for (const [kind, paths] of Object.entries(PATHS)) {
        if (isRetiredTower(kind)) continue;
        const item = BUILD_ITEMS[kind];
        const entry = button("", () => inspect({ kind, level: 1 }, true));
        const label = node("div");
        label.append(node("strong", item.label), node("small", paths.a.label + " / " + paths.b.label));
        const { price, need, locked, night } = availability(state, kind);
        entry.classList.toggle("unfunded", !!need);
        entry.append(art({ kind, level: 1 }), label, node("span", locked ? "From N" + night : price));
        if (need) entry.title = need;
        grid.append(entry);
      }
      body.append(grid, node("p", "Towers block ground troops. Leave a gap: a breached tower shuts down until dawn. Click a placed tower to upgrade it."));
    }

    function stats(structure) {
      const { damage, range, interval } = towerStats(structure, state);
      const round = n => Number(n.toFixed(2));
      const attack = damage ? `${round(damage)} damage · ${round(interval)}s cooldown · ` : "";
      return attack + round(range) + " range";
    }

    function showPreview(structure, summary, details) {
      const { kind } = structure;
      const { price, reason } = availability(state, kind);
      summary.append(node("p", [price, reason].filter(Boolean).join(" · ")));
      if (reason) details.classList.add("unfunded");
      if (state.phase === "day" && !reason) {
        const tool = elements["build-tools"].querySelector(`[data-tool="${kind}"]`);
        details.append(button("Select build tool", () => { close(); tool.click(); }));
      }
      body.append(node("h3", "Specialty paths · preview"));
      const paths = node("div", "", "forge-paths");
      for (const [id, path] of Object.entries(PATHS[kind])) {
        const card = node("div");
        const info = node("div");
        info.append(node("strong", path.label), node("p", path.info),
          badge(path.material, path.cost + " " + MATERIALS[path.material].label));
        card.append(art({ ...structure, path: id }), info);
        paths.append(card);
      }
      body.append(paths);
    }

    function promotions(structure) {
      const { col, row, kind, level, path } = structure;
      const nextLevel = Math.min(ranks.length - 1, level + 1);
      const timber = UPGRADE_COSTS[level - 1] ?? 0;
      const choices = [];
      if (timber) choices.push({ key: "u", label: `Promote to Rank ${ranks[nextLevel]} (u)` });
      if (!path) {
        for (const [index, id] of ["a", "b"].entries()) {
          const branch = PATHS[kind][id];
          const key = String(index + 1);
          const prefix = timber ? "Rank " + ranks[nextLevel] + " · " : "Bind ";
          choices.push({ key, label: prefix + branch.label + " (" + key + ")", id, branch });
        }
      }
      if (!choices.length) return;

      const section = node("section", "", "forge-promotion-panel");
      const heading = node("div", "", "forge-promotion-heading");
      heading.append(node("h3", timber ? "Promote tower" : "Bind a specialty"));
      const budget = node("div", "", "forge-budget");
      if (timber) budget.append(node("span", state.wood + " timber"));
      const materials = new Set(choices.flatMap(choice => choice.branch ? [choice.branch.material] : []));
      for (const material of materials) budget.append(badge(material, state.materials[material] + " " + MATERIALS[material].label));
      heading.append(budget);
      const cards = node("div", "", "forge-promotions");
      section.append(heading, cards);

      for (const { key, label, id, branch } of choices) {
        const card = button("", () => {
          if (!game.promote(col, row, id)) return;
          close();
          refresh(null);
        }, key);
        card.dataset.promotion = id ?? "plain";
        const next = { ...structure, level: nextLevel, path: id ?? path };
        const cost = node("span", "", "forge-promotion-cost");
        const missing = [];
        if (timber) {
          cost.append(node("span", timber + " timber"));
          if (state.wood < timber) missing.push((timber - state.wood) + " timber");
        }
        if (branch) {
          const material = MATERIALS[branch.material].label;
          cost.append(badge(branch.material, branch.cost + " " + material));
          if (state.materials[branch.material] < branch.cost) missing.push((branch.cost - state.materials[branch.material]) + " " + material);
        }
        const reason = state.phase !== "day" ? "Available at dawn" : missing.length ? "Need " + missing.join(" + ") + " more" : "";
        card.disabled = !!reason;
        card.append(art(next), node("strong", label), cost, node("small", stats(next)));
        if (branch) card.append(node("span", branch.info, "forge-specialty"));
        if (reason) card.append(node("span", reason, "forge-shortfall"));
        cards.append(card);
      }
      body.append(section);
    }

    function inspect(structure, preview = false) {
      if (!structure) return;
      const { col, row, kind, level, path } = structure;
      const branches = PATHS[kind];
      if (!branches || isRetiredTower(kind)) return;
      const name = preview ? BUILD_ITEMS[kind].label + " preview" : BUILD_ITEMS[kind].label;
      open(name, preview, preview ? undefined : row * COLS + col);
      const details = node("section", "", "forge-current");
      const summary = node("div");
      const specialty = path ? " · " + branches[path].label : "";
      summary.append(node("strong", "Rank " + ranks[level] + specialty), node("small", stats(structure)));
      if (preview) summary.append(node("p", BUILD_ITEMS[kind].description));
      details.append(art(structure), summary);
      body.append(details);
      if (preview) showPreview(structure, summary, details);
      else promotions(structure);
    }

    forge.addEventListener("keydown", event => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
      const control = controls.get(event.key.toLowerCase());
      if (control) {
        event.preventDefault();
        event.stopPropagation();
        control.click();
      }
    });
    elements["forge-exit"].addEventListener("click", close);
    back.addEventListener("click", catalog);
    stockpile.addEventListener("click", catalog);
    return { counter, inspect: tile => inspect(state.structures.get(tile.row * COLS + tile.col)) };
  }
  window.FortForge = { create };
})();
