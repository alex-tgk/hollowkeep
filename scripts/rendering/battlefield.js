(() => {
  'use strict';

  const { TILE, WIDTH, HEIGHT,
    palettes, drawGeography, drawGrid, watchLight, drawMists, drawAtmosphere, sceneryTime,
    wallSpans, paintPalisade, drawTimberStake, drawBulwark, drawWall,
    decorations, drawDecoration, drawBeacon, drawStructure, drawEnemy, drawEffects, isGroundUtility,
    drawRoutes, drawFlightRoutes, drawApproaches, drawBreachWarnings, drawEliteCrown, drawSiegeAura, drawBossHealth } = window.FortRendering;

  const wholeMap = { x: 0, y: 0, width: WIDTH, height: HEIGHT };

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

  function draw(target, state, hover, time = 0, camera = wholeMap) {
    const ctx = typeof target.getContext === 'function' ? target.getContext('2d') : target;
    const night = state.phase !== 'day';
    time = sceneryTime(time);
    ctx.save();
    const sx = ctx.canvas.width / camera.width;
    const sy = ctx.canvas.height / camera.height;
    ctx.setTransform(sx, 0, 0, sy, -camera.x * sx, -camera.y * sy);
    const { act } = window.FortSimulation.campaignAct(state.wave);
    const painted = drawGeography(ctx, state.terrain, night, time, camera, act);
    if (night) drawMists(ctx, time);
    drawAtmosphere(ctx, state, time, act);
    drawGrid(ctx, night ? palettes.night : palettes.day, night, painted);
    const {beacon, walls, enemies, structures, approaches} = state;
    const routes = hover?.routes ?? state.routes;
    const showRoutes = !night && state.showRoutes;
    if (showRoutes) {
      const roads = routes.filter(route => !route.flying);
      drawRoutes(ctx, roads, time, state.mission.guard);
      if (state.fortress) window.FortRendering.strongholdPlan(ctx, state, roads, hover, time);
    }
    if (!showRoutes) drawApproaches(ctx, approaches, time, night, sx);
    const visible = ({ col, row }) =>
      (col + 2) * TILE > camera.x && (col - 1) * TILE < camera.x + camera.width &&
      (row + 2) * TILE > camera.y && (row - 1) * TILE < camera.y + camera.height;
    const visibleStructures = Array.from(structures?.values() ?? []).filter(visible);
    for (const utility of visibleStructures) {
      if (isGroundUtility(utility.kind)) drawStructure(ctx, utility, night, time);
    }
    for (const enemy of enemies) drawSiegeAura(ctx, enemy, time);
    const items = [
      {y: beacon.row + 0.5, render: () => drawBeacon(ctx, state, time, night, hover)},
      ...decorations.map((item) => ({
        y: item.row + 0.85,
        render: () => drawDecoration(ctx, item, walls, structures, night, hover, time),
      })),
      ...Array.from(walls.values()).filter(visible).map((wall) => ({
        y: wall.row + 0.55,
        render: () => drawWall(ctx, wall, walls, night, beacon, time),
      })),
      ...visibleStructures.filter(structure => !isGroundUtility(structure.kind)).map((structure) => ({
        y: structure.row + (structure.kind === 'frost' ? 0.02 : 0.6),
        render: () => drawStructure(ctx, structure, night, time),
      })),
      ...enemies.map((enemy) => ({y: enemy.y, render: () => drawEnemy(ctx, enemy, time)})),
    ];
    items.sort((a, b) => a.y - b.y);
    for (const item of items) item.render();
    drawEffects(ctx, state.effects);
    window.FortMaterials.drawLoot(ctx, state.effects);
    for (const enemy of enemies) {
      if (enemy.kind === 'warden') drawBossHealth(ctx, enemy);
      else if (enemy.elite) drawEliteCrown(ctx, enemy, time);
    }
    watchLight(ctx, state, time, camera, act);
    if (hover && !night) {
      if (hover.tiles) {
        for (const tile of hover.tiles) drawHover(ctx, tile, hover, time);
      } else {
        drawHover(ctx, hover, state, time);
      }
    }
    if (showRoutes) {
      drawFlightRoutes(ctx, routes, time);
      drawApproaches(ctx, approaches, time, night, sx);
      drawBreachWarnings(ctx, routes, time);
    }
    ctx.restore();
  }

  window.FortMap = { draw };
})();
