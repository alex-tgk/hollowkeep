"use strict";

(() => {
  const { COLS, ROWS, BUILD_ITEMS, isUtilityKind, SIGNAL_RADIUS } = window.FortCore;
  const { availability } = window.FortAvailability;
  const { point } = window.FortViewport;
  const { FORT, PATHS, towerStats } = window.FortSimulation;
  const initialTile = { col: FORT.right - 2, row: FORT.bottom };
  const movement = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const shortcuts = {
    b: "wall", u: "bulwark", m: "mill",
    t: "tower", f: "frost", e: "ember",
    d: "storm",
    i: "prism", y: "sky", x: "repeater",
    6: "snare", 7: "signal", 8: "waystone",
    v: "upgrade", s: "salvage"
  };
  const names = { wall: "Build", mill: "Mill", tower: "Bolt", frost: "Frost", ember: "Ember", storm: "Storm" };

  function createConstruction(board, palette, game, showFeedback, inspect) {
    const utility = document.getElementById("utility-tools");
    const { state } = game;
    const cursor = { ...initialTile };
    let selectedTool = "wall";
    let hover = null;
    let usingKeyboard = false;

    const drag = window.FortWallDrag.createWallDrag(board, game, tilePlan, showFeedback, tap);
    const descriptions = {
      upgrade: "Click a tower to raise its rank or bind a path. Wooden walls convert to stone for 4 timber.",
      salvage: "Recover half the timber, rounded down. Bound materials are lost."
    };
    const workshop = document.querySelectorAll("#workshop [data-tool]");
    const lockedSalvage = "Expert: salvage is disabled. Undo (z) still works until dusk.";
    function selectTool(tool) {
      drag.select(tool);
      selectedTool = tool;
      document.getElementById("tool-info").textContent = descriptions[tool];
      for (const button of [...palette.children, ...utility.children, ...workshop]) {
        button.setAttribute("aria-pressed", button.dataset.tool === tool);
      }
    }

    function tilePlan({ col, row }) {
      const index = row * COLS + col;
      const wall = state.walls.get(index);
      const cost = game.buildCost(col, row, selectedTool);
      if (wall?.kind === "wall" && (selectedTool === "upgrade" || selectedTool === "bulwark")) {
        return { action: "build", kind: "bulwark", cost, valid: cost !== null && cost <= state.wood };
      }
      if (selectedTool === "upgrade" || selectedTool === "salvage") {
        const structure = state.structures.get(index);
        const kind = structure?.kind ?? wall?.kind;
        if (selectedTool === "upgrade" && PATHS[kind]) {
          const { range } = towerStats(structure, state);
          return { action: selectedTool, kind, cost, range, valid: true };
        }
        return { action: selectedTool, kind, cost, valid: cost !== null && cost <= state.wood };
      }
      const repairing = wall && (selectedTool === "wall" || selectedTool === wall.kind);
      const kind = repairing ? wall.kind : selectedTool;
      const action = repairing ? "repair" : "build";
      const range = kind === "signal" ? SIGNAL_RADIUS
        : PATHS[kind] ? towerStats({ kind, col, row, level: 1 }, state).range : undefined;
      return { action, kind, cost, range, valid: game.canBuild(col, row, selectedTool) };
    }

    function tileFeedback(tile, { action, kind, cost }) {
      const tower = state.structures.get(tile.row * COLS + tile.col);
      if (action !== "salvage" && PATHS[tower?.kind]) {
        const name = tower.path ? PATHS[tower.kind][tower.path].label : BUILD_ITEMS[tower.kind].label;
        return `${name} · Rank ${tower.level} · Enter to inspect`;
      }
      if (action !== "salvage" && isUtilityKind(tower?.kind)) return descriptions[tower.kind];
      if (action === "build" && PATHS[kind]) {
        const access = availability(state, kind);
        if (access.locked) return access.reason;
      }
      if (cost === null) {
        const index = tile.row * COLS + tile.col;
        const wall = state.walls.get(index);
        if (state.expert && wall && wall.hp < wall.maxHp) {
          return "Expert: damaged walls cannot be repaired or replaced.";
        }
        if (action === "salvage") return "Select a wall or building.";
        if (action === "upgrade") return "Select a wooden wall, weapon or ward.";
        if (tile.col === state.beacon.col && tile.row === state.beacon.row) {
          return "The beacon occupies this tile.";
        }
        if (action === "repair") return "This wall is already at full strength.";
        if (state.terrain.has(index)) return "Natural barriers block building and ground troops.";
        if (state.structures.has(index) || wall?.hp) return "This tile is occupied.";
        const item = BUILD_ITEMS[kind];
        if (item?.limit) {
          const count = [...state.structures.values()].filter(structure => structure.kind === kind).length;
          if (count >= item.limit) return `${item.label} limit reached (${item.limit}).`;
        }
        return "Enemy entrances must stay clear.";
      }
      if (action === "build" && (PATHS[kind] || isUtilityKind(kind))) {
        const { price, reason } = availability(state, kind);
        return reason || `Place ${BUILD_ITEMS[kind].label} · ${price}`;
      }
      if (cost > state.wood) return "Not enough timber.";
      if (action === "salvage") return `Salvage ${BUILD_ITEMS[kind].label} · +${-cost} timber`;
      const verb = { repair: "Repair", build: "Place", upgrade: "Upgrade" }[action];
      return `${verb} ${BUILD_ITEMS[kind].label} · ${cost} timber`;
    }

    function describeCursor() {
      window.FortViewport.reveal(cursor);
      showFeedback(`Column ${cursor.col + 1}, row ${cursor.row + 1}. ${tileFeedback(cursor, tilePlan(cursor))}`);
    }

    function place(tile) {
      const structure = state.structures.get(tile.row * COLS + tile.col);
      if (selectedTool !== "salvage" && PATHS[structure?.kind]) return inspect(tile);
      const plan = tilePlan(tile);
      const placed = plan.valid && game.build(tile.col, tile.row, selectedTool);
      showFeedback(placed ? null : tileFeedback(tile, plan));
    }

    function chooseTool(kind, keyboard) {
      if (state.expert && kind === "salvage") return showFeedback(lockedSalvage);
      selectTool(kind);
      if (PATHS[kind] || isUtilityKind(kind)) {
        const { reason } = availability(state, kind);
        if (reason) {
          showFeedback(reason);
          document.getElementById("tool-info").textContent = BUILD_ITEMS[kind].label + " · " + reason;
          return;
        }
      }
      if (!keyboard) {
        showFeedback("");
        return;
      }
      if (hover) {
        cursor.col = hover.col;
        cursor.row = hover.row;
      }
      usingKeyboard = true;
      hover = cursor;
      board.focus();
      describeCursor();
    }

    for (const [key, kind] of Object.entries(shortcuts)) {
      if (!BUILD_ITEMS[kind]) continue;
      const item = BUILD_ITEMS[kind];
      const label = names[kind] ?? item.label;
      const description = kind === "wall"
        ? `Palisade or repair (${item.repairCost}–${BUILD_ITEMS.bulwark.repairCost} timber)`
        : item.label + " · " + item.description + (PATHS[kind] ? " · " + availability(state, kind).price : "");
      descriptions[kind] = description;
      const button = document.createElement("button");
      button.title = description;
      button.type = "button";
      button.className = "tool";
      button.dataset.tool = kind;
      button.setAttribute("aria-keyshortcuts", key);
      button.innerHTML = `
        <span class="tool-icon" aria-hidden="true"><canvas width="72" height="72"></canvas></span>
        <span class="tool-copy"><strong>${label} (${key})</strong></span>
        <span class="tool-cost" aria-label="${item.cost} timber">${item.cost}</span>`;
      window.FortToolArt.draw(button.querySelector("canvas"), kind);
      button.addEventListener("click", event => chooseTool(kind, event.detail === 0));
      (isUtilityKind(kind) ? utility : palette).append(button);
    }
    for (const button of workshop) {
      button.addEventListener("click", event => chooseTool(button.dataset.tool, event.detail === 0));
    }
    const standard = { ...descriptions };
    const salvage = document.querySelector('#workshop [data-tool="salvage"]');
    function applyRules() {
      salvage.disabled = state.expert;
      salvage.title = state.expert ? lockedSalvage : standard.salvage;
      descriptions.wall = state.expert ? "Palisade · Expert: no salvage or repairs." : standard.wall;
      descriptions.bulwark = state.expert ? "Route troops and Wisps. Replaces intact palisades." : standard.bulwark;
      descriptions.upgrade = state.expert ? "Upgrade a tower or an intact palisade." : standard.upgrade;
      for (const kind of ["wall", "bulwark"]) {
        palette.querySelector(`[data-tool="${kind}"]`).title = descriptions[kind];
      }
      selectTool("wall");
    }
    applyRules();

    document.addEventListener("keydown", event => {
      if (state.phase !== "day" || document.querySelector("dialog[open]") || event.defaultPrevented || event.repeat || event.isComposing ||
          event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
      const kind = shortcuts[event.key.toLowerCase()];
      if (!kind || event.target.isContentEditable || event.target.matches?.("input, textarea, select")) return;
      event.preventDefault();
      chooseTool(kind, true);
    });

    board.addEventListener("pointermove", event => {
      if (state.phase !== "day" || event.pointerType === "touch") return;
      usingKeyboard = false;
      hover = point(board, event.clientX, event.clientY);
    });

    board.addEventListener("viewchange", () => {
      if (!usingKeyboard) hover = null;
    });

    board.addEventListener("pointerleave", () => {
      if (!usingKeyboard) hover = null;
    });

    function tap(tile, pointerType) {
      usingKeyboard = false;
      hover = pointerType === "touch" ? null : tile;
      cursor.col = tile.col;
      cursor.row = tile.row;
      place(tile);
    }

    board.addEventListener("click", event => {
      if (state.phase !== "day") return;
      const tile = point(board, event.clientX, event.clientY);
      if (tile) tap(tile, event.pointerType);
    });

    board.addEventListener("focus", () => {
      if (state.phase === "day" && board.matches(":focus-visible")) {
        usingKeyboard = true;
        hover = cursor;
        describeCursor();
      }
    });

    board.addEventListener("blur", () => {
      if (usingKeyboard) hover = null;
    });

    board.addEventListener("keydown", event => {
      if (state.phase !== "day" || event.altKey || event.metaKey || event.ctrlKey) return;
      const delta = movement[event.key];
      if (!delta && event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      usingKeyboard = true;
      hover = cursor;
      if (delta) {
        cursor.col = Math.max(0, Math.min(COLS - 1, cursor.col + delta[0]));
        cursor.row = Math.max(0, Math.min(ROWS - 1, cursor.row + delta[1]));
        describeCursor();
      } else if (!event.repeat) {
        place(cursor);
      }
    });

    let cached;
    function preview() {
      if (state.phase !== "day" || board.closest(".panning")) return null;
      const stroke = drag.preview();
      if (stroke || !hover) return stroke;
      const index = hover.row * COLS + hover.col;
      if (cached?.base === state.routes && cached.index === index && cached.tool === selectedTool &&
          cached.techCount === state.tech.size && cached.researchCount === state.research.size) {
        return cached.plan;
      }
      const placed = state.structures.get(index);
      const plan = selectedTool !== "salvage" && PATHS[placed?.kind]
        ? { ...hover, action: "upgrade", kind: placed.kind, range: towerStats(placed, state).range, valid: true }
        : selectedTool !== "salvage" && placed?.kind === "signal"
          ? { ...hover, action: "inspect", kind: "signal", range: SIGNAL_RADIUS, valid: true }
          : { ...hover, ...tilePlan(hover) };
      if (plan.valid && BUILD_ITEMS[plan.kind]?.hp) {
        const walls = new Map(state.walls);
        if (plan.action === "salvage") walls.delete(index);
        else walls.set(index, { hp: 1, kind: plan.kind });
        plan.walls = walls;
        plan.routes = game.previewRoutes(walls);
      }
      if (plan.valid && PATHS[plan.kind] && ["build", "salvage"].includes(plan.action)) {
        const structures = new Map(state.structures);
        if (plan.action === "salvage") structures.delete(index);
        else structures.set(index, { kind: plan.kind });
        plan.routes = game.previewRoutes(state.walls, structures);
        plan.structures = structures;
      }
      cached = { base: state.routes, index, tool: selectedTool, techCount: state.tech.size, researchCount: state.research.size, plan };
      return plan;
    }

    function reset() {
      Object.assign(cursor, initialTile);
      hover = null;
      usingKeyboard = false;
      applyRules();
    }

    const refreshCosts = window.FortAvailability.create(palette, state);
    const refreshUtility = window.FortAvailability.create(utility, state);
    function update() {
      refreshCosts(selectedTool);
      refreshUtility(selectedTool);
    }
    function aim(tile) {
      Object.assign(cursor, { col: tile.col, row: tile.row });
      usingKeyboard = true;
      hover = cursor;
      window.FortViewport.reveal(cursor);
      board.focus({ preventScroll: true });
      describeCursor();
    }
    return { preview, reset, aim, place, update, cancelDrag: drag.cancel };
  }

  window.FortConstruction = { createConstruction };
})();
