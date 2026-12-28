(() => {
  "use strict";

  const { BUILD_ITEMS, MATERIALS, constructionCost, PATHS, isUtilityKind } = window.FortSimulation;
  const { badge, sources } = window.FortMaterials;

  function availability(state, kind) {
    const item = BUILD_ITEMS[kind];
    const recipe = constructionCost(state, kind);
    const shortage = [];
    let price = item.cost + " timber";
    if (state.wood < item.cost) shortage.push((item.cost - state.wood) + " timber");
    if (recipe) {
      const { material, amount, missing } = recipe;
      const name = MATERIALS[material].label;
      price += " + " + amount + " " + name;
      if (missing) shortage.push(missing + " " + name);
    }
    const need = shortage.length ? "Short " + shortage.join(" and ") + "." : "";
    const hint = recipe?.missing ? " " + sources(recipe.material) : "";
    return { recipe, price, need, reason: need + hint };
  }

  function create(palette, state) {
    const tools = [...palette.querySelectorAll("[data-tool]")].filter(b => PATHS[b.dataset.tool] || isUtilityKind(b.dataset.tool));
    const entries = tools.map(button => {
      const kind = button.dataset.tool;
      const { recipe } = availability(state, kind);
      const tag = recipe && badge(recipe.material, recipe.amount);
      if (tag) button.append(tag);
      return { button, kind, tag, description: button.title };
    });

    let last;
    return selectedTool => {
      const { iron, fang, aether } = state.materials;
      const key = [selectedTool, state.wood, iron, fang, aether].join("/");
      if (last === key) return;
      for (const { button, kind, tag, description } of entries) {
        const { recipe, price, need, reason } = availability(state, kind);
        const unlocked = button.classList.contains("unfunded") && !need;
        button.classList.toggle("unfunded", !!need);
        tag?.classList.toggle("short", !!recipe.missing);
        button.querySelector(".tool-cost").classList.toggle("short", state.wood < BUILD_ITEMS[kind].cost);
        button.title = [description, reason].filter(Boolean).join(" · ");
        if (selectedTool === kind) {
          document.getElementById("tool-info").textContent = reason
            ? BUILD_ITEMS[kind].label + " · " + reason : description;
        }
        button.setAttribute("aria-label", [button.querySelector("strong").textContent, price, need].filter(Boolean).join(". "));
        if (unlocked && state.phase === "day" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
          button.animate?.([{ boxShadow: "inset 0 0 18px #ffda69", borderColor: "#fff8cb" }, {}], 850);
        }
      }
      last = key;
    };
  }
  window.FortAvailability = { create, availability };
})();
