(() => {
  'use strict';

  const { TILE, WIDTH, ellipse, polygon, strokePath, painting, paintSprite, magic } = window.FortRendering;
  const { halo, glint, ring, reduced } = magic;
  const { ENEMY_TYPES, COLS } = window.FortSimulation;
  const eliteColors = { swift: '#ff984e', armored: '#ffd860', rime: '#6af1ff', frenzied: '#ff4a60' };

  function drawEliteCrown(ctx, enemy, time) {
    const color = eliteColors[enemy.elite];
    if (!color) return;
    const x = enemy.x * TILE;
    const support = enemy.kind === 'shieldbearer' || enemy.kind === 'necromancer';
    const lift = support ? 82 : enemy.kind === 'runner' || enemy.kind === 'prowler' ? 54 : 71;
    const y = Math.max(14, enemy.y * TILE - lift + Math.sin(time / 310 + enemy.id) * 2);
    ctx.save();
    ctx.translate(x, y);
    halo(ctx, 0, 0, 26, color);
    polygon(ctx, [[-14,-8],[-6,-2],[0,-12],[6,-2],[14,-8],[10,6],[-10,6]], color, '#211428', 2.5);
    strokePath(ctx, [[-9,4],[9,4]], '#ffefc9', 2);
    polygon(ctx, [[-4,-1],[0,-7],[4,-1],[0,3]], '#531831');
    glint(ctx, 0, -1, 3, 4);
    ctx.restore();
  }

  function telegraph(ctx, enemy, x, y) {
    // Stationary attackers keep their heading and count down between strikes.
    if (!enemy.direction || enemy.destination !== null || !enemy.attackDelay || !enemy.steps) return;
    const interval = ENEMY_TYPES[enemy.kind].interval * (enemy.elite === 'frenzied' ? 0.5 : 1);
    const charge = reduced?.matches ? 0.65 : 1 - enemy.attackDelay / interval;
    ctx.save();
    ctx.translate(x, y);
    const vertical = Math.abs(enemy.direction) === COLS;
    ctx.rotate(vertical ? Math.sign(enemy.direction) * Math.PI / 2 : enemy.direction < 0 ? Math.PI : 0);
    ctx.globalAlpha *= 0.4 + charge * 0.58;
    halo(ctx, TILE, 0, 23 + charge * 20, '#ff492c');
    for (let i = 0; i < 2; i++) {
      const tip = 34 + charge * 12 + i * 10;
      strokePath(ctx, [[tip-9,-10],[tip,0],[tip-9,10]], '#ffe797', 3);
    }
    ctx.restore();
  }

  function drawSiegeAura(ctx, enemy, time) {
    const x = enemy.x * TILE;
    const y = enemy.y * TILE;
    telegraph(ctx, enemy, x, y);
    if (enemy.kind === 'shieldbearer' || enemy.kind === 'necromancer') {
      window.FortRendering.supportAura(ctx, enemy, time);
    }
    const elite = eliteColors[enemy.elite];
    if (elite) {
      halo(ctx, x, y, 47, elite, 28);
      ring(ctx, x, y + 5, 27, elite, 2, 0.45);
    }
    if (enemy.kind === 'herald') {
      const radius = ENEMY_TYPES.herald.auraRadius * TILE;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time / 4600);
      ring(ctx, 0, 0, radius - 7, '#ff739446', 2);
      ctx.setLineDash([16, 6, 2, 6]);
      ring(ctx, 0, 0, radius, '#ff95ba9d', 2.5);
      ctx.setLineDash([]);
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        polygon(ctx, [[-4,radius],[0,radius-13],[4,radius],[0,radius+4]], '#ff9cbadc');
      }
      ctx.restore();
    }
    if (enemy.hasted) {
      const foot = y + 14 + Math.sin(time / 95 + enemy.id) * 2;
      for (const top of [foot, foot + 5]) {
        strokePath(ctx, [[x-7,top+4],[x,top],[x+7,top+4]], '#ff9cc7', 2.5);
      }
    }
  }

  function drawWarden(ctx, pulse, wounded) {
    const body = painting('brute');
    const fire = wounded ? '#ff3825' : '#ff772e';
    halo(ctx, 0, -26, 81 + pulse, fire);
    if (body) paintSprite(ctx, body, 0, 12, 112, 87);
    // Mirrored horn pauldrons with light escaping between overlapping plates.
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.scale(side, 1);
      polygon(ctx, [[15,-21],[34,-51],[45,-69],[44,-43],[35,-22]], '#4b2339', '#ffbe72', 2);
      polygon(ctx, [[12,-23],[29,-44],[44,-34],[47,-15],[24,-8]], '#40384d', '#e6a660', 2);
      polygon(ctx, [[16,-24],[30,-40],[42,-31],[28,-33]], '#95829a');
      strokePath(ctx, [[26,-17],[38,-23],[43,-21]], fire, 3);
      polygon(ctx, [[21,-13],[43,-15],[46,2],[30,10],[17,4]], '#412837', '#d6985a', 2);
      strokePath(ctx, [[32,-6],[35,5]], '#f79c55', 2);
      if (wounded) glint(ctx, 33, -32, 11, 19 + pulse, '#ffb336');
      ctx.restore();
    }
    polygon(ctx, [[-23,-65],[-10,-52],[0,-73],[10,-52],[23,-65],[15,-36],[-15,-36]], '#782f35', '#ffd473', 2);
    polygon(ctx, [[-6,-46],[0,-63],[6,-46],[0,-41]], '#ff9b38');
    polygon(ctx, [[-16,-40],[0,-46],[16,-40],[12,-25],[0,-18],[-12,-25]], '#201729', '#e9aa71', 2);
    halo(ctx, 0, -33, 25, fire, 11);
    strokePath(ctx, [[-11,-35],[0,-31],[11,-35]], '#fff795', 3);
    polygon(ctx, [[-24,-22],[0,-28],[24,-22],[19,-2],[0,12],[-19,-2]], '#30263a', '#fbb25d', 3);
    polygon(ctx, [[0,-24],[20,-20],[15,-5],[0,7]], '#68516b');
    polygon(ctx, [[-10,-11],[0,-24],[10,-11],[0,4]], '#8b241f', '#ffb948', 1.5);
    halo(ctx, 0, -10, 25 + pulse, fire);
    glint(ctx, 0, -10, 9, 12 + pulse, '#fff1ae');
  }

  function drawHerald(ctx, pulse) {
    const body = painting('prowler');
    halo(ctx, 0, -13, 44 + pulse, '#ed377e');
    if (body) paintSprite(ctx, body, 0, 8, 60, 48);
    polygon(ctx, [[-17,-23],[0,-42],[13,-23],[17,5],[0,-2],[-17,5]], '#7b2a57', '#f986a0', 1.5);
    polygon(ctx, [[-13,-21],[0,-36],[8,-21],[0,-13]], '#291834');
    polygon(ctx, [[-16,0],[-8,-17],[-5,-10],[1,-3]], '#c55078');
    strokePath(ctx, [[-6,-22],[1,-20],[4,-23]], '#ffdeb6', 2.5);
    strokePath(ctx, [[15,4],[20,-37]], '#ebba7f', 3);
    halo(ctx, 20, -37, 22 + pulse, '#ff4a94');
    polygon(ctx, [[13,-37],[20,-48],[27,-37],[20,-28]], '#ff74a0', '#ffe8ca', 1.5);
    glint(ctx, 20, -37, 13, 9);
  }

  function drawSiegeEnemy(ctx, enemy, bob, pulse) {
    ctx.save();
    ctx.translate(enemy.x * TILE, enemy.y * TILE + bob);
    if (enemy.kind === 'warden') drawWarden(ctx, pulse, enemy.hp < enemy.maxHp * 0.4);
    else drawHerald(ctx, pulse);
    ctx.restore();
  }

  function drawBossHealth(ctx, enemy) {
    const x = Math.max(55, Math.min(WIDTH - 55, enemy.x * TILE));
    const y = Math.max(13, enemy.y * TILE - 88);
    const hp = 90 * enemy.hp / enemy.maxHp;
    polygon(ctx, [[x-53,y],[x-46,y-7],[x+46,y-7],[x+53,y],[x+46,y+7],[x-46,y+7]], '#341525', '#ffce7a', 2);
    ctx.fillStyle = '#ed472e';
    ctx.fillRect(x - 45, y - 4, hp, 8);
    ctx.fillStyle = '#ff9f67';
    ctx.fillRect(x - 45, y - 4, hp, 2);
    for (const offset of [-22.5, 0, 22.5]) {
      ctx.fillStyle = '#290e2180';
      ctx.fillRect(x + offset, y - 4, 1.5, 8);
    }
    if (enemy.guard > 0) {
      ctx.fillStyle = '#84dcff';
      ctx.fillRect(x - 45, y - 12, 90 * enemy.guard / 60, 4);
    }
  }

  Object.assign(window.FortRendering, { drawEliteCrown, drawSiegeAura, drawSiegeEnemy, drawBossHealth });
})();
