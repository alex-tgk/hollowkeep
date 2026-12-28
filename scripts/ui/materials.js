(() => {
  "use strict";
  const { MATERIALS, DROPS, ENEMY_TYPES } = window.FortCore;
  const ids = Object.keys(MATERIALS);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const paths = {
    iron: [
      ["#637a98", "M2 17 6 9 20 4 27 7 30 16 13 24 2 21Z"],
      ["#e6f5ff", "M6 9 20 4 27 7 12 13Z"],
      ["#9cbede", "M12 13 27 7 30 16 13 24Z"],
      ["#405370", "M2 17 6 9 12 13 13 24 2 21Z"]
    ],
    fang: [
      ["#b45d2a", "M5 3 24 8Q24 24 7 30 15 17 5 3Z"],
      ["#fff2c6", "M9 5 22 9Q20 20 7 30 14 18 9 5Z"],
      ["#dc9754", "M5 3Q14 1 24 8L23 12Q15 7 7 8Z"],
      ["#ffce77", "M5 3Q16 0 24 8L21 9 6 5Z"]
    ],
    aether: [
      ["#944dde", "M16 1 28 13 19 30 10 27 4 12Z"],
      ["#ebbaff", "M16 1 19 14 4 12Z"],
      ["#6922bc", "M4 12 19 14 19 30 10 27Z"],
      ["#D080FF", "M19 14 28 13 19 30Z"],
      ["#fff2ff", "M16 1 15 12 4 12Z"]
    ]
  };
  function icon(id) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);
    ctx.strokeStyle = "#111321";
    ctx.lineWidth = 2.6;
    for (const [i, [fill, shape]] of paths[id].entries()) {
      const path = new Path2D(shape);
      if (i === 0) ctx.stroke(path);
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    canvas.className = "mineral";
    return canvas;
  }
  const sprites = Object.fromEntries(ids.map(id => [id, icon(id)]));

  function badge(id, text) {
    const tag = document.createElement("span");
    tag.className = "ore";
    tag.style.color = MATERIALS[id].color;
    tag.append(icon(id), text);
    return tag;
  }

  function sources(id) {
    return Object.entries(DROPS)
      .filter(([, drop]) => drop.material === id)
      .map(([kind, drop]) => ENEMY_TYPES[kind].label + " +" + drop.amount)
      .join(" · ");
  }

  function list(inventory) {
    return ids.filter(id => inventory[id]).map(id => "+" + inventory[id] + " " + MATERIALS[id].label).join(" · ");
  }

  function createCounter(button, state) {
    const counts = ids.map(id => {
      const value = document.createElement("strong");
      const tag = badge(id, value);
      tag.title = MATERIALS[id].label + ": " + sources(id);
      button.append(tag);
      return value;
    });
    return () => {
      for (const [i, el] of counts.entries()) {
        const id = ids[i];
        if (el.textContent === String(state.materials[id])) continue;
        const gain = Number(el.textContent) < state.materials[id];
        el.textContent = state.materials[id];
        el.parentElement.setAttribute("aria-label", MATERIALS[id].label + " " + el.textContent);
        if (gain && !reduced.matches) {
          el.parentElement.animate?.([{ transform: "scale(1.28)", filter: "brightness(2)" }, {}], 380);
        }
      }
    };
  }

  function drawLoot(ctx, effects) {
    for (const effect of effects) {
      if (effect.kind !== "loot") continue;
      const { material, life, duration, amount } = effect;
      const p = 1 - life / duration;
      ctx.save();
      ctx.translate(effect.x * window.FortRendering.TILE + 22, effect.y * window.FortRendering.TILE - 30 - (reduced.matches ? 15 : 53 * p));
      ctx.globalAlpha = Math.min(1, (1 - p) * 4);
      ctx.drawImage(sprites[material], -13, -13, 26, 26);
      ctx.font = "bold 18px system-ui";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#071424";
      ctx.fillStyle = MATERIALS[material].color;
      ctx.strokeText("+" + amount, 12, 6);
      ctx.fillText("+" + amount, 12, 6);
      ctx.restore();
    }
  }

  window.FortMaterials = { ids, list, sources, badge, createCounter, drawLoot };
})();
