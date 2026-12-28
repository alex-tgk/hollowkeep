(() => {
  "use strict";

  const { glow, polygon, ellipse, strokePath, painting } = window.FortRendering;
  const styles = {
    citadel: { trim: "#ffbd3d", light: "#ffef9b", stone: "#465697", shade: "#17203e", spell: "#5ebdff" },
    bastion: { trim: "#6ff8de", light: "#deffff", stone: "#388ba6", shade: "#123463", spell: "#68ffff" }
  };
  const stamps = new Map();

  function wing(ctx, x, y, tall, style, ice) {
    const {trim, light, stone, shade, spell} = style;
    const top = y - tall;
    ctx.save();
    ctx.translate(x, 0);
    ellipse(ctx, 0, y + 1, 18, 8, "#101026d9");
    polygon(ctx, [[-16,y],[-11,top],[11,top],[16,y],[0,y+5]], stone, "#111937", 2);
    polygon(ctx, [[0,y+5],[0,top],[11,top],[16,y]], shade);
    for (const v of [y - 9, top + 10, top - 1]) {
      polygon(ctx, [[-15,v-4],[0,v],[15,v-4],[14,v],[0,v+4],[-14,v]], trim, shade, 1.1);
      strokePath(ctx, [[-14,v-4],[0,v]], light, 1.5);
    }
    for (const sign of [-1,1]) {
      const u = sign * 6;
      polygon(ctx, [[u-3,top+26],[u,top+16],[u+3,top+26],[u+3,y-15],[u-3,y-15]], light, shade, 2);
      glow(ctx, u, top+24, 9, spell+"aa");
    }
    if (ice) {
      for (const sign of [-1, 1]) {
        polygon(ctx, [[0,top],[sign*17,top-24],[sign*12,top+4]], stone, light, 1.6);
      }
      polygon(ctx, [[0,top-39],[10,top-14],[0,top+6],[-10,top-14]], trim, light, 1.5);
      polygon(ctx, [[0,top-39],[0,top+6],[-10,top-14]], "#4284cf");
      strokePath(ctx, [[-9,top-14],[0,top-9],[10,top-14]], light, 2);
    } else {
      polygon(ctx, [[-16,top-4],[0,top-28],[16,top-4],[0,top+1]], shade, trim, 2);
      polygon(ctx, [[-15,top-4],[0,top-27],[0,top+1]], "#3265e8");
      strokePath(ctx, [[-10,top-12],[0,top-7],[10,top-12]], trim, 2.5);
      polygon(ctx, [[0,top-38],[4,top-24],[0,top-17],[-4,top-24]], trim, light);
    }
    ctx.restore();
  }

  // Cache the stonework at high resolution; only the charge ring and spell
  // arcs move. Deferred sprite loads should invalidate a fallback stamp.
  function masonry(kind, ascended) {
    const asset = painting("citadel");
    const key = kind + ascended;
    const stamp = stamps.get(key);
    if (stamp && stamp.asset === asset) return stamp.canvas;
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 400;
    const brush = canvas.getContext("2d");
    brush.scale(2, 2);
    brush.translate(120, 175);
    const style = styles[kind];
    const ice = kind === "bastion";
    ellipse(brush, 0, -15, 68, 17, style.shade);
    ellipse(brush, 0, -19, 67, 14, style.trim);
    ellipse(brush, 0, -21, 66, 14, style.stone);
    for (const direction of [-1,1]) {
      if (ascended) wing(brush, 31*direction, -54, 57, style, ice);
      wing(brush, (ascended ? 57 : 45)*direction, -16, ascended ? 66 : 54, style, ice);
    }
    const width = ascended ? 128 : 111;
    if (asset) {
      // Shift the warm beacon fire to glacial blue without altering other
      // sprites. Additional faceted fins keep the silhouette distinct.
      if (ice) brush.filter = "hue-rotate(153deg) saturate(.85)";
      brush.drawImage(asset, -width/2, -width, width, width);
      brush.filter = "none";
    }
    if (ice) {
      for (const sign of [-1,1]) {
        polygon(brush, [[0,-width+28],[sign*23,-width+2],[sign*14,-width+30]],
          "#297dcd", style.light, 2);
      }
      polygon(brush, [[0,-width-14],[13,-width+12],[0,-width+32],[-13,-width+12]], style.trim, style.light, 2);
      polygon(brush, [[0,-width-14],[0,-width+32],[-13,-width+12]], "#398edb");
      strokePath(brush, [[-12,-width+12],[0,-width+15],[12,-width+12]], style.light, 2);
    }
    stamps.set(key,{canvas, asset});
    return canvas;
  }

  function castle(ctx, kind, ascended, t, charge) {
    const {light, spell, trim} = styles[kind];
    const ice = kind === "bastion";
    const h = ascended ? -129 : -112;
    const pulse = Math.sin(t * 4);
    const { glint } = window.FortRendering.magic;
    ctx.save();
    glow(ctx, 0, h+37, 110, spell+"69");
    if (ascended) {
      // Use only the near semicircle, so a charged cast is never hidden
      // behind the keep, and the gauge never cuts through the gate.
      for (const [progress, color, width] of [[1, "#061026bc", 8], [charge, spell, 4]]) {
        ctx.beginPath();
        ctx.ellipse(0, -15, 83, 28, 0, Math.PI, (1-progress)*Math.PI, true);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
      if (charge > 0) glint(ctx, -83*Math.cos(charge*Math.PI), -15+28*Math.sin(charge*Math.PI), 6, 7);
    }
    ctx.drawImage(masonry(kind, ascended), -120, -175, 240, 200);
    for (const sign of [-1,1]) {
      const x = sign * (ascended ? 57 : 45);
      const y = ascended ? -120 : -108;
      glow(ctx, x, y, 22 + pulse * 4, spell+"e6");
      glint(ctx, x, y, 10, 14, light);
      if (ice) {
        for (let i = 0; i < 3; i++) {
          const dx = sign * (13 + i*11);
          const dy = h - 14 * Math.sin(i+.5) - pulse*4;
          polygon(ctx, [[dx-3,dy],[dx,dy-7],[dx+3,dy],[dx,dy+7]], spell, light);
        }
      } else {
        const path = [[x,y]];
        for (let j = 1; j < 8; j++) {
          const u = j/8;
          path.push([x*(1-u), y+(h-y)*u + Math.sin(t*16+j*13.5+sign)*7 - Math.sin(u*Math.PI)*12]);
        }
        path.push([0,h]);
        strokePath(ctx, path, "#347affaf", 8);
        strokePath(ctx, path, "#cdffff", 2.1);
      }
      if (ascended) glint(ctx, sign*31, -149, 8, 12, light);
    }
    glow(ctx, 0, h, 39 + pulse*4, trim+"ce");
    glint(ctx, 0, h, 17 + pulse*3, 20, light);
    ctx.restore();
  }

  function preview(canvas, kind, ascended = false) {
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.setTransform(canvas.width / 240, 0, 0, canvas.height / 200, 0, 0);
    ctx.clearRect(0, 0, 240, 200);
    ctx.translate(120, ascended ? 174 : 162);
    castle(ctx, kind, ascended, .82, 1);
    ctx.restore();
  }

  window.FortCastle = { preview };
  window.FortRendering.castle = castle;
})();
