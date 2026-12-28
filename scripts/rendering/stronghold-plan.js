(() => {
  "use strict";
  const { TILE, ellipse } = window.FortRendering;
  const { COLS, PATHS, findRelays } = window.FortSimulation;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let lastRoutes, lastTile, network;

  function relayNetwork(ctx, state, hover, time) {
    const projected = hover?.valid && hover.action === "build" && PATHS[hover.kind];
    const tile = hover?.structures ? hover.col + COLS * hover.row : undefined;
    // Placement, undo and salvage all replace the projected route list.
    const routes = hover?.routes ?? state.routes;
    if (lastRoutes !== routes || tile !== lastTile) {
      network = findRelays(hover?.structures ? { structures: hover.structures } : state);
      lastRoutes = routes;
      lastTile = tile;
    }
    ctx.save();
    ctx.lineCap = "round";
    for (const chain of network) {
      const a = chain.at(-2);
      const b = chain.at(-1);
      const potential = projected && chain.some(p => p.col === hover.col && p.row === hover.row);
      ctx.beginPath();
      ctx.moveTo(a.x * TILE, a.y * TILE);
      ctx.lineTo(b.x * TILE, b.y * TILE);
      ctx.strokeStyle = "#102765b5";
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.setLineDash([10, 9]);
      ctx.lineDashOffset = motion.matches ? 0 : -time / 32;
      ctx.strokeStyle = potential ? "#92ffbb" : "#ffedac";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.setLineDash([]);
      ellipse(ctx, b.x * TILE, b.y * TILE, 26, 14, "#ffce4930");
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function iceBends(ctx, routes) {
    const marked = new Set();
    for (const route of routes) {
      for (const { x, y } of route.bends) {
        const tile = x + y * COLS;
        if (marked.has(tile)) continue;
        marked.add(tile);
        ctx.save();
        ctx.translate(x * TILE, y * TILE);
        ellipse(ctx, 0, 0, 15, 15, "#133456");
        ctx.strokeStyle = "#8cfbff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          ctx.moveTo(0, 0);
          ctx.lineTo(0, 12);
          ctx.moveTo(-3, 6);
          ctx.lineTo(0, 9);
          ctx.lineTo(3, 6);
          ctx.rotate(Math.PI / 3);
        }
        ctx.strokeStyle = "#afffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  window.FortRendering.strongholdPlan = (ctx, state, routes, hover, time) => {
    if (state.fortress === "citadel") relayNetwork(ctx, state, hover, time);
    else iceBends(ctx, routes);
  };
})();
