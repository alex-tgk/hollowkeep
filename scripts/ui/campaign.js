(() => {
  "use strict";

  const { campaignAct, CAMPAIGN_LENGTH, research } = window.FortSimulation;
  const signatures = {
    citadel: ["Tempest", "180 damage to every enemy within 6 tiles."],
    bastion: ["Blizzard", "70 damage and 1.25s freeze to every enemy within 6 tiles."]
  };
  const numeral = ["", "I", "II", "III"];

  function miniature(kind, ascended) {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 200;
    canvas.setAttribute("aria-hidden", "true");
    window.FortCastle.preview(canvas, kind, ascended);
    return canvas;
  }

  function create(state, elements, write) {
    const { council, blueprints } = elements;
    const rail = elements["campaign-track"];
    const sigil = elements["spell-charge"];

    function updatePhase() {
      const { wave, fortress } = state;
      const { act, name, boss } = campaignAct(wave);
      const endless = wave > CAMPAIGN_LENGTH;
      document.body.dataset.act = act;
      const siege = Math.ceil(wave / 5) * 5;
      elements.routes.title = state.fortress === "citadel"
        ? "Paths and lightning links. Preview a tower to check its relay chain."
        : state.fortress === "bastion" ? "Paths and freezing bends."
        : "Ground enemies take open routes and breach only when blocked. Only Bulwarks divert flyers.";
      write("realm", endless ? "Endless siege" : numeral[act] + " · " + name);
      write("siege", endless ? "" : boss || "Boss · N" + siege);
      rail.title = endless ? "Survive as long as you can" : "Night " + siege + " · " + campaignAct(siege).boss;
      rail.classList.toggle("boss", !!boss);
      const markers = [];
      const first = (act - 1) * 10 + 1;
      for (let n = first; n < first + 10; n++) {
        const gem = document.createElement("i");
        gem.className = n < wave ? "won" : n === wave ? "here" : "";
        gem.title = "Night " + n + (campaignAct(n).boss ? " · " + campaignAct(n).boss : "");
        markers.push(gem);
      }
      rail.lastElementChild.replaceChildren(...markers);
      sigil.hidden = !fortress || wave < 21 || state.phase !== "night";
      if (!sigil.hidden) write("spell-name", signatures[fortress][0]);
    }

    function councilHeader() {
      const { wave, fortress, choices } = state;
      const choosing = choices.some(choice => choice.id === "citadel");
      const ascending = wave === 21 && fortress && choices.length;
      const { name, act } = campaignAct(wave);
      const ribbon = elements["council-realm"];
      ribbon.replaceChildren("Act " + numeral[act] + " · " + name + " · Night " + wave);
      council.classList.toggle("evolve", choosing || Boolean(ascending));
      council.scrollTop = 0;
      if (choosing) {
        write("council-title", "Raise your stronghold");
        write("council-copy", "The Twin Kings have fallen. Choose the form your beacon will take for the rest of this run.");
      } else if (ascending) {
        const [spell, effect] = signatures[fortress];
        const form = research[11].find(choice => choice.id === fortress);
        ribbon.prepend(miniature(fortress, true));
        write("council-title", form.label + " ascends");
        write("council-copy", spell + " charges in 8s and fires automatically. " + effect + " Choose your next breakthrough.");
      }
    }

    function decorate(card, id) {
      if (!Object.hasOwn(signatures, id)) return;
      const [name, effect] = signatures[id];
      card.dataset.form = id;
      card.prepend(miniature(id, state.wave >= 21));
      const spell = document.createElement("small");
      spell.textContent = name + " · " + effect;
      card.append(spell);
    }

    function charge() {
      if (sigil.hidden) return;
      const pct = Math.floor(state.fortressCharge * 100);
      elements["charge-meter"].value = pct;
      write("spell-pct", pct === 100 ? "Ready" : pct + "%");
    }

    council.addEventListener("keydown", event => {
      if (!state.choices.length || !["1", "2"].includes(event.key) ||
          event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      event.stopPropagation();
      blueprints.children[Number(event.key) - 1]?.click();
    });
    return { updatePhase, councilHeader, decorate, charge };
  }
  window.FortCampaign = { create };
})();
