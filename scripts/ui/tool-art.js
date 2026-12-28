(() => {
  "use strict";

  const { drawStructure, drawBulwark, drawTimberStake } = window.FortRendering;

  function draw(canvas, kind) {
    const ctx = canvas.getContext("2d");
    function paint() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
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
        const scale = kind === "tower" ? 0.74 : 1;
        ctx.translate(36, kind === "tower" ? 56 : 44);
        ctx.scale(scale, scale);
        ctx.translate(-30, -30);
        drawStructure(ctx, { col: 0, row: 0, kind }, false, 0);
      }
      ctx.restore();
    }

    paint();
    if (document.readyState !== "complete") window.addEventListener("load", paint, { once: true });
  }

  window.FortToolArt = { draw };
})();
