(() => {
  'use strict';

  const { TILE, ellipse, polygon, strokePath, glow, painting, paintSprite } = window.FortRendering;
  const colors = {
    beacon: '#ffcf6e', tower: '#79ffe7', ember: '#ff9353',
    lightning: '#bfacff', shatter: '#8de6ff', hit: '#ff8875', thorn: '#b3fa69'
  };

  function ring(ctx, x, y, radius, color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Age and position determine each particle's path, independent of frame rate.
  function sparks(ctx, x, y, age, radius, color, count) {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + x + y;
      const distance = radius * (0.6 + (i % 4) * 0.13) * Math.sqrt(age);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const fall = age * age * 18;
      strokePath(ctx, [[x + dx * 0.66, y + dy * 0.66 + fall], [x + dx, y + dy + fall]],
        i % 3 ? color : '#fff4cf', 2 + i % 2);
    }
  }

  function drawProjectile(ctx, effect, x, y, age) {
    const ember = effect.kind === 'ember';
    const color = colors[ember ? 'ember' : effect.source] ?? colors.beacon;
    const startX = effect.fromX * TILE;
    const startY = effect.fromY * TILE - (effect.source === 'tower' ? 46 : 24);
    const travelSeconds = ember ? 0.11 : 0.09;
    const elapsed = age * effect.duration;
    const flight = elapsed / travelSeconds;
    const arc = ember ? 36 : 10;
    function point(t) {
      return [startX + (x - startX) * t, startY + (y - startY) * t - 4 * arc * t * (1 - t)];
    }

    ctx.lineCap = 'round';
    if (flight < 2) {
      const trail = [];
      const head = Math.min(1, flight);
      const tail = Math.max(0, flight - 1);
      for (let i = 0; i <= 6; i++) trail.push(point(tail + (head - tail) * i / 6));
      strokePath(ctx, trail, color + '40', ember ? 14 : 10);
      strokePath(ctx, trail, color, ember ? 5 : 3);
      strokePath(ctx, trail.slice(-3), '#fffadd', 2);
      const [px, py] = trail.at(-1);
      glow(ctx, px, py, ember ? 29 : 19, color);
      ellipse(ctx, px, py, ember ? 7 : 4, ember ? 7 : 4, '#fffbe8');
    }
    if (flight < 1) return;
    const impactAge = (elapsed - travelSeconds) / (effect.duration - travelSeconds);
    if (ember) {
      drawBlast(ctx, effect, x, y, impactAge);
    } else {
      glow(ctx, x, y, 28, color);
      sparks(ctx, x, y, impactAge, 32, color, 7);
    }
  }

  function drawBlast(ctx, effect, x, y, age) {
    const frost = effect.kind === 'shatter';
    const color = frost ? colors.shatter : colors.ember;
    const radius = effect.radius * TILE * (1 - (1 - age) ** 3);
    glow(ctx, x, y, radius + 18, color + 'cc');
    ring(ctx, x, y, radius, color, 3);
    if (frost) {
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const distance = radius * (i % 2 ? 0.67 : 1);
        const baseX = x + dx * distance * 0.56;
        const baseY = y + dy * distance * 0.56;
        polygon(ctx, [[baseX + dy * 6, baseY - dx * 6], [x + dx * distance, y + dy * distance],
          [baseX - dy * 6, baseY + dx * 6]], '#8ae2ffad', '#e2fbff', 1.5);
      }
    } else {
      const wave = painting('emberRing');
      const burst = painting('emberBurst');
      const size = 48 + age * 43;
      if (wave) paintSprite(ctx, wave, x, y + radius * 1.13, radius * 2.26, radius * 2.26);
      if (burst) paintSprite(ctx, burst, x, y + size / 2, size, size);
      sparks(ctx, x, y, age, radius * 1.2, color, 13);
    }
  }

  function drawLightning(ctx, effect, x, y, age) {
    const startX = effect.fromX * TILE;
    const startY = effect.fromY * TILE - 12;
    const dx = x - startX;
    const dy = y - startY;
    const length = Math.max(1, Math.hypot(dx, dy));
    const points = [[startX, startY]];
    for (let i = 1; i < 8; i++) {
      const offset = Math.sin(i * 9 + x + Math.floor(age * 5)) * Math.min(0.16, 12 / length);
      points.push([startX + dx * i / 8 - offset * dy, startY + dy * i / 8 + offset * dx]);
    }
    points.push([x, y]);
    strokePath(ctx, points, '#8866ff70', 13);
    strokePath(ctx, points, '#ab8cff', 5);
    strokePath(ctx, points, '#f8f8ff', 2.5);
    glow(ctx, x, y, 27, colors.lightning);
    sparks(ctx, x, y, age, 33, colors.lightning, 6);
  }

  function drawImpact(ctx, effect, x, y, age) {
    const stone = effect.wallKind !== 'wall';
    const count = effect.broken ? 14 : 6;
    const radius = effect.broken ? 51 : 27;
    glow(ctx, x, y, radius, '#ff9d5eaa');
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + x;
      const dx = Math.cos(angle) * age * radius;
      const dy = Math.sin(angle) * age * radius - 90 * age * (1 - age);
      ctx.save();
      ctx.translate(x + dx, y + dy);
      ctx.rotate(angle + age * 5);
      ctx.fillStyle = stone ? '#a7a4ac' : '#c58853';
      ctx.fillRect(-3, -3, stone ? 7 : 12, stone ? 7 : 4);
      ctx.fillStyle = stone ? '#f2ecdd' : '#ffda96';
      ctx.fillRect(-3, -3, 7, 2);
      ctx.restore();
    }
  }

  function drawKill(ctx, effect, x, y, age) {
    const color = effect.boss ? '#ffb858' : '#d991ff';
    const radius = effect.boss ? 108 : 37;
    glow(ctx, x, y, radius * 0.85, color + 'ba');
    ring(ctx, x, y, radius * Math.sqrt(age), color, effect.boss ? 5 : 2);
    if (effect.boss) sparks(ctx, x, y, age, radius * 1.4, color, 23);
    for (let i = 0; i < 6; i++) {
      const px = x + Math.sin(i * 2.4 + age) * radius * 0.56;
      const py = y - (24 + i * 9) * age;
      ellipse(ctx, px, py, 2, 4, i % 2 ? color : '#ffedff');
    }
  }

  Object.assign(window.FortRendering, {
    effectColors: colors, drawProjectile, drawBlast, drawLightning, drawImpact, drawKill
  });
})();
