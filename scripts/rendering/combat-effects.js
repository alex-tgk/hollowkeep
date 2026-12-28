(() => {
  'use strict';

  const { TILE, ellipse, polygon, strokePath, glow, painting, paintSprite } = window.FortRendering;

  function drawEnemy(ctx, enemy, time) {
    const x = enemy.x * TILE;
    const y = enemy.y * TILE;
    const {kind} = enemy;
    const brute = kind === 'brute' || kind === 'breaker';
    const runner = kind === 'runner';
    const breaker = kind === 'breaker';
    const bob = Math.sin(time / (runner ? 70 : 101) + enemy.id * 2) * 2.4;
    const dx = Math.sin(time / 163 + enemy.id) * 2;
    const pulse = Math.sin(time / 244 + enemy.id) * 3;
    const face = enemy.x > window.FortSimulation.BEACON.col + 0.5 ? -1 : 1;
    const bodyY = y - 5 + bob;
    if (enemy.slowed) {
      ellipse(ctx, x, y + 4, 17, 9, '#75cfef72');
      for (const [dx, dy] of [[-10,5],[8,9],[5,1]]) {
        polygon(ctx, [[x+dx-3,y+dy],[x+dx,y+dy-7],[x+dx+3,y+dy]], '#9bd9ee');
      }
    }
    if (kind === 'warden' || kind === 'herald') {
      window.FortRendering.drawSiegeEnemy(ctx, enemy, bob, pulse);
      if (kind === 'herald') drawEnemyHealth(ctx, enemy, x, y - 53);
      return;
    }
    if (kind === 'wisp') {
      const floatY = y - 15 + bob * 1.5;
      ellipse(ctx, x, y + 4, 10, 4, '#11111888');
      glow(ctx, x, floatY, 34 + pulse, '#d4e9978f');
      polygon(ctx, [[x-10,floatY+5],[x-11,floatY-4],[x-3,floatY-12],[x+1,floatY-20],[x+8,floatY-9],[x+11,floatY+1],[x+3,floatY+11],[x-3,floatY+6]], '#6c905e', '#c6e598', 1.5);
      polygon(ctx, [[x-5,floatY+2],[x,floatY-8],[x+5,floatY+1],[x,floatY+6]], '#e2eda6');
      ellipse(ctx, x + dx * 7, floatY + 12, 2, 2, '#c9e89e');
      drawEnemyHealth(ctx, enemy, x, floatY - 23);
      return;
    }
    const artwork = painting(brute ? 'brute' : 'prowler');
    if (artwork) {
      const aura = runner ? '#65dfc577' : breaker ? '#e0936779' : '#b874eaad';
      glow(ctx, x, y, 31 + pulse, aura);
      ellipse(ctx, x + 1, y + 4, brute ? 16 : 12, 5, '#10111970');
      if (runner) {
        strokePath(ctx, [[x-face*28,y],[x-face*16,y+3]], '#72d4be85', 2);
        strokePath(ctx, [[x-face*25,y-8],[x-face*20,y-6]], '#a7dcbd9c', 1);
      }
      ctx.save();
      ctx.shadowColor = aura;
      ctx.shadowBlur = 6;
      if (runner) ctx.filter = 'hue-rotate(205deg)';
      if (breaker) ctx.filter = 'sepia(0.65) saturate(1.6)';
      paintSprite(ctx, artwork, x, y + 8 + bob * 0.7, brute ? 66 : 53, brute ? 48 : runner ? 28 : 39, face > 0);
      ctx.restore();
      if (breaker) {
        const plateY = y - 13 + bob * 0.7;
        polygon(ctx, [[x-face*6,plateY-6],[x+face*10,plateY-8],[x+face*17,plateY],[x+face*7,plateY+11],[x-face*3,plateY+7]], '#826b5c', '#3d2b34', 1.5);
        strokePath(ctx, [[x+face*10,plateY-5],[x+face*12,plateY],[x+face*6,plateY+7]], '#e2a67c', 1.5);
      }
      drawEnemyHealth(ctx, enemy, x, y - (brute ? 42 : 34));
      return;
    }
    ctx.save();
    if (brute) {
      ctx.translate(x, y + 8);
      ctx.scale(1.23, 1.23);
      ctx.translate(-x, -y - 8);
    } else if (runner) {
      ctx.translate(x, y + 4);
      ctx.scale(0.88, 0.7);
      ctx.translate(-x, -y - 4);
    }
    const outline = runner ? '#66bba9' : breaker ? '#ce916c' : brute ? '#9d5b9a' : '#775099';
    glow(ctx, x, y, 28 + pulse, outline + '66');
    ellipse(ctx, x + 1, y + 7, 14, 5.5, '#0e0e1995');
    for (let i = 3; i > 0; i--) {
      const drift = Math.sin(time / 159 + enemy.id + i * 0.7) * i;
      ellipse(ctx, x - i * face * 6 + dx, bodyY + 3 + drift, 8 + i, 5 - i * 0.4, '#59398050');
    }
    const body = [[x-face*12,bodyY+4],[x-face*14,bodyY-2],[x-face*5,bodyY-9],
      [x+face*4,bodyY-9],[x+face*4,bodyY-15],[x+face*9,bodyY-10],
      [x+face*13,bodyY-11],[x+face*12,bodyY-4],[x+face*16,bodyY+1],
      [x+face*9,bodyY+6],[x+face*4,bodyY+5],[x+face*2,bodyY+10],
      [x-face*2,bodyY+6],[x-face*8,bodyY+9]];
    polygon(ctx, body, brute ? '#30203b' : '#22192f', outline, 1.5);
    if (brute) {
      polygon(ctx, [[x-face*3,bodyY-8],[x-face*2,bodyY-13],[x+face,bodyY-8]], outline);
      polygon(ctx, [[x-face*10,bodyY-4],[x-face*10,bodyY-9],[x-face*7,bodyY-6]], outline);
    }
    glow(ctx, x + face * 9, bodyY - 2, 9, '#dbabff7f');
    ellipse(ctx, x + face * 10, bodyY - 2.5, 1.75, 1.1, '#f4d7ff');
    ellipse(ctx, x + face * 5.5, bodyY - 3.7, 1.4, 1, '#edbdff');
    drawEnemyHealth(ctx, enemy, x, bodyY - 21);
    ctx.restore();
  }

  function drawEnemyHealth(ctx, enemy, x, y) {
    if (enemy.guard > 0) {
      ctx.fillStyle = '#152839';
      ctx.fillRect(x - 11, y - 4, 22, 4);
      ctx.fillStyle = '#84dcff';
      ctx.fillRect(x - 11, y - 4, 22 * enemy.guard / 60, 3);
    }
    if (enemy.hp < enemy.maxHp) {
      ctx.fillStyle = '#16121e';
      ctx.fillRect(x - 11, y, 22, 3);
      ctx.fillStyle = '#cda5ef';
      ctx.fillRect(x - 11, y, 22 * enemy.hp / enemy.maxHp, 3);
    }
  }

  const { WIDTH, effectColors, drawProjectile, drawBlast, drawLightning, drawImpact, drawKill } = window.FortRendering;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const renderers = {
    bolt: drawProjectile,
    ember: drawProjectile,
    lightning: drawLightning,
    shatter: drawBlast,
    hit: drawImpact,
    kill: drawKill
  };

  function drawDamage(ctx, effects) {
    ctx.save();
    ctx.font = 'bold 23px Georgia, serif';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#161124';
    const occupied = [];
    // Prioritize recent hits and avoid burying a choke point under numbers.
    for (let i = effects.length - 1; i >= 0 && occupied.length < 18; i--) {
      const effect = effects[i];
      if (!effect.amount || (effect.kind !== 'damage' && effect.kind !== 'hit')) continue;
      const age = 1 - effect.life / effect.duration;
      const incoming = effect.kind === 'hit';
      if (!incoming && age < 0.11) continue;
      const x = Math.max(30, Math.min(WIDTH - 30, effect.x * TILE));
      const baseY = effect.y * TILE;
      const rise = (effect.boss ? 84 : 53) + (motion?.matches ? 0 : 34 * age);
      const y = baseY < (effect.boss ? 145 : 115) ? baseY + rise : baseY - rise;
      if (occupied.some(point => Math.abs(point.x - x) < 40 && Math.abs(point.y - y) < 23)) continue;
      occupied.push({ x, y });
      ctx.globalAlpha = Math.min(1, (1 - age) * 3);
      ctx.fillStyle = incoming ? effectColors.hit : effectColors[effect.source] ?? '#fff1b2';
      const label = String(Math.max(1, Math.round(effect.amount)));
      ctx.strokeText(label, x, y);
      ctx.fillText(label, x, y);
    }
    ctx.restore();
  }

  function drawEffects(ctx, effects) {
    if (!effects.length) return;
    for (const effect of effects) {
      const draw = renderers[effect.kind];
      if (!draw) continue;
      const age = Math.max(0, Math.min(1, 1 - effect.life / effect.duration));
      ctx.save();
      ctx.globalAlpha = Math.min(1, 1.45 * (1 - age));
      if (effect.kind !== 'hit') ctx.globalCompositeOperation = 'screen';
      draw(ctx, effect, effect.x * TILE, effect.y * TILE - 12, motion?.matches ? 0.42 : age);
      ctx.restore();
    }
    drawDamage(ctx, effects);
  }

  Object.assign(window.FortRendering, { drawEnemy, drawEffects });
})();
