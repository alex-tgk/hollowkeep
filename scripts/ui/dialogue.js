(() => {
  "use strict";

  const lines = [
    ["The Wildwood  /  Before dusk",
     "“See that light? It’s the last beacon in the valley. We have until dusk to get this fort ready.”",
     "What’s coming?"],
    ["The south gate  /  First watch",
     "“Nine beasts on the southeast road. Pick a relic, then I’ll show you where to put your first tower. Follow the gold markers.”",
     "Show me the relics"]
  ];

  function create(elements, skipGuide) {
    const { briefing, reply } = elements;
    const skip = elements["briefing-skip"];
    let index = 0;

    function say() {
      const [place, text, response] = lines[index];
      elements["briefing-place"].textContent = place;
      elements["briefing-line"].textContent = text;
      reply.textContent = response + "  →";
      if (!briefing.open) briefing.showModal();
      reply.focus({ preventScroll: true });
    }

    function close() {
      if (briefing.open) briefing.close();
    }

    function next() {
      if (++index < lines.length) return say();
      close();
      elements["relic-cards"].querySelector("button")?.focus({ preventScroll: true });
    }

    reply.addEventListener("click", next);
    skip.addEventListener("click", skipGuide);
    briefing.addEventListener("cancel", event => {
      event.preventDefault();
      skipGuide();
    });
    return { start() { index = 0; say(); }, close };
  }
  window.FortDialogue = { create };
})();
