(() => {
  "use strict";

  const { BUILD_ITEMS, PATHS, isUtilityKind, towerUnlockNight, towerLocked } = window.FortSimulation;

  function availability(state, kind) {
    const cost = BUILD_ITEMS[kind].cost;
    const night = towerUnlockNight(kind);
    const locked = towerLocked(state, kind);
    const short = state.wood < cost;
    const need = locked ? `Unlocks after night ${night - 1}.`
      : short ? `Short ${cost - state.wood} timber.` : "";
    return { price: cost + " timber", locked, night, short, need, reason: need };
  }

  function create(palette, state) {
    const tools = [...palette.querySelectorAll("[data-tool]")]
      .filter(button => PATHS[button.dataset.tool] || isUtilityKind(button.dataset.tool));
    const entries = tools.map(button => {
      const kind = button.dataset.tool;
      const tag = document.createElement("span");
      tag.className = "tower-lock";
      tag.setAttribute("aria-hidden", "true");
      tag.hidden = true;
      button.append(tag);
      return { button, kind, tag, description: button.title };
    });

    let last;
    return selectedTool => {
      const key = [selectedTool, state.wave, state.wood].join("/");
      if (last === key) return;
      for (const { button, kind, tag, description } of entries) {
        const { price, locked, night, short, need } = availability(state, kind);
        const justUnlocked = button.dataset.locked === "true" && !locked;
        button.dataset.locked = String(locked);
        button.classList.toggle("unfunded", locked || short);
        tag.hidden = !locked;
        if (locked) tag.textContent = "N" + night;
        button.querySelector(".tool-cost").classList.toggle("short", short);
        button.title = [description, need].filter(Boolean).join(" · ");
        if (selectedTool === kind) {
          document.getElementById("tool-info").textContent = need
            ? BUILD_ITEMS[kind].label + " · " + need : description;
        }
        button.setAttribute("aria-label", [button.querySelector("strong").textContent, price, need].filter(Boolean).join(". "));
        if (justUnlocked && state.phase === "day" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          button.animate?.([{ boxShadow: "inset 0 0 18px #ffda69", borderColor: "#fff8cb" }, {}], 850);
        }
      }
      last = key;
    };
  }

  window.FortAvailability = { create, availability };
})();
