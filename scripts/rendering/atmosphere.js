(() => {
  'use strict';

  const { WIDTH, HEIGHT, TILE, glow, polygon } = window.FortRendering;
  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const tints = new Map();
  const colors = {
    clear: ['#fffba439', '#ffce6711', '#ffae3d00', '#32220c25'],
    frost: ['#94fff940', '#b3fcff14', '#aec7ff00', '#1812526b'],
    eclipse: ['#ff772e6b', '#ff842911', '#af273809', '#2d042c8b'],
    night: ['#97d5ff32', '#4b7ea808', '#1a0d3600', '#160f3855'],
    rain: ['#a4ceef33', '#49708f20', '#16264339', '#0e18486b'],
    snow: ['#f5fdff77', '#bce4ff3d', '#aacff82a', '#c8def860'],
    blood: ['#ff7a337a', '#ff34243a', '#9e122e29', '#640d3399']
  };

  // Stable scatter keeps particles on continuous paths through pause and speed changes.
  const particles = Array.from({ length: 174 }, (_, i) => ({
    x: (i * 619 + 99) % WIDTH,
    y: (i * 433 + i * i * 3) % HEIGHT,
    depth: (i * 73 % 113) / 113,
    phase: i * 4.17
  }));

  function tint(key) {
    if (!tints.has(key)) {
      const layer = document.createElement('canvas');
      layer.width = WIDTH / 4;
      layer.height = HEIGHT / 4;
      const ctx = layer.getContext('2d');
      const { width, height } = layer;
      const light = ctx.createRadialGradient(width * .28, 0, 0, width / 2, height / 2, width * .59);
      colors[key].forEach((color, i) => light.addColorStop([0, .38, .66, 1][i], color));
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, height);
      tints.set(key, layer);
    }
    return tints.get(key);
  }

  function drawLight(ctx, weather, night, time) {
    const key = weather === 'clear' && night ? 'night' : weather;
    ctx.drawImage(tint(key), 0, 0, WIDTH, HEIGHT);
    if (weather === 'rain') return;
    ctx.save();
    ctx.globalAlpha = night ? .48 : .65;
    ctx.translate(Math.sin(time * .31) * 40, 0);
    ctx.transform(1, 0, -.53, 1, 0, 0);
    const sun = ctx.createLinearGradient(0, 0, 0, HEIGHT * .76);
    const color = weather === 'blood' || weather === 'eclipse' ? '#ff643c'
      : night || weather === 'frost' ? '#a2d9ff' : '#fff7a9';
    sun.addColorStop(0, color + '42');
    sun.addColorStop(1, color + '00');
    ctx.fillStyle = sun;
    for (const [x, width] of [[252, 30], [303, 85], [422, 14], [765, 80], [860, 23]]) {
      ctx.fillRect(x, 0, width, HEIGHT * .76);
    }
    ctx.restore();
  }

  function drawRain(ctx, time) {
    ctx.beginPath();
    for (const {x, y, depth} of particles) {
      const speed = 530 + depth * 425;
      const top = (y + time * speed) % HEIGHT;
      const left = (x + WIDTH - time * speed * .22 % WIDTH) % WIDTH;
      const length = 11 + depth * 28;
      ctx.moveTo(left, top);
      ctx.lineTo(left - length * .22, top + length);
    }
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#bedfff69';
    ctx.stroke();
    for (let i = 0; i < 32; i++) {
      const {x, y, depth} = particles[i];
      const age = (time * .85 + depth) % 1;
      ctx.globalAlpha = (1 - age) * .46;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + age * 15, 1 + age * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawMotes(ctx, weather, night, time) {
    const snowy = weather === 'snow';
    const fiery = weather === 'blood';
    const color = snowy ? '#f4fdff' : fiery ? '#ff994b'
      : weather === 'frost' ? '#d7ffff' : night ? '#f5ff94' : '#fff3ac';
    const count = snowy ? particles.length : fiery ? 96 : 48;
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const {x, y, depth, phase} = particles[i];
      const speed = (snowy ? 63 : fiery ? -75 : -11) * (.55 + depth);
      const top = (y + HEIGHT + time * speed % HEIGHT) % HEIGHT;
      const left = x + Math.cos(phase + time * .8) * 23 + Math.sin(time * .23) * 39;
      const radius = 1 + depth * 2.7;
      ctx.globalAlpha = (.59 + .4 * Math.sin(time * 2 + phase)) * (night || snowy ? .95 : .8);
      if (!snowy && depth > .62) {
        glow(ctx, left, top, radius * 4, fiery ? '#ff692ebe' : weather === 'frost' ? '#76f4ffbb' : '#fbff8b8c');
        ctx.fillStyle = color;
      }
      ctx.beginPath();
      ctx.arc(left, top, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWardenSeal(ctx, enemy, time) {
    ctx.save();
    ctx.translate(enemy.x * TILE, enemy.y * TILE + 6);
    ctx.scale(1, .58);
    const pulse = Math.sin(time * 3.8);
    glow(ctx, 0, 0, 114 + pulse * 12, '#fd3528cd');
    ctx.rotate(time * .5);
    ctx.strokeStyle = '#ffbc769e';
    ctx.lineWidth = 3;
    ctx.setLineDash([32, 6, 5, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      polygon(ctx, [[-6, 66], [0, 81 + pulse * 5], [6, 66], [0, 70]], '#ffb866eb');
    }
    ctx.restore();
  }

  function drawAtmosphere(ctx, state, time, act = 1) {
    const night = state.phase !== 'day';
    const seconds = time / (night ? 2400 : 1000);
    const weather = state.weather || 'clear';
    ctx.save();
    const light = [null, 'clear', 'frost', 'eclipse'][act];
    drawLight(ctx, weather === 'clear' ? light : weather, night, seconds);
    if (weather === 'rain') drawRain(ctx, seconds);
    else drawMotes(ctx, weather === 'clear' ? (act === 3 ? 'blood' : light) : weather, night, seconds);
    ctx.restore();
    for (const enemy of state.enemies) {
      if (enemy.kind === 'warden') drawWardenSeal(ctx, enemy, seconds);
    }
  }

  function sceneryTime(time) {
    return motion?.matches ? 0 : time;
  }

  Object.assign(window.FortRendering, { drawAtmosphere, sceneryTime });
})();
