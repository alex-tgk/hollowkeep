(() => {
  "use strict";

  const { TILE, ellipse, glow, polygon, strokePath, seededRandom } = window.FortRendering;
  const { BEACON, FORT } = window.FortSimulation;
  const turn = Math.PI * 2;

  // Baked with the landscape. The inlaid sun compass belongs to the ground:
  // its stones never block a route, even when covered in defensive buildings.
  function drawCourtyard(ctx, night) {
    const random = seededRandom(4210);
    const stones = night
      ? ["#21445a", "#283c58", "#263c50", "#334c68", "#253b57"]
      : ["#928566", "#887c62", "#a49471", "#8b886f", "#9b9077"];
    const mortar = night ? "#0a1830" : "#353c34";
    const edge = night ? "#74a3b4" : "#eee0b6";
    const metal = night ? "#6a9ab5" : "#efd38b";
    ctx.save();
    ctx.translate((BEACON.col + .5) * TILE, (BEACON.row + .5) * TILE);
    const halfWidth = (FORT.right - FORT.left) * TILE / 2;
    const halfHeight = (FORT.bottom - FORT.top) * TILE / 2;
    glow(ctx, 0, 0, 410, night ? "#031533e0" : "#dbc58392");

    function paver(vertices, wear) {
      ctx.globalAlpha = wear;
      const fill = stones[Math.floor(random() * stones.length)];
      polygon(ctx, vertices, fill, mortar, 2.3);
      ctx.globalAlpha = wear * .58;
      strokePath(ctx, vertices.slice(0, 2), edge, 1.7);
      if (random() > .6) {
        const [x, y] = vertices[0];
        strokePath(ctx, [[x+8,y+2],[x+10,y+6],[x+7,y+8],[x+10,y+13]], mortar, 1);
      }
    }

    // Crumbled paving follows the ramparts. Grouped gaps leave moss showing.
    for (let side = 0; side < 4; side++) {
      const width = side % 2 ? halfHeight : halfWidth;
      const distance = side % 2 ? halfWidth : halfHeight;
      for (let y = 0; y < 4; y++) {
        for (let x = -width + 18 * (y % 2); x < width - 26; x += 31) {
          const decay = Math.cos(x / 44 + side) * .12 + random() * .52;
          if (decay < .12 * y) continue;
          ctx.save();
          ctx.translate(x, -distance + y * 21);
          ctx.rotate((random() - .5) * .16);
          paver([[2,1],[29,0],[30,15],[25,20],[0,19]], .8 - y * .18);
          ctx.restore();
        }
      }
      ctx.rotate(turn / 4);
    }

    // Radial flagstones around the sanctuary, individually chipped and graded.
    ctx.save();
    ctx.scale(1, .83);
    for (let ring = 1; ring <= 9; ring++) {
      const n = ring * 6 + 4;
      const angle = turn / n;
      const r = ring * 25;
      for (let i = 0; i < n; i++) {
        ctx.rotate(angle);
        const erosion = random() * .3 + Math.sin(i * .93) * .1;
        if (ring > 6 && erosion < (ring - 7) * .11) continue;
        const w = Math.tan(angle / 2) * r;
        const w2 = Math.tan(angle / 2) * (r + 24);
        paver([[-w2 + 1,-r-24],[w2,-r-24],[w,-r-4],[w-4,-r],[-w,-r]],
          Math.min(.97, (10 - ring) * .18 + erosion));
      }
      ctx.rotate(angle * .5);
    }
    function circle(radius, color, thickness) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, turn);
      ctx.strokeStyle = color;
      ctx.lineWidth = thickness;
      ctx.stroke();
    }
    ctx.globalAlpha = .72;
    for (const r of [77, 146, 154, 196]) {
      circle(r, mortar, 6);
      circle(r, metal, 2);
    }
    ctx.setLineDash([3, 8]);
    circle(184, metal, 6);
    ctx.setLineDash([]);
    for (let i = 0; i < 16; i++) {
      ctx.rotate(turn / 16);
      const reach = i % 2 ? 130 : i % 4 ? 173 : 210;
      ctx.globalAlpha = .62;
      polygon(ctx, [[-29,-73],[0,-reach],[29,-73],[0,-95]], metal, mortar, 3);
      polygon(ctx, [[0,-reach],[29,-73],[0,-95]], mortar);
      if (i % 2 === 0) {
        polygon(ctx, [[0,-165],[10,-151],[0,-137],[-10,-151]], mortar, metal, 3);
      }
    }
    ctx.restore();

    // Tiny wildflowers at the wall foot soften the straight stone borders.
    for (let i = 0; i < 115; i++) {
      const side = random() > .5;
      const sign = random() > .5 ? -1 : 1;
      const x = side ? (halfWidth-26-random()*45)*sign : (random()*2-1)*halfWidth;
      const y = side ? (random()*2-1)*halfHeight : (halfHeight-27-random()*37)*sign;
      if (y > 0 && x > halfWidth - 255 && x < halfWidth - 45) continue;
      for (let j = 0; j < 10; j++) {
        const dx = x + random()*20;
        const dy = y + random()*13;
        ellipse(ctx, dx+1, dy+3, 5, 3, night ? "#101e34" : "#213630");
        ellipse(ctx, dx, dy, 4, 3, night ? "#215064" : "#65823b");
        if (random() < .25) ellipse(ctx, dx, dy-2, 2, 2, night ? "#8199c3" : "#ffd27f");
      }
    }
    ctx.restore();
  }

  window.FortRendering.drawCourtyard = drawCourtyard;
})();
