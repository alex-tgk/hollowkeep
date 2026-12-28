(() => {
  "use strict";

  // Each carved emblem has a silhouette and a second cut for its lit facets.
  const carvings = {
    thorn: ["#a5f081", "M-22 32 L-14 6 L-33 -5 L-9 -3 L-5 -29 L4 -11 L30 -31 L10 0 L27 8 L4 9 L-4 30 L-8 12Z", "M-22 32 L-4 0 L30 -31 L10 0 L4 9Z"],
    turnstile: ["#82e7eb", "M-29 30 V-12 H7 V-29 L33 -6 L7 16 V1 H-15 V30Z", "M-29 30 L-22 -6 H33 L7 16 V1 H-15 V30Z"],
    trail: ["#ffcf83", "M-27 10 Q-35 -24 -17 -20 Q-1 -16 -9 9Z M-25 16 H-10 V29 H-24Z M8 -3 Q-1 -33 17 -34 Q33 -30 25 0Z M9 4 L24 6 L22 18 L8 16Z", "M-27 10 Q-35 -24 -17 -20Z M8 -3 Q-1 -33 17 -34Z"],
    gauntlet: ["#fda174", "M-18 31 L-16 13 L-31 -7 L-25 -14 L-15 -6 V-26 L-7 -30 V-14 H-3 V-33 H6 V-14 H10 V-29 H18 V-10 H22 V-22 H30 L25 2 L15 14 L18 31Z", "M-18 31 L-16 13 L15 14Z M-15 -6 L25 2 L-10 9Z"],
    storm: ["#70caff", "M8 -35 L-22 5 H-5 L-12 36 L24 -7 H6 L16 -35Z", "M8 -35 L-5 5 H-22Z M6 -7 L-12 36 L-5 5Z"],
    glacier: ["#77e5ff", "M0 -16 L13 -28 L28 -21 L32 -5 L0 33 L-32 -5 L-28 -21 L-13 -28Z", "M0 -16 L11 -2 L0 33 L-11 -2Z M-32 -5 L-13 -28 L-11 -2Z M28 -21 L11 -2 L32 -5Z"],
    cinder: ["#ff8358", "M-7 -34 Q1 -12 -16 -7 L-18 -19 Q-40 22 0 32 Q34 26 24 -12 L16 -2 Q18 -23 -7 -34Z", "M1 29 Q-16 15 -5 2 L-3 11 L7 -10 Q26 18 1 29Z"],
    resolve: ["#ff8278", "M0 -33 L29 -22 L25 7 Q20 24 0 34 Q-20 24 -25 7 L-29 -22Z", "M0 -25 L21 -17 L17 7 L0 25Z M-16 -6 H-5 V-16 H5 V-6 H16 V4 H5 V15 H-5 V4 H-16Z"],
    harvest: ["#ffca5f", "M-24 25 L13 -30 L21 -24 L-16 32Z M-24 -26 Q-2 -14 22 -21 L26 -13 Q8 11 -23 0 Q-29 -13 -24 -26Z", "M-24 -26 L-17 -6 Q-1 1 20 -13 Q4 9 -23 0 Q-29 -13 -24 -26Z"],
    spring: ["#73f0b6", "M0 -35 C-4 -22 -25 -5 -23 11 C-19 41 20 41 23 11 C26 -5 6 -22 0 -35Z", "M-4 -17 Q-30 14 -3 24 Q-13 12 -4 -17Z M9 -3 L12 5 L19 8 L12 10 L9 17 L7 10 L0 8 L7 5Z"],
    talon: ["#b5f29e", "M-27 29 L-11 2 L-30 -14 L-6 -11 L-11 -28 L10 -16 L26 -28 Q31 15 -27 29Z", "M-27 29 L7 -5 L26 -28 Q16 8 -27 29Z"],
    hourglass: ["#c99fff", "M-23 -30 H23 V-23 H18 Q18 -7 6 0 Q18 8 18 23 H23 V30 H-23 V23 H-18 Q-18 8 -6 0 Q-18 -7 -18 -23 H-23Z", "M-12 -15 H12 L0 0Z M0 5 L13 21 H-13Z"],
    crown: ["#ffaf54", "M-32 -22 L-13 -8 L0 -31 L13 -8 L32 -22 L23 15 H-23Z M-23 20 H23 V27 H-23Z", "M0 -19 L8 -3 L0 11 L-8 -3Z M-27 -14 L-18 10 H-21Z M27 -14 L18 10 H21Z"],
    star: ["#ffdf76", "M0 -34 L9 -10 L34 -9 L14 7 L21 31 L0 17 L-21 31 L-14 7 L-34 -9 L-9 -10Z", "M0 -34 V0 L-9 -10Z M0 0 L34 -9 L14 7Z M0 0 L0 17 L-21 31Z"],
    compass: ["#7ae6de", "M0 -35 L8 -8 L35 0 L8 8 L0 35 L-8 8 L-35 0 L-8 -8Z", "M0 -35 V0 L-8 -8Z M35 0 H0 L8 -8Z M0 35 V0 L8 8Z M-35 0 H0 L-8 8Z"],
    anvil: ["#a5beea", "M-33 -16 H-14 V-23 H30 V-8 L12 1 L10 13 L24 19 V26 H-23 V19 L-9 13 L-11 1 Q-27 -1 -33 -16Z", "M-30 -13 H25 L9 -4 H-15Z M-8 15 L7 6 V15 L16 20 H-18Z"]
  };

  function emblem(id) {
    const [color, outline, facets] = carvings[id];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 280;
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.setProperty("--glow", color);
    const ctx = canvas.getContext("2d");
    ctx.translate(140, 140);
    ctx.scale(2, 2);

    function ring(radius, stroke, width) {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }

    const light = ctx.createRadialGradient(0, 0, 5, 0, 0, 62);
    light.addColorStop(0, color + "70");
    light.addColorStop(0.75, "#15151f");
    light.addColorStop(1, "#392821");
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();
    ring(56, "#765030", 4);
    ring(57, "#f9d28a", 1.3);
    ring(47, "#d5ab6c", 1);
    for (let i = 0; i < 48; i++) {
      ctx.rotate(Math.PI / 24);
      ctx.fillStyle = i % 6 === 0 ? color : "#b59160";
      if (i % 6 === 0) ctx.fillRect(-2, -62, 4, 12);
      else ctx.fillRect(-0.6, -53, 1.2, 3.5);
    }
    const gem = ctx.createLinearGradient(0, -28, 12, 35);
    gem.addColorStop(0, "#fff4c6");
    gem.addColorStop(0.46, color);
    gem.addColorStop(1, "#483244");
    ctx.shadowBlur = 24;
    ctx.shadowColor = color;
    ctx.fillStyle = gem;
    ctx.fill(new Path2D(outline));
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffebbe";
    ctx.lineWidth = 1;
    ctx.stroke(new Path2D(outline));
    ctx.fillStyle = "#fffbea9c";
    ctx.fill(new Path2D(facets));
    return canvas;
  }

  window.FortRelicArt = { emblem };
})();
