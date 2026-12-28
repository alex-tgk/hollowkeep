(() => {
  "use strict";

  function create(viewport, map, cards, catalog) {
    const canvas = document.createElement("canvas");
    canvas.className = "tech-edges";
    canvas.setAttribute("aria-hidden", "true");
    map.prepend(canvas);
    const ctx = canvas.getContext("2d");
    const edges = catalog.flatMap(node => node.requires.map(from => ({
      from, to: node.id, crossover: node.branch === "crossover"
    })));
    canvas.dataset.edgeCount = String(edges.length);

    let hovered;
    let focused;
    let frame = 0;

    function paint() {
      frame = 0;
      if (!map.offsetWidth) return;
      const width = map.clientWidth;
      const height = map.clientHeight;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
      }
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const origin = map.getBoundingClientRect();
      const keyboardFocused = focused && cards.get(focused).button.matches(":focus-visible");
      const selected = keyboardFocused ? focused : hovered || focused;
      const bounds = new Map();
      const connected = new Set();
      for (const [id, { button }] of cards) {
        const rect = button.getBoundingClientRect();
        bounds.set(id, {
          left: rect.left - origin.left, right: rect.right - origin.left,
          middle: rect.top - origin.top + rect.height / 2,
          color: getComputedStyle(button).getPropertyValue("--branch").trim()
        });
      }

      function draw({ from, to, crossover }, highlight) {
        const source = bounds.get(from);
        const target = bounds.get(to);
        const x = target.left - 4;
        const dx = x - source.right;
        const active = cards.get(from).button.dataset.status === "learned";
        ctx.globalAlpha = highlight ? .98 : selected ? .12 : active ? .72 : crossover ? .32 : .52;
        ctx.strokeStyle = ctx.fillStyle = source.color;
        ctx.lineWidth = highlight ? 2.5 : active ? 2 : 1.4;
        ctx.setLineDash(crossover && !highlight ? [4, 5] : []);
        ctx.beginPath();
        ctx.moveTo(source.right, source.middle);
        ctx.bezierCurveTo(source.right + dx * .42, source.middle,
          x - dx * .42, target.middle, x, target.middle);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, target.middle);
        ctx.lineTo(x - 6, target.middle - 3.5);
        ctx.lineTo(x - 6, target.middle + 3.5);
        ctx.fill();
      }

      for (const edge of edges) {
        if (selected === edge.from || selected === edge.to) {
          connected.add(edge.from);
          connected.add(edge.to);
        } else draw(edge, false);
      }
      for (const edge of edges) {
        if (selected === edge.from || selected === edge.to) draw(edge, true);
      }
      for (const [id, { button }] of cards) button.classList.toggle("tech-connected", connected.has(id));
    }

    function refresh() {
      if (!frame) frame = requestAnimationFrame(paint);
    }

    const pick = target => target?.closest?.(".tech-node")?.dataset.tech;
    function track(event, property) {
      const value = pick(event.type.endsWith("out") ? event.relatedTarget : event.target);
      if (property === "hover") {
        if (hovered === value) return;
        hovered = value;
      } else {
        if (focused === value) return;
        focused = value;
      }
      refresh();
    }
    for (const type of ["pointerover", "pointerout"]) viewport.addEventListener(type, event => track(event, "hover"));
    for (const type of ["focusin", "focusout"]) viewport.addEventListener(type, event => track(event, "focus"));
    new ResizeObserver(refresh).observe(map);
    return refresh;
  }

  window.FortTechMap = { create };
})();
