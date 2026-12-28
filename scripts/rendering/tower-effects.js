(() => {
  'use strict';

  const { TILE, strokePath, polygon, ellipse, glow, towerColors } = window.FortRendering;
  const muzzle = { tower: 46, storm: 39, venom: 38, prism: 30, sky: 47, repeater: 37, cannon: 38 };

  function drawBranchAura(ctx, path, time) {
    ctx.save();
    const sun = path === 'a';
    const color = sun ? '#ffc343' : '#8baaff';
    ctx.translate(0, -11);
    ctx.rotate(time / (sun ? 3200 : -3200));
    glow(ctx, 0, 0, 49, color + '77');
    for (let i = 0; i < (sun ? 8 : 4); i++) {
      ctx.rotate(Math.PI / (sun ? 4 : 2));
      if (sun) polygon(ctx, [[-5,22],[0,35],[5,22]], color, '#502522', 1.5);
      else {
        strokePath(ctx, [[-12,23],[-2,30],[9,31]], color, 3);
        ellipse(ctx, 9, 31, 3.5, 3.5, '#e2faff');
      }
    }
    ctx.restore();
  }

  function drawRank(ctx, level, path) {
    ctx.save();
    ctx.translate(0, 16);
    const color = ['','#cad2dc','#82e1fe','#ffd171'][level];
    const w = path ? 22 : 12;
    polygon(ctx, [[-w,-11],[w,-11],[w,8],[0,13],[-w,8]], '#14141f', '#271b24', 4);
    polygon(ctx, [[1-w,-10],[w-1,-10],[w-1,7],[0,12],[1-w,7]], '#181526', color, 2);
    ctx.font = '900 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(level, path ? -10 : 0, 0);
    if (path) {
      ctx.fillStyle = path === 'a' ? '#ffd068' : '#9bceff';
      ctx.fillRect(0, -10, 21, 19);
      ctx.fillStyle = '#1b1324';
      ctx.fillText(path.toUpperCase(), 10, 0);
    }
    ctx.restore();
  }

  function drawTowerStrike(ctx, effect, x, y, age) {
    const { halo, ring, glint, sparks, tracer } = window.FortRendering.magic;
    const color = towerColors[effect.source];
    const sx = effect.fromX * TILE;
    const sy = effect.fromY * TILE - muzzle[effect.source];
    if (effect.kind === 'prism') {
      const ray = [[sx, sy],[x, y]];
      const core = Math.max(.1, 1 - age);
      ctx.lineCap = 'round';
      strokePath(ctx, ray, '#f52ea23f', 14 * core);
      strokePath(ctx, ray, color, 6 * core);
      strokePath(ctx, ray, '#fff9e9', 2.5 * core);
      halo(ctx, x, y, 29, color);
      glint(ctx, x, y, 18, 28);
      return;
    }
    const cannon = effect.kind === 'cannon';
    const flight = age / (cannon ? .38 : .25);
    if (cannon && flight < 2) tracer(ctx, sx, sy, x, y, flight, cannon, color);
    if (flight < 1) return;
    const burst = (age - (cannon ? .38 : .25)) / (cannon ? .62 : .75);
    const radius = effect.radius * TILE;
    const wave = radius * (1 - (1 - burst) ** 3);
    halo(ctx, x, y, radius * .85, color);
    ring(ctx, x, y, wave, color, 3, cannon ? .72 : 1);
    sparks(ctx, x, y, burst, radius * 1.12, color, cannon ? 12 : 8);
    glint(ctx, x, y, 32 * (1 - burst), 60 * (1 - burst));
  }

  Object.assign(window.FortRendering, { muzzle, drawRank, drawBranchAura, drawTowerStrike });
})();
