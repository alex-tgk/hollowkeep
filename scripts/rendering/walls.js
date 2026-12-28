(() => {
  'use strict';

  const { COLS, TILE, ellipse, polygon, strokePath, glow, painting, paintSprite } = window.FortRendering;

  const { FORT } = window.FortSimulation;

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
      ctx.rect(x - 23, top, 46, bottom - top);
      ctx.clip();
      paintSprite(ctx, vertical, x, y + 39, 40, 85);
      ctx.restore();
    }

    if (up && !down) paintVertical();
    if (horizontal) {
      ctx.save();
      const start = x - (left ? 31 : 13);
      const end = x + (right ? 31 : 13);
      ctx.beginPath();
      ctx.rect(start, y - 46, end - start, 61);
      ctx.clip();
      const width = horizontal.naturalWidth ?? horizontal.width;
      const height = horizontal.naturalHeight ?? horizontal.height;
      const depth = Math.min(44, 62 * height / width);
      ctx.drawImage(horizontal, x - 31, y + 11 - depth, 62, depth);
      ctx.restore();
    }
    if (down) paintVertical();
    return true;
  }

  function drawBulwark(ctx, x, y, night, spans = [[-1,0],[1,0]]) {
    const left = spans.some(([dx]) => dx < 0);
    const right = spans.some(([dx]) => dx > 0);
    const up = spans.some(([,dy]) => dy < 0);
    const down = spans.some(([,dy]) => dy > 0);
    if (up || down) {
      const top = y - (up ? TILE / 2 : 12);
      const bottom = y + (down ? TILE / 2 : 10);
      ctx.fillStyle = '#333039';
      ctx.fillRect(x - 13, top - 10, 26, bottom - top + 10);
      ctx.fillStyle = night ? '#474953' : '#726d60';
      ctx.fillRect(x - 11, top - 8, 22, bottom - top + 7);
      for (let edge = top; edge < bottom; edge += 20) {
        const depth = Math.min(20, bottom - edge);
        ctx.fillStyle = night ? '#85828b' : '#bbb298';
        ctx.fillRect(x - 11, edge - 10, 22, depth - 1);
        ctx.fillStyle = night ? '#565966' : '#888274';
        ctx.fillRect(x - 9, edge - 8, 18, depth - 4);
      }
    }
    if (!left && !right) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - (left ? 31 : 13), y - 32, left && right ? 62 : 44, 50);
    ctx.clip();
    ctx.translate(x, y);
    ctx.scale(1.16, 1);
    drawStoneFace(ctx, 0, 0, night);
    ctx.restore();
  }

  function drawStoneFace(ctx, x, y, night) {
    ellipse(ctx, x, y + 6, 28, 11, '#12141999');
    const face = night ? '#565966' : '#888274';
    const cap = night ? '#85828b' : '#bbb298';
    polygon(ctx, [[x-26,y-7],[x-19,y-15],[x+20,y-15],[x+26,y-7],[x+26,y+9],[x-26,y+9]], face, '#333039', 2);
    for (const [offset, width] of [[-20,13],[-2,15],[18,13]]) {
      const left = x + offset - width / 2;
      const right = left + width;
      polygon(ctx, [[left,y-26],[left+4,y-30],[right-4,y-30],[right,y-26],[right,y-7],[left,y-7]], face, '#333039', 1.2);
      polygon(ctx, [[left,y-26],[left+4,y-30],[right-4,y-30],[right,y-26]], cap);
    }
    strokePath(ctx, [[x-25,y-6],[x+25,y-6]], cap, 1.5);
    strokePath(ctx, [[x-25,y+2],[x+25,y+2]], '#333039', 1);
    for (const [dx, dy] of [[-14,-6],[4,-6],[-5,2],[15,2]]) {
      strokePath(ctx, [[x+dx,y+dy],[x+dx,y+dy+7]], '#333039', 1);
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
    const side = col === FORT.left || col === FORT.right;
    if (wall.kind === 'bulwark') drawBulwark(ctx, x, y, night, spans);
    else if (!paintPalisade(ctx, x, y, spans, night)) {
      drawWoodWall(ctx, x, y, spans, night, damaged, lit);
    }
    if (side && (row === FORT.top || row === FORT.bottom)) {
      drawBastion(ctx, x, y, night, time);
    } else if ((row === FORT.top || row === FORT.bottom) &&
               (col === FORT.left + 4 || col === FORT.right - 4) && wall.kind === 'wall') {
      drawBanner(ctx, x, y + 9, time, night);
    }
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

  function drawBastion(ctx, x, y, night, time) {
    const pillar = painting('pillar', night);
    if (pillar) paintSprite(ctx, pillar, x, y + 19, 49, 67);
    else drawBanner(ctx, x, y, time, night);
    const sway = Math.sin(time / 123 + x) * 3;
    ctx.save();
    ctx.translate(x, y - (pillar ? 39 : 34));
    if (night) glow(ctx, 0, -5, 87, '#ff9b2da1');
    ellipse(ctx, 0, 0, 13, 5, '#45251c');
    polygon(ctx, [[-13,-6],[13,-6],[8,1],[-8,1]], '#985534', '#311d1e', 2);
    ellipse(ctx, 0, -6, 12, 4, '#fcb052');
    polygon(ctx, [[-9,-5],[-8,-16],[-5,-13],[sway,-25],[5,-14],[9,-17],[8,-6]], '#ff8726');
    glow(ctx, 0, -11, 29 + sway, '#ffca4baf');
    polygon(ctx, [[-5,-6],[sway,-18],[5,-6],[0,-4]], '#fff6a6');
    ctx.restore();
  }

  function drawBanner(ctx, x, y, time, night) {
    const swing = Math.sin(time / 385 + x) * 1.8;
    strokePath(ctx, [[x-11,y-30],[x+11,y-30]], '#d8ac73', 2);
    polygon(ctx, [[x-10,y-29],[x+10,y-29],[x+9+swing,y-8],[x+swing,y-12],[x-8+swing,y-8]], night ? '#9a3436' : '#be4137', '#6a251d', 2);
    polygon(ctx, [[x,y-25],[x+4,y-19],[x,y-15],[x-4,y-19]], '#ffcf6e');
  }

  Object.assign(window.FortRendering, { drawWall, wallSpans, paintPalisade, drawTimberStake, drawBulwark });
})();
