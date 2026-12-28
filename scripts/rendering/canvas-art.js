(() => {
  'use strict';

  const { COLS, ROWS } = window.FortCore;
  const TILE = 60;
  const WIDTH = COLS * TILE;
  const HEIGHT = ROWS * TILE;

  const paintings = new Map(Object.entries({
    clearing: 'clearing.jpg',
    clearingNight: 'clearing-night.jpg',
    horizontal: 'palisade-horizontal.png',
    vertical: 'palisade-vertical.png',
    beacon: 'beacon.png',
    prowler: 'shadow.png',
    brute: 'brute.png',
    rubble: 'rubble.png',
    workshop: 'workshop.png',
    tower: 'watchtower.png',
    pillar: 'corner-pillar.png',
    lamp: 'lamp-post.png',
    timber: 'timber-pile.png',
    supplies: 'supplies.png',
    builderCarry: 'builder-carry.png',
    builderKneel: 'builder-kneel.png',
    mist: 'shadow-mist.png',
    emberBurst: 'flare-burst.png',
    emberRing: 'flare-ring.png',
  }).map(([key, filename]) => {
    const original = new Image();
    original.src = 'art/game/' + filename;
    return [key, {original, night: null}];
  }));

  function ellipse(ctx, x, y, radiusX, radiusY, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function path(ctx, points) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  }

  function polygon(ctx, points, color, stroke, width = 1) {
    path(ctx, points);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }

  function strokePath(ctx, points, color, width) {
    path(ctx, points);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function glow(ctx, x, y, radius, inner, outer = 'transparent') {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, inner);
    light.addColorStop(1, outer);
    ellipse(ctx, x, y, radius, radius, light);
  }

  function painting(key, night = false) {
    const asset = paintings.get(key);
    if (!asset?.original.complete || !asset.original.naturalWidth) return null;
    if (!night) return asset.original;
    if (!asset.night) {
      const layer = document.createElement('canvas');
      layer.width = asset.original.naturalWidth;
      layer.height = asset.original.naturalHeight;
      const ctx = layer.getContext('2d');
      const treatments = {
        clearing: 'saturate(0.17) brightness(0.47) contrast(1.02)',
        beacon: 'saturate(0.25) brightness(0.4)',
      };
      ctx.filter = treatments[key] || 'saturate(0.68) brightness(0.79)';
      ctx.drawImage(asset.original, 0, 0);
      ctx.filter = 'none';
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = key === 'clearing' ? '#19386b66' : '#465b803b';
      ctx.fillRect(0, 0, layer.width, layer.height);
      asset.night = layer;
    }
    return asset.night;
  }

  function paintTerrain(ctx, night) {
    const asset = night
      ? painting('clearingNight') || painting('clearing', true)
      : painting('clearing');
    if (!asset) return false;
    ctx.drawImage(asset, 0, 0, WIDTH, HEIGHT);
    return true;
  }

  function paintSprite(ctx, asset, x, bottom, maxWidth, maxHeight, flipped = false) {
    const width = asset.naturalWidth ?? asset.width;
    const height = asset.naturalHeight ?? asset.height;
    const scale = Math.min(maxWidth / width, maxHeight / height);
    const drawWidth = width * scale;
    const drawHeight = height * scale;
    ctx.save();
    if (flipped) {
      ctx.translate(x, 0);
      ctx.scale(-1, 1);
      x = 0;
    }
    ctx.drawImage(asset, x - drawWidth / 2, bottom - drawHeight, drawWidth, drawHeight);
    ctx.restore();
  }

  window.FortRendering = { COLS, ROWS, TILE, WIDTH, HEIGHT, ellipse, polygon, strokePath, glow, painting, paintTerrain, paintSprite };
})();
