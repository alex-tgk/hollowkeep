(() => {
  "use strict";

  const { drawStructure, drawBulwark, drawTimberStake } = window.FortRendering;

  function draw(canvas, kind, level = 1, path) {
    const ctx = canvas.getContext("2d");
    function paint() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(canvas.width / 72, canvas.height / 72);
      ctx.shadowColor = "#100b08";
      ctx.shadowBlur = 5;
      if (kind === "wall") {
        for (let i = -3; i <= 3; i++) {
          drawTimberStake(ctx, 36 + i * 8, 58, 39 - Math.abs(i) * 3, false, false);
        }
        ctx.fillStyle = "#492b1a";
        ctx.fillRect(6, 39, 60, 7);
        ctx.fillStyle = "#cc9255";
        ctx.fillRect(6, 39, 60, 2);
      } else if (kind === "bulwark") {
        drawBulwark(ctx, 36, 43, false);
      } else {
        const height = { tower: 74, storm: 65, cannon: 50, venom: 64, sky: 65, prism: 68,
          repeater: 65, mill: 45, frost: 53, ember: 52, snare: 32, signal: 60, waystone: 41 }[kind] ?? 60;
        const scale = Math.min(1, 69 / (height + (level > 1 || path ? 30 : 22)));
        ctx.translate(36, 2 + height * scale);
        ctx.scale(scale, scale);
        ctx.translate(-30, -30);
        drawStructure(ctx, { col: 0, row: 0, kind, level, path, icon: true }, false, 0);
      }
      ctx.restore();
    }

    paint();
    if (document.readyState !== "complete") window.addEventListener("load", paint, { once: true });
  }

  window.FortToolArt = { draw };
})();
