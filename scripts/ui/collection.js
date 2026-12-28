(() => {
  "use strict";

  const { RELICS, CAMPAIGN_LENGTH } = window.FortSimulation;
  const { emblem } = window.FortRelicArt;
  const seals = {
    blood: ["Red dawn", "Survive a Blood Moon."],
    stack: ["Resonance", "Reach rank 2 on a relic."],
    perfect: ["Unbroken", "Clear night 5 or later without beacon damage."],
    victory: ["Keeper", "Complete the ten-night campaign."],
    daily: ["Daybreak", "Complete a daily campaign."],
    all: ["Curator", `Collect all ${Object.keys(RELICS).length} relics across runs.`]
  };

  // Independent keys let two open runs add discoveries without overwriting each other.
  const memory = new Set();
  function earned(key) {
    if (memory.has(key)) return true;
    try {
      return localStorage.getItem("hollowkeep.unlock." + key) === "1";
    } catch {
      return false;
    }
  }

  function unlock(key) {
    if (earned(key)) return;
    memory.add(key);
    try {
      localStorage.setItem("hollowkeep.unlock." + key, "1");
    } catch {
      // Retain unlocks for this session if storage is unavailable.
    }
  }

  function discover(state, id) {
    unlock(id);
    if (state.relics[id] >= 2) unlock("stack");
    if (Object.keys(RELICS).every(earned)) unlock("all");
  }

  function recordDawn(state, daily) {
    if (state.phase !== "day" || !state.report) return;
    if (state.report.bloodMoon) unlock("blood");
    if (state.wave > 5 && state.report.damage === 0) unlock("perfect");
    if (state.wave > CAMPAIGN_LENGTH) {
      unlock("victory");
      if (daily) unlock("daily");
    }
  }

  function show(container) {
    const list = document.createElement("div");
    list.className = "collection-grid";
    for (const [id, relic] of Object.entries(RELICS)) {
      const item = document.createElement("span");
      item.classList.toggle("undiscovered", !earned(id));
      item.append(emblem(id), relic.label);
      list.append(item);
    }
    const honors = document.createElement("div");
    honors.className = "honors";
    for (const [key, [label, goal]] of Object.entries(seals)) {
      const item = document.createElement("p");
      const title = document.createElement("strong");
      title.textContent = (earned(key) ? "◆ " : "◇ ") + label;
      item.classList.toggle("earned", earned(key));
      item.append(title, goal);
      honors.append(item);
    }
    container.replaceChildren(list, honors);
    return Object.keys(RELICS).filter(earned).length;
  }

  window.FortCollection = { discover, recordDawn, show };
})();
