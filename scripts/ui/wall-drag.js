(() => {
  "use strict";

  const { COLS, wallStroke } = window.FortCore;
  const { point } = window.FortViewport;

  function createWallDrag(board, game, tilePlan, showFeedback, tap) {
    const { state } = game;
    const toggle = document.getElementById("two-tap");
    let tool, anchor, pointer, preview, endpoint;
    let awaitingEnd = false;
    let twoTap = false;
    let suppressClick = false;

    function clear() {
      anchor = pointer = preview = endpoint = null;
      awaitingEnd = false;
      toggle.textContent = "Two taps (j)";
    }

    function cancel() {
      if (!anchor) return;
      clear();
      showFeedback("");
    }

    function select(kind) {
      cancel();
      tool = kind;
      const brush = kind === "wall" || kind === "bulwark";
      board.classList.toggle("wall-brush", brush);
      toggle.hidden = !brush;
      window.FortViewport.setPan(false);
    }

    function switchMode() {
      cancel();
      twoTap = !twoTap;
      toggle.setAttribute("aria-pressed", twoTap);
      showFeedback(twoTap ? "Tap the first and last tiles. Esc cancels." : "Drag to draw a wall.");
    }
    toggle.addEventListener("click", switchMode);

    // Only project routes when the renderer needs a frame. Input never waits
    // for that frame, even if down and up arrive together.
    function getPreview() {
      if (!anchor || !endpoint) return null;
      const stroke = wallStroke(anchor, endpoint, preview?.axis);
      const last = stroke.tiles.at(-1);
      if (preview && preview.end.col === last.col && preview.end.row === last.row &&
          preview.base === state.routes) return preview;

      const walls = new Map(state.walls);
      let total = 0;
      const tiles = stroke.tiles.map(tile => {
        const plan = tilePlan(tile);
        const valid = plan.valid && total + plan.cost <= state.wood;
        if (valid) {
          total += plan.cost;
          walls.set(tile.row * COLS + tile.col, { ...tile, kind: plan.kind, hp: 1 });
        }
        return { ...tile, ...plan, valid };
      });
      preview = { axis: stroke.axis, end: last, base: state.routes, tiles, walls, routes: game.previewRoutes(walls) };
      showFeedback(`${tiles.filter(t => t.valid).length} of ${tiles.length} tiles · ${total} timber` +
        (awaitingEnd ? " · Tap to finish" : ""));
      return preview;
    }

    board.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      if (!board.classList.contains("wall-brush") || state.phase !== "day" ||
          (event.shiftKey && board.closest(".zoomed")) || board.closest(".panning")) return;
      const tile = point(board, event.clientX, event.clientY);
      if (!tile) return;
      event.preventDefault();
      suppressClick = true;
      pointer = event.pointerId;
      if (!awaitingEnd) anchor = tile;
      endpoint = tile;
      // Some browsers have already released a fast tap by the time the main
      // thread handles it. The window release listener still owns the stroke.
      try { board.setPointerCapture(pointer); } catch (error) {
        if (error.name !== "NotFoundError") throw error;
      }
    });

    window.addEventListener("pointermove", event => {
      if (event.pointerId === pointer || (awaitingEnd && event.target === board && event.pointerType !== "touch")) {
        endpoint = point(board, event.clientX, event.clientY, true);
      }
    }, true);

    window.addEventListener("pointerup", event => {
      if (event.pointerId !== pointer || !anchor) return;
      pointer = null;
      const last = point(board, event.clientX, event.clientY, true) ?? endpoint ?? anchor;
      const stroke = wallStroke(anchor, last, preview?.axis);
      if (stroke.tiles.length === 1 && twoTap && !awaitingEnd) {
        awaitingEnd = true;
        toggle.textContent = "Pick end (j)";
        endpoint = anchor;
        preview = null;
        return;
      }
      const single = stroke.tiles.length === 1;
      clear();
      if (single) return tap(last, event.pointerType);
      // The simulation checks occupancy and remaining timber in order. Never
      // depend on a prior pointermove, a rendered preview or a synthesized click.
      if (!game.buildRun(stroke.tiles, tool)) {
        return showFeedback("No room or timber for this wall.");
      }
      for (const { index } of state.buildHistory.at(-1)) {
        state.effects.push({ kind: "built", x: index % COLS + .5, y: Math.floor(index / COLS) + .5,
          life: .46, duration: .46 });
      }
      showFeedback(null);
    }, true);

    window.addEventListener("pointercancel", event => {
      if (event.pointerId === pointer) cancel();
    }, true);
    board.addEventListener("viewchange", cancel);
    board.addEventListener("click", event => {
      if (suppressClick) event.stopImmediatePropagation();
      suppressClick = false;
    }, true);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") cancel();
      if (event.key.toLowerCase() !== "j" || toggle.hidden || event.repeat || event.altKey ||
          event.ctrlKey || event.metaKey || state.phase !== "day" || document.querySelector("dialog[open]") ||
          event.target.matches?.("input, textarea, select")) return;
      event.preventDefault();
      switchMode();
    });
    window.addEventListener("blur", cancel);
    return { select, cancel, preview: getPreview };
  }

  window.FortWallDrag = { createWallDrag };
})();
