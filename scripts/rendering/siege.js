(() => {
  'use strict';

  const { TILE, WIDTH, ellipse, polygon, strokePath, glow, painting, paintSprite } = window.FortRendering;

  function drawRoutes(ctx, routes, time) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const {points, count} of routes) {
      if (points.length < 2) continue;
      const line = points.map(({x, y}) => [x * TILE, y * TILE]);
      const width = Math.min(8, 3 + count * 0.45);
      strokePath(ctx, line, '#3b1c1390', width + 4);
      strokePath(ctx, line, '#e881467a', width);
      for (let i = 1; i < line.length; i++) {
        const [x, y] = line[i - 1];
        const dx = line[i][0] - x;
        const dy = line[i][1] - y;
        const t = 0.5 + Math.sin(time / 360 - i * 0.8) * 0.08;
        ctx.save();
        ctx.translate(x + dx * t, y + dy * t);
        ctx.rotate(Math.atan2(dy, dx));
        const arrow = [[-4, -6], [3, 0], [-4, 6]];
        strokePath(ctx, arrow, '#49201e', 6);
        strokePath(ctx, arrow, '#ffdd93', 3);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawSiegeAura(ctx, enemy, time) {
    const x = enemy.x * TILE;
    const y = enemy.y * TILE;
    if (enemy.kind === 'herald') {
      const radius = window.FortSimulation.ENEMY_TYPES.herald.auraRadius * TILE;
      ctx.save();
      glow(ctx, x, y, radius, '#e04d7904', '#ed6b9b26');
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.setLineDash([12, 6, 2, 6]);
      ctx.lineDashOffset = -time / 42;
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ff8db192';
      ctx.stroke();
      ctx.restore();
    }
    if (enemy.hasted) {
      const foot = y + 14 + Math.sin(time / 95 + enemy.id) * 2;
      for (const top of [foot, foot + 5]) {
        strokePath(ctx, [[x-7,top+4],[x,top],[x+7,top+4]], '#ff9cc7', 2.5);
      }
    }
  }

  function drawWarden(ctx, pulse) {
    const body = painting('brute');
    glow(ctx, 0, -19, 60 + pulse, '#fa652aa3');
    if (body) paintSprite(ctx, body, 0, 12, 100, 77);
    else ellipse(ctx, 0, -18, 30, 28, '#231c31');
    // Crown and visor sit above the overlapping plates of a tower shield.
    polygon(ctx, [[-19,-59],[-8,-48],[0,-65],[8,-48],[19,-59],[14,-35],[-14,-35]], '#773535', '#e7a95b', 2);
    polygon(ctx, [[-14,-38],[0,-42],[14,-38],[11,-26],[0,-19],[-11,-26]], '#221a2d', '#e9aa71', 2);
    strokePath(ctx, [[-9,-33],[0,-30],[9,-33]], '#ff692b', 4);
    strokePath(ctx, [[-8,-33],[0,-30],[8,-33]], '#fff495', 1.5);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      polygon(ctx, [[12,-26],[26,-39],[38,-32],[41,-17],[24,-11]], '#4b425e', '#be9467', 2);
      strokePath(ctx, [[21,-24],[27,-31],[36,-26]], '#f4c283', 2);
      ctx.restore();
    }
    polygon(ctx, [[-21,-20],[0,-26],[21,-20],[18,-3],[0,10],[-18,-3]], '#30263a', '#e09b57', 2);
    polygon(ctx, [[0,-22],[16,-17],[13,-6],[0,5]], '#66506b');
    polygon(ctx, [[-6,-10],[0,-19],[6,-10],[0,0]], '#fb6637', '#ffd270', 1.5);
  }

  function drawHerald(ctx, pulse) {
    const body = painting('prowler');
    glow(ctx, 0, -13, 40 + pulse, '#ed377ea8');
    if (body) paintSprite(ctx, body, 0, 8, 60, 48);
    polygon(ctx, [[-17,-23],[0,-39],[13,-23],[17,5],[0,-2],[-17,5]], '#7b2a57', '#f986a0', 1.5);
    polygon(ctx, [[0,-32],[8,-21],[0,-13],[-8,-21]], '#291834');
    ellipse(ctx, 0, -22, 4, 2, '#ffd5b8');
    strokePath(ctx, [[15,4],[20,-37]], '#ebba7f', 3);
    glow(ctx, 20, -37, 20 + pulse, '#ffadbc');
    polygon(ctx, [[13,-37],[20,-48],[27,-37],[20,-28]], '#ff74a0', '#ffe8ca', 1.5);
  }

  function drawSiegeEnemy(ctx, enemy, bob, pulse) {
    ctx.save();
    ctx.translate(enemy.x * TILE, enemy.y * TILE);
    ellipse(ctx, 0, 6, enemy.kind === 'warden' ? 35 : 18, 8, '#11111993');
    ctx.translate(0, bob);
    if (enemy.kind === 'warden') drawWarden(ctx, pulse);
    else drawHerald(ctx, pulse);
    ctx.restore();
  }

  function drawBossHealth(ctx, enemy) {
    const x = Math.max(42, Math.min(WIDTH - 42, enemy.x * TILE));
    const y = Math.max(8, enemy.y * TILE - 78);
    ctx.fillStyle = '#f7c27d';
    ctx.fillRect(x - 40, y - 2, 80, 10);
    ctx.fillStyle = '#290e21';
    ctx.fillRect(x - 39, y - 1, 78, 8);
    ctx.fillStyle = '#ff583b';
    ctx.fillRect(x - 38, y, 76 * enemy.hp / enemy.maxHp, 6);
    for (const offset of [-19, 0, 19]) {
      ctx.fillStyle = '#290e2180';
      ctx.fillRect(x + offset, y, 1.5, 6);
    }
  }

  Object.assign(window.FortRendering, { drawRoutes, drawSiegeAura, drawSiegeEnemy, drawBossHealth });
})();
