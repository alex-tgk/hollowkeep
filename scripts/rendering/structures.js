(() => {
  'use strict';

  const { COLS, TILE, ellipse, polygon, strokePath, glow, painting, paintSprite, palettes, drawRock } = window.FortRendering;

  const { left, right, top, bottom } = window.FortSimulation.FORT;
  const decorations = [
    {key: 'supplies', col: left + 1, row: top + 1, width: 43, height: 42, footing: 21},
    {key: 'timber', col: left + 1, row: bottom - 1, width: 49, height: 44, footing: 18},
    {key: 'lamp', col: right - 1, row: bottom - 1, width: 45, height: 57, footing: 19},
    {key: 'builderCarry', col: left + 2, row: top + 2, width: 36, height: 42, footing: 12, dayOnly: true},
    {key: 'builderKneel', col: left + 2, row: bottom - 1, width: 39, height: 31, footing: 17, dayOnly: true},
  ];

  function drawPaving(ctx, x, y, size, night) {
    for (let row = -1; row <= 1; row++) {
      for (let col = -1; col <= 1; col++) {
        if (row === 0 && col === 0) continue;
        const dx = x + col * size + Math.sin(col * 19 + row) * 3;
        const dy = y + row * size * 0.75 + Math.sin(row * 6 + col) * 3;
        ctx.save();
        ctx.globalAlpha = 0.58;
        drawRock(ctx, dx, dy, size * 0.31, night ? palettes.night : palettes.day);
        ctx.restore();
      }
    }
  }

  function drawSeal(ctx, x, y, night, time) {
    ctx.save();
    ctx.translate(x, y + 9);
    ctx.scale(1, .7);
    ctx.rotate(time / 19000);
    for (const radius of [49, 62]) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = night ? '#ffd671a5' : '#5c4127a6';
      ctx.stroke();
      ctx.setLineDash([23, 4, 2, 4]);
    }
    ctx.setLineDash([]);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      const point = i % 2 ? 77 : 69;
      polygon(ctx, [[-5,56],[0,point],[5,56],[0,48]], '#ffde87', '#79522a', 2);
    }
    ctx.restore();
    const beam = ctx.createLinearGradient(x, y - 175, x, y - 34);
    beam.addColorStop(0, '#ffe49700');
    beam.addColorStop(1, night ? '#ffd5719e' : '#ffe99875');
    polygon(ctx, [[x-27,y-175],[x+27,y-175],[x+4,y-34],[x-4,y-34]], beam);
  }

  function drawBeacon(ctx, beacon, time, night) {
    const x = (beacon.col + 0.5) * TILE;
    const y = (beacon.row + 0.5) * TILE;
    const fire = beacon.hp > 0;
    if (fire) {
      drawSeal(ctx, x, y, night, time);
      const flicker = Math.sin(time / 230) * 0.045 + Math.sin(time / 415) * 0.03;
      glow(ctx, x, y, (night ? 197 : 92) * (1 + flicker), night ? '#ffb95996' : '#ffd17462');
    }

    const artwork = painting('beacon', !fire);
    if (artwork) {
      if (fire) glow(ctx, x, y - 24, 53, '#ffc25577');
      paintSprite(ctx, artwork, x, y + 29, 110, 110);
      if (fire && night) {
        glow(ctx, x, y - 23, 33 + Math.sin(time / 180) * 4, '#ffcb6399');
      }
      if (fire) drawEmbers(ctx, x, y - 48, time);
      return;
    }

    ellipse(ctx, x + 6, y + 12, 31, 24, '#151c1b64');
    drawPaving(ctx, x, y, 41, night);
    polygon(ctx, [[x-25,y+1],[x-22,y+17],[x-11,y+24],[x+13,y+23],[x+23,y+15],[x+26,y-1]], '#514a45', '#282c2a', 2);
    polygon(ctx, [[x-25,y+1],[x-18,y-11],[x-7,y-18],[x+13,y-16],[x+23,y-9],[x+26,y-1],[x+17,y+10],[x-16,y+10]], '#9e9077', '#554d42', 2);
    strokePath(ctx, [[x-19,y+2],[x-11,y+6],[x+12,y+6],[x+20,y+2]], '#d6bc94', 1.4);
    polygon(ctx, [[x-14,y-11],[x-12,y+2],[x+11,y+2],[x+15,y-11]], '#a96d3b', '#412d26', 2);
    ellipse(ctx, x, y - 11, 14.5, 7, '#653d2a');
    ellipse(ctx, x, y - 12.5, 12.5, 5.1, fire ? '#ffe59a' : '#434040');

    if (fire) {
      glow(ctx, x, y - 20, 31, '#ffc25595');
      const bend = Math.sin(time / 73) * 3;
      polygon(ctx, [[x-9,y-14],[x-10,y-21],[x-5,y-28],[x-4,y-37],[x+3+bend,y-28],[x+5,y-23],[x+9,y-27],[x+11,y-17],[x+7,y-13]], '#ffb140');
      polygon(ctx, [[x-5,y-14],[x-6,y-22],[x-1+bend*0.4,y-29],[x+3,y-23],[x+5,y-17],[x+3,y-13]], '#fff1ad');
      drawEmbers(ctx, x, y - 20, time);
    }
  }

  function drawEmbers(ctx, x, y, time) {
    for (let i = 0; i < 12; i++) {
      const rise = (time * (0.026 + i * 0.002) + i * 9) % 80;
      const drift = Math.sin(i * 7 + time / 360) * (2 + rise * 0.26);
      ctx.globalAlpha = (1 - rise / 80) * 0.9;
      ellipse(ctx, x + drift, y - rise, i % 3 ? 0.9 : 1.6, 1.7, '#ffd589');
    }
    ctx.globalAlpha = 1;
  }

  function drawDecoration(ctx, item, walls, structures, night, hover, time) {
    const {key, col, row, width, height, footing, dayOnly} = item;
    if (night && dayOnly) return;
    const asset = painting(key, night);
    const tile = row * COLS + col;
    if (!asset || walls.has(tile) || structures?.has(tile)) return;
    const x = (col + 0.5) * TILE;
    const bottom = (row + 0.5) * TILE + footing;
    ctx.save();
    if (hover?.col === col && (hover.row === row || hover.row === row - 1)) ctx.globalAlpha = 0.52;
    if (night && key === 'lamp') {
      glow(ctx, x + 12, bottom - 28, 51 + Math.sin(time / 137) * 2, '#ffb65272');
    }
    paintSprite(ctx, asset, x, bottom, width, height);
    ctx.restore();
  }

  function drawMill(ctx, x, y, night, time) {
    const workshop = painting('workshop', night);
    const timber = painting('timber', night);
    ellipse(ctx, x, y + 12, 28, 11, '#1b141783');
    if (workshop) {
      paintSprite(ctx, workshop, x, y + 18, 57, 62);
    } else {
      polygon(ctx, [[x-20,y-17],[x+20,y-17],[x+20,y+14],[x-20,y+14]], '#8c6139', '#422e20', 2);
      polygon(ctx, [[x-26,y-14],[x-8,y-36],[x+26,y-14]], '#963d2c', '#452e27', 2);
    }
    if (night) glow(ctx, x - 9, y - 5, 28, '#ffc25960');
    if (timber) paintSprite(ctx, timber, x - 12, y + 21, 32, 22);

    // Rotating saw on the front of the mill.
    ctx.save();
    ctx.translate(x + 13, y + 5);
    ctx.rotate(time / 1100);
    const teeth = [];
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      teeth.push([14 * Math.cos(angle), 14 * Math.sin(angle)]);
      teeth.push([10 * Math.cos(angle + 0.1), 10 * Math.sin(angle + 0.1)]);
    }
    polygon(ctx, teeth, night ? '#8b9ca7' : '#d1d3bc', '#493e34', 1.3);
    ellipse(ctx, 0, 0, 6, 6, '#6f5440');
    ellipse(ctx, 0, 0, 3, 3, '#e2af55');
    ctx.restore();
  }

  function drawFrost(ctx, x, y, night) {
    if (night) glow(ctx, x, y, 32, '#79ddeb56');
    ellipse(ctx, x, y + 2, 23, 14, '#172828b8');
    ellipse(ctx, x, y, 21, 12, night ? '#405e67' : '#658888');
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 9, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#a8e5dd';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (const [dx, dy, height] of [[-9,0,11],[0,-2,19],[9,2,12]]) {
      polygon(ctx, [[x+dx-4,y+dy+3],[x+dx-3,y+dy-height+4],[x+dx+1,y+dy-height],[x+dx+5,y+dy-height+5],[x+dx+3,y+dy+3]], '#6bb7c8', '#294e63', 1);
      strokePath(ctx, [[x+dx-3,y+dy-height+4],[x+dx+1,y+dy-height],[x+dx+3,y+dy+3]], '#c7f5ed', 1);
    }
  }

  function drawDefenseTower(ctx, x, y, night) {
    const tower = painting('tower', night);
    if (tower) paintSprite(ctx, tower, x, y + 16, 51, 76);
    else {
      ellipse(ctx, x, y + 7, 18, 9, '#15122088');
      polygon(ctx, [[x-15,y+10],[x-9,y-35],[x+9,y-35],[x+15,y+10]], '#705038', '#291e19', 2);
      polygon(ctx, [[x-17,y-31],[x,y-51],[x+17,y-31]], '#527875', '#232e34', 2);
    }
    if (night) glow(ctx, x, y - 32, 31, '#96ebe982');
    polygon(ctx, [[x-9,y-32],[x,y-40],[x+9,y-32],[x,y-24]], '#93dad4', '#24464b', 1.4);
    ellipse(ctx, x, y - 32, 2, 2, '#e2f7e4');
  }

  function drawEmberBrazier(ctx, x, y, night, time) {
    if (night) glow(ctx, x, y - 14, 42, '#ea863b68');
    ellipse(ctx, x, y + 9, 23, 10, '#15131994');
    polygon(ctx, [[x-15,y-6],[x-10,y+10],[x+10,y+10],[x+15,y-6]], '#76533f', '#382e2a', 2);
    polygon(ctx, [[x-23,y-13],[x-15,y-3],[x+15,y-3],[x+23,y-13]], '#544750', '#30222b', 2);
    ellipse(ctx, x, y - 13, 23, 8, '#9c7560');
    ellipse(ctx, x, y - 13, 19, 5.5, '#512b29');
    const flicker = Math.sin(time / 117 + x) * 3;
    polygon(ctx, [[x-12,y-13],[x-11,y-23],[x-5,y-20],[x+flicker,y-33],[x+9,y-16],[x+12,y-22],[x+13,y-13],[x,y-10]], '#ef8b47');
    polygon(ctx, [[x-7,y-13],[x+2,y-24+flicker],[x+8,y-13]], '#ffd987');
  }

  function drawStructure(ctx, {col, row, kind, level = 1}, night, time) {
    const x = (col + 0.5) * TILE;
    const y = (row + 0.5) * TILE;
    if (kind === 'mill') drawMill(ctx, x, y, night, time);
    if (kind === 'frost') drawFrost(ctx, x, y, night);
    if (kind === 'tower') drawDefenseTower(ctx, x, y, night);
    if (kind === 'ember') drawEmberBrazier(ctx, x, y, night, time);
    if (level > 1) {
      const top = y + 20;
      for (let rank = 0; rank < level; rank++) {
        const left = x + (rank - (level - 1) / 2) * 10;
        polygon(ctx, [[left-5,top],[left,top-5],[left+5,top],[left,top+5]], '#dfa64a', '#3e2417', 1.5);
        ellipse(ctx, left - 1, top - 1, 1.75, 1.75, '#fff0aa');
      }
    }
  }

  Object.assign(window.FortRendering, { decorations, drawDecoration, drawBeacon, drawStructure });
})();
