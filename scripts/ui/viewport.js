(() => {
  "use strict";

  const { WIDTH, HEIGHT, TILE, COLS, ROWS } = window.FortRendering;
  const viewport = document.getElementById("map-viewport");
  const board = document.getElementById("battlefield");
  const zoom = document.getElementById("zoom");
  const pan = document.getElementById("pan");
  const camera = { x: 0, y: 0, width: WIDTH, height: HEIGHT };
  let activePointer;
  let scale = 1;
  let frameWidth;
  let frameHeight;
  const clamp = (value, max) => Math.max(0, Math.min(max, value));
  viewport.style.setProperty("--map-ratio", WIDTH + " / " + HEIGHT);

  const minimap = document.createElement("canvas");
  minimap.id = "minimap";
  minimap.style.aspectRatio = COLS + " / " + ROWS;
  minimap.width = COLS * 6;
  minimap.height = ROWS * 6;
  minimap.hidden = true;
  minimap.title = "Click or drag to move the view";
  minimap.setAttribute("aria-label", "Battlefield overview");
  const dock = document.getElementById("overview-dock");

  function placeOverview() {
    const docked = dock.offsetWidth > 0;
    const container = docked ? dock : viewport;
    if (minimap.parentNode !== container) container.append(minimap);
    minimap.hidden = !docked && scale === 1;
  }

  const controls = document.createElement("div");
  controls.id = "camera-controls";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "Map zoom");
  controls.innerHTML = `
    <button type="button" aria-label="Zoom out" aria-keyshortcuts="-" title="Zoom out (-)">−</button>
    <span>100%</span>
    <button type="button" aria-label="Zoom in" aria-keyshortcuts="+" title="Zoom in (+)">+</button>`;
  zoom.after(controls);
  const [minus, level, plus] = controls.children;

  function move(x, y, notify = true) {
    camera.x = clamp(x, WIDTH - camera.width);
    camera.y = clamp(y, HEIGHT - camera.height);
    // Swap corners at the edge so that every tile remains accessible.
    const space = WIDTH - camera.width;
    controls.classList.toggle("east", camera.x < Math.min(2 * TILE, space / 3));
    if (activePointer === undefined) {
      minimap.classList.toggle("west", space - camera.x < Math.min(2 * TILE, space / 3));
    }
    if (notify) board.dispatchEvent(new Event("viewchange"));
  }

  function point(canvas, clientX, clientY, clip = false) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const x = (clientX - bounds.left) / bounds.width;
    const y = (clientY - bounds.top) / bounds.height;
    if (!clip && (x < 0 || x >= 1 || y < 0 || y >= 1)) return null;
    const col = (camera.x + clamp(x, 0.999999) * camera.width) / TILE;
    const row = (camera.y + clamp(y, 0.999999) * camera.height) / TILE;
    return { x: col, y: row, col: Math.floor(col), row: Math.floor(row) };
  }

  function setPan(enabled) {
    viewport.classList.toggle("panning", enabled);
    pan.setAttribute("aria-pressed", enabled);
  }

  function magnify(requested, x = 0.5, y = 0.5, notify = true) {
    scale = Math.max(1, Math.min(4, requested));
    const anchorX = camera.x + x * camera.width;
    const anchorY = camera.y + y * camera.height;
    // Preserve square tiles, including fractional pixels at responsive widths.
    const frame = viewport.getBoundingClientRect();
    frameWidth = viewport.clientWidth;
    frameHeight = viewport.clientHeight;
    const ratio = frame.height ? Math.max(WIDTH / HEIGHT, frame.width / frame.height) : WIDTH / HEIGHT;
    camera.height = HEIGHT / scale;
    camera.width = Math.min(WIDTH, camera.height * ratio);
    board.style.width = Math.min(100, 100 * camera.width / (camera.height * ratio)) + "%";
    move(anchorX - x * camera.width, anchorY - y * camera.height, notify);
    const enabled = scale > 1;
    minus.disabled = !enabled;
    plus.disabled = scale === 4;
    level.textContent = Math.round(scale * 100) + "%";
    if (enabled !== viewport.contains(controls)) {
      if (enabled) viewport.append(controls);
      else zoom.after(controls);
    }
    if (!enabled) setPan(false);
    viewport.classList.toggle("zoomed", enabled);
    pan.hidden = !enabled;
    placeOverview();
    zoom.setAttribute("aria-pressed", enabled);
    zoom.textContent = enabled ? "Fit map (q)" : "Zoom (q)";
  }

  function centerFort() {
    magnify(1);
    move((WIDTH - camera.width) / 2, (HEIGHT - camera.height) / 2);
  }
  minus.disabled = true;
  minus.addEventListener("click", () => magnify(scale - 0.25));
  plus.addEventListener("click", () => magnify(scale + 0.25));
  document.addEventListener("keydown", event => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
        event.isComposing || event.target.isContentEditable ||
        event.target.matches?.("input, textarea, select") || document.querySelector("dialog[open]")) return;
    if (event.key === "+" || event.key === "=") plus.click();
    else if (event.key === "-") minus.click();
    else return;
    event.preventDefault();
  });
  zoom.addEventListener("click", () => scale === 1 ? magnify(1.75) : centerFort());
  pan.addEventListener("click", () => setPan(!viewport.classList.contains("panning")));
  board.addEventListener("wheel", event => {
    if (event.ctrlKey || event.metaKey || !event.deltaY) return;
    if (scale === 1 && event.deltaY > 0) return;
    event.preventDefault();
    if (event.buttons) return;
    const bounds = board.getBoundingClientRect();
    const delta = event.deltaY * (event.deltaMode ? 32 : 1);
    const requested = scale * Math.exp(-delta * 0.003);
    magnify(requested,
      (event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
  }, { passive: false });

  function reveal({ col, row }) {
    if (scale === 1) return;
    const x = (col + 0.5) * TILE;
    const y = (row + 0.5) * TILE;
    const rect = board.getBoundingClientRect();
    const px = rect.left + (x - camera.x) * rect.width / camera.width;
    const py = rect.top + (y - camera.y) * rect.height / camera.height;
    const covered = [controls, minimap].some(overlay => {
      const bounds = overlay.getBoundingClientRect();
      return px >= bounds.left && px < bounds.right && py >= bounds.top && py < bounds.bottom;
    });
    if (covered || x < camera.x + TILE || y < camera.y + TILE ||
        x > camera.x + camera.width - TILE || y > camera.y + camera.height - TILE) {
      move(x - camera.width / 2, y - camera.height / 2, false);
    }
  }

  let origin;
  let dragged = false;
  board.addEventListener("pointerdown", event => {
    dragged = false;
    if (scale === 1 || !event.isPrimary || event.button > 1) return;
    if (event.button === 0 && !event.shiftKey && board.classList.contains("wall-brush") &&
        document.body.dataset.phase === "day" && !viewport.classList.contains("panning")) return;
    origin = { id: event.pointerId, x: event.clientX, y: event.clientY, left: camera.x, top: camera.y };
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener("pointermove", event => {
    if (origin?.id !== event.pointerId) return;
    const dx = origin.x - event.clientX;
    const dy = origin.y - event.clientY;
    if (!dragged && Math.hypot(dx, dy) < 5) return;
    dragged = true;
    move(origin.left + dx * camera.width / board.clientWidth, origin.top + dy * camera.height / board.clientHeight);
  });
  board.addEventListener("lostpointercapture", () => { origin = null; });
  board.addEventListener("click", event => {
    if (dragged || viewport.classList.contains("panning")) event.stopImmediatePropagation();
    dragged = false;
  }, true);

  function navigate(event) {
    if (event.pointerId !== activePointer) return;
    const bounds = minimap.getBoundingClientRect();
    move((event.clientX - bounds.left) / bounds.width * WIDTH - camera.width / 2,
      (event.clientY - bounds.top) / bounds.height * HEIGHT - camera.height / 2);
  }
  minimap.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    activePointer = event.pointerId;
    minimap.setPointerCapture(activePointer);
    navigate(event);
  });
  minimap.addEventListener("pointermove", navigate);
  minimap.addEventListener("lostpointercapture", () => {
    activePointer = undefined;
    move(camera.x, camera.y);
  });

  function update(state, hover) {
    // A reflow isn't a pan or zoom command. Keep captured wall strokes alive
    // and project their next endpoint through the resized viewport.
    if (frameWidth !== viewport.clientWidth || frameHeight !== viewport.clientHeight) magnify(scale, .5, .5, false);
    // Stay below the canvas pixel budget on large high-density displays.
    const ratio = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(10000000 / (board.clientWidth * board.clientHeight)));
    const width = Math.round(board.clientWidth * ratio);
    const height = Math.round(board.clientHeight * ratio);
    if (board.width !== width) board.width = width;
    if (board.height !== height) board.height = height;
    if (!minimap.hidden) window.FortMinimap.drawOverview(minimap, camera, state, hover);
    return camera;
  }

  window.FortViewport = { centerFort, setPan, reveal, point, update };
})();
