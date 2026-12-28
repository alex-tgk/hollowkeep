(() => {
  "use strict";

  const { WIDTH, HEIGHT, TILE, seededRandom, glow, ellipse, polygon, strokePath } = window.FortRendering;
  const { BEACON } = window.FortSimulation;

  // These passes bake into the geography cache; roads, towers and units retain
  // their original colors. Use a separate random stream so a new climate never
  // shifts the painted footprint of an obstacle.
  function gradeRealm(ctx, act, night) {
    const ice = act === 2;
    ctx.save();
    ctx.globalCompositeOperation = "color";
    ctx.fillStyle = ice ? "#569dddde" : "#a56d79e6";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = ice ? "screen" : "multiply";
    const grade = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    grade.addColorStop(0, ice ? "#addff6" : "#ed8160");
    grade.addColorStop(.54, ice ? "#3c91a4" : "#785386");
    grade.addColorStop(1, ice ? "#677dce" : "#f98248");
    ctx.globalAlpha = night ? .21 : .6;
    ctx.fillStyle = grade;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();
    const random = seededRandom(613);
    for (let i = 0; i < 90; i++) {
      const x = random() * WIDTH;
      const y = random() * HEIGHT;
      const size = random() * 175 + 30;
      glow(ctx, x, y, size, ice ? (night ? "#a4bafc22" : "#f2fbff51") : "#340c292e");
    }

    // Frost sigil / black sun inlaid in the existing compass.
    ctx.save();
    ctx.translate((BEACON.col + .5) * TILE, (BEACON.row + .5) * TILE);
    ctx.scale(1, .83);
    const color = ice ? "#96faff" : "#ff772b";
    glow(ctx, 0, 0, 186, color + "80");
    ellipse(ctx, 0, 0, 76, 76, ice ? "#2469aa77" : "#110a20bd");
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    for (let i = 0; i < 16; i++) {
      ctx.rotate(Math.PI / 8);
      polygon(ctx, [[-10,-79],[0,i % 2 ? -104 : -135],[10,-79],[0,-91]], color + "95");
      if (i % 2 === 0) polygon(ctx, [[0,-159],[5,-151],[0,-143],[-5,-151]], color);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, 2 * Math.PI);
    ctx.strokeStyle = ice ? "#cdfdff" : "#ffcc72";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function drawChannel(ctx, channel, water, act, night) {
    const ice = act === 2;
    const random = seededRandom(371);
    ctx.save();
    const palette = ice
      ? ["#c7f9ff", "#62d5ef", "#368cc8", "#164ea3"]
      : ["#1e1125", "#a42a20", "#fa5013", "#ffb139"];
    ctx.globalAlpha = night && ice ? .71 : 1;
    ctx.shadowColor = palette[2];
    ctx.shadowBlur = ice ? 7 : 24;
    for (const [index, width] of [54, 49, 44, 26].entries()) {
      ctx.strokeStyle = palette[index];
      ctx.lineWidth = width;
      ctx.stroke(channel);
      ctx.shadowBlur = 0;
    }
    for (const {x, y} of water) {
      for (let i = 0; i < 14; i++) {
        const u = x + random() * 38 - 19;
        const v = y + random() * TILE - TILE / 2;
        const w = 3 + random() * 11;
        polygon(ctx, [[u-w,v],[u-3,v-w],[u+w,v-5],[u+w*.7,v+w*.6],[u,v+w]],
          ice ? "#a0faff59" : i % 3 ? "#6d193578" : "#291528b5");
        strokePath(ctx, [[u-w,v],[u-3,v-w],[u+w,v-5]], ice ? "#eeffff93" : "#ffe571be", 1.4);
      }
    }
    ctx.restore();
  }

  function drawCrags(ctx, land, act, night) {
    const random = seededRandom(8114);
    const ice = act === 2;
    const rim = ice ? "#dcffff" : "#ff8b3c";
    ctx.save();
    for (const {x, y, kind} of land) {
      if (kind !== "rock") continue;
      ctx.globalAlpha = night && ice ? .8 : 1;
      glow(ctx, x, y, 60, ice ? "#6fb9ff9e" : "#ff3b00af");
      ellipse(ctx, x, y + 13, 24, 10, "#130929a8");
      for (let i = 0; i < 3; i++) {
        const u = x + (i - 1) * 13;
        const base = y + 13 + random() * 9;
        const tip = base - (i === 1 ? 44 : 17) - random() * 22;
        const peak = u + (i - 1) * 9 + random() * 8 - 4;
        const crown = [peak, tip];
        polygon(ctx, [[u-10,base],[peak-8,tip+14],crown,[u+1,base+3]], ice ? "#72cdec" : "#62223b");
        polygon(ctx, [[u+1,base+3],crown,[peak+10,tip+11],[u+11,base-4]], ice ? "#32649a" : "#211226");
        polygon(ctx, [[peak-8,tip+14],crown,[peak+10,tip+11],[peak-2,tip+20]], ice ? rim : "#a9442d");
        strokePath(ctx, [[peak+10,tip+11],crown,[peak-7,tip+14],[u-9,base-3]], rim, 1.5);
        strokePath(ctx, [[peak-2,tip+20],[u+1,base+2]], rim + "aa", 1.5);
      }
    }
    ctx.restore();
  }

  Object.assign(window.FortRendering, { gradeRealm, drawChannel, drawCrags });
})();
