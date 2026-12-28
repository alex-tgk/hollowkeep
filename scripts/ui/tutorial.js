(() => {
  "use strict";

  const { BEACON, COLS, FORT } = window.FortSimulation;
  const { TILE } = window.FortRendering;

  function line(from, to, row, kind = "wall") {
    return Array.from({ length: to - from + 1 }, (_, i) => {
      const col = from + i;
      return { col, row, kind, index: row * COLS + col };
    });
  }

  const gate = line(FORT.right - 3, FORT.right - 2, FORT.bottom);
  const lower = line(BEACON.col, FORT.right - 1, BEACON.row + 4);
  const upper = line(FORT.left + 1, BEACON.col + 2, BEACON.row + 2);
  const tower = line(BEACON.col + 2, BEACON.col + 2, BEACON.row + 1, "tower");
  const ember = line(BEACON.col + 1, BEACON.col + 1, BEACON.row + 3, "ember");

  function create(game, elements) {
    const { state } = game;
    const { battlefield, vault, undo } = elements;
    const viewport = elements["map-viewport"];
    const panel = document.createElement("section");
    panel.id = "mentor";
    panel.setAttribute("aria-label", "Commander’s tutorial");
    const portrait = document.createElement("img");
    portrait.alt = "";
    portrait.addEventListener("error", () => { portrait.src = "art/game/beacon.png"; }, { once: true });
    const message = document.createElement("div");
    message.setAttribute("role", "status");
    message.setAttribute("aria-atomic", "true");
    const title = document.createElement("h3");
    const hint = document.createElement("p");
    message.append(title, hint);
    const action = document.createElement("button");
    const skip = document.createElement("button");
    action.type = skip.type = "button";
    panel.append(portrait, message, action, skip);

    const overlay = document.createElement("div");
    overlay.id = "lesson-marks";
    overlay.setAttribute("aria-hidden", "true");
    const tools = Object.fromEntries([...elements["build-tools"].children].map(button => [button.dataset.tool, button]));
    let active = false;
    let sealed, originalLength, target, trigger, lastRoutes, lastMode, lastView;

    function stop() {
      active = false;
      trigger?.classList.remove("lesson-target");
      panel.remove();
      overlay.remove();
    }

    skip.addEventListener("click", () => {
      stop();
      if (vault.open) {
        const pick = elements["relic-cards"].querySelector("button");
        const focus = pick && elements.collection.hidden ? pick : elements["vault-back"];
        focus.focus({ preventScroll: true });
      } else if (state.phase === "day") battlefield.focus({ preventScroll: true });
    });
    action.addEventListener("click", () => {
      if (trigger?.dataset.tool) window.FortViewport.setPan(false);
      trigger?.click();
      if (trigger?.dataset.tool) {
        window.FortViewport.centerFort();
        panel.scrollIntoView({ block: "nearest" });
      }
    });

    function show(step, heading, text, button, label, tiles = []) {
      trigger?.classList.remove("lesson-target");
      trigger = button;
      trigger?.classList.add("lesson-target");
      target = tiles;
      lastView = "";
      title.textContent = step ? `${step}/8 · ${heading}` : heading;
      hint.textContent = text;
      action.hidden = !button;
      action.textContent = label ?? "";
      skip.textContent = state.wave > 1 ? "Finish" : "Skip tutorial";
      overlay.replaceChildren(...tiles.map(() => document.createElement("span")));
      if (vault.open) {
        if (panel.parentNode !== vault) elements["vault-description"].after(panel);
      } else if (panel.nextSibling !== viewport) viewport.before(panel);
    }

    function placed({ index, kind }) {
      return kind === "wall" ? state.walls.get(index)?.hp > 0 : state.structures.get(index)?.kind === kind;
    }

    function lesson(step, heading, text, plan, label) {
      const tiles = plan.filter(tile => !placed(tile));
      const { kind, row, col } = tiles[0];
      if (tiles.some(tile => !game.canBuild(tile.col, tile.row, kind))) {
        return show(step, "Clear the way", "A mark is blocked or you need timber. Undo recent builds until it clears.",
          undo, "Undo (z)", tiles);
      }
      const where = tiles.length === 1 ? `Column ${col + 1}` : `Columns ${col + 1}–${tiles.at(-1).col + 1}`;
      show(step, heading, `${text} ${where}, row ${row + 1}.`, tools[kind], label, tiles);
    }

    function guide() {
      if (state.phase === "lost" || state.wave > 1 && state.phase === "night") return stop();
      if (vault.open && !elements.collection.hidden) {
        return show(0, "The reliquary", "Each new relic joins this collection. Return to your run to continue.", elements["collection-toggle"], "Return");
      }
      if (state.wave > 1) {
        return show(0, "First watch complete", `Dawn brought ${state.lastReward} timber. Watch the northeast road next. From night 3, turns beside walls strip enemy armor.`);
      }
      if (state.phase === "night") {
        return show(0, "Watch the ambush", "Weapons fire automatically. Watch the southeast road. Pause (p) to inspect the fight.", elements["speed-controls"].lastElementChild, "3× speed (3)");
      }
      if (state.offers.length) {
        if (!vault.open) return show(1, "Take a relic", "Choose a lasting bonus before building your maze.", elements["relic-bag"], "Relics (l)");
        return show(1, "Your first watch", "Protect the beacon for ten nights. Pick any relic (1–3), then I’ll show you how to turn walls into a trap.");
      }
      if (vault.open) return show(0, "Your relics", "Bonuses stack when you take a relic again.", elements["vault-back"], "View fort");
      const route = state.routes[0];
      if (gate.every(placed)) sealed = true;
      if (route.breaches || sealed && gate.some(placed)) {
        return show(3, "Reopen the gate", "A sealed fort forces enemies to break walls. Undo (z) until both gate tiles are open. One undo removes a whole drag.", undo, "Undo (z)", gate.filter(placed));
      }
      if (!sealed) return lesson(2, "Test the gate", "Seal the gold squares with Build (b). Drag or use arrows + Enter. You’ll undo this.", gate, "Build (b)");
      if (!lower.every(placed)) return lesson(4, "Bend the road", "Drag a wall through the gold marks. Leave the left end open so enemies turn.", lower, "Build (b)");
      if (!upper.every(placed)) return lesson(5, "Double back", "Build the second wall. The open end on the right creates a switchback.", upper, "Build (b)");
      if (!tower.every(placed)) return lesson(6, "Cover the bend", `The route grew from ${originalLength} to ${route.distance} tiles. Place a Bolt Tower (t) by the turn.`, tower, "Tower (t)");
      if (!ember.every(placed)) return lesson(7, "Light the corridor", "Place an Ember Brazier (e) between walls to hit groups. Enemies can walk through it.", ember, "Brazier (e)");
      show(8, "Hold the line", "Your defenses are ready. Start night (n) to send the first wave through your maze.", elements["start-night"], "Start night (n)");
    }

    function update(camera) {
      if (!active) return;
      const mode = [state.phase, state.wave, state.offers.length, vault.open, elements.collection.hidden].join("/");
      if (mode !== lastMode || lastRoutes !== state.routes) {
        lastMode = mode;
        lastRoutes = state.routes;
        guide();
      }
      if (!active || !target.length || !camera) return;
      const view = [camera.x, camera.y, camera.width, camera.height, battlefield.style.width].join("/");
      if (lastView === view) return;
      lastView = view;
      overlay.style.width = battlefield.style.width;
      target.forEach(({ col, row }, i) => {
        const style = overlay.children[i].style;
        style.left = (col * TILE - camera.x) * 100 / camera.width + "%";
        style.top = (row * TILE - camera.y) * 100 / camera.height + "%";
        style.width = TILE * 100 / camera.width + "%";
        style.height = TILE * 100 / camera.height + "%";
      });
    }

    function start() {
      active = true;
      if (!portrait.src) portrait.src = "art/game/commander.png";
      sealed = false;
      lastMode = "";
      originalLength = state.routes[0].distance;
      battlefield.after(overlay);
      update();
    }

    return { start, stop, update };
  }

  window.FortTutorial = { create };
})();
