(() => {
  'use strict';

  const { COLS, ROWS, TILE, WIDTH, HEIGHT, polygon, glow,
    palettes, paintTerrain, getTerrain, drawGrid, drawMists, drawAtmosphere, sceneryTime,
    wallSpans, paintPalisade, drawTimberStake, drawBulwark, drawWall,
    decorations, drawDecoration, drawBeacon, drawStructure, drawEnemy, drawEffects,
    drawRoutes, drawSiegeAura, drawBossHealth } = window.FortRendering;

  function drawApproaches(ctx, approaches) {
    for (const {col, row, count} of approaches) {
      const x = (col + 0.5) * TILE;
      const y = (row + 0.5) * TILE;
      glow(ctx, x, y, 34, '#e58a5360');
      polygon(ctx, [[x,y-18],[x+18,y],[x,y+18],[x-18,y]], '#33262ae8', '#e69b62', 1.5);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillStyle = '#ffe0b2';
      ctx.fillText(count, x, y + 0.5);
    }
  }

  function drawHover(ctx, hover, state, time) {
    const {col, row, kind, action, valid} = hover;
    const colors = { build: '#c8f3d3', repair: '#ffd793', upgrade: '#84e9ff', salvage: '#ffb687' };
    const color = valid ? colors[action] : '#f2b49c';
    const left = col * TILE + 2.5;
    const top = row * TILE + 2.5;
    const size = TILE - 5;
    ctx.fillStyle = color + '29';
    ctx.fillRect(left, top, size, size);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 3]);
    ctx.strokeRect(left, top, size, size);
    ctx.setLineDash([]);
    if (valid && (action === 'build' || action === 'upgrade')) {
      ctx.save();
      ctx.globalAlpha = 0.52;
      const centerX = (col + 0.5) * TILE;
      const centerY = (row + 0.5) * TILE + 4;
      const range = hover.range ?? window.FortCore.BUILD_ITEMS[kind]?.range;
      if (range > 0) {
        ctx.strokeStyle = kind === 'ember' ? '#ffb879' : '#a4f2eb';
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(centerX, centerY - 4, range * TILE, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (action === 'upgrade') {
        ctx.restore();
        return;
      }
      if (kind === 'bulwark') {
        drawBulwark(ctx, centerX, centerY, false, wallSpans(col, row, state.walls));
      } else if (kind !== 'wall') drawStructure(ctx, {col, row, kind}, false, time);
      else {
        const spans = wallSpans(col, row, state.walls);
        ctx.filter = 'sepia(1) hue-rotate(82deg) saturate(1.5) brightness(1.4)';
        if (!paintPalisade(ctx, centerX, centerY, spans, false)) {
          ctx.filter = 'none';
          drawTimberStake(ctx, centerX, centerY, 32, false, false, '#88deb7');
          for (const [dx, dy] of spans) {
            for (let distance = 7; distance <= 25; distance += 9) {
              drawTimberStake(ctx, centerX + dx * distance, centerY + dy * distance, 24, false, false, '#88deb7');
            }
          }
        }
      }
      ctx.restore();
    }
  }

  function draw(target, state, hover, time = 0) {
    const ctx = typeof target.getContext === 'function' ? target.getContext('2d') : target;
    const night = state.phase !== 'day';
    time = sceneryTime(time);
    ctx.save();
    ctx.setTransform(ctx.canvas.width / WIDTH, 0, 0, ctx.canvas.height / HEIGHT, 0, 0);
    const painted = paintTerrain(ctx, night);
    if (!painted) ctx.drawImage(getTerrain(night), 0, 0);
    if (night) drawMists(ctx, time);
    drawAtmosphere(ctx, state, time);
    drawGrid(ctx, night ? palettes.night : palettes.day, night, painted);
    const {beacon, walls, enemies, structures, approaches} = state;
    if (!night && state.showRoutes) drawRoutes(ctx, state.routes, time);
    for (const enemy of enemies) drawSiegeAura(ctx, enemy, time);
    const items = [
      {y: beacon.row + 0.5, render: () => drawBeacon(ctx, beacon, time, night)},
      ...decorations.map((item) => ({
        y: item.row + 0.85,
        render: () => drawDecoration(ctx, item, walls, structures, night, hover, time),
      })),
      ...Array.from(walls.values(), (wall) => ({
        y: wall.row + 0.55,
        render: () => drawWall(ctx, wall, walls, night, beacon, time),
      })),
      ...Array.from(structures?.values() ?? [], (structure) => ({
        y: structure.row + (structure.kind === 'frost' ? 0.02 : 0.6),
        render: () => drawStructure(ctx, structure, night, time),
      })),
      ...enemies.map((enemy) => ({y: enemy.y, render: () => drawEnemy(ctx, enemy, time)})),
    ];
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.render();
    drawEffects(ctx, state.effects);
    for (const enemy of enemies) {
      if (enemy.kind === 'warden') drawBossHealth(ctx, enemy);
    }
    if (!night && approaches) drawApproaches(ctx, approaches);
    if (hover && !night) {
      if (hover.tiles) {
        for (const tile of hover.tiles) drawHover(ctx, tile, hover, time);
      } else {
        drawHover(ctx, hover, state, time);
      }
    }
    ctx.restore();
  }

  function point(canvas, clientX, clientY) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return null;
    const x = (clientX - bounds.left) / bounds.width * COLS;
    const y = (clientY - bounds.top) / bounds.height * ROWS;
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return null;
    return {x, y, col: Math.floor(x), row: Math.floor(y)};
  }

  window.FortMap = {draw, point};
})();
