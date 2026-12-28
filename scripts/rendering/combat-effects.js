(() => {
  'use strict';

  const { TILE, WIDTH, ellipse, polygon, strokePath, painting, magic, drawSupport, drawSupportMarks, drawRevive, drawUtilityTrigger,
    signature, freeze, drawTowerStrike, drawProjectile, drawBlast, drawLightning, drawImpact, drawKill } = window.FortRendering;
  const { halo, glint, ring, reduced, colors } = magic;
  const pelts = {
    prowler: { size: 61, color: '#c37aff' },
    runner: { size: 50, color: '#70ffcf', tint: 'hue-rotate(205deg) saturate(1.6)' },
    brute: { size: 76, color: '#ff88c2' },
    breaker: { size: 76, color: '#ff9a56', tint: 'sepia(.76) saturate(1.8)' }
  };

  function drawBeast(ctx, kind, x, y, face, bob) {
    const pelt = pelts[kind];
    const heavy = kind === 'brute' || kind === 'breaker';
    const artwork = painting(heavy ? 'brute' : 'prowler');
    // Cache expensive tints. Eye and armor positions are in original sprite pixels.
    if (artwork && !pelt.sprite) {
      const sprite = document.createElement('canvas');
      sprite.width = artwork.naturalWidth;
      sprite.height = artwork.naturalHeight;
      const brush = sprite.getContext('2d');
      if (pelt.tint) brush.filter = pelt.tint;
      brush.drawImage(artwork, 0, 0);
      pelt.sprite = sprite;
    }
    const { sprite, size, color } = pelt;
    ctx.save();
    ctx.translate(x, y + 9 + bob);
    ctx.scale(-face, 1);
    halo(ctx, 0, -12, size * 0.64, color, size * 0.45);
    if (sprite) {
      ctx.scale(size / sprite.width, size / sprite.width);
      ctx.translate(-sprite.width / 2, -sprite.height);
      if (kind === 'runner') {
        ctx.save();
        ctx.globalAlpha *= 0.34;
        ctx.drawImage(sprite, 52, -9);
        ctx.restore();
        strokePath(ctx, [[62,86],[247,83],[332,108]], '#77ffd58c', 7);
        strokePath(ctx, [[126,58],[286,67]], '#acffe6c8', 5);
      }
      ctx.drawImage(sprite, 0, 0);
      if (heavy) {
        const plate = kind === 'breaker' ? '#9d5638' : '#51365f';
        polygon(ctx, [[52,35],[82,13],[118,22],[130,58],[100,93],[65,71]], plate, '#211626', 7);
        strokePath(ctx, [[56,37],[82,17],[115,24],[125,55],[101,85]], color, 5);
        polygon(ctx, [[65,39],[98,40],[105,72],[89,60]], '#302136');
        if (kind === 'breaker') {
          polygon(ctx, [[36,29],[18,-10],[53,13],[75,9],[100,-6],[86,24]], '#fbc589', '#42212a', 5);
          polygon(ctx, [[97,36],[135,-5],[123,44]], '#dd935d', '#42212a', 4);
        }
      }
      const eye = heavy ? 43 : 58;
      halo(ctx, 29, eye, 38, color);
      glint(ctx, 29, eye, 22, 11);
      if (!heavy) glint(ctx, 11, 51, 7, 9);
    } else {
      polygon(ctx, [[-19,-26],[-8,-19],[2,-27],[21,-9],[3,0],[-17,-7]], '#21162c', color, 2);
      glint(ctx, -10, -14, 6, 3);
    }
    ctx.restore();
  }

  function drawWisp(ctx, x, y, pulse) {
    ctx.save();
    ctx.translate(x, y);
    halo(ctx, 0, 0, 38 + pulse, '#b1ef64');
    for (const side of [-1, 1]) {
      const tip = side * (20 + pulse);
      polygon(ctx, [[0,6],[tip,-11],[tip*0.7,3],[tip*0.9,2],[tip*0.32,17]], '#86bd71', '#d1ffad', 1.4);
      ellipse(ctx, tip * 0.6, 20 + pulse * side, 1.5, 3, '#efffaf');
    }
    polygon(ctx, [[-10,4],[-9,-7],[2,-22],[9,-6],[10,4],[0,14]], '#305553', '#cefa89', 2);
    polygon(ctx, [[-7,-6],[2,-18],[1,6]], '#79b866');
    glint(ctx, 0, 0, 11, 10, '#fcffe7');
    ring(ctx, 0, -17, 12, '#f2ffbc', 1.6, 0.3);
    ctx.restore();
  }

  function drawEnemy(ctx, enemy, time) {
    const x = enemy.x * TILE;
    const y = enemy.y * TILE;
    const { kind, direction } = enemy;
    const bob = Math.sin(time / (kind === 'runner' ? 70 : 101) + enemy.id * 2) * 2.4;
    const pulse = Math.sin(time / 244 + enemy.id) * 3;
    const face = Math.abs(direction) === 1 ? direction : Math.sign(window.FortSimulation.BEACON.col + 0.5 - enemy.x) || 1;
    const heavy = kind === 'brute' || kind === 'breaker';
    const radius = heavy ? 22 : kind === 'warden' ? 35 : 16;
    halo(ctx, x - face * 5, y + 6, radius * 1.8 + bob, '#080917', 12 + bob);
    ellipse(ctx, x, y + 6, radius, 6, '#09071996');
    if (enemy.poisoned) {
      ring(ctx, x, y + 8, radius + 6, colors.venom, 2.5, .45);
      for (const side of [-1, 1]) {
        const lift = (time / 36 + enemy.id + side * 9) % 31;
        ellipse(ctx, x + side * (radius + bob), y - lift, 3, 3, colors.venom);
      }
    }
    if (enemy.slowed) {
      ring(ctx, x, y + 4, radius + 4, '#8deaff', 2, 0.5);
      for (const [dx, dy] of [[-12,5],[9,11],[4,2]]) {
        polygon(ctx, [[x+dx-4,y+dy],[x+dx,y+dy-12],[x+dx+3,y+dy]], '#89dbfa', '#e3ffff', 1);
      }
    }
    if (enemy.stall > 0) ring(ctx, x, y - 31, 12, '#ffe381', 2, 0.35);
    const support = kind === 'shieldbearer' || kind === 'necromancer';
    if (support) {
      drawSupport(ctx, enemy, face, bob, pulse);
    } else if (kind === 'warden' || kind === 'herald') {
      window.FortRendering.drawSiegeEnemy(ctx, enemy, bob, pulse);
    } else if (kind === 'wisp') {
      drawWisp(ctx, x, y - 20 + bob * 1.5, pulse);
    } else drawBeast(ctx, kind, x, y, face, bob);
    if (enemy.shielded || enemy.revived) drawSupportMarks(ctx, enemy, x, y);
    if (kind === 'warden') return;
    const top = y - (support ? 62 : kind === 'herald' ? 55 : heavy || kind === 'wisp' ? 48 : 35);
    if (enemy.guard > 0 || enemy.hp < enemy.maxHp) {
      ctx.fillStyle = '#151022';
      ctx.fillRect(x - 14, top - 5, 28, 9);
      ctx.fillStyle = '#85e5ff';
      ctx.fillRect(x - 13, top - 4, 26 * enemy.guard / 60, 3);
      ctx.fillStyle = '#efa3e4';
      ctx.fillRect(x - 13, top, 26 * enemy.hp / enemy.maxHp, 3);
    }
  }

  function drawBuilt(ctx, effect, x, y) {
    const size = TILE - 6;
    ctx.strokeStyle = "#ffe69e";
    ctx.lineWidth = 3;
    ctx.strokeRect(x - size / 2, y + 12 - size / 2, size, size);
    ctx.fillStyle = "#ffcb563d";
    ctx.fillRect(x - size / 2, y + 12 - size / 2, size, size);
  }

  const renderers = {
    snare: drawUtilityTrigger, waystone: drawUtilityTrigger,
    built: drawBuilt, revive: drawRevive,
    freeze, blizzard: signature, tempest: signature,
    prism: drawTowerStrike, cannon: drawTowerStrike, flak: drawTowerStrike,
    bolt: drawProjectile, ember: drawProjectile, lightning: drawLightning,
    shatter: drawBlast, hit: drawImpact, kill: drawKill
  };

  function drawDamage(ctx, effects) {
    ctx.save();
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#161124';
    const occupied = [];
    for (let i = effects.length - 1; i >= 0 && occupied.length < 18; i--) {
      const effect = effects[i];
      if (!effect.amount || (effect.kind !== 'damage' && effect.kind !== 'hit')) continue;
      const age = 1 - effect.life / effect.duration;
      const incoming = effect.kind === 'hit';
      if (!incoming && age < 0.11) continue;
      const x = Math.max(30, Math.min(WIDTH - 30, effect.x * TILE));
      const baseY = effect.y * TILE;
      const rise = (effect.boss ? 105 : 61) + (reduced?.matches ? 0 : 34 * age);
      const y = baseY < (effect.boss ? 160 : 115) ? baseY + rise : baseY - rise;
      if (occupied.some(point => Math.abs(point.x - x) < 47 && Math.abs(point.y - y) < 26)) continue;
      occupied.push({ x, y });
      ctx.globalAlpha = Math.min(1, (1 - age) * 3);
      ctx.fillStyle = incoming ? colors.hit : colors[effect.source] ?? '#fff1b2';
      ctx.font = incoming || effect.amount >= 45 ? 'bold 29px Georgia, serif' : 'bold 23px Georgia, serif';
      const label = (incoming ? '−' : '') + Math.max(1, Math.round(effect.amount));
      ctx.strokeText(label, x, y);
      ctx.fillText(label, x, y);
    }
    ctx.restore();
  }

  function drawEffects(ctx, effects) {
    if (!effects.length) return;
    const bursts = new Set();
    for (const effect of effects) {
      const draw = renderers[effect.kind];
      if (!draw) continue;
      // Stacked glacial kills can trigger dozens of coincident flashes.
      if (!effect.boss && (effect.kind === 'kill' || effect.kind === 'shatter')) {
        const key = effect.kind + ':' + Math.floor(effect.x*2) + ':' + Math.floor(effect.y*2);
        if (bursts.has(key)) continue;
        bursts.add(key);
      }
      const age = Math.max(0, Math.min(1, 1 - effect.life / effect.duration));
      ctx.save();
      ctx.globalAlpha = Math.min(1, 1.45 * (1 - age));
      if (effect.kind !== 'hit') ctx.globalCompositeOperation = 'screen';
      draw(ctx, effect, effect.x * TILE, effect.y * TILE - 12, reduced?.matches ? 0.42 : age);
      ctx.restore();
    }
    drawDamage(ctx, effects);
  }

  Object.assign(window.FortRendering, { drawEnemy, drawEffects });
})();
