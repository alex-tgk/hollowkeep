(() => {
  'use strict';

  const { ellipse, glow, polygon, strokePath } = window.FortRendering;
  const ink = '#231826';
  const gold = '#ffc968';
  const towerColors = {
    storm: '#c191ff', venom: '#b3fc48', prism: '#ff68bf',
    cannon: '#ff9061', sky: '#a2e9ff', repeater: '#ffcc63'
  };

  function mirror(ctx, paint) {
    ctx.save();
    paint();
    ctx.scale(-1, 1);
    paint();
    ctx.restore();
  }

  function enamel(ctx, bright, tint, dark) {
    const finish = ctx.createLinearGradient(-10, -40, 12, -14);
    finish.addColorStop(0, bright);
    finish.addColorStop(.4, tint);
    finish.addColorStop(1, dark);
    return finish;
  }

  function storm(ctx, level, time) {
    const pulse = Math.sin(time / 330);
    polygon(ctx, [[-12,-8],[-5,-38],[5,-38],[12,-8]], '#604791', ink, 3);
    for (let i = 0; i < 3; i++) {
      const y = -12 - i * 7;
      ellipse(ctx, 0, y, 13, 5, ink);
      ellipse(ctx, 0, y - 1, 12, 3, i === 1 ? '#ad76ff' : gold);
    }
    if (level >= 2) mirror(ctx, () => {
      polygon(ctx, [[8,-10],[21,-30],[22,-43],[29,-35],[25,-17]], '#6b5099', gold, 2);
      strokePath(ctx, [[20,-39],[13,-34+pulse*4],[13,-41],[0,-37]], '#e4ceff', 3);
    });
    glow(ctx, 0, -38, 40 + pulse * 6, '#a54bffdf');
    ellipse(ctx, 0, -39, 15, 15, '#6325b5');
    ellipse(ctx, -2, -41, 12, 11, enamel(ctx, '#f5d2ff', '#944afe', '#611e97'));
    strokePath(ctx, [[-14,-41],[-8,-50],[-3,-51]], '#f0cbff', 2);
    polygon(ctx, [[6,-54],[-10,-36],[-1,-36],[-5,-24],[10,-42],[2,-42]], '#fff9ff', '#e4acff', 1.5);
    if (level === 3) {
      strokePath(ctx, [[-21,-43],[-15,-56],[0,-61],[15,-56],[21,-43]], gold, 2.5);
      for (const x of [-15,0,15]) ellipse(ctx, x, x ? -56 : -61, 4, 4, '#ecd4ff');
    }
  }

  function cannon(ctx, level, time, cooldown) {
    const recoil = Math.max(0, (cooldown ?? 0) - 1) * 6;
    const bronze = ctx.createLinearGradient(-12, 0, 12, 0);
    ['#553124','#efb063','#ab6338','#68302c'].forEach((color, i) => bronze.addColorStop(i / 3, color));
    for (let i = 0; i < level; i++) {
      ctx.save();
      const tilt = level === 1 ? -.31 : (i - (level - 1) / 2) * .42;
      ctx.rotate(tilt);
      ctx.scale(level === 1 ? 1.12 : level === 2 ? .92 : .78, 1);
      ctx.translate(0, recoil);
      polygon(ctx, [[-13,-6],[-12,-36],[12,-36],[13,-6]], bronze, ink, 3);
      for (const y of [-18,-32]) {
        ellipse(ctx, 0, y, 15, 6, ink);
        ellipse(ctx, 0, y - 2, 15, 5, bronze);
      }
      ellipse(ctx, 0, -39, 15, 8, '#ffbd73');
      ellipse(ctx, 0, -39, 12, 6, ink);
      ellipse(ctx, 0, -37, 8, 3, '#c33621');
      glow(ctx, 0, -37, 13 + Math.sin(time / 190) * 4, '#ff6023ba');
      ctx.restore();
    }
    for (const x of [-16,16]) {
      ellipse(ctx, x, -7, 11, 11, ink);
      ellipse(ctx, x, -7, 9, 9, '#a25331');
      ellipse(ctx, x, -7, 5, 5, gold);
    }
  }

  function venom(ctx, level, time) {
    const acid = '#abf834';
    if (level > 1) mirror(ctx, () => {
      polygon(ctx, [[12,-9],[18,-29],[24,-39],[27,-10]], '#345331', '#b9df68', 2);
      ellipse(ctx, 22, -15, 4, 8, acid);
    });
    glow(ctx, 0, -18, 34, '#79f126ba');
    ellipse(ctx, 0, -19, 18, 18, '#244443');
    polygon(ctx, [[-7,-37],[7,-37],[10,-23],[-10,-23]], '#5caa79');
    ellipse(ctx, 0, -21, 15, 14, enamel(ctx, '#bafd93', '#86ec37', '#32953d'));
    ellipse(ctx, 0, -26, 14, 7, acid);
    ellipse(ctx, 0, -38, 12, 6, gold);
    ellipse(ctx, 0, -39, 9, 4, '#2e3124');
    for (const x of [-6,6]) ellipse(ctx, x, -19, 3, 4, '#293424');
    polygon(ctx, [[0,-17],[3,-11],[-3,-11]], '#293424');
    strokePath(ctx, [[-12,-20],[-10,-25],[-6,-27]], '#f1ffbf', 2);
    for (let i = 0; i < 4; i++) {
      const rise = (time / 95 + i * 5) % 19;
      ellipse(ctx, Math.sin(i * 4 + rise / 6) * 7, -40 - rise, 4 - rise / 6, 4 - rise / 6, '#d6ff74');
    }
    if (level === 3) mirror(ctx, () => {
      polygon(ctx, [[7,-33],[14,-46],[23,-50],[18,-36]], '#6b3d27', gold, 2);
      ellipse(ctx, 20, -49, 3.5, 4, acid);
    });
  }

  function prism(ctx, level, time) {
    const y = -30 + Math.sin(time / 420) * 3;
    const brass = enamel(ctx, '#ffe099', '#a15546', '#552443');
    mirror(ctx, () => {
      polygon(ctx, [[0,-5],[8,-23],[19,-33],[13,-13],[19,-7]], brass, '#512037', 2);
      strokePath(ctx, [[0,-5],[11,-14],[19,-30]], gold, 1.6);
    });
    glow(ctx, 0, y, 37, '#ff42afde');
    if (level >= 2) mirror(ctx, () => {
      strokePath(ctx, [[7,-10],[23,-24],[23,-39],[14,-49]], gold, 3);
      ellipse(ctx, 22, -22, 5, 5, '#ff9cd6');
    });
    polygon(ctx, [[-17,y],[0,y-23],[17,y],[0,y+22]], '#851a79', ink, 3);
    polygon(ctx, [[-17,y],[0,y-23],[6,y-2],[0,y+22]], '#ff47aa');
    polygon(ctx, [[0,y-23],[17,y],[6,y-2]], '#ffb1d3');
    polygon(ctx, [[-9,y],[0,y-16],[6,y-2],[0,y+10]], '#fff1e3');
    strokePath(ctx, [[-16,y],[0,y-22],[6,y-2],[0,y+21]], '#ffcda7', 1.3);
    if (level === 3) {
      for (let i = 0; i < 3; i++) {
        const x = i * 15 - 15;
        const h = y - (x ? 18 : 28);
        polygon(ctx, [[x-6,h],[x,h-9],[x+6,h],[x,h+8]], '#fff0ee', '#ef51b6', 2);
      }
    }
  }

  function sky(ctx, level, time) {
    const wings = enamel(ctx, '#fffce9', '#a3eaff', '#3885a1');
    glow(ctx, 0, -28, 32, '#95f2fa85');
    mirror(ctx, () => {
      for (let i = 0; i <= level; i++) {
        const x = 27 + (i % 2) * 5;
        const y = -31 - i * 8 + Math.sin(time / 310) * 2;
        polygon(ctx, [[4,-7-i*8],[x-6,y+18],[x,y],[2,y+16]], wings, '#315681', 2.5);
        strokePath(ctx, [[7,y+14],[x-2,y+3]], '#fffdf2', 3);
      }
    });
    polygon(ctx, [[0,-54],[12,-30],[6,-31],[5,-8],[-5,-8],[-6,-31],[-12,-30]], gold, ink, 2);
    polygon(ctx, [[0,-46],[4,-30],[0,-13],[-4,-30]], '#fffce9');
    polygon(ctx, [[-8,-18],[0,-28],[8,-18],[0,-7]], '#2a7390', gold, 2);
    ellipse(ctx, -1, -20, 3.5, 4, '#a5ffff');
    if (level === 3) {
      ellipse(ctx, 0, -58, 15, 6, gold);
      ellipse(ctx, 0, -58, 10, 3, '#374365');
    }
  }

  function repeater(ctx, level) {
    const top = -24 - 7 * (level - 1);
    mirror(ctx, () => {
      polygon(ctx, [[6,-7],[13,-28],[17,-26],[18,-5]], '#824025', '#db9f50', 1.8);
      ellipse(ctx, 14, -10, 3, 3, gold);
    });
    polygon(ctx, [[-7,0],[-5,top],[5,top],[7,0]], '#96512c', ink, 3);
    for (let i = 0; i < level; i++) {
      const y = -20 - i * 10;
      strokePath(ctx, [[-26,y+10],[0,y+17],[26,y+10]], '#ffe2a8', 1.8);
      const limbs = [[-27,y+9],[-17,y-2],[0,y+3],[17,y-2],[27,y+9]];
      strokePath(ctx, limbs, ink, 9);
      strokePath(ctx, limbs, '#d07d38', 6);
      strokePath(ctx, limbs, gold, 2);
    }
    strokePath(ctx, [[0,-11],[0,top-14]], '#fff1b7', 4);
    ellipse(ctx, 0, -10, 7, 6, ink);
    ellipse(ctx, 0, -11, 5, 5, gold);
    ellipse(ctx, 0, -11, 3, 3, '#a8371b');
    polygon(ctx, [[0,top-26],[10,top-8],[0,top-12],[-10,top-8]], gold, '#5e3227', 2);
  }

  const towerHeads = { storm, cannon, venom, sky, repeater, prism };
  Object.assign(window.FortRendering, { towerColors, towerHeads });
})();
