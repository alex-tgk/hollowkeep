(() => {
  'use strict';

  const { COLS, TILE, ellipse, polygon, strokePath, painting, paintSprite, drawFortDetail, lightPool } = window.FortRendering;

  const masonry = new Map();

  function drawTimberStake(ctx, x, y, height, night, lit, tint = null) {
    const base = tint || (lit ? '#9e6b41' : '#745135');
    const tip = tint || (night ? '#af8966' : '#d7b17a');
    const shade = tint || (night ? '#503b33' : '#68442f');
    const shape = [[x-4.25,y],[x-4.25,y-height+5],[x,y-height],[x+4.25,y-height+5],[x+4.25,y],[x,y+1.5]];
    polygon(ctx, shape, base, '#302820bd', 1.15);
    polygon(ctx, [shape[2], shape[3], shape[4], shape[5], [x,y-height+6]], shade);
    polygon(ctx, [shape[1], shape[2], shape[3], [x,y-height+7]], tip);
    strokePath(ctx, [[x-1.6,y-2],[x-1.6,y-height+9]], lit ? '#eac39455' : '#eac39429', 0.9);
  }

  function drawStakeLine(ctx, x, y, dx, dy, night, damaged, lit) {
    const endX = x + dx * 30;
    const endY = y + dy * 30;
    strokePath(ctx, [[x + 4,y + 5],[endX + 4,endY + 5]], '#171c1d50', 19);
    strokePath(ctx, [[x,y+1],[endX,endY+1]], night ? '#625d59' : '#827459', 13);
    strokePath(ctx, [[x,y],[endX,endY]], night ? '#80766b' : '#ad9a7c', 8);
    strokePath(ctx, [[x,y-4],[endX,endY-4]], '#362d28', 8);
    for (let distance = 6; distance <= 26; distance += 8) {
      const height = damaged && distance === 14 ? 14 : 22 + ((distance + x + y) % 5);
      drawTimberStake(ctx, x + dx * distance, y + dy * distance, height, night, lit);
    }
  }

  function wallSpans(col, row, walls) {
    const directions = [[0,-1],[-1,0],[1,0],[0,1]];
    const connected = directions.filter(([dx,dy]) => col+dx >= 0 && col+dx < COLS &&
      (walls.get((row+dy)*COLS+col+dx)?.hp ?? 0) > 0);
    if (connected.length === 1) return [connected[0], connected[0].map((axis) => -axis)];
    return connected.length ? connected : [[-1,0],[1,0]];
  }

  function paintPalisade(ctx, x, y, spans, night) {
    const left = spans.some(([dx]) => dx < 0);
    const right = spans.some(([dx]) => dx > 0);
    const up = spans.some(([, dy]) => dy < 0);
    const down = spans.some(([, dy]) => dy > 0);
    const horizontal = left || right ? painting('horizontal', night) : null;
    const vertical = up || down ? painting('vertical', night) : null;
    if ((left || right) && !horizontal || (up || down) && !vertical) return false;

    function paintVertical() {
      ctx.save();
      const top = y - (up ? 50 : 25);
      const bottom = y + (down ? 39 : 11);
      ctx.beginPath();
      ctx.rect(x - 24, top, 48, bottom - top);
      ctx.clip();
      ctx.drawImage(vertical, x - 19, y - 46, 38, 85);
      ctx.restore();
    }

    if (up && !down) paintVertical();
    if (horizontal) {
      ctx.save();
      const start = x - (left ? 31 : 13);
      const end = x + (right ? 31 : 13);
      ctx.beginPath();
      ctx.rect(start, y - 46, end - start, 66);
      ctx.clip();
      ctx.drawImage(horizontal, x - 31, y + 14 - 48, 62, 48);
      ctx.restore();
    }
    if (down) paintVertical();
    return true;
  }


  // Build a high-resolution stone stamp once for each orientation and light level.
  function stoneStamp(night, vertical) {
    const texture = painting('pillar', night);
    const key = Number(night) * 2 + Number(vertical);
    if (masonry.get(key)?.texture === texture) return masonry.get(key).canvas;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 80, 80);
    const rim = night ? '#a6b2bd' : '#ebd19d';
    const face = night ? '#53546a' : '#9e886e';
    const outline = '#292332';
    function block(x, y, w, h, shade) {
      ctx.fillStyle = outline;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = face;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      if (texture) ctx.drawImage(texture, 36, 18, 108, 40, x + 1, y + 1, w - 2, h - 2);
      ctx.fillStyle = shade;
      ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
      strokePath(ctx, [[x+1,y+h-3],[x+1,y+1],[x+w-2,y+1]], rim, 1.4);
      strokePath(ctx, [[x+w-2,y+2],[x+w-2,y+h-2],[x+2,y+h-2]], '#1b1a2466', 2.5);
    }
    if (vertical) {
      for (let i = -30; i < 30; i += 20) {
        block(-20, i, 41, 20, '#121d377d');
        block(-20, i, 29, 20, '#6d6f7b39');
        block(-19, i - 1, 26, 15, '#f6eee831');
      }
    } else {
      for (let i = -30; i < 30; i += 20) {
        block(i, 2, 20, 13, '#30223380');
        block(i + 10, -10, 20, 13, '#4230366a');
        block(i, -22, 20, 13, '#58445a46');
      }
      block(-40, -10, 20, 13, '#4230366a');
      for (let i = -30; i < 30; i += 20) {
        block(i + 1, -27, 15, 14, '#3439524f');
        block(i + 1, -32, 15, 8, '#f5ecdc45');
      }
    }
    masonry.set(key, { canvas, texture });
    return canvas;
  }

  function drawBulwark(ctx, x, y, night, spans = [[-1,0],[1,0]]) {
    const left = spans.some(([dx]) => dx < 0);
    const right = spans.some(([dx]) => dx > 0);
    const up = spans.some(([,dy]) => dy < 0);
    const down = spans.some(([,dy]) => dy > 0);
    if (up || down) {
      const top = up ? -30 : -12;
      const h = (down ? 30 : 10) - top;
      ctx.drawImage(stoneStamp(night, true), 0, 80 + top * 2, 160, h * 2, x - 40, y + top - 1, 80, h + 2);
    }
    if (left || right) {
      const start = left ? -30 : -20;
      const w = (right ? 30 : 20) - start;
      ctx.drawImage(stoneStamp(night, false), 80 + start * 2, 0, w * 2, 160, x + start - 1, y - 40, w + 2, 80);
    }
  }

  function drawMoss(ctx, x, y, spans, night) {
    const seed = Math.floor(x * .04 + y * .087);
    const horizontal = spans.some(([dx]) => dx !== 0);
    for (let i = 0; i < 3; i++) {
      const offset = Math.sin(seed * 27 + i * 11) * 24;
      const px = x + (horizontal ? offset : -15);
      const py = y + (horizontal ? 14 : offset);
      const size = 4 + 2 * Math.sin(offset);
      ellipse(ctx, px, py, size, 3.4, night ? '#212933' : '#324128');
      for (let j = 0; j < 4; j++) {
        const u = px - size + j * size / 2;
        const v = py - Math.abs(Math.sin(u)) * size;
        polygon(ctx, [[u-1,py+1],[u-2+Math.sin(py)*4,v-2],[u+3,py]],
          night ? '#344437' : j % 2 ? '#7e822f' : '#58692e');
      }
    }
  }

  function drawWall(ctx, wall, walls, night, beacon, time) {
    const {col, row, hp} = wall;
    const x = (col + 0.5) * TILE;
    const y = (row + 0.5) * TILE + 4;
    const max = wall.maxHp ?? window.FortCore?.WALL_HP ?? 60;
    if (!hp) {
      const rubble = painting('rubble', night);
      if (rubble) {
        paintSprite(ctx, rubble, x, y + 11, 49, 32);
        return;
      }
      ellipse(ctx, x, y + 1, 22, 11, '#1417194f');
      for (let i = -2; i <= 2; i++) {
        const dx = x + i * 6;
        const dy = y + Math.sin(i * 17 + col * 5) * 5;
        const angle = i * 0.43 + (col - row) * 0.095;
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(angle);
        polygon(ctx, [[-9,-3],[-4,-4],[8,-2],[10,1],[6,4],[-8,3]], '#76543a', '#362d27', 1);
        strokePath(ctx, [[-7,-2],[2,-1],[7,-2]], '#d38f5b', 1);
        ctx.restore();
      }
      return;
    }

    const damaged = hp < max;
    const lit = !night || Math.hypot(col - beacon.col, row - beacon.row) < 3.8;
    const spans = wallSpans(col, row, walls);
    lightPool(ctx, x + 3, y + 11, 47, '#110d12d6');
    if (wall.kind === 'bulwark') drawBulwark(ctx, x, y, night, spans);
    else if (!paintPalisade(ctx, x, y, spans, night)) {
      drawWoodWall(ctx, x, y, spans, night, damaged, lit);
    }
    drawMoss(ctx, x, y, spans, night);
    drawFortDetail(ctx, wall, walls, x, y, night, time);
    if (damaged) drawWallDamage(ctx, x, y, hp / max);
  }

  function drawWoodWall(ctx, x, y, spans, night, damaged, lit) {
    const north = spans.find(([,dy]) => dy < 0);
    if (north) drawStakeLine(ctx, x, y, ...north, night, damaged, lit);
    for (const [dx, dy] of spans) {
      if (dy === 0) drawStakeLine(ctx, x, y, dx, dy, night, damaged, lit);
    }
    drawTimberStake(ctx, x, y + 1, damaged ? 26 : 32, night, lit);
    const south = spans.find(([,dy]) => dy > 0);
    if (south) drawStakeLine(ctx, x, y, ...south, night, damaged, lit);
  }

  function drawWallDamage(ctx, x, y, health) {
    strokePath(ctx, [[x-8,y-20],[x+2,y-15],[x-2,y-11],[x+12,y-7]], '#291613', 2);
    ellipse(ctx, x + 17, y + 6, 3, 1.3, '#302922a5');
    ctx.fillStyle = '#221c23d9';
    ctx.fillRect(x - 16, y - 26, 32, 7);
    ctx.fillStyle = '#ffb076';
    ctx.fillRect(x - 15, y - 25, 30 * health, 5);
  }

  Object.assign(window.FortRendering, { drawWall, wallSpans, paintPalisade, drawTimberStake, drawBulwark });
})();
