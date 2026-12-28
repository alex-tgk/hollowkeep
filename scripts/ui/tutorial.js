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
  const lower = line(BEACON.col + 1, FORT.right - 1, BEACON.row + 4);
  const upper = line(BEACON.col - 3, BEACON.col + 1, BEACON.row + 2);
  const tower = line(BEACON.col + 2, BEACON.col + 2, BEACON.row + 1, "tower");
  const ember = line(BEACON.col + 1, BEACON.col + 1, BEACON.row + 3, "ember");

  const mill = line(BEACON.col - 2, BEACON.col - 2, BEACON.row - 1, "mill");

  function create(game, elements, construction) {
    const { state } = game;
    const { battlefield, vault, undo } = elements;
    const viewport = elements["map-viewport"];
    const panel = document.createElement("section");
    panel.id = "mentor";
    const spotlight = window.FortSpotlight.create(panel);
    panel.setAttribute("aria-label", "Commander’s tutorial");
    const portrait = document.createElement("img");
    portrait.alt = "";
    portrait.addEventListener("error", () => { portrait.src = "art/game/beacon.png"; }, { once: true });
    const message = document.createElement("div");
    message.setAttribute("role", "status");
    message.setAttribute("aria-atomic", "true");
    const title = document.createElement("h3");
    const hint = document.createElement("p");
    const speaker = document.createElement("span");
    speaker.className = "speaker";
    message.append(speaker, title, hint);
    const action = document.createElement("button");
    const skip = document.createElement("button");
    action.type = skip.type = "button";
    panel.append(portrait, message, action, skip);

    const overlay = document.createElement("div");
    overlay.id = "lesson-marks";

    const tools = Object.fromEntries([...elements["build-tools"].children].map(button => [button.dataset.tool, button]));
    const dialogue = window.FortDialogue.create(elements, () => skip.click());
    let active = false;
    let sealed, originalLength, target, trigger, lastRoutes, lastMode, lastView;

    function stop() {
      active = false;
      dialogue.close();
      spotlight.focus(null);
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
      spotlight.focus(null);
      trigger = button;
      trigger?.classList.add("lesson-target");
      target = tiles;
      lastView = "";
      speaker.textContent = step ? `Captain Rowan  ·  ${step} of 9` : "Captain Rowan";
      title.textContent = heading;
      hint.textContent = "“" + text + "”";
      action.hidden = !button;
      action.textContent = label ?? "";
      skip.textContent = state.wave > 1 ? "Finish" : "Skip tutorial";
      overlay.replaceChildren(...tiles.map(() => document.createElement("span")));
      overlay.toggleAttribute("data-cue", !!tiles.length);
      if (tiles.length) overlay.firstChild.dataset.call = button === undo ? "Undo (z)" : "Build here";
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
      const selected = tools[kind].getAttribute("aria-pressed") === "true";
      show(step, heading, text, tools[kind], label, tiles);
      overlay.firstChild.dataset.call = selected ? (tiles.length > 1 ? "Drag across →" : "Build here") : label;
      if (selected && battlefield.matches(":focus-visible")) construction.aim({ col, row });
    }

    function firstBuild(step, plan, name, key, benefit) {
      const tile = plan[0];
      const tool = tools[tile.kind];
      if (!game.canBuild(tile.col, tile.row, tile.kind)) {
        return show(step, "Make room", "Undo your last build to free the marked space or recover timber.", undo, "Undo (z)", plan);
      }
      if (tool.getAttribute("aria-pressed") !== "true") {
        show(step, "Your first " + name, benefit + " Select " + name + " (" + key + ").", tool, name + " (" + key + ")");
        spotlight.focus(tool);
        return;
      }
      const line = tile.kind === "tower" ? "Right there, covering the road." : "Let’s keep it behind the lines.";
      show(step, "Place the " + name, line + " Tap the gold tile or press Enter.", null, "", plan);
      window.FortViewport.setPan(false);
      construction.aim(tile);
      spotlight.mark(overlay.firstElementChild, name, () => construction.place(tile));
    }

    function guide() {
      if (state.phase === "lost" || state.wave > 1 && state.phase === "night") return stop();
      if (vault.open && !elements.collection.hidden) {
        return show(0, "The reliquary", "Each new relic joins this collection. Return to your run to continue.", elements["collection-toggle"], "Return");
      }
      if (state.wave > 1) {
        const tip = tower.every(placed) && state.materials.iron >= 2
          ? "Pick a relic, then click your Bolt Tower to bind Longbow with 2 Iron."
          : "Spend materials on new towers or click a tower to upgrade it.";
        return show(0, "First watch complete", `We held! You earned ${state.lastReward} timber. ${tip}`);
      }
      if (state.phase === "night") {
        return show(0, "Watch the ambush", "Here they come, down the southeast road! Watch your towers fire as they turn. Pause with (p).", elements["speed-controls"].lastElementChild, "3× speed (3)");
      }
      if (state.offers.length) {
        if (!vault.open) return show(1, "Take a relic", "Choose a lasting bonus before building your maze.", elements["relic-bag"], "Relics (l)");
        return show(1, "Your first watch", "Pick any relic below (1–3). It’s yours for the whole run.");
      }
      if (vault.open) return show(0, "Your relics", "Bonuses stack when you take a relic again.", elements["vault-back"], "View fort");
      if (!tower.every(placed)) return firstBuild(2, tower, "Bolt Tower", "t", "Let’s cover the beacon. Towers fire on their own.");
      if (!mill.every(placed)) return firstBuild(3, mill, "Timber Mill", "m", "Fine work! Now we need supplies. A mill earns 3 timber each dawn.");
      const route = state.routes[0];
      if (gate.every(placed)) sealed = true;
      if (route.breaches || sealed && gate.some(placed)) {
        return show(5, "Reopen the gate", "See that breach? When there’s no road in, they smash the walls. Undo (z) until the gate is open.", undo, "Undo (z)", gate.filter(placed));
      }
      if (!sealed) return lesson(4, "Test the gate", "Now for a trick. Choose Build (b), then drag across both gold tiles to seal the gate.", gate, "Build (b)");
      if (!lower.every(placed)) return lesson(6, "Bend the road", "Good. Leave the gate open. Drag across the gold tiles to send them around the left end.", lower, "Build (b)");
      if (!upper.every(placed)) return lesson(7, "Double back", "Now drag across the next row. They’ll double back toward our tower.", upper, "Build (b)");
      if (!ember.every(placed)) return lesson(8, "Light the corridor", `You stretched their march from ${originalLength} to ${route.distance} tiles. Set a brazier (e) in the bend.`, ember, "Brazier (e)");
      show(9, "Hold the line", "Ready, Keeper? Start night (n). Let’s see how they handle your maze.", elements["start-night"], "Start night (n)");
    }

    function update(camera) {
      if (!active) return;
      const selected = elements["build-tools"].querySelector('[aria-pressed="true"]')?.dataset.tool;
      const mode = [selected, state.phase, state.wave, state.offers.length, vault.open, elements.collection.hidden].join("/");
      if (mode !== lastMode || lastRoutes !== state.routes) {
        lastMode = mode;
        lastRoutes = state.routes;
        guide();
      }
      spotlight.update();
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
      spotlight.update();
    }

    function start() {
      active = true;
      if (!portrait.src) portrait.src = "art/game/commander.png";
      sealed = false;
      lastMode = "";
      originalLength = state.routes[0].distance;
      battlefield.after(overlay);
      update();
      dialogue.start();
    }

    return { start, stop, update };
  }

  window.FortTutorial = { create };
})();
