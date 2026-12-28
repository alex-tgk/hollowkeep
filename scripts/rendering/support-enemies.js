(() => {
  'use strict';

  const { TILE, ellipse, polygon, strokePath, magic } = window.FortRendering;
  const { halo, glint, ring, reduced } = magic;
  const { ENEMY_TYPES } = window.FortSimulation;
  const gold = '#ffcc61';
  const soul = '#3affc5';
  const ink = '#140f24';

  // These rings are on the ground, underneath the units and their health bars.
  function supportAura(ctx, enemy, time) {
    const guard = enemy.kind === 'shieldbearer';
    if (!guard && !enemy.raises) return;
    const radius = ENEMY_TYPES[enemy.kind].auraRadius * TILE;
    const color = guard ? gold : soul;
    ctx.save();
    ctx.translate(enemy.x * TILE, enemy.y * TILE);
    if (!reduced?.matches) ctx.rotate(time / (guard ? 9000 : -7000));
    ctx.setLineDash(guard ? [32, 9] : [3, 10]);
    ring(ctx, 0, 0, radius, color + '7d', 2.5);
    ctx.setLineDash([]);
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      if (guard) strokePath(ctx, [[-9,radius-6],[0,radius],[9,radius-6]], '#ffe298', 3);
      else glint(ctx, 0, radius, 5, 10, '#98ffda');
    }
    ctx.restore();
  }

  function shieldBearer(ctx, stride, pulse) {
    halo(ctx, 0, -16, 39 + pulse, '#ffad33');
    // Back foot, crimson cloak, front boot and splinted shoulder.
    for (const side of [-1, 1]) {
      const step = side * stride;
      ellipse(ctx, 9 * side + step, 6 - Math.max(0, step), 10, 5, ink);
    }
    polygon(ctx, [[-12,-30],[5,-20],[-10,2],[-27,6],[-20,-15]], '#a42741', ink, 3);
    polygon(ctx, [[-22,-16],[-17,-26],[-3,-26],[1,-13],[-13,-8]], '#515478', gold, 2);
    // Helmet with a flowing crest and a glowing slit.
    polygon(ctx, [[-27,-32],[-21,-49+stride],[-8,-56],[6,-51],[3,-39],[-9,-44]], '#e34841', ink, 3);
    polygon(ctx, [[-12,-27],[-12,-40],[-3,-47],[9,-43],[13,-25],[1,-18]], '#3e405b', '#ffce7d', 2.5);
    polygon(ctx, [[-9,-39],[-3,-45],[6,-42],[9,-37]], '#a8abc4');
    strokePath(ctx, [[-10,-34],[3,-31],[12,-34]], ink, 7);
    strokePath(ctx, [[-8,-34],[3,-31],[10,-33]], '#fff8a7', 3);
    // Broad kite shield. Its gold chevron repeats on guarded allies.
    ctx.translate(10, -10 + stride * .4);
    polygon(ctx, [[-21,-12],[0,-20],[20,-12],[17,6],[0,20],[-17,7]], '#cd7a30', ink, 3);
    polygon(ctx, [[-18,-10],[0,-17],[17,-10],[14,4],[0,16],[-15,5]], '#15315f', '#ffe392', 3);
    polygon(ctx, [[-16,-9],[-1,-15],[-1,12],[-13,3]], '#365886');
    strokePath(ctx, [[-13,-6],[0,4],[13,-6]], gold, 4);
    glint(ctx, 0, -1, 7, 12 + pulse, '#fff7b8');
  }

  function necromancer(ctx, charges, sway, pulse) {
    const light = charges ? soul : '#94879e';
    halo(ctx, 0, -15, 37 + pulse, '#9550ff');
    // A tattered mantle, bone mask and the twin points of a cowl.
    polygon(ctx, [[-23,5],[-14,-20],[-21,-28],[0,-36],[19,-22],[12,-16],[15,3],
      [3,-3],[-4,9+sway],[-12,-2]], '#412260', '#c184ff', 2.5);
    polygon(ctx, [[-16,-24],[2,-13],[9,-26],[3,-4]], ink);
    polygon(ctx, [[-15,-31],[-10,-44],[-16,-55],[1,-50],[14,-40],[15,-27],[1,-18]],
      '#62398e', ink, 3);
    polygon(ctx, [[-10,-33],[1,-45],[12,-35],[9,-27],[1,-22]], ink);
    polygon(ctx, [[-7,-34],[9,-35],[9,-29],[5,-28],[4,-24],[-1,-24],[-2,-29]], '#dff9e6');
    strokePath(ctx, [[-6,-33],[2,-31],[9,-33]], '#083338', 5);
    strokePath(ctx, [[-5,-33],[2,-31],[8,-33]], '#57ffdb', 2.5);
    // A bright soul in the crook signals that another ally can still rise.
    ctx.translate(21, -37 + sway);
    strokePath(ctx, [[-4,43],[0,9],[-8,1],[-7,-7]], ink, 7);
    strokePath(ctx, [[-4,43],[0,9],[-8,1],[-7,-7]], '#c29b82', 3);
    strokePath(ctx, [[0,9],[8,1],[8,-8]], '#f5daab', 3);
    for (let i = 0; i < charges; i++) {
      ellipse(ctx, -1 - i, 15 + 8 * i, 4, 4, ink);
      ellipse(ctx, -1 - i, 15 + 8 * i, 2.75, 2.75, soul);
    }
    if (charges) halo(ctx, 0, -2, 26 + pulse, light);
    polygon(ctx, [[-5,-3],[1,-17-pulse],[5,-2],[0,4]], light);
    if (charges) glint(ctx, 0, -3, 7, 10);
  }

  function drawSupport(ctx, enemy, face, bob, pulse) {
    const guard = enemy.kind === 'shieldbearer';
    if (reduced?.matches) bob = pulse = 0;
    ctx.save();
    ctx.translate(enemy.x * TILE, enemy.y * TILE + (guard ? Math.abs(bob) : bob));
    ctx.scale(face, 1);
    ctx.lineJoin = 'round';
    if (guard) shieldBearer(ctx, enemy.destination === null ? 0 : bob, pulse);
    else necromancer(ctx, enemy.raises, bob, pulse);
    ctx.restore();
  }

  function drawSupportMarks(ctx, enemy, x, y) {
    if (enemy.shielded) {
      halo(ctx, x + 18, y, 19, gold);
      polygon(ctx, [[x+8,y-9],[x+28,y-9],[x+26,y+3],[x+18,y+10],[x+10,y+3]], '#28538a', '#ffdd83', 3);
      strokePath(ctx, [[x+12,y-4],[x+18,y+1],[x+24,y-4]], '#ffdf80', 3);
    }
    if (enemy.revived) {
      ring(ctx, x, y + 6, 20, soul, 2.5, .42);
      glint(ctx, x - 17, y + 2, 8, 12, soul);
    }
  }

  function drawRevive(ctx, effect, x, y, age) {
    const start = [effect.fromX * TILE, effect.fromY * TILE - 19];
    const arch = [(start[0] + x) / 2, Math.min(start[1], y) - 38];
    ctx.beginPath();
    ctx.moveTo(...start);
    ctx.quadraticCurveTo(...arch, x, y);
    ctx.strokeStyle = '#28ffba70';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#d7ffeb';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    halo(ctx, x, y, 38, soul, 54);
    ring(ctx, x, y + 17, 16 + age * 30, soul, 3, .45);
    const rise = y - 65 * age;
    for (const side of [-1, 1]) {
      strokePath(ctx, [[x+side*13,y+9],[x+side*13,rise+10],[x,rise-5]], '#94ffdb', 4);
    }
    glint(ctx, x, rise, 14, 22);
  }

  Object.assign(window.FortRendering, { drawSupport, drawSupportMarks, supportAura, drawRevive });
})();
