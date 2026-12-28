(() => {
  'use strict';

  const { COLS, TILE, ellipse, polygon, strokePath, glow, painting, paintSprite, lightPool, fire,
    towerColors, towerHeads, drawRank, drawBranchAura, utilityBuildings } = window.FortRendering;

  const { left, right, top, bottom } = window.FortSimulation.FORT;
  const decorations = [
    {key: 'supplies', col: left + 1, row: top + 1, width: 43, height: 42, footing: 21},
    {key: 'timber', col: left + 1, row: bottom - 1, width: 49, height: 44, footing: 18},
    {key: 'lamp', col: right - 1, row: bottom - 1, width: 45, height: 57, footing: 19},
    {key: 'builderCarry', col: left + 2, row: top + 2, width: 36, height: 42, footing: 12, dayOnly: true},
    {key: 'builderKneel', col: left + 2, row: bottom - 1, width: 39, height: 31, footing: 17, dayOnly: true},
  ];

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

  function drawMill(ctx, night, time) {
    const workshop = painting('workshop', night);
    const timber = painting('timber', night);
    if (workshop) paintSprite(ctx, workshop, 0, 21, 63, 67);
    else {
      polygon(ctx, [[-20,-17],[20,-17],[20,14],[-20,14]], '#8c6139', '#422e20', 2);
      polygon(ctx, [[-26,-14],[-8,-36],[26,-14]], '#963d2c', '#452e27', 2);
    }
    glow(ctx, -11, -4, 31 + Math.sin(time / 203) * 3, night ? '#ffa523bb' : '#ffc24960');
    if (timber) paintSprite(ctx, timber, -12, 23, 33, 23);
    ctx.save();
    ctx.translate(14, 6);
    ctx.rotate(time / 870);
    const teeth = [];
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      teeth.push([14 * Math.cos(angle), 14 * Math.sin(angle)]);
      teeth.push([10 * Math.cos(angle + .1), 10 * Math.sin(angle + .1)]);
    }
    const steel = ctx.createLinearGradient(-9, -9, 9, 9);
    for (const [offset, color] of [[0,'#716d64'],[.45,'#f4efce'],[.66,'#939faa'],[1,'#43446a']]) {
      steel.addColorStop(offset, color);
    }
    polygon(ctx, teeth, steel, '#493e34', 1.3);
    ellipse(ctx, 0, 0, 6, 6, '#6f5440');
    ellipse(ctx, 0, 0, 3, 3, '#e2af55');
    ctx.restore();
  }

  function pedestal(ctx, night, color) {
    const crown = night ? '#837d84' : '#bd996d';
    const slate = night ? '#413d59' : '#62525a';
    polygon(ctx, [[-25,-4],[-22,11],[-12,17],[12,17],[22,11],[25,-4]],
      slate, '#201c28', 2.3);
    for (let i = -2; i <= 2; i++) {
      const x = i * 9;
      const y = 14 - Math.abs(i) * 2.5;
      strokePath(ctx, [[x,y-9],[x,y]], '#25202d', 5);
      strokePath(ctx, [[x,y-8],[x,y-2]], color, 2);
    }
    ellipse(ctx, 0, -3, 27, 14, '#251e2d');
    ellipse(ctx, 0, -5, 26, 13, crown);
    ellipse(ctx, 0, -5, 23, 11, '#362335');
    ellipse(ctx, 0, -5, 19, 8, color);
    ellipse(ctx, 0, -5, 17, 7, slate);
    for (let i = 0; i < 8; i++) {
      ellipse(ctx, Math.cos(i * Math.PI / 4) * 24, -5 + Math.sin(i * Math.PI / 4) * 12, 1.7, 1.7, '#f5cd84');
    }
  }

  function crystal(ctx, x, y, size, tilt, hue) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(size, size);
    polygon(ctx, [[0,-18],[10,-3],[5,10],[0,16],[-8,7],[-10,-4]], '#305795', '#262345', 2);
    polygon(ctx, [[0,-18],[-10,-4],[-3,-1],[0,16],[6,-3]], hue);
    polygon(ctx, [[0,-18],[10,-3],[2,-6]], '#79cbff');
    polygon(ctx, [[0,-18],[-3,-1],[-10,-4]], '#efffff');
    strokePath(ctx, [[-10,-4],[-3,-1],[6,-3]], '#fff9d4', 1.4);
    ctx.restore();
  }

  function drawFrost(ctx, night, time, level) {
    const pulse = Math.sin(time / 460);
    lightPool(ctx, 0, 3, 79, '#2e9df9cd');
    pedestal(ctx, night, '#67f5ff');
    for (const side of [-1, 1]) crystal(ctx, side * 15, -11 + side * pulse * 2, .65, side * .51, '#71ccec');
    if (level > 1) {
      for (const side of [-1,1]) {
        crystal(ctx, side * 18, -23, .85, side * .61, '#b9faff');
        if (level === 3) crystal(ctx, side * 11, -34, .98, side * .24, '#7cddff');
      }
    }
    glow(ctx, 0, -20, 42 + pulse * 5, '#39b9ffcb');
    crystal(ctx, 0, -23 + pulse * 3, 1.14, 0, '#56e7ff');
    glow(ctx, 0, -27 + pulse * 3, 14, '#e8fcffca');
    for (let i = 0; i < 6; i++) {
      const angle = time / 680 + i * Math.PI / 3;
      const x = Math.cos(angle) * 24;
      const y = -22 + Math.sin(angle) * 9 + 3 * Math.sin(2 * angle);
      polygon(ctx, [[x,y-4],[x+2,y],[x,y+4],[x-2,y]], '#d5ffff');
    }
  }

  function drawDefenseTower(ctx, night, time, cooldown, level) {
    const tower = painting('tower', night);
    const beat = Math.sin(time / 350);
    if (tower) paintSprite(ctx, tower, 4, 21, 63, 95);
    else {
      polygon(ctx, [[-15,10],[-9,-35],[9,-35],[15,10]], '#705038', '#291e19', 2);
      polygon(ctx, [[-17,-31],[0,-51],[17,-31]], '#527875', '#232e34', 2);
    }
    if (level > 1) {
      for (const side of [-1, 1]) {
        const x = side * 22;
        strokePath(ctx, [[x,-9],[x,-44]], '#442829', 8);
        strokePath(ctx, [[x,-9],[x,-44]], '#e7ac5f', 4);
        crystal(ctx, x, -43, .56, side * .22, '#54ffdd');
        if (level === 3) {
          polygon(ctx, [[0,-50],[x,-39],[x*1.33,-56],[x*.5,-52],[0,-68]], '#16736c', '#ffc461', 2.4);
        }
      }
    }
    const ready = 1 - Math.min(1, (cooldown ?? 0) * 1.4);
    glow(ctx, 0, -39, 33 + ready * 12 + beat * 3, '#22f1bf9c');
    polygon(ctx, [[-11,-39],[0,-51],[11,-39],[0,-27]], '#214239', '#edb457', 2);
    polygon(ctx, [[3,-51],[-7,-38],[0,-38],[-4,-26],[7,-41],[1,-41]], '#a3fff1', '#2dffe2', 1.2);
    glow(ctx, 0, -40, 11 + 9 * ready, '#61ffdaba');
    strokePath(ctx, [[-13,-38],[-10,-32],[0,-26],[10,-32],[13,-38]], '#ffdb79', 1.7);
    ellipse(ctx, 0, -27, 2, 2, '#f6c25e');
  }

  function drawEmberBrazier(ctx, night, time, level) {
    pedestal(ctx, night, '#ff9836');
    polygon(ctx, [[-24,-12],[-14,3],[0,9],[14,3],[24,-12]], '#7b3a26', '#422328', 2);
    for (const side of [-1, 1]) {
      polygon(ctx, [[0,9],[side*18,2],[side*27,-18],[side*15,-8],[side*12,-15],[side*8,0]],
        '#7b552e', '#f0b566', 1.7);
    }
    ellipse(ctx, 0, -10, 23, 7, '#e59046');
    ellipse(ctx, 0, -10, 19, 6, '#992924');
    if (level > 1) {
      for (const x of [-19,19]) {
        polygon(ctx, [[x*.65,-5],[x,-32],[x*1.38,-29],[x*1.28,-9]], '#7e3521', '#ffcc5e', 2);
        if (level === 3) fire(ctx, x, -29, time + x, .64, night);
      }
    }
    fire(ctx, 0, -10, time, 1.17 + (level - 1) * .12, night);
    polygon(ctx, [[-5,2],[0,-5],[5,2],[0,8]], '#ffc436', '#402124', 1.5);
  }

  function drawStructure(ctx, { col, row, kind, level = 1, cooldown, path, icon, integrity }, night, time = 0) {
    const x = (col + .5) * TILE;
    const y = (row + .5) * TILE;
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowBlur = 0;
    const clock = time + (x + y) * 2;
    if (Object.hasOwn(utilityBuildings, kind)) {
      utilityBuildings[kind](ctx, night, clock);
      ctx.restore();
      return;
    }
    lightPool(ctx, 6, 12, 41, '#130e17ed');
    ellipse(ctx, 1, 13, 26, 10, '#0d0e1d70');
    if (integrity === 0) ctx.globalAlpha *= .35;
    else if (path) drawBranchAura(ctx, path, clock);
    if (kind === 'mill') drawMill(ctx, night, clock);
    if (kind === 'frost') drawFrost(ctx, night, clock, level);
    if (kind === 'tower') drawDefenseTower(ctx, night, clock, cooldown, level);
    if (kind === 'ember') drawEmberBrazier(ctx, night, clock, level);
    if (towerHeads[kind]) {
      pedestal(ctx, night, towerColors[kind]);
      towerHeads[kind](ctx, level, clock, cooldown);
    }
    if (kind !== 'mill' && (!icon || level > 1 || path)) drawRank(ctx, level, path);
    if (integrity === 0) {
      ctx.globalAlpha = 1;
      ellipse(ctx, 0, -10, 15, 15, '#431827');
      for (const d of [1, -1]) strokePath(ctx, [[-7, -10 + d*7],[7, -10 - d*7]], '#ffb194', 4);
    } else if (integrity !== undefined) {
      ctx.fillStyle = '#170f1c';
      ctx.fillRect(-26, -55, 52, 9);
      ctx.fillStyle = '#ffaa78';
      ctx.fillRect(-24, -53, 48 * integrity / window.FortCore.towerIntegrity(level), 5);
    }
    ctx.restore();
  }

  Object.assign(window.FortRendering, { decorations, drawDecoration, drawStructure });
})();
