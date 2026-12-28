"use strict";

(() => {
  const { COLS, ROWS, BUILD_ITEMS } = window.FortCore;
  const { point } = window.FortViewport;
  const { FORT } = window.FortSimulation;
  const initialTile = { col: FORT.right - 2, row: FORT.bottom };
  const movement = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const shortcuts = { b: "wall", u: "bulwark", f: "frost", t: "tower", e: "ember", m: "mill", v: "upgrade", s: "salvage" };

  function createConstruction(board, palette, game, showFeedback) {
    const { state } = game;
    const cursor = { ...initialTile };
    let selectedTool = "wall";
    let hover = null;
    let usingKeyboard = false;

    const drag = window.FortWallDrag.createWallDrag(board, game, tilePlan, showFeedback);
    const descriptions = {
      upgrade: "Convert wood to stone for 4. Ward or weapon levels cost 6 / 10: +0.5 range and +50% base damage.",
      salvage: "Remove walls or buildings for half timber, rounded down. Wood walls refund nothing."
    };
    const workshop = document.querySelectorAll("#workshop [data-tool]");
    function selectTool(tool) {
      drag.select(tool);
      selectedTool = tool;
      document.getElementById("tool-info").textContent = descriptions[tool];
      for (const button of [...palette.children, ...workshop]) {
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
        const bonus = kind === "tower" && state.research.has("eagle") ? 1.5 : 0;
        const range = BUILD_ITEMS[kind]?.range ? BUILD_ITEMS[kind].range + (structure?.level ?? 0) * 0.5 + bonus : 0;
        return { action: selectedTool, kind, cost, range, valid: cost !== null && cost <= state.wood };
      }
      const repairing = wall && (selectedTool === "wall" || selectedTool === wall.kind);
      const kind = repairing ? wall.kind : selectedTool;
      const action = repairing ? "repair" : "build";
      const range = kind === "tower" && state.research.has("eagle") ? BUILD_ITEMS.tower.range + 1.5 : undefined;
      return { action, kind, cost, range, valid: cost !== null && cost <= state.wood };
    }

    function tileFeedback(tile, { action, kind, cost }) {
      if (cost === null) {
        if (action === "salvage") return "Select a wall, weapon, ward or mill.";
        if (action === "upgrade") return "Select a wooden wall, weapon or ward below level 3.";
        if (tile.col === state.beacon.col && tile.row === state.beacon.row) {
          return "The beacon occupies this tile.";
        }
        if (action === "repair") return "This wall is already at full strength.";
        const index = tile.row * COLS + tile.col;
        if (state.terrain.has(index)) return "Natural barriers block building and ground troops.";
        if (state.structures.has(index) || state.walls.get(index)?.hp) return "This tile is occupied.";
        if (kind === "mill") {
          const mills = [...state.structures.values()].filter(item => item.kind === "mill");
          if (mills.length >= BUILD_ITEMS.mill.limit) return "Timber mill limit reached.";
        }
        if (kind === "tower") return `Keep towers at least ${BUILD_ITEMS.tower.spacing} tiles apart and off enemy entrances.`;
        return "Enemy entrances must stay clear.";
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
      const plan = tilePlan(tile);
      const placed = plan.valid && game.build(tile.col, tile.row, selectedTool);
      showFeedback(placed ? null : tileFeedback(tile, plan));
    }

    function chooseTool(kind, keyboard) {
      selectTool(kind);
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
      const label = kind === "wall" ? "Build" : item.label;
      const description = kind === "wall"
        ? `Palisade or repair (${item.repairCost}–${BUILD_ITEMS.bulwark.repairCost} timber)`
        : item.description;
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
      palette.append(button);
    }
    for (const button of workshop) {
      button.addEventListener("click", event => chooseTool(button.dataset.tool, event.detail === 0));
    }
    selectTool(selectedTool);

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

    board.addEventListener("click", event => {
      if (state.phase !== "day") return;
      const tile = point(board, event.clientX, event.clientY);
      if (!tile) return;
      usingKeyboard = false;
      hover = event.pointerType === "touch" ? null : tile;
      cursor.col = tile.col;
      cursor.row = tile.row;
      place(tile);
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
      if (cached?.base === state.routes && cached.index === index && cached.tool === selectedTool) {
        return cached.plan;
      }
      const plan = { ...hover, ...tilePlan(hover) };
      if (plan.valid && BUILD_ITEMS[plan.kind]?.hp) {
        const walls = new Map(state.walls);
        if (plan.action === "salvage") walls.delete(index);
        else walls.set(index, { hp: 1, kind: plan.kind });
        plan.walls = walls;
        plan.routes = game.previewRoutes(walls);
      }
      cached = { base: state.routes, index, tool: selectedTool, plan };
      return plan;
    }

    function reset() {
      Object.assign(cursor, initialTile);
      hover = null;
      usingKeyboard = false;
      selectTool("wall");
    }

    return { preview, reset, cancelDrag: drag.cancel };
  }

  window.FortConstruction = { createConstruction };
})();
