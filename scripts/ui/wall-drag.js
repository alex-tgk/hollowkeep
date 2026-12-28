(() => {
  "use strict";

  const { COLS } = window.FortCore;

  function createWallDrag(board, game, tilePlan, showFeedback) {
    const { state } = game;
    let tool;
    let start;
    let preview;
    let suppressClick = false;

    function cancel() {
      if (start) {
        suppressClick = true;
        showFeedback("");
      }
      start = null;
      preview = null;
    }

    function select(kind) {
      cancel();
      tool = kind;
      board.classList.toggle("wall-brush", kind === "wall" || kind === "bulwark");
      window.FortViewport.setPan(false);
    }

    function update(event) {
      const end = window.FortViewport.point(board, event.clientX, event.clientY, true);
      if (!end) return;
      const dx = end.col - start.col;
      const dy = end.row - start.row;
      const horizontal = Math.abs(dx) >= Math.abs(dy);
      const length = Math.max(Math.abs(dx), Math.abs(dy));
      if (!length && !preview) return;

      // Recompute from the anchor so dragging back shortens the same run.
      const walls = new Map(state.walls);
      const tiles = [];
      let total = 0;
      let count = 0;
      for (let step = 0; step <= length; step++) {
        const tile = {
          col: start.col + (horizontal ? step * Math.sign(dx) : 0),
          row: start.row + (horizontal ? 0 : step * Math.sign(dy))
        };
        const plan = tilePlan(tile);
        const valid = plan.valid && total + plan.cost <= state.wood;
        tiles.push({ ...tile, ...plan, valid });
        if (!valid) continue;
        count++;
        total += plan.cost;
        walls.set(tile.row * COLS + tile.col, { ...tile, kind: plan.kind, hp: 1 });
      }
      preview = { tiles, walls, routes: game.previewRoutes(walls) };
      showFeedback(`${count} of ${tiles.length} tiles · ${total} timber`);
    }

    board.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      suppressClick = false;
      if (!board.classList.contains("wall-brush") || state.phase !== "day" ||
          event.shiftKey || board.closest(".panning")) return;
      const tile = window.FortViewport.point(board, event.clientX, event.clientY);
      if (!tile) return;
      start = { ...tile, pointerId: event.pointerId };
      board.setPointerCapture(event.pointerId);
    });
    board.addEventListener("pointermove", event => {
      if (start?.pointerId === event.pointerId) update(event);
    });
    board.addEventListener("pointerup", event => {
      if (start?.pointerId !== event.pointerId) return;
      update(event);
      start = null;
      if (!preview) return;
      suppressClick = true;
      const tiles = preview.tiles.filter(tile => tile.valid);
      preview = null;
      showFeedback(game.buildRun(tiles, tool) ? null : "No available tiles within budget.");
    });
    board.addEventListener("lostpointercapture", event => {
      if (start?.pointerId === event.pointerId) cancel();
    });
    board.addEventListener("viewchange", cancel);
    board.addEventListener("click", event => {
      if (suppressClick) event.stopImmediatePropagation();
      suppressClick = false;
    }, true);
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") cancel();
    });
    window.addEventListener("blur", cancel);

    return { select, cancel, preview: () => preview };
  }

  window.FortWallDrag = { createWallDrag };
})();
