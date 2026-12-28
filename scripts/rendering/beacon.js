(() => {
  "use strict";

  const { TILE, glow, polygon, ellipse, painting, paintSprite } = window.FortRendering;
  const { BEACON_CRITICAL_HP } = window.FortCore;
  const colors = { barrage: "#ffb32a", aegis: "#58efc1", winter: "#6aceff" };
  const circle = Math.PI * 2;

  function sigil(ctx, color, t, charge) {
    ctx.save();
    ctx.scale(1, .83);
    ctx.globalAlpha = .64;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    for (const [radius, dash, speed] of [[80, [30, 11, 3, 5], .24], [93, [2, 10], -.35]]) {
      ctx.rotate(t * speed);
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, circle);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = .85;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(circle / 8);
      const distance = 90 + Math.sin(t * 1.5 + i) * 4;
      polygon(ctx, [[-5,distance],[0,distance+10],[5,distance],[0,distance-9]], color, "#fff3c9", 1.2);
    }
    if (charge > 0) {
      ctx.globalAlpha = charge;
      ctx.lineWidth = 3 * charge;
      ctx.beginPath();
      ctx.arc(0, 0, 75 + (1 - charge) * 140, 0, circle);
      ctx.stroke();
    }
    ctx.restore();
  }

  function flame(ctx, color, time, charge) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const shimmer = Math.sin(time * 5.1) * 4 + Math.sin(time * 11) * 2;
    const h = 170 + shimmer + charge * 60;
    const beam = ctx.createLinearGradient(0, -h, 0, 0);
    beam.addColorStop(0, color + "00");
    beam.addColorStop(1, color + "8a");
    for (const width of [2, 11, 24]) {
      polygon(ctx, [[-width,-h],[width,-h],[width*.15,0],[-width*.15,0]], beam);
    }
    glow(ctx, 0, 0, 46 + shimmer + charge * 36, color + "d5");
    for (let i = 1; i <= 22; i++) {
      const life = (time * (.38 + (i % 4) / 8) + i * .674) % 1;
      const spread = (1 + life) * 10;
      const x = Math.cos(time * 1.7 + i * 8) * spread + 18 * Math.sin(life * 3 + i);
      const y = -(34 + i * 3) * life;
      ctx.globalAlpha = 1 - life;
      ellipse(ctx, x, y, 1.2 + i % 2, 1.6 + i % 3, color);
    }
    ctx.restore();
  }

  function drawBeacon(ctx, state, time, night, hover) {
    const { beacon, effects, structures, walls } = state;
    const x = (beacon.col + .5) * TILE;
    const y = (beacon.row + .5) * TILE;
    const standing = beacon.hp > 0;
    const color = beacon.hp <= BEACON_CRITICAL_HP ? "#ff482c" : colors[state.power];
    const t = time / (night ? 1900 : 1000);
    const shot = effects.find(effect => effect.kind === "bolt" && effect.source === "beacon");
    const charge = shot ? shot.life / shot.duration : 0;
    const behind = (beacon.row - 1) * window.FortCore.COLS + beacon.col;
    const compact = structures.has(behind) || walls.get(behind)?.hp > 0;
    const sprite = painting(standing ? "citadel" : "rubble") || painting("beacon");
    ctx.save();
    ctx.translate(x, y);
    if (standing) {
      glow(ctx, 0, 0, night ? 243 : 152, color + (night ? "84" : "66"));
      sigil(ctx, color, t, charge);
    }
    ellipse(ctx, 8, 10, 59, 23, "#040c1a58");
    ellipse(ctx, 0, 11, 51, 18, "#040c1acc");
    // Reveal the tile behind the keep when placing a structure there.
    if (hover?.row === beacon.row - 1 && hover.col === beacon.col) ctx.globalAlpha = .34;
    if (standing && state.fortress) {
      const occupied = (col, row) => {
        const tile = row * window.FortCore.COLS + col;
        return structures.has(tile) || walls.get(tile)?.hp > 0;
      };
      const sides = [beacon.col - 1, beacon.col + 1];
      const crowded = sides.some(col => occupied(col, beacon.row) || occupied(col, beacon.row - 1));
      const distant = [beacon.col, ...sides].some(col => occupied(col, beacon.row - 2));
      const scale = compact ? .5 : crowded ? .62 : distant ? .78 : 1.02;
      if (hover && Math.abs(hover.col - beacon.col) <= 1 &&
          hover.row <= beacon.row && hover.row >= beacon.row - 2) ctx.globalAlpha = .34;
      ctx.translate(0, 28);
      ctx.scale(scale, scale);
      window.FortRendering.castle(ctx, state.fortress, state.wave >= 21, t, state.fortressCharge);
      ctx.restore();
      return;
    }
    const size = compact ? 78 : 115;
    if (sprite) paintSprite(ctx, sprite, 0, 28, size, standing ? size : 62);
    else glow(ctx, 0, 0, 50, "#ffffbc");
    if (standing) {
      ctx.translate(0, 28 - size * .84);
      flame(ctx, color, t, charge);
    }
    ctx.restore();
  }
  window.FortRendering.drawBeacon = drawBeacon;
})();
