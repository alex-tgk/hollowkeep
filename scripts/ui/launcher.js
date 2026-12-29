(() => {
  "use strict";

  function setup(elements, state, restart, saves, resumeDawn) {
    const { DIFFICULTIES, enemyStrength } = window.FortCore;
    const { launcher, difficulties } = elements;
    const resume = elements["resume-run"];
    const tutorial = elements["show-tutorial"];
    const expert = elements["expert-mode"];
    const playedKey = "hollowkeep.played";
    let selection;
    let played = false;

    // Include keeps played before this setting existed. The checkbox is an
    // opt-in for one run, not a preference that should stick on replay.
    for (const store of ["localStorage", "sessionStorage"]) {
      try {
        const storage = window[store];
        played ||= storage.getItem(playedKey) === "1" ||
          Object.keys(storage).some(key => key.startsWith("hollowkeep.unlock."));
      } catch { /* Private browsing can deny access to storage. */ }
    }

    function select(level) {
      const { strength, timber, dawnTimber } = DIFFICULTIES[level];
      const opening = Math.round(enemyStrength(level, 1) * 100);
      const peak = Math.round(strength * 100);
      const scaling = opening === peak ? peak + "%" : opening + "% rising to " + peak + "%";
      const income = dawnTimber ? ` · +${dawnTimber} timber at dawn` : "";
      elements["difficulty-info"].textContent = `${timber} starting timber${income} · ${scaling} enemy health & damage`;
      selection = level;
      for (const button of difficulties.children) {
        button.setAttribute("aria-pressed", button.value === selection);
      }
    }

    for (const [level, { label }] of Object.entries(DIFFICULTIES)) {
      const option = document.createElement("button");
      option.type = "button";
      option.value = level;
      option.textContent = label;
      option.addEventListener("click", () => select(level));
      difficulties.append(option);
    }

    function open(first = false) {
      resume.hidden = first;
      tutorial.checked = !played;
      expert.checked = state.expert;
      select(state.difficulty);
      saves.offer(date => {
        launcher.close();
        resumeDawn(date);
      });
      launcher.showModal();
      const load = elements["load-dawn"];
      (load.hidden ? elements["start-run"] : load).focus({ preventScroll: true });
    }

    function begin(date) {
      launcher.close();
      played = true;
      for (const store of ["localStorage", "sessionStorage"]) {
        try {
          window[store].setItem(playedKey, "1");
          break;
        } catch { /* The in-memory flag still covers New run. */ }
      }
      restart(date, selection, tutorial.checked, expert.checked);
    }

    launcher.addEventListener("cancel", event => {
      if (resume.hidden) event.preventDefault();
    });
    resume.addEventListener("click", () => launcher.close());
    elements["start-run"].addEventListener("click", () => begin(""));
    elements["start-daily"].addEventListener("click", () => begin(new Date().toISOString().slice(0, 10)));
    elements.restart.addEventListener("click", () => open());
    open(true);
  }

  window.FortLauncher = { setup };
})();
