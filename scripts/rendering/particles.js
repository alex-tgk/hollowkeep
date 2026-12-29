(() => {
  'use strict';

  const { TILE, ellipse, polygon, strokePath, painting, paintSprite, magic, towerColors, muzzle } = window.FortRendering;
  const { colors, halo, glint, ring, sparks, tracer } = magic;
  Object.assign(colors, towerColors);

  function drawLightning(ctx, effect, x, y, age) {
    // The first link jumps from the spire; subsequent links connect enemy centers.
    const origin = effect.source === 'storm'
      ? { ...effect, fromY: effect.fromY - (muzzle.storm - 12) / TILE }
      : effect;
    magic.drawLightning(ctx, origin, x, y, age);
  }

  function drawProjectile(ctx, effect, x, y, age) {
    const ember = effect.kind === 'ember';
    const wound = effect.source === 'repeater-wound';
    const color = wound ? '#ff9d63' : colors[ember ? 'ember' : effect.source] ?? colors.beacon;
    const startX = effect.fromX * TILE;
    const startY = effect.fromY * TILE - (ember ? 25 : muzzle[wound ? 'repeater' : effect.source] ?? 68);
    const travelSeconds = ember ? 0.11 : 0.09;
    const elapsed = age * effect.duration;
    const flight = elapsed / travelSeconds;
    if (flight < 2) tracer(ctx, startX, startY, x, y, flight, ember, color);
    if (flight < 1) return;
    const impactAge = (elapsed - travelSeconds) / (effect.duration - travelSeconds);
    if (ember) {
      drawBlast(ctx, effect, x, y, impactAge);
    } else {
      halo(ctx, x, y, wound ? 43 : 35, color);
      glint(ctx, x, y, 28 * (1 - impactAge), 19 * (1 - impactAge));
      ring(ctx, x, y, 4 + impactAge * 24, color, 2);
      sparks(ctx, x, y, impactAge, 40, color, 7);
    }
  }

  function frostShards(ctx, x, y, radius, age) {
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const spread = radius * (i % 2 ? 0.75 : 1);
      const bx = x + dx * spread * 0.48;
      const by = y + dy * spread * 0.48;
      const tip = [x + dx * spread, y + dy * spread - (1 - age) * 24];
      const foot = [bx + dy * 2, by - dx * 2 + 7];
      polygon(ctx, [[bx+dy*7,by-dx*7],tip,foot], '#72d8ffda');
      polygon(ctx, [[bx-dy*6,by+dx*6],tip,foot], '#4083ffc8', '#c7fdff', 1);
    }
    glint(ctx, x, y, radius * 0.48, radius * 0.9, '#dcfbff');
  }

  function firePlume(ctx, x, y, radius, age) {
    const burst = painting('emberBurst');
    const lift = 35 * age;
    const size = Math.min(130, 52 + radius * 0.8);
    // The shockwave spreads along the ground as the plume lifts off it.
    const ringArt = painting('emberRing');
    if (ringArt && radius > 0) {
      ctx.drawImage(ringArt, x - radius * 1.13, y - radius * 0.91, radius * 2.26, radius * 1.82);
    }
    if (burst) paintSprite(ctx, burst, x, y + size / 2 - lift, size, size);
    for (let i = -2; i <= 2; i++) {
      const offset = radius * 0.28 * i;
      const height = (1 - Math.abs(i) * 0.22) * (radius * 0.75 + 18);
      const drift = Math.sin(i * 8 + age * 7) * 7;
      const px = x + offset;
      const py = y - lift + Math.abs(i) * 3;
      polygon(ctx, [[px-10,py],[px+drift,py-height*0.5],[px-drift,py-height],
        [px+13,py-height*0.34],[px+6,py+6]], '#ff692baf');
      glint(ctx, px, py - height * 0.28, 7, height * 0.45, '#ffe478ce');
    }
    sparks(ctx, x, y - lift, age, radius * 1.25, colors.ember, 12);
  }

  function drawBlast(ctx, effect, x, y, age) {
    const frost = effect.kind === 'shatter';
    const color = frost ? colors.shatter : colors.ember;
    const radius = effect.radius * TILE * (1 - (1 - age) ** 3);
    halo(ctx, x, y, radius + 21, frost ? '#3697ff' : '#fb4823');
    ring(ctx, x, y, radius, color, 3, 0.8);
    ring(ctx, x, y, radius * 0.9, '#fff2ce92', 1, 0.8);
    if (frost) frostShards(ctx, x, y, radius, age);
    else firePlume(ctx, x, y, radius, age);
  }

  function drawImpact(ctx, effect, x, y, age) {
    const stone = effect.wallKind !== 'wall';
    const count = effect.broken ? 14 : 6;
    const radius = effect.broken ? 51 : 27;
    halo(ctx, x, y, radius, '#ff612f');
    glint(ctx, x, y, radius * (1 - age), radius * (1 - age), '#ffe8ac');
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
    const lift = age * radius * 1.6;
    const drift = Math.sin(x + age * 6) * lift * 0.15;
    halo(ctx, x, y, radius, effect.boss ? '#faa147' : '#a359ea', radius * 0.6);
    ring(ctx, x, y, radius * Math.sqrt(age), color, effect.boss ? 5 : 2, 0.54);
    if (effect.boss) {
      sparks(ctx, x, y, age, radius * 1.45, color, 23);
      glint(ctx, x, y - lift / 2, 26, 150 * (1 - age));
    }
    strokePath(ctx, [[x,y],[x-drift,y-lift*0.45],[x+drift,y-lift]], color + 'ba', 3);
    glint(ctx, x + drift, y - lift, 7, 11, '#ffedff');
    for (let i = 0; i < 5; i++) {
      const px = x + Math.sin(i * 2.4 + age) * radius * 0.55;
      const py = y - (24 + i * 9) * age;
      ellipse(ctx, px, py, 2, 4, i % 2 ? color : '#ffedff');
    }
  }

  Object.assign(window.FortRendering, {
    effectColors: colors, drawProjectile, drawBlast, drawLightning, drawImpact, drawKill
  });
})();
