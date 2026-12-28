(() => {
  'use strict';

  const { COLS, ROWS, TILE, WIDTH, HEIGHT, ellipse, polygon, strokePath, glow, painting, paintSprite } = window.FortRendering;

  const terrain = new Map();

  const palettes = {
    day: {
      grass: '#525c31', field: '#82834a', grassDark: '#29331f', moss: '#b1aa60',
      trail: '#a08452', trailRim: '#67583b', dust: '#d6bc81', grid: '#eed9a1',
      shrub: '#655365', flower: '#d0a678', stone: '#7d8067', stoneLight: '#aaa485',
      leaves: ['#353c22', '#55552b', '#746735', '#a17f40', '#c5a054'],
    },
    night: {
      grass: '#1a2532', field: '#343e47', grassDark: '#101923', moss: '#687762',
      trail: '#53505b', trailRim: '#222733', dust: '#8e7d87', grid: '#8d9da9',
      shrub: '#4a395d', flower: '#9e759d', stone: '#414957', stoneLight: '#66747b',
      leaves: ['#101a27', '#1c2a35', '#293743', '#364456', '#535775'],
    },
  };

  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function drawTrail(ctx, colors) {
    function trace() {
      ctx.beginPath();
      ctx.moveTo(1010, 616);
      ctx.bezierCurveTo(863, 603, 794, 499, 706, 514);
      ctx.bezierCurveTo(604, 527, 538, 484, 533, 419);
      ctx.quadraticCurveTo(536, 377, 453, 330);
    }

    ctx.lineCap = 'round';
    for (const [width, color, alpha] of [[96, colors.trailRim, 0.42], [72, colors.trailRim, 0.9], [54, colors.trail, 0.82], [30, colors.trail, 0.95]]) {
      ctx.lineWidth = width;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      trace();
      ctx.stroke();
    }
    ctx.globalAlpha = 0.16;
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = colors.dust;
    ctx.setLineDash([5, 15, 2, 17]);
    trace();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  function drawRock(ctx, x, y, size, colors) {
    ellipse(ctx, x + 3, y + size * 0.4, size * 1.22, size * 0.62, '#10171455');
    const outline = [[x-size, y+size/4], [x-size*0.64,y-size*0.55], [x+size*0.12,y-size*0.8], [x+size*0.84,y-size*0.36], [x+size,y+size*0.4], [x+size*0.24,y+size*0.62], [x-size*0.58,y+size*0.52]];
    polygon(ctx, outline, colors.stone, '#151e25a5', 1.5);
    polygon(ctx, [outline[1], outline[2], outline[3], [x+size*0.38,y-size*0.05], [x-size*0.42,y+size*0.09]], colors.stoneLight);
    strokePath(ctx, [[x-size*0.42,y+size*0.09], [x+size*0.38,y-size*0.05], [x+size*0.24,y+size*0.62]], '#242b2a55', 1);
  }

  function drawPine(ctx, x, y, size, colors, rand) {
    ellipse(ctx, x + 4, y + size * 0.1, size * 0.75, size * 0.36, '#14191b77');
    const sway = rand() * 8 - 4;
    const tiers = [
      [0.72, 0.12, -0.96, colors.leaves[0]],
      [0.63, 0.02, -1.08, colors.leaves[1]],
      [0.48, -0.3, -1.22, colors.leaves[2]],
      [0.31, -0.63, -1.43, colors.leaves[3]],
    ];
    ctx.fillStyle = '#382d25';
    ctx.fillRect(x - 3, y - size * 0.33, 6, size * 0.54);
    for (const [half, bottom, top, color] of tiers) {
      const points = [
        [x+sway,y+size*top], [x+size*half*0.9,y+size*bottom-size*0.12], [x+size*half,y+size*bottom],
        [x+size*half*0.35,y+size*bottom-size*0.03], [x,y+size*bottom+size*0.08],
        [x-size*half*0.32,y+size*bottom-size*0.04], [x-size*half,y+size*bottom],
      ];
      polygon(ctx, points, color, '#17211f59', 1);
      polygon(ctx, [points[0], points[4], points[6]], '#e4bb6e13');
    }
    strokePath(ctx, [[x+sway,y-size*1.42], [x-size*0.22,y-size*0.78]], colors.leaves[4], 1);
  }

  function drawBrush(ctx, x, y, size, colors, rand) {
    ellipse(ctx, x + 2, y + 2, size * 1.2, size * 0.44, '#18211b57');
    for (let i = 0; i < 9; i++) {
      const stemX = x + (rand() - 0.5) * 2 * size;
      const stemY = y - rand() * size * 0.72;
      ellipse(ctx, stemX, stemY, size * 0.17, size * 0.14, i % 3 ? colors.shrub : colors.flower);
    }
  }

  function drawTerrain(ctx, colors) {
    // The fallback landscape uses the original painting's coordinate space.
    const width = 960;
    const height = 660;
    ctx.scale(WIDTH / width, HEIGHT / height);
    const rand = seededRandom(728641);
    ctx.fillStyle = colors.grass;
    ctx.fillRect(0, 0, width, height);
    const field = ctx.createRadialGradient(452, 304, 48, 456, 315, 556);
    field.addColorStop(0, colors.field);
    field.addColorStop(1, colors.grassDark);
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 250; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const radius = 10 + rand() * 66;
      ctx.globalAlpha = 0.09 + rand() * 0.13;
      glow(ctx, x, y, radius, i % 2 ? colors.moss : colors.grassDark);
    }
    ctx.globalAlpha = 1;
    drawTrail(ctx, colors);

    for (let i = 0; i < 3800; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const fleckWidth = 1 + rand() * 3;
      ctx.globalAlpha = 0.08 + rand() * 0.14;
      ctx.fillStyle = i % 3 ? colors.moss : colors.grassDark;
      ctx.fillRect(x, y, fleckWidth, i % 3 ? 1 : 2);
    }
    ctx.globalAlpha = 1;

    for (let i = 0; i < 340; i++) {
      const x = rand() * width;
      const y = rand() * height;
      const edge = Math.min(x, width-x, y, height-y);
      const size = (2 + rand() * 4) * (edge < 120 ? 1.6 : 1);
      ctx.globalAlpha = edge < 120 ? 0.5 : 0.24;
      strokePath(ctx, [[x-size,y-size*0.6],[x,y],[x+size*0.55,y-size]], colors.moss, 1);
      strokePath(ctx, [[x+1,y],[x+size*1.25,y-size*0.48]], colors.grassDark, 1);
    }
    ctx.globalAlpha = 1;

    const boulders = [[84,134,18],[110,149,11],[31,231,17],[19,263,12],[116,524,23],[88,550,11],[173,589,12],
      [315,58,15],[339,44,22],[601,43,14],[622,58,8],[755,166,22],[778,174,11],[806,148,17],[925,305,19],
      [876,470,12],[906,490,23],[730,604,16],[753,624,22],[671,589,8],[450,616,13],[478,628,6]];
    for (const [x, y, size] of boulders) drawRock(ctx, x, y, size, colors);

    const thickets = [
      [9,39,44],[47,32,36],[80,43,35],[155,24,29],[192,37,24],
      [7,105,44],[43,121,27],[14,166,33],[8,320,36],[50,356,21],[16,392,30],
      [0,535,47],[35,552,35],[66,579,32],[12,617,49],[39,648,41],[107,656,39],[158,660,24],
      [648,30,24],[690,42,30],[727,67,34],[763,30,38],[899,31,31],[939,59,51],
      [927,108,40],[951,156,45],[908,166,30],[954,224,42],[922,248,26],[951,374,40],[926,431,32],
      [800,645,33],[838,662,34],[897,670,32],[944,670,44],
    ];
    for (const [x, y, size] of [...thickets].sort((a, b) => a[1] - b[1])) drawPine(ctx, x, y, size, colors, rand);

    const brush = [[75,185],[49,198],[89,281],[49,454],[157,534],[151,563],[218,610],[282,625],[395,23],
      [569,62],[710,105],[748,116],[811,207],[861,224],[904,277],[871,398],[895,427],[917,525],[797,584],[662,624]];
    for (const [x, y] of brush) drawBrush(ctx, x, y, 10 + rand()*10, colors, rand);

    const shade = ctx.createRadialGradient(480, 328, 242, 480, 328, 582);
    shade.addColorStop(0, 'transparent');
    shade.addColorStop(1, '#0f151aaa');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
  }

  function getTerrain(night) {
    if (!terrain.has(night)) {
      const layer = document.createElement('canvas');
      layer.width = WIDTH;
      layer.height = HEIGHT;
      drawTerrain(layer.getContext('2d'), night ? palettes.night : palettes.day);
      terrain.set(night, layer);
    }
    return terrain.get(night);
  }

  function drawGrid(ctx, colors, night, painted) {
    ctx.beginPath();
    for (let col = 1; col < COLS; col++) {
      ctx.moveTo(col * TILE + 0.5, 0);
      ctx.lineTo(col * TILE + 0.5, HEIGHT);
    }
    for (let row = 1; row < ROWS; row++) {
      ctx.moveTo(0, row * TILE + 0.5);
      ctx.lineTo(WIDTH, row * TILE + 0.5);
    }
    ctx.globalAlpha = night ? 0.09 : painted ? 0.14 : 0.18;
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawMists(ctx, time) {
    const mist = painting('mist');
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const west = i % 2 === 0;
      const edge = 90 + (i % 3) * 56;
      const x = (west ? edge : WIDTH - edge) + Math.sin(time / 5800 + i * 2) * 83;
      const y = HEIGHT * (i + 0.5) / 9 + Math.cos(time / 8200 + i) * 38;
      if (mist) {
        ctx.globalAlpha = 0.15 + (i % 3) * 0.035;
        paintSprite(ctx, mist, x, y + 23, 215 + i * 12, 82, west);
      } else {
        ctx.save();
        ctx.scale(1, 0.26);
        glow(ctx, x, y / 0.26, 68 + i * 9, i % 2 ? '#8792be25' : '#bd9fc22a');
        ctx.restore();
      }
    }
    ctx.restore();
  }

  Object.assign(window.FortRendering, { palettes, getTerrain, drawGrid, drawMists, drawRock });
})();
