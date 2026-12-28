import { BEACON_CELL, CELLS } from "./cells.ts";
import { isTowerKind } from "./paths.ts";
import type { EmitEffect, Strike } from "./damage.ts";
import type { GameState, Point } from "./model.ts";

const beacon = CELLS[BEACON_CELL];
const distance = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y);

// Recompute at dusk and when a relay falls, without losing the signature charge.
export function findRelays(state: GameState, previewCell?: number) {
  const remaining = new Set<Point>();
  for (const [cell, tower] of state.structures) {
    if (isTowerKind(tower.kind) && tower.integrity !== 0) remaining.add(CELLS[cell]);
  }
  if (previewCell !== undefined && CELLS[previewCell]) remaining.add(CELLS[previewCell]);
  const paths: Point[][] = [[beacon]];
  for (const path of paths) {
    if (path.length > 3) break;
    for (const tower of remaining) {
      if (distance(path[path.length - 1], tower) > 3.5) continue;
      remaining.delete(tower);
      paths.push([...path, tower]);
    }
  }
  return paths.slice(1);
}

export function createFortress(state: GameState, effect: EmitEffect, strike: Strike) {
  let paths: Point[][] = [];
  let relayDelay = 0;

  function reset() {
    state.fortressCharge = 0;
    relayDelay = 0;
    relink();
  }

  function relink() {
    paths = state.fortress === "citadel" ? findRelays(state) : [];
  }

  function relay() {
    for (const enemy of state.enemies) {
      if (enemy.hp <= 0) continue;
      const path = paths.find(chain => distance(chain[chain.length - 1], enemy) <= 3.5);
      if (!path) continue;
      let previous: Point = beacon;
      for (const next of [...path.slice(1), enemy]) {
        effect("lightning", next.x, next.y, 0.36, { fromX: previous.x, fromY: previous.y });
        previous = next;
      }
      strike(enemy, 60, "beacon", "lightning");
      return 1.5;
    }
    // No enemies in reach; retry shortly without spending the shot.
    return 0.1;
  }

  function signature(dt: number) {
    state.fortressCharge = Math.min(1, state.fortressCharge + dt / 8);
    if (state.fortressCharge < 1 - 1e-9) return;
    const radius = 6;
    const targets = state.enemies.filter(enemy => enemy.hp > 0 && distance(enemy, beacon) <= radius);
    if (!targets.length) return;
    const ice = state.fortress === "bastion";
    state.fortressCharge = 0;
    effect(ice ? "blizzard" : "tempest", beacon.x, beacon.y, 1, { radius });
    for (const enemy of targets) {
      if (enemy.hp <= 0) continue;
      if (ice) {
        enemy.stall = Math.max(1.25, enemy.stall);
        effect("freeze", enemy.x, enemy.y, 1.25, {});
      } else {
        effect("lightning", enemy.x, enemy.y, 0.5, { fromX: beacon.x, fromY: beacon.y });
      }
      strike(enemy, ice ? 70 : 180, "beacon", ice ? "beacon" : "lightning");
    }
  }

  function fire(dt: number) {
    if (state.wave >= 21) signature(dt);
    if (!paths.length) return;
    relayDelay -= dt;
    if (relayDelay <= 1e-9) relayDelay = relay();
  }

  return { reset, fire, relink };
}
