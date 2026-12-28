import { ENEMY_TYPES, SPAWNS } from "./rules.ts";
import { indexOf, CELLS, BEACON_CELL, besideWall, blocksTravel, towerBlocks, towerIntegrity, type Battlefield } from "./battlefield.ts";
import { techBeaconArmor } from "./tech-tree.ts";
import { SNARE_SPEED, triggerGroundUtility } from "./utility.ts";
import { createWeapons, type EmitEffect } from "./weapons.ts";
import { raiseFallen } from "./support.ts";
import type { Enemy, GameState, WavePlan } from "./model.ts";

type CombatRoutes = Pick<Battlefield, "updateRoutes" | "nextCell">;

export function createCombat(state: GameState, { updateRoutes, nextCell }: CombatRoutes) {
  let nextSpawn: number;
  let spawned: number;
  let wavePlan: WavePlan;

  const effect: EmitEffect = (kind, x, y, duration, details) => {
    state.effects.push({ kind, x, y, life: duration, duration, ...details });
  };
  const weapons = createWeapons(state, effect);

  function spawn() {
    const { kind, lane, elite } = wavePlan[spawned];
    const type = ENEMY_TYPES[kind];
    const { col, row } = SPAWNS[lane];
    const tile = indexOf(col, row);
    // Wisps skip wood and terrain. Their late squadrons grow in size,
    // so they stop gaining the extra siege health after Act I.
    const siegeWave = type.flying ? Math.min(state.wave, 10) : state.wave;
    const baseHp = type.health + state.wave * 3 + Math.max(0, siegeWave - 6) * 5;
    const growth = type.flying ? 1 + 0.065 * (state.wave - 1) : 1.5 + 0.28 * (state.wave - 1);
    const health = Math.round(baseHp * growth * (state.difficultyMultiplier ?? 1));
    const speed = type.speed + Math.min(state.wave - 1, 8) * 0.035;
    state.enemies.push({
      id: spawned,
      kind,
      raises: kind === "necromancer" ? 2 : undefined,
      elite,
      tile,
      destination: null,
      direction: null,
      steps: 0,
      wallSteps: 0,
      stall: 0,
      guard: type.flying ? 0 : state.mission.guard,
      x: col + 0.5,
      y: row + 0.5,
      hp: health,
      maxHp: health,
      speed: speed * 1.55 * (elite === "swift" ? 1.35 : 1),
      slowed: false,
      attackDelay: 0.12
    });
    state.incoming -= 1;
    spawned += 1;
  }

  function start(plan: WavePlan) {
    wavePlan = plan;
    state.report = {
      bloodMoon: state.bloodMoon, beacon: 0, tower: 0, ember: 0, thorns: 0,
      breaches: 0, damage: 0, drops: { iron: 0, fang: 0, aether: 0 }
    };
    state.incoming = plan.length;
    weapons.reset();
    spawned = 0;
    updateRoutes();
    spawn();
    nextSpawn = plan[0].delay;
  }

  function clearDefeated() {
    // Resolve after all hits: a caster killed in the same blast cannot revive its escort.
    if (state.enemies.some(enemy => enemy.hp <= 0)) raiseFallen(state.enemies, effect);
    state.enemies = state.enemies.filter(enemy => enemy.hp > 0);
  }

  function turnToward(enemy: Enemy, destination: number) {
    // A turn can end in an attack. Record the heading before stalling
    // so subsequent attacks do not keep stripping the same guard.
    const direction = destination - enemy.tile;
    if (enemy.direction !== null && enemy.direction !== direction && besideWall(enemy.tile, state.walls, state.structures)) {
      enemy.guard = Math.max(0, enemy.guard - state.mission.guard / 4);
      enemy.stall = (state.relics.turnstile ?? 0) * 0.35;
      if (state.fortress === "bastion") {
        enemy.stall += 0.6;
        effect("freeze", enemy.x, enemy.y, 0.6, {});
      }
    }
    enemy.direction = direction;
  }

  function moveOrAttack(enemy: Enemy, dt: number) {
    const type = ENEMY_TYPES[enemy.kind];
    enemy.attackDelay = Math.max(0, enemy.attackDelay - dt);
    enemy.stall = Math.max(0, enemy.stall - dt);
    if (enemy.snare) enemy.snare = Math.max(0, enemy.snare - dt);
    if (enemy.stall > 0) return;
    const destination = enemy.destination ?? nextCell(enemy.tile, type);
    if (destination === null) return;
    if (enemy.destination === null && !type.flying) {
      turnToward(enemy, destination);
      if (enemy.stall > 0) return;
    }
    const { x, y } = CELLS[destination];
    const wall = state.walls.get(destination);
    const tower = !type.flying ? state.structures.get(destination) : undefined;
    const isBeacon = destination === BEACON_CELL;

    if (blocksTravel(wall, type.flying) || towerBlocks(tower) || isBeacon) {
      if (enemy.attackDelay > 0 || !state.report) return;
      enemy.attackDelay = type.interval * (enemy.elite === "frenzied" ? 0.5 : 1);
      const damageFactor = (state.difficultyMultiplier ?? 1) * (state.power === "aegis" ? 0.5 : 1);
      if (isBeacon) {
        const damage = Math.round((5 + state.wave) * type.attack * damageFactor * techBeaconArmor(state.tech, enemy));
        const amount = Math.min(state.beacon.hp, damage);
        state.report.damage += amount;
        state.beacon.hp -= amount;
        effect("hit", x, y, 0.28, { amount, wallKind: "beacon", broken: !state.beacon.hp });
        if (!state.beacon.hp) {
          state.phase = "lost";
          state.notice = "";
        }
      } else if (tower) {
        const damage = Math.max(1, Math.round((8 + state.wave * 2) * type.siege * damageFactor));
        const hp = tower.integrity ?? towerIntegrity(tower.level);
        const amount = Math.min(hp, damage);
        tower.integrity = hp - amount;
        effect("hit", x, y, 0.28, { amount, wallKind: "tower", broken: !tower.integrity });
        if (!tower.integrity) {
          state.report.breaches++;
          weapons.relink();
          updateRoutes();
        }
      } else if (wall) {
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
    const frost = state.power === "winter" ? 0.65 : 0.48;
    const frostSpeed = enemy.slowed ? 1 - frost * (enemy.elite === "rime" ? 0.35 : 1) : 1;
    const slow = enemy.snare ? Math.min(SNARE_SPEED, frostSpeed) : frostSpeed;
    const haste = enemy.hasted ? ENEMY_TYPES.herald.haste : 1;
    const weather = state.weather === "snow" ? 0.9 : 1;
    const moveDistance = enemy.speed * haste * slow * weather * dt;
    if (distance <= moveDistance) {
      enemy.x = x;
      enemy.y = y;
      enemy.tile = destination;
      enemy.destination = null;
      enemy.steps++;
      if (!type.flying) {
        const trigger = triggerGroundUtility(enemy, tower, state.mission.guard);
        if (trigger) effect(trigger, x, y, trigger === "snare" ? 0.36 : 0.42, {});
      }
      if (!type.flying && (state.relics.thorn || state.tech.has("kill-corridors") || state.tech.has("furnace-lanes")) &&
          besideWall(destination, state.walls)) {
        enemy.wallSteps++;
        if (state.relics.thorn && enemy.wallSteps % 2 === 0) weapons.thorn(enemy);
      }
    } else {
      enemy.destination = destination;
      enemy.x += (x - enemy.x) * moveDistance / distance;
      enemy.y += (y - enemy.y) * moveDistance / distance;
    }
  }

  function tick(dt: number) {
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
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      moveOrAttack(enemy, dt);
      if (!state.beacon.hp) break;
    }
    clearDefeated();
  }

  return { start, tick };
}
