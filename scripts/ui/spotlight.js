(() => {
  "use strict";

  // Two transparent windows keep the mentor and the current action bright,
  // even when the map or build palette has its own stacking context.
  function create(panel) {
    const shade = document.createElement("div");
    shade.id = "lesson-shade";
    shade.setAttribute("aria-hidden", "true");
    let current;
    let previous;

    function hole(node, pad) {
      const { left, top, right, bottom } = node.getBoundingClientRect();
      if (node.firstElementChild?.matches(".lesson-place")) {
        const tag = node.firstElementChild.getBoundingClientRect();
        return `M${left - pad},${bottom + pad} V${top - pad} H${tag.left} V${tag.top} H${tag.right} V${top - pad} H${right + pad} V${bottom + pad}Z`;
      }
      return `M${left - pad},${top - pad} H${right + pad} V${bottom + pad} H${left - pad}Z`;
    }

    function update() {
      if (!current?.isConnected) return;
      const path = `M0,0 H${innerWidth} V${innerHeight} H0Z` + hole(panel, 1) + hole(current, 5);
      if (previous === path) return;
      previous = path;
      shade.style.clipPath = `path(evenodd, "${path}")`;
    }

    function focus(node) {
      current = node;
      if (!node) return shade.remove();
      if (!shade.isConnected) document.body.append(shade);
      panel.scrollIntoView({ block: "nearest" });
      update();
    }

    function mark(node, name, place) {
      const button = document.createElement("button");
      button.className = "lesson-place";
      button.type = "button";
      button.textContent = "Build here";
      button.setAttribute("aria-label", "Build " + name + " here");
      button.addEventListener("click", place, { once: true });
      node.append(button);
      focus(node);
    }
    return { focus, update, mark };
  }

  window.FortSpotlight = { create };
})();
