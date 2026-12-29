"use strict";

(() => {
  const { BEACON_HP, BUILD_ITEMS, TOWER_UNLOCKS, createGame } = window.FortCore;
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
  let autoOpenTech = false;

  function write(id, value) {
    const next = String(value);
    if (elements[id].textContent !== next) elements[id].textContent = next;
  }

  const saves = window.FortDawn.create(game, elements);
  const tech = window.FortTechTree.create(game, elements);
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
    elements["utility-builds"].hidden = !day;
    elements.undo.hidden = !day;
    elements["scout-intel"].hidden = lost;
    elements["defense-tools"].hidden = day || lost;
    elements["start-night"].hidden = !day;
    elements.pause.hidden = day || lost;
    elements["loss-panel"].hidden = !lost;
    elements["board-help"].hidden = !day;
    board.tabIndex = day ? 0 : -1;
    const loot = day && state.report ? window.FortMaterials.list(state.report.drops) : "";
    const dawn = day && previousPhase === "night";
    autoOpenTech = day && state.techPending;
    const saved = dawn ? saves.save(expedition.date) : "";
    const unlock = day ? Object.keys(TOWER_UNLOCKS).find(kind => TOWER_UNLOCKS[kind] === state.wave) : null;
    const unlockText = unlock ? BUILD_ITEMS[unlock].label + " unlocked" : "";
    if (lost) saves.defeat();
    write("phase-copy", day
      ? opening ? "" : [`Dawn: +${state.lastReward} timber`, loot, unlockText, saved].filter(Boolean).join(" · ")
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
    write("lane-forecast", state.approaches.map(({ label, count, airCount }) =>
      `${label} ${count}` + (airCount ? ` (${airCount} air)` : "")).join(" · "));
    elements["air-guide"].hidden = !state.approaches.some(lane => lane.airCount);
  }

  function updateHud() {
    if (state.phase !== previousPhase) {
      updatePhase();
      previousPhase = state.phase;
    }
    const health = Math.ceil(100 * state.beacon.hp / BEACON_HP);
    orders.update();
    tech.update();
    forge.counter();
    construction.update();
    write("timber-value", state.wood);
    elements.undo.disabled = !state.buildHistory.length;
    write("beacon-value", `${health}%`);
    elements["beacon-value"].title = `${state.beacon.hp} / ${BEACON_HP} HP`;
    elements["health-track"].setAttribute("aria-valuetext", `${state.beacon.hp} of ${BEACON_HP} HP`);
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

  function selectSpeed(value) {
    speed = value;
    for (const button of speedButtons) {
      button.setAttribute("aria-pressed", Number(button.dataset.speed) === speed);
    }
  }

  for (const button of speedButtons) {
    button.addEventListener("click", () => selectSpeed(Number(button.dataset.speed)));
  }

  function giveFeedback(message) {
    feedback = message;
    updateHud();
  }
  const forge = window.FortForge.create(game, elements, giveFeedback);
  const construction = createConstruction(board, elements["build-tools"], game, giveFeedback, forge.inspect);

  const tutorial = window.FortTutorial.create(game, elements, construction, forge.inspect);
  elements["start-night"].addEventListener("click", () => {
    if (state.offers.length) return expedition.showVault();
    if (state.choices.length) return orders.showCouncil();
    if (state.techPending) return tech.open();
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
    construction.cancelDrag();
    if (game.undoBuild()) {
      state.effects = state.effects.filter(effect => effect.kind !== "built");
      feedback = null;
      updateHud();
    }
  });
  document.addEventListener("keydown", event => {
    if (elements.briefing.open || elements.forge.open || elements.launcher.open || elements.vault.open || elements.council.open || elements["tech-tree"].open || event.defaultPrevented || event.repeat || event.isComposing || event.altKey ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.target.isContentEditable ||
        event.target.matches?.("input, textarea, select") || state.phase === "lost") return;
    const key = event.key.toLowerCase();
    if (key === "f2") tech.open();
    else if (key === "n" && state.phase === "day") elements["start-night"].click();
    else if (key === "k") elements.stockpile.click();
    else if (key === "l") expedition.showVault();
    else if (key === "h" && state.phase === "day") elements["blood-moon"].click();
    else if (key === "q") elements.zoom.click();
    else if (key === "z" && state.phase === "day") elements.undo.click();
    else if (key === "p" && state.phase === "night") elements.pause.click();
    else if (["1", "2", "3"].includes(key)) selectSpeed(Number(key));
    else if (!orders.shortcut(key)) return;
    event.preventDefault();
  });

  function restart(date = "", difficulty = state.difficulty, guided = false, expert = state.expert) {
    saves.reset();
    expedition.reset(date, difficulty, expert);
    enterFort(guided);
  }

  function enterFort(guided) {
    tutorial.stop();
    setPaused(false);
    write("difficulty", window.FortCore.DIFFICULTIES[state.difficulty].label + (state.expert ? " · Expert" : ""));
    window.FortViewport.centerFort();
    previousPhase = undefined;
    feedback = null;
    construction.reset();
    updateHud();
    if (guided) tutorial.start();
    if (!elements.vault.open && !elements.council.open) board.focus({ preventScroll: true });
  }

  window.FortLauncher.setup(elements, state, restart, saves, date => {
    expedition.setDate(date);
    enterFort(false);
  });
  elements["try-again"].addEventListener("click", expedition.retry);

  function frame(time) {
    if (elements.launcher.open) {
      previousTime = undefined;
      requestAnimationFrame(frame);
      return;
    }
    const dt = previousTime === undefined ? 0 : Math.min((time - previousTime) / 1000, 0.1);
    const phase = state.phase;
    const elapsed = paused || elements.forge.open || elements.council.open || elements.vault.open || elements["tech-tree"].open ? 0 : phase === "night" ? dt * BASE_BATTLE_SPEED * speed : dt;
    game.step(elapsed);
    renderTime += elapsed * 1000;
    if (state.phase !== phase) feedback = null;
    updateHud();
    const hover = construction.preview();
    const camera = window.FortViewport.update(state, hover);
    draw(board, state, hover, renderTime, camera);
    tutorial.update(camera);
    if (autoOpenTech && !document.querySelector("dialog[open]")) {
      autoOpenTech = false;
      if (state.techPending) tech.open();
    }
    previousTime = time;
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
