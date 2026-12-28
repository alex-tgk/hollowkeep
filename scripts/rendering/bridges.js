(() => {
  "use strict";

  const { TILE, COLS, ROWS, ellipse, strokePath, glow, polygon } = window.FortRendering;
  const { RIVER_COL } = window.FortCore;

  function bridgeTiles(terrain) {
    const tiles = [];
    if (!terrain?.size) return tiles;
    for (let row = 0; row < ROWS; row++) {
      const index = row * COLS + RIVER_COL;
      if (!terrain.has(index)) {
        tiles.push({ x: (RIVER_COL + .5) * TILE, y: (row + .5) * TILE, index });
      }
    }
    return tiles;
  }

  function drawBridge(ctx, { x, y }, night) {
    ctx.save();
    ctx.translate(x, y);
    const dark = night ? "#141326" : "#38231c";
    const wood = night ? "#625673" : "#b97343";
    const light = night ? "#b4afc8" : "#ffce86";
    ctx.fillStyle = "#0b0b22a1";
    ctx.fillRect(-66, -23, 140, 64);
    ctx.fillStyle = dark;
    ctx.fillRect(-70, -29, 140, 58);

    for (let i = -6; i <= 6; i++) {
      const dx = i * 11;
      const slope = Math.pow(i / 6, 2) * 5;
      const start = -28 + slope + (i % 2);
      const end = 22 + slope;
      polygon(ctx, [[dx-5,start],[dx+5,start],[dx+5,end],[dx-4,end+1]],
        i % 3 ? wood : night ? "#514963" : "#a8643b", dark, 1.4);
      strokePath(ctx, [[dx-4,start+2],[dx-3,end-2]], light, 1.2);
      for (const pin of [start + 6, end - 5]) ellipse(ctx, dx, pin, 1.3, 1.6, dark);
    }
    for (const top of [-31, 18]) {
      const line = [[-68,top+4],[-43,top-1],[0,top-4],[43,top-1],[68,top+4]];
      strokePath(ctx, line, dark, 7);
      strokePath(ctx, line, light, 2);
      for (const dx of [-62, -39, 39, 62]) {
        const dy = top + (Math.abs(dx) === 62 ? 5 : 0);
        ctx.fillStyle = dark;
        ctx.fillRect(dx-5,dy-8,10,16);
        ellipse(ctx, dx, dy - 7, 6, 4, wood);
        ellipse(ctx, dx, dy - 9, 5, 3, light);
        if (top < 0 && Math.abs(dx) === 62) {
          glow(ctx, dx, dy-14, 28, night ? "#ff8725ef" : "#ffa926a3");
          ellipse(ctx, dx, dy-14, 3, 6, "#fff598");
        }
      }
    }
    ctx.restore();
  }
  Object.assign(window.FortRendering, { bridgeTiles, drawBridge });
})();
