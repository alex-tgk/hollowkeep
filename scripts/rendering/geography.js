(() => {
  'use strict';

  const { COLS, TILE, WIDTH, HEIGHT, painting, drawTerrain,
    gradeRealm, drawChannel, drawCrags, palettes, drawPine, drawRock, seededRandom, ellipse, glow, polygon } = window.FortRendering;
  const cache = new Map();

  // Trace a single bank around the river network so contiguous tiles share a shoreline.
  function riverBed(ctx, water, night, random, act) {
    const channel = new Path2D();
    const waterAt = new Map(water.map(tile => [tile.index, tile]));
    for (const { x, y, index } of water) {
      channel.moveTo(x, y);
      channel.lineTo(x + 0.1, y);
      for (let i = 0; i < 3; i++) {
        channel.moveTo(x, y);
        channel.lineTo(x + 14 * random() - 7, y + 13 * random() - 6);
      }
      const diagonal = waterAt.get(index + COLS + 1);
      if (diagonal && Math.abs(diagonal.x - x) < TILE * 1.5 &&
          waterAt.has(index + 1) && waterAt.has(index + COLS)) {
        // Span the interior of broad rivers, not just their cell edges.
        channel.moveTo(x, y);
        channel.lineTo(diagonal.x, diagonal.y);
        channel.moveTo(x, waterAt.get(index + COLS).y);
        channel.lineTo(diagonal.x, y);
      }
      for (const next of [index + 1, index + COLS]) {
        const neighbor = waterAt.get(next);
        if (!neighbor || Math.abs(neighbor.x - x) > TILE * 1.5) continue;
        channel.moveTo(x, y);
        channel.quadraticCurveTo((x + neighbor.x) / 2 + random() * 10 - 5,
          (y + neighbor.y) / 2 + random() * 10 - 5, neighbor.x, neighbor.y);
      }
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, sun, moon] of [
      [67, '#27251e72', '#060d24a6'], [62, '#928058', '#3f5363'],
      [58, '#413d31', '#1a2439'], [53, '#90b396', '#3b6980'],
      [49, '#458c83', '#18465d'], [39, '#296f71', '#143650'], [24, '#22596599', '#152947b3'],
    ]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = night ? moon : sun;
      ctx.stroke(channel);
    }
    for (const { x, y, index } of water) {
      glow(ctx, x, y, 35, random() < .35 ? '#80fcdd3d' : '#161f3a53');
      for (let i = 0; i < 22; i++) {
        const left = x + random() * 48 - 24;
        const top = y + random() * 46 - 23;
        const length = 2 + random() * 11;
        polygon(ctx, [[left-length,top],[left+length*.4,top-2],[left+length,top],[left,top+2]],
          i % 3 ? '#a6f3e21c' : '#11213d20');
      }
      for (const [offset, rotation] of [[-COLS,-Math.PI/2],[1,0],[COLS,Math.PI/2],[-1,Math.PI]]) {
        if (waterAt.has(index + offset)) continue;
        for (let i = 0; i < 8; i++) {
          const angle = rotation + random() * 1.2 - .6;
          const radius = 26 + random() * 6;
          const dx = x + Math.cos(angle) * radius;
          const dy = y + Math.sin(angle) * radius;
          const size = 1 + random() * 6;
          ellipse(ctx, dx, dy, size, size * .8, '#121b1da8');
          ellipse(ctx, dx, dy - 1, size, size * .5, night ? '#566072' : '#bca77a');
          if (i % 3) continue;
          for (let j = 0; j < 5; j++) {
            const height = 6 + random() * 11;
            polygon(ctx, [[dx-4,dy],[dx+random()*17-8,dy-height],[dx+1,dy]],
              night ? '#294d49' : (j % 2 ? '#93994a' : '#596333'));
          }
        }
      }
    }
    if (act > 1) drawChannel(ctx, channel, water, act, night);
    ctx.restore();
  }

  function variants(asset, treatments) {
    if (!asset) return null;
    return treatments.map(treatment => {
      const stamp = document.createElement('canvas');
      stamp.width = stamp.height = 96;
      const ctx = stamp.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.filter = treatment;
      ctx.drawImage(asset, 0, 0, 96, 96);
      return stamp;
    });
  }

  function drawBlockers(ctx, land, night, random, act) {
    // Grade tiny stamps once rather than filtering hundreds of individual trees.
    const canopy = act === 2 ? 'hue-rotate(110deg) brightness(1.34)' : act === 3 ? 'hue-rotate(-72deg)' : '';
    const sprites = {
      forest: variants(painting('forest', night), [
        'saturate(.75)', 'hue-rotate(24deg) brightness(.91)', 'hue-rotate(-17deg) saturate(.86)'
      ].map(treatment => treatment + ' ' + canopy)),
      rock: variants(painting('rock', night), [
        'saturate(.66)', 'brightness(.82) hue-rotate(-12deg)', 'brightness(.93) contrast(.84)'
      ])
    };
    const colors = night ? palettes.night : palettes.day;
    for (const { x, y, kind } of land) {
      glow(ctx, x + 6, y + 9, 44, kind === 'rock' ? '#272120c7' : '#13241edc');
      ellipse(ctx, x, y + 18, 28, 12, '#1319196b');
    }
    for (const { x, y, kind } of land) {
      const grove = kind === 'forest';
      if (sprites[kind]) {
        const sprite = sprites[kind][Math.floor(random() * sprites[kind].length)];
        const width = 67 + random() * 11;
        const height = (grove ? 63 : 55) + random() * 20;
        ctx.save();
        ctx.translate(x + random() * 9 - 4.5, y + 28 + random() * 6);
        ctx.rotate((random() - .5) * (grove ? .13 : .36));
        if (random() < (grove ? .5 : .18)) ctx.scale(-1, 1);
        ctx.drawImage(sprite, -width / 2, -height, width, height);
        if (!grove && random() < .65) {
          const spur = 18 + random() * 21;
          ctx.drawImage(sprite, random() * 40 - 35, -spur + 4, spur, spur);
        }
        ctx.restore();
      } else if (grove) {
        drawPine(ctx, x - 15, y + 12, 27, colors, random);
        drawPine(ctx, x + 10, y + 8, 40, colors, random);
        drawPine(ctx, x, y + 24, 25, colors, random);
      } else {
        drawRock(ctx, x - 6, y - 5, 25, colors);
        drawRock(ctx, x + 14, y + 10, 16, colors);
      }
    }
  }

  function landscape(terrain, night, act) {
    const background = painting('meadow') || painting('clearing');
    const forest = painting('forest', night);
    const rock = painting('rock', night);
    const old = cache.get(night);
    if (old && old.act === act && old.terrain === terrain && old.background === background &&
        old.forest === forest && old.rock === rock) return old;

    // Reuse the backing store while sprites decode, and across new runs.
    const layer = old?.layer ?? document.createElement('canvas');
    layer.width = WIDTH;
    layer.height = HEIGHT;
    const ctx = layer.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    if (background) ctx.drawImage(background, 0, 0, WIDTH, HEIGHT);
    else drawTerrain(ctx, night ? palettes.night : palettes.day);
    ctx.fillStyle = night ? '#061232b8' : '#14202f44';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    window.FortRendering.drawCourtyard(ctx, night);
    if (act > 1) gradeRealm(ctx, act, night);

    const random = seededRandom(9274);
    const water = [];
    const land = [];
    for (const [index, kind] of terrain ?? []) {
      const x = (index % COLS + .5) * TILE + random() * 6 - 3;
      const y = (Math.floor(index / COLS) + .5) * TILE + random() * 6 - 3;
      (kind === 'water' ? water : land).push({ x, y, index, kind });
    }
    const decks = window.FortRendering.bridgeTiles(terrain);
    riverBed(ctx, water.concat(decks), night, random, act);
    for (const bridge of decks) window.FortRendering.drawBridge(ctx, bridge, night);
    drawBlockers(ctx, land.sort((a, b) => a.y - b.y), night, random, act);
    if (act > 1) drawCrags(ctx, land, act, night);
    const result = { layer, terrain, background, water, forest, rock, act };
    cache.set(night, result);
    return result;
  }

  let lastLandscape;
  let changeTime;
  function drawGeography(ctx, terrain, night, time, camera, act = 1) {
    const { layer, water, background } = landscape(terrain, night, act);
    const { x, y, width, height } = camera;
    ctx.save();
    ctx.imageSmoothingQuality = 'medium';
    ctx.drawImage(layer, x, y, width, height, x, y, width, height);
    if (layer !== lastLandscape) {
      changeTime = time;
      lastLandscape = layer;
    }
    // Let daylight drain away behind the first incoming wave.
    const day = cache.get(false);
    if (night && day?.terrain === terrain && day.act === act && time > 0 && time - changeTime < 1300) {
      ctx.globalAlpha = .88 * (1 - (time - changeTime) / 1300);
      ctx.drawImage(day.layer, x, y, width, height, x, y, width, height);
    }
    ctx.restore();
    ctx.beginPath();
    for (const tile of water) {
      if (tile.x < x - TILE || tile.x > x + width + TILE || tile.y < y - TILE || tile.y > y + height + TILE) continue;
      if (tile.index % 3 === 0) continue;
      const phase = time / 850 + tile.index * 2.7;
      const u = tile.x + Math.sin(phase) * 9;
      const v = tile.y + Math.cos(phase * .5) * 14;
      const size = 5 + 4 * Math.cos(phase * 1.75);
      ctx.moveTo(u - size, v);
      ctx.quadraticCurveTo(u, v + 2.5, u + size, v);
      ctx.moveTo(u - 1, v + 4);
      ctx.lineTo(u + size * .75, v + 4);
    }
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = act === 3 ? '#ffed9dba' : night ? '#9eecff65' : '#caffef9c';
    ctx.stroke();
    return Boolean(background);
  }

  Object.assign(window.FortRendering, { drawGeography });
})();
