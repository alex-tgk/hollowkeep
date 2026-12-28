(() => {
  'use strict';

  const { COLS, TILE, WIDTH, HEIGHT, ellipse, glow, polygon, strokePath } = window.FortRendering;
  const { blocksTravel } = window.FortSimulation;
  const lanes = {
    Southeast: { title: 'SE', color: '#ffc44f', rim: '#ff7334', light: '#fff5bf' },
    Northeast: { title: 'NE', color: '#66e0eb', rim: '#298bcb', light: '#caffff' },
    West: { title: 'W', color: '#ff91ad', rim: '#df4484', light: '#ffe4ef' },
  };

  // Round each switchback without cutting across a neighboring build tile.
  function trace(points) {
    const path = new Path2D();
    const start = points[0];
    path.moveTo(start.x * TILE, start.y * TILE);
    for (let i = 1; i < points.length - 1; i++) {
      const { x, y } = points[i];
      const next = points[i + 1];
      path.arcTo(x * TILE, y * TILE, next.x * TILE, next.y * TILE, TILE * .24);
    }
    const end = points[points.length - 1];
    path.lineTo(end.x * TILE, end.y * TILE);
    return path;
  }

  function drawRoutes(ctx, routes, time, guard) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const { points, count, label, bends } of routes ?? []) {
      if (points.length < 2) continue;
      const { color, rim, light } = lanes[label] ?? lanes.Southeast;
      const path = trace(points);
      const width = Math.min(12, 8 + count * .5);
      for (const [size, fill] of [[width+11,'#27142467'],[width+4,rim+'7a'],[width,color+'94']]) {
        ctx.lineWidth = size;
        ctx.strokeStyle = fill;
        ctx.stroke(path);
      }
      ctx.setLineDash([3, 22]);
      ctx.lineDashOffset = -time / 30;
      ctx.lineWidth = 6;
      ctx.strokeStyle = light;
      ctx.stroke(path);
      ctx.setLineDash([]);

      for (let i = 1; i < points.length; i += 3) {
        const { x, y } = points[i - 1];
        const dx = points[i].x - x;
        const dy = points[i].y - y;
        ctx.save();
        ctx.translate((x + dx * .5) * TILE, (y + dy * .5) * TILE);
        ctx.rotate(Math.atan2(dy, dx));
        polygon(ctx, [[-9,-12],[9,0],[-9,12],[-5,0]], light, '#231724', 3);
        ctx.restore();
      }
      if (guard) {
        for (const [i, bend] of bends.slice(0, 4).entries()) {
          const x = bend.x * TILE;
          const y = bend.y * TILE;
          const fill = i === 3 ? '#85ffd0' : light;
          polygon(ctx, [[x,y-16],[x+16,y],[x,y+16],[x-16,y]], '#172535', fill, 3);
          ellipse(ctx, x, y, 6, 6, fill);
        }
      }
    }
    ctx.restore();
  }

  function wings(ctx, flap = 0) {
    for (const sign of [-1, 1]) {
      const span = sign * (17 + flap);
      polygon(ctx, [[9,0],[-13,span],[-10,sign*7],[-16,sign*7],[-5,0]],
        '#bc90ff', '#2a1553', 2.4);
      strokePath(ctx, [[7,0],[-10,span*.8]], '#fff2ff', 2.6);
    }
    polygon(ctx, [[-6,-4],[15,0],[-6,4],[-2,0]], '#fffaff', '#49206c', 1.5);
  }

  // Keep the dashed flight line in the same tile, but clear of the road
  // centerline even when both routes round the same corner. Draw it above
  // palisades: a Wisp can fly over them without needing a breach.
  function drawFlightRoutes(ctx, routes, time) {
    const marked = new Set();
    ctx.save();
    ctx.translate(-16, -16);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const { flying, points } of routes) {
      if (!flying || points.length < 2) continue;
      // Trace backwards so lanes that merge share a single marching pattern.
      const trail = points.slice().reverse();
      const path = trace(trail);
      ctx.save();
      const end = trail[0];
      ctx.beginPath();
      ctx.rect(0, 0, WIDTH+32, HEIGHT+32);
      ctx.moveTo(end.x*TILE+80, end.y*TILE+16);
      ctx.arc(end.x*TILE+16, end.y*TILE+16, 64, 0, Math.PI*2);
      ctx.clip('evenodd');
      for (const [size, color] of [[12,'#2613419c'],[7,'#b66dff'],[3.5,'#fff0ff']]) {
        ctx.setLineDash(size === 12 ? [] : [16,13]);
        ctx.lineDashOffset = time / 26;
        ctx.lineWidth = size;
        ctx.strokeStyle = color;
        ctx.stroke(path);
      }
      ctx.setLineDash([]);
      for (let i = 3; i < trail.length; i += 4) {
        const a = trail[i], b = trail[i-1];
        const x = (a.x+b.x) * TILE / 2, y = (a.y+b.y) * TILE / 2;
        const key = y * WIDTH + x;
        if (marked.has(key)) continue;
        marked.add(key);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(b.y-a.y, b.x-a.x));
        glow(ctx, 0, 0, 30, '#b758ffcd');
        wings(ctx, 2 * Math.sin(time/220+i));
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawBreachWarnings(ctx, routes, walls, time) {
    const marked = new Set();
    for (const { points, breaches, flying } of routes ?? []) {
      if (!breaches) continue;
      for (const { x, y } of points) {
        const key = Math.floor(y) * COLS + Math.floor(x);
        if (marked.has(key) || !blocksTravel(walls.get(key), flying)) continue;
        marked.add(key);
        ctx.save();
        ctx.translate(x * TILE, y * TILE);
        glow(ctx, 0, 0, 44 + 7 * Math.sin(time / 230), '#ff3918fa');
        polygon(ctx, [[0,-23],[23,17],[-23,17]], '#872b24', '#ffe29b', 3);
        strokePath(ctx, [[0,-10],[0,3]], '#fff1b9', 5);
        ellipse(ctx, 0, 10, 3, 3, '#fff1b9');
        ctx.restore();
      }
    }
  }

  function drawPortal(ctx, lane, time) {
    const pulse = Math.sin(time / 410);
    glow(ctx, 0, 0, 88 + pulse * 7, lane.rim + 'b8');
    ellipse(ctx, 0, 1, 28, 27, '#100f1f');
    ctx.save();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, 25 - i * 6, time / 710 + i * 2, time / 710 + i * 2 + 4.8);
      ctx.strokeStyle = i === 0 ? lane.light : lane.color;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.rotate(-time / 4700);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      polygon(ctx, [[-5,28],[0,39+pulse*3],[5,28],[0,31]], lane.color, '#2f1b32', 2);
    }
    ctx.restore();
    glow(ctx, 0, 0, 20 + pulse * 3, lane.color);
    polygon(ctx, [[0,-11],[5,0],[0,11],[-5,0]], lane.light);
  }

  function drawApproaches(ctx, approaches, time, night, scale) {
    const density = Math.min(2, window.devicePixelRatio || 1);
    const badge = Math.min(1.85, Math.max(1, .42 * density / scale));
    for (const { col, row, count, airCount = 0, label } of approaches ?? []) {
      const lane = lanes[label] ?? lanes.Southeast;
      const x = (col + .5) * TILE;
      const y = (row + .5) * TILE;
      ctx.save();
      ctx.translate(x, y);
      drawPortal(ctx, lane, time);
      if (!night) {
        const title = lane.title + ' · ' + (count - airCount);
        ctx.font = 'bold 29px system-ui, sans-serif';
        const airWidth = airCount ? 51 + ctx.measureText(String(airCount)).width : 0;
        const w = (ctx.measureText(title).width + airWidth) / 2 + 11;
        // Pin labels to the map edge, not across the incoming road.
        const edge = (w + 7) * badge;
        if (airCount) {
          // Leave room for the air lane to skim either border.
          ctx.translate(col === 0 ? edge + 14 : WIDTH - x - edge, 48 + 22 * badge);
        } else if (row === 0) ctx.translate(-edge - 40, Math.max(0, 25 * badge - y));
        else ctx.translate(Math.max(edge - x, Math.min(0, WIDTH - x - edge)), (col === 0 ? 1 : -1) * (45 + 22 * badge));
        ctx.scale(badge, badge);
        polygon(ctx, [[-w-4,0],[-w,-22],[w,-22],[w+4,0],[w,22],[-w,22]],
          '#161222ee', lane.color, 3);
        ctx.fillStyle = lane.light;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, -airWidth/2, 1);
        if (airCount) {
          ctx.fillStyle = '#e6bcff';
          ctx.textAlign = 'right';
          ctx.fillText(airCount, w-10, 1);
          ctx.translate(w-airWidth+17, 0);
          ctx.rotate(-Math.PI/2);
          wings(ctx);
        }
      }
      ctx.restore();
    }
  }

  Object.assign(window.FortRendering, { drawApproaches, drawRoutes, drawFlightRoutes, drawBreachWarnings });
})();
