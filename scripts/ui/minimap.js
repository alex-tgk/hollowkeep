(() => {
  "use strict";

  const { TILE, COLS, ROWS } = window.FortRendering;

  function drawOverview(minimap, camera, state, hover) {
    const ctx = minimap.getContext("2d");
    ctx.setTransform(6, 0, 0, 6, 0, 0);
    ctx.fillStyle = "#535537";
    ctx.fillRect(0, 0, COLS, ROWS);
    const colors = { water: "#35798a", rock: "#91816b", forest: "#233b2d" };
    for (const [index, kind] of state.terrain) {
      ctx.fillStyle = colors[kind];
      ctx.fillRect(index % COLS, Math.floor(index / COLS), 1, 1);
    }
    const routes = hover?.routes ?? state.routes;
    if (state.showRoutes) {
      for (const route of routes) {
        if (route.flying) continue;
        ctx.strokeStyle = route.breaches ? "#fc8a66" : "#e9bb73";
        ctx.lineWidth = 0.55;
        ctx.beginPath();
        for (const { x, y } of route.points) ctx.lineTo(x, y);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#eddbac";
    for (const [index, wall] of hover?.walls ?? state.walls) {
      if (wall.hp > 0) ctx.fillRect(index % COLS, Math.floor(index / COLS), 1, 1);
    }
    ctx.fillStyle = "#86f6eb";
    for (const { col, row } of state.structures.values()) ctx.fillRect(col, row, 1, 1);
    if (state.showRoutes) {
      ctx.save();
      ctx.setLineDash([.72,.5]);
      ctx.translate(-.28,-.28);
      for (const route of routes) {
        if (!route.flying) continue;
        ctx.beginPath();
        for (const { x, y } of route.points) ctx.lineTo(x, y);
        ctx.lineWidth = .58;
        ctx.strokeStyle = "#321853";
        ctx.stroke();
        ctx.lineWidth = .32;
        ctx.strokeStyle = route.breaches ? "#ffa5b0" : "#ecc4ff";
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.fillStyle = "#ff633e";
    for (const { x, y } of state.enemies) ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    ctx.fillStyle = "#ffe27a";
    ctx.fillRect(state.beacon.col - 0.6, state.beacon.row - 0.6, 2.2, 2.2);

    ctx.fillStyle = "#08122577";
    ctx.beginPath();
    ctx.rect(0, 0, COLS, ROWS);
    ctx.rect(camera.x / TILE, camera.y / TILE, camera.width / TILE, camera.height / TILE);
    ctx.fill("evenodd");
    ctx.strokeStyle = "#fff3bf";
    ctx.lineWidth = 0.62;
    ctx.strokeRect(camera.x / TILE, camera.y / TILE, camera.width / TILE, camera.height / TILE);
  }

  window.FortMinimap = { drawOverview };
})();
