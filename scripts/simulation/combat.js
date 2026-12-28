(() => {
  "use strict";

  const rules = window.FortSimulation;
  const { createWeapons, ENEMY_TYPES, SPAWNS, indexOf, CELLS, BEACON_CELL } = rules;

  function createCombat(state, { updateRoutes, nextCell }) {
    let nextSpawn;
    const weapons = createWeapons(state, effect);
    let spawned;
    let wavePlan;

    function spawn() {
      const { kind, lane } = wavePlan[spawned];
      const type = ENEMY_TYPES[kind];
      const { col, row } = SPAWNS[lane];
      const tile = indexOf(col, row);
      const health = type.health + state.wave * 3 + Math.max(0, state.wave - 6) * 5;
      state.enemies.push({
        id: spawned,
        kind,
        tile,
        destination: null,
        x: col + 0.5,
        y: row + 0.5,
        hp: health,
        maxHp: health,
        speed: type.speed + Math.min(state.wave - 1, 8) * 0.035,
        slowed: false,
        attackDelay: 0.12
      });
      state.incoming -= 1;
      spawned += 1;
    }

    function start(plan) {
      wavePlan = plan;
      state.report = { bloodMoon: state.bloodMoon, beacon: 0, tower: 0, ember: 0, breaches: 0, damage: 0 };
      state.incoming = plan.length;
      weapons.reset();
      spawned = 0;
      updateRoutes();
      spawn();
      nextSpawn = plan[0].delay;
    }

    function effect(kind, x, y, duration, origin) {
      state.effects.push({ kind, x, y, life: duration, duration, ...origin });
    }

    function clearDefeated() {
      state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
    }

    function moveOrAttack(enemy, dt) {
      const type = ENEMY_TYPES[enemy.kind];
      enemy.attackDelay = Math.max(0, enemy.attackDelay - dt);
      const destination = enemy.destination ?? nextCell(enemy.tile, type);
      const { x, y } = CELLS[destination];
      const wall = state.walls.get(destination);
      const isBeacon = destination === BEACON_CELL;

      if ((wall?.hp > 0 && !type.flying) || isBeacon) {
        if (enemy.attackDelay > 0) return;
        enemy.attackDelay = type.interval;
        const damageFactor = state.power === "aegis" ? 0.5 : 1;
        if (isBeacon) {
          const damage = Math.round((5 + state.wave) * type.attack * damageFactor);
          const amount = Math.min(state.beacon.hp, damage);
          state.report.damage += amount;
          state.beacon.hp -= amount;
          effect("hit", x, y, 0.28, { amount, wallKind: "beacon", broken: !state.beacon.hp });
          if (!state.beacon.hp) {
            state.phase = "lost";
            state.notice = "";
          }
        } else {
          const armor = 0.75 ** (state.relics.anvil ?? 0);
          const damage = Math.round((8 + state.wave * 2) * type.siege * damageFactor * armor);
          const amount = Math.min(wall.hp, Math.max(1, damage));
          wall.hp -= amount;
          effect("hit", x, y, 0.28, { amount, wallKind: wall.kind, broken: !wall.hp });
          if (!wall.hp) {
            state.report.breaches++;
            updateRoutes();
          }
        }
        return;
      }

      const distance = Math.hypot(enemy.x - x, enemy.y - y);
      const slow = state.power === "winter" ? 0.35 : 0.52;
      const haste = enemy.hasted ? ENEMY_TYPES.herald.haste : 1;
      const weather = state.weather === "snow" ? 0.9 : 1;
      const moveDistance = enemy.speed * haste * (enemy.slowed ? slow : 1) * weather * dt;
      if (distance <= moveDistance) {
        enemy.x = x;
        enemy.y = y;
        enemy.tile = destination;
        enemy.destination = null;
      } else {
        enemy.destination = destination;
        enemy.x += (x - enemy.x) * moveDistance / distance;
        enemy.y += (y - enemy.y) * moveDistance / distance;
      }
    }

    function tick(dt) {
      for (const item of state.effects) item.life -= dt;
      state.effects = state.effects.filter(item => item.life > 0);
      if (state.phase !== "night") return;

      nextSpawn -= dt;
      if (state.incoming > 0 && nextSpawn <= 0) {
        spawn();
        nextSpawn += wavePlan[spawned - 1].delay;
      }

      const recovery = 1 + (state.relics.hourglass ?? 0) * 0.5;
      state.lockout = Math.max(0, state.lockout - dt * recovery);
      weapons.fire(dt);
      clearDefeated();
      for (const enemy of state.enemies) {
        moveOrAttack(enemy, dt);
        if (state.phase === "lost") return;
      }

    }

    return { start, tick };
  }

  rules.createCombat = createCombat;
})();
