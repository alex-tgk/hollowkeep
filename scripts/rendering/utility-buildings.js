(() => {
  'use strict';

  const { ellipse, polygon, strokePath, glow } = window.FortRendering;

  function drawSnare(ctx, night) {
    ellipse(ctx, 1, 10, 27, 12, '#130e19a8');
    polygon(ctx, [[-26, 0], [-15, -11], [16, -11], [26, 0], [21, 13], [11, 17], [-14, 17], [-23, 12]],
      night ? '#4d3026' : '#7d4a30', '#2c1c22', 2.4);
    strokePath(ctx, [[-23, 2], [-14, 12], [12, 13], [23, 5]], '#b46b435e', 2);
    strokePath(ctx, [[-15, -6], [-10, 11]], '#3e2830', 2);
    strokePath(ctx, [[15, -7], [9, 12]], '#3e2830', 2);
    ellipse(ctx, 0, 2, 21, 10, '#301e27');
    ellipse(ctx, 0, -2, 21, 10, night ? '#c17258' : '#e49b72');
    ellipse(ctx, 0, -2, 16, 6.5, '#4b2527');
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5;
      const tooth = (phase, r) => [Math.cos(phase) * r, -2 + Math.sin(phase) * r * .47];
      polygon(ctx, [tooth(angle - .15, 20), tooth(angle + .15, 20), tooth(angle, 12.5)],
        i < 5 ? '#f7b882' : '#ffe3ae');
    }
    polygon(ctx, [[0, -7], [9, -2], [0, 3], [-9, -2]], '#9b543e', '#f4bb80', 1.7);
    strokePath(ctx, [[-6, 0], [-4, 2], [4, 2], [7, -1]], '#c57e53', 1.6);
    for (const x of [-19, 19]) {
      ellipse(ctx, x, 4, 3.2, 4.3, '#2b1b22');
      ellipse(ctx, x, 2.6, 2.1, 2.7, '#f5c298');
    }
  }

  function drawSignal(ctx, night, time) {
    ellipse(ctx, 2, 13, 20, 9, '#101423a8');
    polygon(ctx, [[-15, 6], [-3, 1], [11, 4], [16, 10], [8, 17], [-11, 17], [-16, 13]],
      night ? '#505164' : '#797984', '#302a38', 2.5);
    strokePath(ctx, [[-14, 11], [-6, 14], [8, 14], [14, 10]], '#aaa4a1', 1.7);
    polygon(ctx, [[-5, 11], [0, -49], [6, -48], [3, 11]], '#72472e', '#392731', 2.5);
    strokePath(ctx, [[.6, 7], [3.8, -45]], '#d59b61', 2.7);
    strokePath(ctx, [[-11, -40], [24, -40]], '#4b3040', 5);
    strokePath(ctx, [[-11, -41], [24, -41]], '#ddb477', 2.1);
    ellipse(ctx, 2.8, -50, 4.3, 4, '#ffcc85');

    const sway = Math.sin(time / 420) * 2.2;
    const cloth = ctx.createLinearGradient(4, -44, 20, -15);
    cloth.addColorStop(0, night ? '#4d6fb8' : '#6396cf');
    cloth.addColorStop(1, '#283f72');
    polygon(ctx, [[4, -40], [23, -40], [23, -20 + sway], [14, -24 + sway], [4, -18]],
      cloth, '#192940', 2);
    strokePath(ctx, [[7, -37], [20, -37], [20, -24 + sway]], '#9dd9ef', 1.7);
    polygon(ctx, [[13, -36], [17, -31], [14, -26 + sway], [10, -31]], '#ffdc98');

    if (night) glow(ctx, -8, -26, 21, '#e8a04e64');
    strokePath(ctx, [[-11, -39], [-11, -30]], '#342536', 2.5);
    polygon(ctx, [[-16, -29], [-11, -33], [-6, -29], [-7, -17], [-15, -17]],
      '#b86945', '#322738', 2);
    polygon(ctx, [[-14, -27], [-8, -27], [-9, -20], [-13, -20]], '#ffeab3');
  }

  function drawWaystone(ctx, night) {
    ellipse(ctx, 1, 12, 25, 11, '#102423af');
    polygon(ctx, [[-22, 6], [-11, -5], [12, -3], [23, 8], [12, 17], [-14, 17]],
      night ? '#305754' : '#597873', '#243b3d', 2.2);
    strokePath(ctx, [[-21, 7], [-12, 13], [11, 13], [21, 7]], '#8cac9d', 2);
    if (night) glow(ctx, 1, -3, 27, '#52d3a04e');
    polygon(ctx, [[-13, 6], [-13, -16], [-4, -26], [7, -27], [15, -18], [16, 7], [3, 12]],
      night ? '#3b6e61' : '#769486', '#293b3e', 2.4);
    polygon(ctx, [[7, -27], [15, -18], [16, 7], [9, 10], [8, -20]], '#315950');
    strokePath(ctx, [[-11, -14], [-4, -23], [6, -24]], '#bccebc', 1.9);
    strokePath(ctx, [[-12, 0], [-7, -2], [-8, -7]], '#57716b', 1.5);
    strokePath(ctx, [[14, 3], [9, 0], [10, -4]], '#99b7a0', 1.25);
    const rune = [[-5, -16], [1, -11], [-5, -6], [1, -1], [6, -6]];
    strokePath(ctx, rune, '#215747', 5);
    strokePath(ctx, rune, night ? '#a5ffcc' : '#d4fcd0', 2.7);
    ellipse(ctx, 1, -17, 1.65, 1.65, '#d7fbc7');
    ellipse(ctx, -8, 7, 2, 1.4, '#7beab2');
    ellipse(ctx, 12, 10, 2, 1.4, '#7beab2');
  }

  function drawUtilityTrigger(ctx, effect, x, y, age) {
    // Shift the effect back to the tile floor rather than the enemy head.
    const floor = y + 12;
    if (effect.kind === 'snare') {
      const gap = Math.max(7, 18 - age * 27);
      for (const side of [-1, 1]) {
        strokePath(ctx, [[x + side * gap, floor - 7], [x + side * (gap + 7), floor], [x + side * gap, floor + 7]],
          '#ffdc9e', 3.6);
      }
      return;
    }
    for (const [dx, dy] of [[-1, -.55], [1, -.55], [-.8, .48], [.8, .48]]) {
      const spread = 10 + age * 26;
      const sx = x + dx * spread;
      const sy = floor - 7 + dy * spread;
      polygon(ctx, [[sx - 4, sy], [sx, sy - 5], [sx + 3, sy + 1], [sx, sy + 4]], '#b2ffd7');
    }
    ctx.beginPath();
    ctx.ellipse(x, floor, 12 + age * 22, 6 + age * 9, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#82ffc7';
    ctx.lineWidth = 2.7;
    ctx.stroke();
  }

  const utilityBuildings = { snare: drawSnare, signal: drawSignal, waystone: drawWaystone };
  const isGroundUtility = kind => kind === 'snare' || kind === 'waystone';
  Object.assign(window.FortRendering, { utilityBuildings, isGroundUtility, drawUtilityTrigger });
})();
