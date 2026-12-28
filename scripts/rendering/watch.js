(() => {
  "use strict";

  const { TILE, WIDTH, HEIGHT, glow, ellipse, polygon, seededRandom } = window.FortRendering;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const random = seededRandom(678);
  const pollen = Array.from({ length: 56 }, () => ({
    x: random() * WIDTH, y: random() * HEIGHT,
    speed: .45 + random(), phase: random() * Math.PI * 2
  }));

  function sunbeams(ctx, t) {
    ctx.save();
    ctx.transform(1, 0, -.56, 1, WIDTH * .38, 0);
    const fog = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    fog.addColorStop(0, "#fff7af33");
    fog.addColorStop(.64, "#ffdc7620");
    fog.addColorStop(1, "#ffd85a00");
    for (let i = 0; i < 14; i++) {
      const start = (i * i * 73) % (WIDTH * .85) + 20 * Math.cos(t * .24 + i * 2);
      const spread = 12 + 20 * Math.sin(i);
      ctx.globalAlpha = .26 + .22 * Math.cos(i + t * .35);
      polygon(ctx, [[start,0],[start+spread,0],[start+spread+38,HEIGHT],[start-18,HEIGHT]], fog);
    }
    ctx.restore();
  }

  // Pairs of migrating hawks bank over the meadow. They have no hitbox.
  function hawks(ctx, t) {
    const flight = (t + 8) % 36;
    if (flight > 22) return;
    ctx.save();
    ctx.globalAlpha = .21;
    for (let i = 0; i < 3; i++) {
      const x = (flight - 1) * (WIDTH + 150) / 20 - 85 * i;
      const y = HEIGHT * (.68 + .18 * Math.cos(flight * .22 + i * .28)) - i * 31;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-.18 + .4 * Math.cos(flight * .34 + i));
      const wings = .85 + Math.pow(Math.max(0, Math.sin(t * 1.2 + i)), 6) * Math.cos(t * 8) * .4;
      ctx.scale(.8, wings);
      ctx.fillStyle = "#081924";
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.quadraticCurveTo(0, -6, -10, -28);
      ctx.quadraticCurveTo(-10, -7, -4, -2);
      ctx.lineTo(-16, -5);
      ctx.lineTo(-16, 5);
      ctx.lineTo(-4, 2);
      ctx.quadraticCurveTo(-10, 7, -10, 28);
      ctx.quadraticCurveTo(0, 6, 14, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function air(ctx, state, time, act) {
    const t = time / 1000;
    ctx.save();
    if (act === 1 && state.weather === "clear" && state.phase === "day") {
      sunbeams(ctx, t);
      if (!reduced.matches) hawks(ctx, t);
    }
    const night = state.phase === "night";
    const tint = state.bloodMoon || act === 3 ? "#ff5730" : act === 2 ? "#abfbff" : night ? "#8ffce5" : "#ffe791";
    for (const mote of pollen) {
      const a = t * mote.speed + mote.phase;
      const intensity = Math.max(0, Math.sin(a));
      if (intensity < .15) continue;
      const x = mote.x + Math.cos(a * .51) * 47;
      const y = mote.y + Math.sin(a * .6) * 24;
      ctx.globalAlpha = intensity * (night ? .92 : .55);
      glow(ctx, x, y, 13, tint + "99");
      ellipse(ctx, x, y, 1.8, 1.8, tint);
    }
    ctx.restore();
  }

  // Light flows out along the ramparts as a new watch begins.
  let lastNight = false;
  let start = -Infinity;
  function twilight(ctx, state, time) {
    const night = state.phase === "night";
    if (night && !lastNight) start = time;
    lastNight = night;
    if (reduced.matches || !night || time - start > 2300) return;
    const p = Math.max(0, (time - start) / 2300);
    const x = (state.beacon.col + .5) * TILE;
    const y = (state.beacon.row + .5) * TILE;
    const radius = 60 + Math.pow(p, .85) * WIDTH * .65;
    const ring = ctx.createRadialGradient(x, y, 0, x, y, radius);
    const tint = state.bloodMoon ? "#ff5735" : "#78cfff";
    ring.addColorStop(0, tint + "00");
    ring.addColorStop(.77, tint + "00");
    ring.addColorStop(.96, tint + "59");
    ring.addColorStop(.97, "#ffebb3b0");
    ring.addColorStop(1, tint + "00");
    ctx.save();
    ctx.globalAlpha = (1 - p) * .85;
    ctx.fillStyle = ring;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
  }

  function watchLight(ctx, state, time, camera, act = 1) {
    air(ctx, state, time, act);
    twilight(ctx, state, time);
    const { x, y, width, height } = camera;
    ctx.save();
    ctx.translate(x + width / 2, y + height / 2);
    ctx.scale(width, height);
    const shade = ctx.createRadialGradient(0, 0, .28, 0, 0, .73);
    shade.addColorStop(0, "#000d1b00");
    shade.addColorStop(.65, "#040c201c");
    shade.addColorStop(1, state.bloodMoon ? "#730e1ea3" : "#050e2676");
    ctx.fillStyle = shade;
    ctx.fillRect(-.5, -.5, 1, 1);
    ctx.restore();
  }

  window.FortRendering.watchLight = watchLight;
})();
