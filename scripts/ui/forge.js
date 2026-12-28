(() => {
  "use strict";
  const { BUILD_ITEMS, PATHS, MATERIALS, COLS, towerStats } = window.FortCore;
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

    function open(heading, preview) {
      controls.clear();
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
      body.append(node("p", "Defeat these enemies to collect materials automatically. Spend them on individual towers during the day."), deposits());
      const grid = node("div", "", "tower-catalog");
      for (const [kind, paths] of Object.entries(PATHS)) {
        const item = BUILD_ITEMS[kind];
        const entry = button("", () => inspect({ kind, level: 1 }, true));
        const label = node("div");
        label.append(node("strong", item.label), node("small", paths.a.label + " / " + paths.b.label));
        const { price, need } = availability(state, kind);
        entry.classList.toggle("unfunded", !!need);
        entry.append(art({ kind, level: 1 }), label, node("span", price));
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

    function inspect(structure, preview = false) {
      const { col, row, kind, level, path } = structure;
      const item = BUILD_ITEMS[kind];
      const branches = PATHS[kind];
      if (!branches) return;
      open(item.label, preview);
      const details = node("section", "", "forge-current");
      const summary = node("div");
      const name = path ? branches[path].label : "Unbound";
      summary.append(node("strong", `Rank ${ranks[level]} · ${name}`), node("p", item.description), node("small", stats(structure)));
      details.append(art(structure), summary);
      body.append(details);

      function spend(action) {
        if (!action()) return;
        close();
        refresh(null);
      }
      if (preview) {
        const { price, reason } = availability(state, kind);
        if (reason) details.classList.add("unfunded");
        summary.append(node("p", price + (reason ? " · " + reason : "")));
        if (state.phase === "day" && !reason) {
          const tool = elements["build-tools"].querySelector(`[data-tool="${kind}"]`);
          details.append(button("Select", () => { close(); tool.click(); }));
        }
      } else if (!preview && level < 3) {
        const cost = game.buildCost(col, row, "upgrade");
        const rank = button("", () => spend(() => game.build(col, row, "upgrade")), "u");
        const next = { ...structure, level: level + 1 };
        const upgrade = node("span");
        upgrade.append(node("strong", "Rank " + ranks[next.level] + " (u) · " + cost + " timber"),
          node("small", stats(next)));
        rank.className = "forge-rank";
        rank.append(art(next), upgrade);
        rank.disabled = cost === null || state.wood < cost;
        details.append(rank);
      } else if (!preview) details.append(node("strong", "Max rank"));
      body.append(deposits());
      body.append(node("p", path ? "This tower is bound to " + name + "." :
        "Choose one path at any rank. Timber upgrades keep your path. Salvage does not return materials."));
      const paths = node("div", "", "forge-paths");
      for (const [index, id] of ["a", "b"].entries()) {
        const branch = branches[id];
        const { cost, material } = branch;
        const afford = state.materials[material] >= cost;
        const key = String(index + 1);
        const active = id === path;
        const locked = !!path && !active;
        const card = preview || path ? node("div") : button("", () => spend(() => game.specialize(col, row, id)), key);
        if (!preview && !path) {
          card.disabled = !afford;
          card.classList.toggle("affordable", afford);
        }
        card.dataset.path = id;
        if (path) card.classList.add(active ? "bound" : "sealed");
        const letter = id.toUpperCase();
        const choice = active ? "Active path" : locked ? "Other path" : preview ? "Path " + letter :
          afford ? "Bind " + letter + " (" + key + ")" : "Need " + (cost - state.materials[material]) + " more";
        const info = node("div");
        info.append(node("strong", letter + " · " + branch.label), node("p", branch.info),
          badge(material, cost + " " + MATERIALS[material].label + " · " + choice));
        card.append(art({ ...structure, path: id }), info);
        paths.append(card);
      }
      body.append(paths);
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
