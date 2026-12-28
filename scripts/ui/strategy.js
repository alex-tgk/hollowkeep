(() => {
  "use strict";

  const { powers, research, researchChoices, CAMPAIGN_LENGTH } = window.FortSimulation;

  function createOrders(game, elements, write) {
    const { state } = game;
    const { council, blueprints, priority, routes } = elements;
    const campaign = window.FortCampaign.create(state, elements, write);
    const buttons = {};
    for (const [mode, power] of Object.entries(powers)) {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-keyshortcuts", power.key);
      button.textContent = `${power.label} (${power.key})`;
      button.title = power.info;
      button.addEventListener("click", () => game.switchPower(mode));
      elements["power-modes"].append(button);
      buttons[mode] = button;
    }

    priority.addEventListener("change", () => { state.priority = priority.value; });
    routes.addEventListener("click", () => {
      state.showRoutes = !state.showRoutes;
      routes.setAttribute("aria-pressed", state.showRoutes);
    });

    function showCouncil() {
      const victory = state.victory;
      const pending = state.choices.length > 0;
      write("council-title", victory ? "Victory · Thirty nights held" : pending ? "Choose a breakthrough" : "Research");
      write("council-copy", victory
        ? "The Six Crowns fell. Your fort and research carry over into endless siege."
        : pending ? "Choose one permanent improvement for this run." : "Active improvements for this run.");
      campaign.councilHeader();
      blueprints.replaceChildren();
      const learned = Object.keys(research).flatMap(wave => researchChoices(Number(wave), state.expert))
        .filter(option => state.research.has(option.id));
      for (const choice of pending ? state.choices : learned) {
        const card = document.createElement(pending ? "button" : "div");
        const title = document.createElement("strong");
        const key = String(blueprints.children.length + 1);
        title.textContent = pending ? choice.label + " (" + key + ")" : choice.label;
        if (pending) card.setAttribute("aria-keyshortcuts", key);
        card.append(title, choice.info);
        campaign.decorate(card, choice.id);
        if (pending) {
          card.addEventListener("click", () => {
            if (game.chooseResearch(choice.id)) {
              council.close();
              campaign.updatePhase();
              updateResearch();
            }
          });
        }
        blueprints.append(card);
      }
      write("dismiss", victory ? "Continue into endless siege" : "Back to fort");
      council.showModal();
    }

    function updateResearch() {
      elements.research.hidden = state.phase === "lost" || (!state.research.size && !state.choices.length);
      write("research", state.choices.length ? "Choose research" : `Research · ${state.research.size}`);
    }

    elements.dismiss.addEventListener("click", () => council.close());
    elements.research.addEventListener("click", showCouncil);
    council.addEventListener("close", () => { state.victory = false; });

    function updatePhase() {
      campaign.updatePhase();
      const day = state.phase === "day";
      elements.workshop.hidden = !day;
      elements["tool-info"].hidden = !day;
      elements.tactics.hidden = state.phase === "lost";
      elements.report.hidden = !state.report;
      write("report-label", day ? "Last night’s report" : "Battle report");
      priority.value = state.priority;
      routes.setAttribute("aria-pressed", state.showRoutes);
      write("forecast-heading", state.mission.title);
      const { description, guard, elite } = state.mission;
      write("mission", description);
      write("elite", elite ? `${elite.lane} · ${elite.label}: ${elite.info}` : "");
      write("guard", guard ? `March Guard −${guard}% damage. Force four turns beside walls or towers to strip it.` : "");
      elements.threats.hidden = !state.forecast.some(enemy => enemy.warning);
      updateResearch();
      if (day && (state.victory || state.choices.length)) showCouncil();
    }

    function update() {
      campaign.charge();
      write("round-value", state.wave > CAMPAIGN_LENGTH ? `${state.wave} · Endless` : `${state.wave} / ${CAMPAIGN_LENGTH}`);
      if (state.report && elements.report.open) {
        const { beacon, tower, ember, thorns, breaches, damage } = state.report;
        write("report-kills", `Kills: Beacon ${beacon} · Towers ${tower} · Fire ${ember} · Thorns ${thorns}`);
        write("report-loot", window.FortMaterials.list(state.report.drops));
        write("report-losses", `Breaches: ${breaches} · Beacon damage: ${damage}`);
      }
      for (const [mode, button] of Object.entries(buttons)) {
        button.setAttribute("aria-pressed", mode === state.power);
        button.disabled = state.lockout > 0 && mode !== state.power;
      }
      const recovery = 1 + (state.relics.hourglass ?? 0) * 0.5;
      const cooldown = state.lockout > 0
        ? `Switch in ${Math.ceil(state.lockout / recovery)}s.`
        : `Switching in battle locks power for ${Number((6 / recovery).toFixed(1))}s.`;
      write("power-info", `${powers[state.power].info} ${cooldown}`);
    }

    function shortcut(key) {
      if (key === "r" && state.phase === "day") {
        routes.click();
        return true;
      }
      const mode = Object.keys(powers).find(mode => powers[mode].key === key);
      if (!mode) return false;
      buttons[mode].click();
      return true;
    }
    return { update, updatePhase, shortcut, showCouncil };
  }

  window.FortOrders = { createOrders };
})();
