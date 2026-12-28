(() => {
  "use strict";

  const { WIDTH, HEIGHT, COLS, ROWS } = window.FortRendering;
  const viewport = document.getElementById("map-viewport");
  const board = document.getElementById("battlefield");
  const zoom = document.getElementById("zoom");
  const pan = document.getElementById("pan");
  function setPan(enabled) {
    viewport.classList.toggle("panning", enabled);
    pan.setAttribute("aria-pressed", enabled);
  }
  pan.addEventListener("click", () => setPan(!viewport.classList.contains("panning")));
  board.width = WIDTH;
  board.height = HEIGHT;
  viewport.style.setProperty("--map-ratio", WIDTH + " / " + HEIGHT);

  function zoomed() {
    return viewport.classList.contains("zoomed");
  }

  function setZoom(enabled) {
    viewport.classList.toggle("zoomed", enabled);
    pan.hidden = !enabled;
    setPan(false);
    zoom.setAttribute("aria-pressed", enabled);
    zoom.textContent = enabled ? "Fit map (q)" : "Zoom (q)";
    if (enabled) {
      viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
      viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
    }
  }

  function reveal({ col, row }) {
    if (!zoomed()) return;
    const width = board.clientWidth / COLS;
    const height = board.clientHeight / ROWS;
    const x = col * width;
    const y = row * height;
    if (x < viewport.scrollLeft) viewport.scrollLeft = x;
    if (y < viewport.scrollTop) viewport.scrollTop = y;
    if (x + width > viewport.scrollLeft + viewport.clientWidth) {
      viewport.scrollLeft = x + width - viewport.clientWidth;
    }
    if (y + height > viewport.scrollTop + viewport.clientHeight) {
      viewport.scrollTop = y + height - viewport.clientHeight;
    }
  }

  zoom.addEventListener("click", () => setZoom(!zoomed()));
  // Touch devices pan natively. On desktop distinguish a drag from a build click.
  let origin;
  let dragged = false;
  board.addEventListener("pointerdown", event => {
    dragged = false;
    if (!zoomed() || event.pointerType !== "mouse" || event.button !== 0) return;
    if (board.classList.contains("wall-brush") && document.body.dataset.phase === "day" &&
        !event.shiftKey && !viewport.classList.contains("panning")) return;
    origin = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener("pointermove", event => {
    if (!origin) return;
    const dx = origin.x - event.clientX;
    const dy = origin.y - event.clientY;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    viewport.scrollLeft = origin.left + dx;
    viewport.scrollTop = origin.top + dy;
  });
  board.addEventListener("lostpointercapture", () => { origin = null; });
  board.addEventListener("click", event => {
    if (dragged || viewport.classList.contains("panning")) event.stopImmediatePropagation();
    dragged = false;
  }, true);

  window.FortViewport = { setZoom, setPan, reveal };
})();
