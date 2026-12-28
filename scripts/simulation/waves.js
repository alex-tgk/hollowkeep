(() => {
  "use strict";

  const { ENEMY_TYPES, SPAWNS } = window.FortSimulation;
  const southeast = 0;
  const northeast = 1;
  const west = 2;

  // Each pack arrives together. Faster units at the back catch up with their escorts.
  const scouts = ["prowler", "prowler", "runner"];
  const rush = ["prowler", "runner", "runner", "runner"];
  const heavies = ["brute", "prowler", "brute"];
  const breach = ["breaker", "breaker", "brute", "runner"];
  const flight = ["wisp", "wisp", "wisp", "wisp"];
  const rally = ["prowler", "herald", "prowler", "runner", "runner"];
  const ram = ["brute", "warden", "breaker", "brute", "breaker"];

  const campaign = [
    {
      title: "First tracks",
      description: "Cover the southeast road before the runners arrive.",
      packs: [[southeast, scouts], [southeast, heavies], [southeast, scouts]]
    },
    {
      title: "The fork",
      description: "Slow the northeast rush. Keep a guard on the south road.",
      packs: [[northeast, rush], [southeast, scouts], [northeast, rush]]
    },
    {
      title: "Splinter line",
      description: "Leave a gap to draw Breakers into a fire trap.",
      packs: [[west, breach], [west, rush], [northeast, scouts], [west, breach]]
    },
    {
      title: "Ghost lights",
      description: "Cover the beacon with bolts against westbound wisps.",
      packs: [[southeast, flight], [northeast, flight], [west, heavies], [southeast, rush], [northeast, scouts]]
    },
    {
      title: "The Iron March",
      description: "A Warden leads the western siege. Stack frost and fire.",
      packs: [[northeast, scouts], [west, ram], [west, breach], [southeast, rush], [west, heavies]]
    },
    {
      title: "The hunt",
      description: "Break up the Herald packs with overlapping wards and fire.",
      packs: [[southeast, rally], [west, rush], [southeast, rally], [northeast, rush], [west, rally]]
    },
    {
      title: "Shattered gate",
      description: "Funnel the northern packs. Save bolts for the southern flight.",
      packs: [
        [northeast, breach], [northeast, heavies], [southeast, flight],
        [northeast, breach], [west, rally], [southeast, flight], [northeast, breach]
      ]
    },
    {
      title: "Black wings",
      description: "Wisps cross every wall. Focus your damage near the beacon.",
      packs: [
        [west, flight], [southeast, flight], [northeast, rally], [west, flight],
        [southeast, rush], [northeast, flight], [west, rally], [northeast, flight]
      ]
    },
    {
      title: "Three fires",
      description: "Three fronts converge. Slow the rush at your gates.",
      packs: [
        [northeast, breach], [west, breach], [southeast, breach], [northeast, rally],
        [west, rally], [southeast, rush], [northeast, rush], [west, heavies], [southeast, rally]
      ]
    },
    {
      title: "Twin crowns",
      description: "Wardens march from west and northeast. Hold both fronts.",
      packs: [
        [northeast, ram], [west, ram], [southeast, flight], [northeast, rally],
        [west, rally], [northeast, breach], [west, breach], [southeast, flight], [west, rush]
      ]
    }
  ];

  function endlessMission(wave) {
    const extra = wave - campaign.length;
    const packs = [...campaign.at(-1).packs];
    const reinforcements = [rally, breach, flight, rush, ram];
    for (let i = 0; i < extra; i++) {
      packs.push([(wave + i) % SPAWNS.length, reinforcements[i % reinforcements.length]]);
    }
    return {
      title: "Endless siege",
      description: "The crowns have fallen. Survive the gathering reinforcements.",
      packs
    };
  }

  function planWave(state) {
    const { wave } = state;
    const { title, description, packs } = campaign[wave - 1] ?? endlessMission(wave);
    state.mission = { title, description };
    const enemyCounts = new Map();
    const laneCounts = new Map();
    const plan = [];
    const spacing = Math.max(0.22, 0.72 - wave * 0.052);
    const regroup = Math.max(0.62, 1.75 - wave * 0.09);
    // Blood Moon copies the first raider in each group of three, never the boss.
    for (const [lane, basePack] of packs) {
      const pack = state.bloodMoon
        ? basePack.flatMap((kind, i) => i % 3 === 0 && kind !== "warden" ? [kind, kind] : [kind])
        : basePack;
      laneCounts.set(lane, (laneCounts.get(lane) ?? 0) + pack.length);
      for (const kind of pack) {
        enemyCounts.set(kind, (enemyCounts.get(kind) ?? 0) + 1);
        plan.push({ kind, lane, delay: spacing });
      }
      plan.at(-1).delay = regroup;
    }
    state.forecast = Array.from(enemyCounts, ([kind, count]) => {
      const { label, warning } = ENEMY_TYPES[kind];
      return { kind, label, count, warning };
    });
    state.approaches = Array.from(laneCounts, ([lane, count]) => ({ ...SPAWNS[lane], count }))
      .sort((a, b) => b.count - a.count);
    return plan;
  }

  Object.assign(window.FortSimulation, { planWave, CAMPAIGN_LENGTH: campaign.length });
})();
