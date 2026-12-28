(() => {
  "use strict";

  function setup(elements, state, restart) {
    const { DIFFICULTIES } = window.FortCore;
    const { launcher, difficulties } = elements;
    const resume = elements["resume-run"];
    let selection;

    function select(level) {
      const { strength, timber } = DIFFICULTIES[level];
      elements["difficulty-info"].textContent = `${timber} timber · ${Math.round(strength * 100)}% enemy health & damage`;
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
      select(state.difficulty);
      launcher.showModal();
      elements["start-run"].focus({ preventScroll: true });
    }

    function begin(date) {
      launcher.close();
      restart(date, selection);
    }

    launcher.addEventListener("cancel", event => {
      if (resume.hidden) event.preventDefault();
    });
    resume.addEventListener("click", () => launcher.close());
    elements["start-run"].addEventListener("click", () => begin(""));
    elements["start-daily"].addEventListener("click", () => begin(new Date().toISOString().slice(0, 10)));
    elements["start-tutorial"].addEventListener("click", () => {
      launcher.close();
      restart("", "casual", true);
    });
    elements.restart.addEventListener("click", () => open());
    open(true);
  }

  window.FortLauncher = { setup };
})();
