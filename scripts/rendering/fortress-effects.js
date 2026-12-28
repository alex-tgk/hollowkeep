(() => {
  "use strict";

  const { TILE, polygon, strokePath, magic } = window.FortRendering;
  const { ring, glint } = magic;

  function freeze(ctx, effect, x, y, age) {
    const height = Math.min(1, age * 6) * 36;
    ctx.translate(x, y + 21);
    ring(ctx, 0, 0, 23, "#95ffff", 2.5, .45);
    for (const i of [-1,1,0]) {
      const top = -height * (i === 0 ? 1.27 : 1);
      const u = i * 14;
      polygon(ctx, [[u-9,0],[u*1.5,top],[u+9,0],[u,6]], "#438cff72", "#85fbffb7", 1.5);
      polygon(ctx, [[u*1.5,top],[u+9,0],[u,6]], "#8bffff88");
    }
  }

  function iceRay(ctx, distance, angle) {
    ctx.save();
    ctx.rotate(angle);
    strokePath(ctx, [[72,0],[distance,0]], "#70ecffbb", 3);
    for (const n of [.62,.84]) {
      const v = n*distance;
      const w = distance*.11;
      strokePath(ctx, [[v+w,-w],[v,0],[v+w,w]], "#a8fbff", 2);
    }
    polygon(ctx, [[distance-27,0],[distance,-9],[distance+12,0],[distance,9]], "#6bf5ffb0", "#cbffff");
    ctx.restore();
  }

  function stormRay(ctx, distance, angle, phase) {
    const points = [];
    for (let j = 0; j <= 13; j++) {
      const r = distance * j/13;
      const a = angle + .06 * Math.sin(j * 2.3 + angle + phase);
      points.push([r*Math.cos(a), r*Math.sin(a)]);
    }
    strokePath(ctx, points, "#407dff74", 11);
    strokePath(ctx, points, "#ffedab", 2);
    glint(ctx, ...points.at(-1), 11, 19);
  }

  function signature(ctx, effect, x, y, age) {
    const ice = effect.kind === "blizzard";
    const color = ice ? "#65fff0" : "#ffbe4a";
    const distance = effect.radius * TILE * (1 - (1-age)**3);
    if (distance < 1) return;
    ctx.translate(x, y+12);
    const wave = ctx.createRadialGradient(0,0,0,0,0,distance);
    wave.addColorStop(0, color+"00");
    wave.addColorStop(.78, color+"0a");
    wave.addColorStop(.99, color+"59");
    wave.addColorStop(1, color+"00");
    ctx.fillStyle = wave;
    ctx.fillRect(-distance, -distance, distance*2, distance*2);
    ring(ctx, 0, 0, distance, color, 4*(1-age));
    ctx.rotate(age * .42);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI/6;
      if (ice) iceRay(ctx, distance * (i%2 ? 1 : .54), angle);
      else stormRay(ctx, distance * (i%2 ? 1 : .75), angle, age*16);
    }
    ctx.setLineDash([16,13,3,13]);
    ring(ctx, 0, 0, distance*.92, "#dfffff", 2);
  }

  Object.assign(window.FortRendering, { signature, freeze });
})();
