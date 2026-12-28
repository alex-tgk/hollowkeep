(() => {
  "use strict";

  const shortNames = { West: "W", Southeast: "SE", Northeast: "NE" };
  const airTip = "Violet wings mark flying routes. Bulwarks force detours. Seal the route and flyers breach stone.";
  const groundTip = "Bends beside walls or towers strip March Guard from night 3. Four bends remove it.";

  function create(state, meter) {
    let lastRoutes;
    return routes => {
      meter.hidden = state.phase !== "day" || !state.showRoutes;
      if (meter.hidden || routes === lastRoutes) return;
      lastRoutes = routes;
      const hasAir = routes.some(r => r.flying);
      const groups = new Map();
      for (const [i, route] of routes.entries()) {
        const { label, distance, breaches, bends, flying, count } = route;
        const group = groups.get(label) ?? document.createElement("div");
        groups.set(label, group);
        const lane = document.createElement("span");
        const delta = distance - state.routes[i].distance;
        const change = delta ? ` (${delta > 0 ? "+" : ""}${delta})` : "";
        const turns = bends.length === 1 ? "1 bend" : `${bends.length} bends`;
        const status = breaches ? "Breach!" : flying ? "" : turns;
        const name = (hasAir ? shortNames[label] : label) + (flying ? " · Air" : "");
        lane.textContent = [name, distance + change + " tiles", status].filter(Boolean).join(" · ");
        lane.title = `${label} · ${count} ${flying ? "flying" : "ground"} · ${flying ? airTip : groundTip}`;
        lane.className = breaches || delta < 0 ? "danger" : delta > 0 ? "gain" : "";
        if (flying) lane.classList.add("flight");
        group.append(lane);
      }
      meter.replaceChildren(...groups.values());
    };
  }
  window.FortRouteMeter = { create };
})();
