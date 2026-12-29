(() => {
  'use strict';

  const { TILE, polygon, strokePath } = window.FortRendering;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const colors = {
    beacon: '#ffcf64', tower: '#58f7e9', ember: '#ff884b',
    lightning: '#c3afff', shatter: '#84eaff', hit: '#ff836e', thorn: '#adff6f'
  };

  // Reuse a small light texture per palette entry rather than rebuilding
  // radial gradients for every eye, spark and spell on every frame.
  const lights = new Map();
  function halo(ctx, x, y, radius, color, height = radius) {
    let light = lights.get(color);
    if (!light) {
      light = document.createElement('canvas');
      light.width = light.height = 96;
      const brush = light.getContext('2d');
      const bloom = brush.createRadialGradient(48, 48, 0, 48, 48, 48);
      bloom.addColorStop(0, color);
      bloom.addColorStop(0.32, color + '86');
      bloom.addColorStop(1, color + '00');
      brush.fillStyle = bloom;
      brush.fillRect(0, 0, 96, 96);
      lights.set(color, light);
    }
    ctx.drawImage(light, x - radius, y - height, 2 * radius, 2 * height);
  }

  function glint(ctx, x, y, width, height, color = '#fffde6') {
    const dx = width * 0.16;
    const dy = height * 0.16;
    polygon(ctx, [[x-width,y],[x-dx,y-dy],[x,y-height],[x+dx,y-dy],
      [x+width,y],[x+dx,y+dy],[x,y+height],[x-dx,y+dy]], color);
  }

  function ring(ctx, x, y, radius, color, width, aspect = 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * aspect, 0, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  // Position-seeded trajectories: changing frame rate or pausing never rerolls sparks.
  function sparks(ctx, x, y, age, radius, color, count) {
    const spread = Math.sqrt(age) * radius;
    const drop = age * age * 21;
    for (let i = 0; i < count; i++) {
      const angle = i * 2.4 + x + y;
      const distance = spread * (0.52 + (i % 4) * 0.16);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      strokePath(ctx, [[x+dx*0.71,y+dy*0.71+drop],[x+dx,y+dy+drop]],
        i % 3 ? color : '#fff4cf', 2 + i % 2);
    }
  }

  // Draw a tapered tail along the same parabola as the projectile head.
  function tracer(ctx, fromX, fromY, x, y, flight, ember, color) {
    const head = Math.min(1, flight);
    const tail = Math.max(0, flight - 1);
    const rise = ember ? 42 : 13;
    const points = [];
    for (let i = 0; i <= 8; i++) {
      const t = tail + (head - tail) * i / 8;
      points.push([fromX + (x-fromX)*t, fromY + (y-fromY)*t - 4*rise*t*(1-t)]);
    }
    const [px, py] = points.at(-1);
    ctx.lineCap = 'round';
    strokePath(ctx, points, color + '55', ember ? 20 : 13);
    strokePath(ctx, points.slice(1), color, ember ? 8 : 5);
    strokePath(ctx, points.slice(2), '#fffdea', ember ? 4 : 2);
    halo(ctx, px, py, ember ? 38 : 25, color);
    glint(ctx, px, py, ember ? 15 : 12, ember ? 21 : 12);
    if (flight < 1.25) {
      const size = 1 - flight / 1.25;
      halo(ctx, fromX, fromY, size * 42, color);
      glint(ctx, fromX, fromY, size * 31, size * 23);
      ring(ctx, fromX, fromY, 7 + flight * 14, color + 'ac', 2 * size);
    }
  }

  function drawLightning(ctx, effect, x, y, age) {
    const chilled = effect.source === 'frost-arc';
    const edge = chilled ? '#8be8ff' : '#aa80ff';
    const glow = chilled ? '#27bdf062' : '#733fff62';
    const startX = effect.fromX * TILE;
    const startY = effect.fromY * TILE - 12;
    const dx = x - startX;
    const dy = y - startY;
    const length = Math.max(1, Math.hypot(dx, dy));
    const points = [[startX, startY]];
    const phase = x + Math.floor(age * 6);
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      const offset = Math.sin(i * 8 + phase) * Math.min(0.14, 12 / length);
      const px = startX + dx * t - offset * dy;
      const py = startY + dy * t + offset * dx;
      points.push([px, py]);
      if (i === 3 || i === 7) {
        const side = i === 3 ? 1 : -1;
        const vx = dy / length * side;
        const vy = -dx / length * side;
        const fork = [[px,py],[px+vx*14,py+vy*14],[px+vx*11+dx*0.09,py+vy*11+dy*0.09],
          [px+vx*25+dx*0.16,py+vy*25+dy*0.16]];
        strokePath(ctx, fork, chilled ? edge : '#7f48ffad', 5);
        strokePath(ctx, fork, '#eadbff', 1.6);
      }
    }
    points.push([x, y]);
    ctx.lineJoin = 'round';
    strokePath(ctx, points, glow, 16);
    strokePath(ctx, points, edge, 6);
    strokePath(ctx, points, '#fffaff', 2.5);
    halo(ctx, x, y, 44, chilled ? '#52d9ff' : '#9361ff');
    glint(ctx, x, y, 17, 22, '#faf4ff');
    sparks(ctx, x, y, age, 38, chilled ? edge : colors.lightning, 6);
  }

  window.FortRendering.magic = { colors, reduced, halo, glint, ring, sparks, tracer, drawLightning };
})();
