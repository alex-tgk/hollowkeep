(() => {
  "use strict";

  const { RELICS } = window.FortSimulation;
  const { emblem } = window.FortRelicArt;
  const forecasts = {
    clear: "Clear skies",
    rain: "Rain · Ember blast radius +30%",
    snow: "Snow · Enemies move 10% slower",
    blood: "Blood Moon · Extra raiders for +6 timber and +250 points"
  };

  function createExpedition(game, elements, write, restart, refreshForecast) {
    const { state } = game;
    const { vault, reroll, daily } = elements;
    const blood = elements["blood-moon"];
    let dailyDate = "";

    function updateScore() {
      const key = dailyDate ? "hollowkeep.daily." + dailyDate : "hollowkeep.best";
      let best = state.score;
      try {
        const saved = Number(localStorage.getItem(key)) || 0;
        best = Math.max(saved, state.score);
        if (best > saved) localStorage.setItem(key, String(best));
      } catch {
        // A private or file-based browser session may have no storage.
      }
      const mode = dailyDate ? "Daily" : "Score";
      write("score", `${mode} ${state.score} · Best ${best}`);
    }

    function updateBag() {
      const strip = elements["relic-strip"];
      strip.replaceChildren();
      for (const [id, rank] of Object.entries(state.relics)) {
        const item = document.createElement("span");
        item.title = `${RELICS[id].label} ×${rank}: ${RELICS[id].info}`;
        item.append(emblem(id));
        if (rank > 1) item.append("×" + rank);
        strip.append(item);
      }
      elements["relic-bag"].classList.toggle("pending", state.offers.length > 0);
      write("bag-label", state.offers.length ? "Choose relic (l)" : "Relics (l)");
    }

    function take(id) {
      if (!game.chooseRelic(id)) return;
      window.FortCollection.discover(state, id);
      vault.close();
      updateBag();
      state.notice = RELICS[id].label + " acquired.";
    }

    function card(id, index, draft) {
      const relic = RELICS[id];
      const rank = state.relics[id] ?? 0;
      const panel = document.createElement(draft ? "button" : "div");
      const category = document.createElement("small");
      category.textContent = relic.type + (rank ? " · Rank " + (draft ? rank + 1 : rank) : "");
      const title = document.createElement("strong");
      title.textContent = relic.label + (draft ? ` (${index + 1})` : "");
      const info = document.createElement("p");
      info.textContent = relic.info;
      panel.append(category, emblem(id), title, info);
      if (draft) {
        panel.setAttribute("aria-keyshortcuts", String(index + 1));
        panel.addEventListener("click", () => take(id));
      }
      return panel;
    }

    function showVault() {
      elements.collection.hidden = true;
      elements["relic-cards"].hidden = false;
      write("collection-toggle", "Collection");
      const draft = state.offers.length > 0;
      const ids = draft ? state.offers : Object.keys(state.relics);
      write("run-mode", dailyDate ? "Daily challenge · " + dailyDate + " UTC" : "Hollowkeep · Night " + state.wave);
      write("vault-title", draft ? "Choose a relic" : "Your relics");
      write("vault-description", draft
        ? "Pick one for this run. Duplicate relics stack."
        : "Effects are shown per rank. Relics last until your fort falls.");
      elements["relic-cards"].replaceChildren(...ids.map((id, i) => card(id, i, draft)));
      reroll.hidden = !draft || !state.rerolls;
      daily.hidden = !!dailyDate || state.wave !== 1 || !draft || !!state.buildHistory.length;
      write("vault-back", draft ? "Inspect fort" : "Back to fort");
      if (!vault.open) vault.showModal();
      vault.scrollTop = 0;
    }

    function forecast() {
      document.body.dataset.weather = state.weather;
      write("weather", forecasts[state.weather]);
      blood.hidden = state.phase !== "day";
      blood.setAttribute("aria-pressed", state.bloodMoon);
      write("blood-moon", state.bloodMoon ? "Cancel Blood Moon (h)" : "Blood Moon (h) · Risk for +6 timber");
    }

    function updatePhase() {
      window.FortCollection.recordDawn(state, dailyDate);
      updateScore();
      updateBag();
      forecast();
      if (state.offers.length) showVault();
    }

    elements["collection-toggle"].addEventListener("click", () => {
      if (!elements.collection.hidden) return showVault();
      const found = window.FortCollection.show(elements.collection);
      write("vault-title", "The reliquary");
      write("vault-description", `${found} of ${Object.keys(RELICS).length} relics discovered across all runs`);
      write("collection-toggle", state.offers.length ? "Back to choices" : "Active relics");
      elements["relic-cards"].hidden = true;
      elements.collection.hidden = false;
      daily.hidden = true;
      reroll.hidden = true;
      vault.scrollTop = 0;
    });
    blood.addEventListener("click", () => {
      if (!game.toggleBloodMoon()) return;
      forecast();
      refreshForecast();
    });
    elements["relic-bag"].addEventListener("click", showVault);
    elements["vault-back"].addEventListener("click", () => vault.close());
    daily.addEventListener("click", () => {
      vault.close();
      restart(new Date().toISOString().slice(0, 10));
    });
    reroll.addEventListener("click", () => {
      if (game.reroll()) {
        showVault();
        elements["relic-cards"].firstElementChild.focus();
      }
    });
    vault.addEventListener("keydown", event => {
      if (!elements.collection.hidden || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "r" && !reroll.hidden) reroll.click();
      if (["1", "2", "3"].includes(event.key) && state.offers.length) {
        event.stopPropagation();
        take(state.offers[Number(event.key) - 1]);
      }
    });

    function reset(date) {
      dailyDate = date;
      game.reset(date ? Number(date.replaceAll("-", "")) : undefined);
    }
    return { updatePhase, showVault, reset, retry: () => restart(dailyDate) };
  }

  window.FortExpedition = { createExpedition };
})();
