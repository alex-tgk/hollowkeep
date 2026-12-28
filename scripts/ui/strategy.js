(() => {
  "use strict";

  const { research, researchChoices, CAMPAIGN_LENGTH } = window.FortSimulation;

  function createOrders(game, elements, write) {
    const { state } = game;
    const { council, blueprints, routes } = elements;
    const campaign = window.FortCampaign.create(state, elements, write);
    const waveToggle = elements["wave-toggle"];
    const waveDetails = elements["wave-details"];
    function showWaveDetails(open) {
      waveDetails.hidden = !open;
      waveToggle.setAttribute("aria-expanded", String(open));
    }
    waveToggle.addEventListener("click", () => {
      showWaveDetails(waveDetails.hidden);
      updateReport();
    });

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
      waveToggle.hidden = state.phase === "lost" && !state.report;
      showWaveDetails(false);
      elements.report.hidden = !state.report;
      write("report-label", day ? "Last night’s report" : "Battle report");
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

    function updateReport() {
      if (!waveDetails.hidden && state.report) {
        const { beacon, tower, ember, thorns, breaches, damage } = state.report;
        write("report-kills", `Kills: Beacon ${beacon} · Towers ${tower} · Fire ${ember} · Thorns ${thorns}`);
        write("report-loot", window.FortMaterials.list(state.report.drops));
        write("report-losses", `Breaches: ${breaches} · Beacon damage: ${damage}`);
      }
    }

    function update() {
      campaign.charge();
      write("round-value", state.wave > CAMPAIGN_LENGTH ? `${state.wave} · Endless` : `${state.wave} / ${CAMPAIGN_LENGTH}`);
      updateReport();
    }

    function shortcut(key) {
      if (key === "r" && state.phase === "day") {
        routes.click();
        return true;
      }
      return false;
    }
    return { update, updatePhase, shortcut, showCouncil };
  }

  window.FortOrders = { createOrders };
})();
