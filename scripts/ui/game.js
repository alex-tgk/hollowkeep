"use strict";

(() => {
  const { BEACON_HP, createGame } = window.FortCore;
  const { draw } = window.FortMap;
  const { createConstruction } = window.FortConstruction;
  const game = createGame();
  const { state } = game;
  const elements = Object.fromEntries(
    [...document.querySelectorAll("main [id]")].map(element => [element.id, element])
  );
  const board = elements.battlefield;
  const speedButtons = [...elements["speed-controls"].querySelectorAll("button")];

  const BASE_BATTLE_SPEED = 1.5;
  let speed = 1;
  let paused = false;
  let renderTime = 0;
  let previousPhase;
  let previousTime;
  let feedback = null;

  function write(id, value) {
    const next = String(value);
    if (elements[id].textContent !== next) elements[id].textContent = next;
  }

  const orders = window.FortOrders.createOrders(game, elements, write);

  const expedition = window.FortExpedition.createExpedition(game, elements, write, restart, refreshForecast);

  function updatePhase() {
    const day = state.phase === "day";
    const lost = state.phase === "lost";
    const opening = state.wave === 1;
    document.querySelector(".command-panel").scrollTop = 0;
    document.body.dataset.phase = state.phase;
    if (state.phase === "night") {
      write("watch-number", `${state.bloodMoon ? "Blood Moon" : "Night"} ${state.wave}`);
      write("watch-mission", state.mission.title);
    }
    write("phase-title", day ? "Day" : lost ? "Fallen" : "Night");
    elements["phase-icon"].setAttribute("href", day ? "#icon-sun" : "#icon-moon");
    elements["build-tools"].hidden = !day;
    elements.undo.hidden = !day;
    elements["scout-intel"].hidden = lost;
    elements["defense-tools"].hidden = day || lost;
    elements["start-night"].hidden = !day;
    elements.pause.hidden = day || lost;
    elements["loss-panel"].hidden = !lost;
    elements["board-help"].hidden = !day;
    board.tabIndex = day ? 0 : -1;
    write("phase-copy", day
      ? opening ? "" : `Dawn harvest: +${state.lastReward} timber.`
      : lost ? "The beacon has fallen." : "Your defenses fire automatically.");
    orders.updatePhase();
    refreshForecast();
    expedition.updatePhase();
    if (!day) elements["wave-progress"].max = state.forecast.reduce((sum, group) => sum + group.count, 0);
    if (lost) {
      write("loss-copy", `Your fort fell in round ${state.wave}.`);
      elements["try-again"].focus({ preventScroll: true });
    }
  }

  function refreshForecast() {
    write("enemy-warnings", state.forecast.map(enemy => enemy.warning).filter(Boolean).join(" "));
    write("enemy-forecast", state.forecast.map(({ label, count }) => `${count} × ${label}`).join(" · "));
    write("lane-forecast", state.approaches.map(({ label, count }) => `${label} ${count}`).join(" · "));
  }

  function updateHud() {
    if (state.phase !== previousPhase) {
      updatePhase();
      previousPhase = state.phase;
    }
    const health = Math.ceil(100 * state.beacon.hp / BEACON_HP);
    orders.update();
    write("timber-value", state.wood);
    elements.undo.disabled = !state.buildHistory.length;
    write("beacon-value", `${health}%`);
    elements["health-track"].setAttribute("aria-valuenow", health);
    elements["health-track"].classList.toggle("critical", health <= 35);
    elements["health-fill"].style.width = `${health}%`;
    write("game-notice", feedback ?? state.notice);
    if (state.phase === "night") {
      const remaining = state.incoming + state.enemies.length;
      write("wave-value", remaining);
      elements["wave-progress"].value = elements["wave-progress"].max - remaining;
    }
  }

  let lastRoutes;
  function updateRoutes(routes) {
    const meter = elements["route-meter"];
    meter.hidden = state.phase !== "day" || !state.showRoutes;
    if (meter.hidden || routes === lastRoutes) return;
    lastRoutes = routes;
    const lanes = routes.map(({ label, distance, breaches, bends }, i) => {
      const lane = document.createElement("span");
      const delta = distance - state.routes[i].distance;
      const change = delta ? ` (${delta > 0 ? "+" : ""}${delta})` : "";
      const turns = bends.length === 1 ? "1 bend" : `${bends.length} bends`;
      const status = breaches ? "Breach!" : turns;
      lane.textContent = `${label} · ${distance}${change} tiles · ${status}`;
      lane.title = "Bends beside walls strip March Guard from night 3. Four bends remove it.";
      lane.className = breaches || delta < 0 ? "danger" : delta > 0 ? "gain" : "";
      return lane;
    });
    meter.replaceChildren(...lanes);
  }

  function selectSpeed(value) {
    speed = value;
    for (const button of speedButtons) {
      button.setAttribute("aria-pressed", Number(button.dataset.speed) === speed);
    }
  }

  for (const button of speedButtons) {
    button.addEventListener("click", () => selectSpeed(Number(button.dataset.speed)));
  }

  const construction = createConstruction(board, elements["build-tools"], game, message => {
    feedback = message;
    updateHud();
  });

  const tutorial = window.FortTutorial.create(game, elements);
  elements["start-night"].addEventListener("click", () => {
    if (state.offers.length) return expedition.showVault();
    if (state.choices.length) return orders.showCouncil();
    construction.cancelDrag();
    if (!game.startNight()) return;
    feedback = "";
    updateHud();
    speedButtons.find(button => Number(button.dataset.speed) === speed).focus({ preventScroll: true });
    const viewport = elements["map-viewport"];
    if (viewport.getBoundingClientRect().top < 0) viewport.scrollIntoView({ block: "start" });
  });

  function setPaused(value) {
    paused = value;
    write("pause", paused ? "Resume (p)" : "Pause (p)");
    write("phase-title", paused ? "Paused" : "Night");
  }

  elements.pause.addEventListener("click", () => setPaused(!paused));
  elements.undo.addEventListener("click", () => {
    if (game.undoBuild()) {
      feedback = null;
      updateHud();
    }
  });
  document.addEventListener("keydown", event => {
    if (elements.launcher.open || elements.vault.open || elements.council.open || event.defaultPrevented || event.repeat || event.isComposing || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.target.isContentEditable ||
        event.target.matches?.("input, textarea, select") || state.phase === "lost") return;
    const key = event.key.toLowerCase();
    if (key === "n" && state.phase === "day") elements["start-night"].click();
    else if (key === "l") expedition.showVault();
    else if (key === "h" && state.phase === "day") elements["blood-moon"].click();
    else if (key === "q") elements.zoom.click();
    else if (key === "z" && state.phase === "day") elements.undo.click();
    else if (key === "p" && state.phase === "night") elements.pause.click();
    else if (["1", "2", "3"].includes(key)) selectSpeed(Number(key));
    else if (!orders.shortcut(key)) return;
    event.preventDefault();
  });

  function restart(date = "", difficulty = state.difficulty, guided = false) {
    tutorial.stop();
    setPaused(false);
    expedition.reset(date, difficulty, guided ? 42 : undefined);
    write("difficulty", window.FortCore.DIFFICULTIES[difficulty].label);
    window.FortViewport.centerFort();
    previousPhase = undefined;
    feedback = "";
    construction.reset();
    updateHud();
    if (guided) tutorial.start();
    if (!elements.vault.open) board.focus({ preventScroll: true });
  }

  window.FortLauncher.setup(elements, state, restart);
  elements["try-again"].addEventListener("click", expedition.retry);

  function frame(time) {
    if (elements.launcher.open) {
      previousTime = undefined;
      requestAnimationFrame(frame);
      return;
    }
    const dt = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    const phase = state.phase;
    const elapsed = paused || elements.council.open || elements.vault.open ? 0 : phase === "night" ? dt * BASE_BATTLE_SPEED * speed : dt;
    game.step(elapsed);
    renderTime += elapsed * 1000;
    if (state.phase !== phase) feedback = null;
    updateHud();
    const hover = construction.preview();
    const camera = window.FortViewport.update(state, hover);
    draw(board, state, hover, renderTime, camera);
    tutorial.update(camera);
    updateRoutes(hover?.routes ?? state.routes);
    previousTime = time;
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
