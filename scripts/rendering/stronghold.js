(() => {
  'use strict';

  const { COLS, ellipse, polygon, strokePath, glow, painting, paintSprite } = window.FortRendering;
  const { left, right, top, bottom } = window.FortSimulation.FORT;

  function lightPool(ctx, x, y, radius, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, .51);
    glow(ctx, 0, 0, radius, color);
    ctx.restore();
  }

  function fire(ctx, x, y, time, scale, night) {
    const beat = time / 128 + x;
    const gust = Math.sin(beat) * 2.2 + Math.sin(beat * .33) * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    glow(ctx, 0, -8, (night ? 90 : 52) + gust, night ? '#ff9227b8' : '#ff9c289b');
    glow(ctx, 0, -11, 28, '#ff8111');
    for (const dir of [-1, 1]) {
      const height = 15 + Math.sin(beat * dir) * 4;
      polygon(ctx, [[0,1],[13*dir,-4],[11*dir,-height],[6*dir,-8],[2*dir,-21]],
        '#fc6416', '#ffba33', 1.2);
    }
    ctx.beginPath();
    ctx.moveTo(-8, -1);
    ctx.bezierCurveTo(-10, -13, gust + 3, -14, gust - 2, -28);
    ctx.bezierCurveTo(gust + 10, -21, 4, -14, 8, -11);
    ctx.quadraticCurveTo(12, 1, -8, -1);
    ctx.fillStyle = '#ffcd39';
    ctx.fill();
    polygon(ctx, [[-6,-1],[-4,-9],[1+gust*.7,-16],[2,-7],[6,-8],[5,0]], '#fffad6');
    for (let i = 0; i < 7; i++) {
      const rise = (time * (.018 + .003 * i) + i * 7 + x) % 47;
      const drift = Math.cos(beat * .37 + i * 8) * (4 + rise * .25) + rise * .16;
      ellipse(ctx, drift, -rise - 7, 1.45 - rise / 42, 2 - rise / 28, '#ffe8a5');
    }
    ctx.restore();
  }

  function pennant(ctx, x, y, time, night) {
    const wave = Math.sin(time / 400 + x);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.1, 1.15);
    strokePath(ctx, [[0,1],[0,-31]], '#382122', 4);
    strokePath(ctx, [[-1,1],[-1,-31]], '#e0a153', 1.4);
    ellipse(ctx, 0, -31, 3, 3, '#efbc62');
    ellipse(ctx, -1, -32, 1.25, 1.25, '#fff3ae');
    ctx.beginPath();
    ctx.moveTo(1, -29);
    ctx.bezierCurveTo(16, -35, 20, -18 + wave * 5, 39, -25 + wave * 4);
    ctx.lineTo(28, -16 + wave * 3);
    ctx.lineTo(35, -9 + wave * 4);
    ctx.bezierCurveTo(20, -1 + wave * 3, 14, -16, 1, -9);
    ctx.closePath();
    const silk = ctx.createLinearGradient(0, 0, 36, 0);
    silk.addColorStop(0, '#80202c');
    silk.addColorStop(.26, night ? '#dc4138' : '#ff6545');
    silk.addColorStop(.64, '#9f1f33');
    silk.addColorStop(1, '#e43c32');
    ctx.fillStyle = silk;
    ctx.fill();
    ctx.lineWidth = 1.35;
    ctx.strokeStyle = '#ffc268';
    ctx.stroke();
    polygon(ctx, [[6,-21],[11,-26],[16,-20],[11,-15]], '#ffe393');
    ctx.restore();
  }

  // A signal tower only occupies an actual perimeter wall, never the open gate.
  function signalTower(ctx, x, y, time, night, corner, stone) {
    const pillar = painting('pillar', night);
    const scale = corner ? 1 : .76;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    lightPool(ctx, 6, 12, 51, '#110e15e6');
    ellipse(ctx, 1, 11, 32, 11, '#1a181dbd');
    if (pillar) paintSprite(ctx, pillar, 0, 18, 57, 75);
    else polygon(ctx, [[-25,14],[-20,-44],[20,-44],[25,14]], '#696157', '#392c27', 2);
    if (corner) pennant(ctx, 16, -52, time + x, night);
    const cap = night ? '#85859b' : '#cfad8d';
    const shade = night ? '#383044' : '#704938';
    ellipse(ctx, 0, -40, 28, 11, shade);
    ellipse(ctx, 0, -45, 28, 11, cap);
    ellipse(ctx, 0, -46, 21, 8, '#372433');
    ellipse(ctx, 0, -45, 17, 6, '#b94312');
    for (let i = -2; i <= 2; i++) {
      const a = i * .73;
      const dx = Math.sin(a) * 25;
      const dy = Math.cos(a) * 8 - 43;
      polygon(ctx, [[dx-5,dy-5],[dx+5,dy-5],[dx+5,dy+5],[dx-5,dy+5]],
        shade, '#271e24', 1.5);
      polygon(ctx, [[dx-5,dy-5],[dx-2,dy-9],[dx+6,dy-9],[dx+5,dy-5]], cap);
      strokePath(ctx, [[dx-5,dy+3],[dx-5,dy-5],[dx+5,dy-5]], '#edc68c', 1.5);
    }
    fire(ctx, 0, -44, time + 3 * x, 1.1, night);
    polygon(ctx, [[-7,-15],[0,-24],[7,-15],[0,-6]], stone ? '#80e7ef' : '#552b26', '#ffc368', 2);
    ellipse(ctx, 0, -15, 2.7, 3.5, '#ffec9b');
    ctx.restore();
  }

  function wallLamp(ctx, x, y, time, night) {
    const flicker = Math.sin(time / 156 + x + y) * 4;
    lightPool(ctx, x, y, 57 + flicker, night ? '#ffa934ab' : '#ffb65263');
    polygon(ctx, [[x-10,y-20],[x+10,y-20],[x+9,y+1],[x,y+9],[x-9,y+1]],
      night ? '#6e2638' : '#ac292c', '#46232a', 2);
    polygon(ctx, [[x-5,y],[x,y-5],[x+5,y],[x,y+5]], '#ffc675');
    const lantern = painting('lamp');
    if (lantern) ctx.drawImage(lantern, 102, 50, 93, 146, x - 10, y - 31, 20, 31);
    glow(ctx, x, y - 17, 32 + flicker, '#ff9c20be');
    ellipse(ctx, x, y - 17, 3, 5, '#fff2a2');
  }

  function drawFortDetail(ctx, wall, walls, x, y, night, time) {
    const { col, row, kind } = wall;
    const side = (col === left || col === right) && row >= top && row <= bottom;
    const across = (row === top || row === bottom) && col >= left && col <= right;
    if (!across && !side) return;
    const index = row * COLS + col;
    const step = across ? 1 : COLS;
    const end = !walls.get(index - step)?.hp || !walls.get(index + step)?.hp;
    if ((side && across) || end) {
      signalTower(ctx, x, y, time, night, side && across, kind === 'bulwark');
    } else if ((across ? col - left : row - top) % 4 === 0) {
      wallLamp(ctx, x, y, time, night);
    }
  }

  Object.assign(window.FortRendering, { drawFortDetail, lightPool, fire });
})();
