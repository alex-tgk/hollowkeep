(() => {
  "use strict";

  const key = "hollowkeep.dawn";
  const { DIFFICULTIES, readDawn } = window.FortCore;
  function create(game, elements) {
    let active = null;
    const status = elements["save-info"];
    const load = elements["load-dawn"];

    function offer(resume) {
      load.hidden = true;
      load.onclick = null;
      try {
        const raw = localStorage.getItem(key);
        status.textContent = "One local save · Updates at dawn";
        if (!raw || raw === active) return;
        const { date, data } = JSON.parse(raw);
        const saved = typeof data === "string" && readDawn(data);
        if (!saved || typeof date !== "string" || (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
          throw Error("Invalid checkpoint");
        }
        const { wave, expert, difficulty } = saved.run;
        const label = DIFFICULTIES[difficulty].label + (expert ? " · Expert" : "");
        load.querySelector("strong").textContent = "Resume · Day " + wave;
        load.querySelector("small").textContent = label + (date ? " · Daily " + date : "");
        status.textContent = "A new run replaces this save at its first dawn.";
        load.hidden = false;
        load.onclick = () => {
          if (!game.resumeDawn(data)) return;
          active = raw;
          resume(date);
        };
      } catch {
        status.textContent = "Local save unavailable. You can still start a run.";
      }
    }

    function save(date) {
      try {
        const raw = JSON.stringify({ date, data: game.saveDawn() });
        localStorage.setItem(key, raw);
        active = raw;
        return "Saved";
      } catch {
        return "Couldn’t save locally";
      }
    }

    function defeat() {
      // Don't erase another tab's later dawn or a previous fort if a fresh
      // run fell on its first night.
      try {
        if (active && localStorage.getItem(key) === active) localStorage.removeItem(key);
      } catch { /* Blocked browser storage should never prevent a retry. */ }
      active = null;
    }

    return { offer, save, defeat, reset() { active = null; } };
  }
  window.FortDawn = { create };
})();
