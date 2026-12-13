/* Every phone screen the galleries show (read by the gallery pages and tools/shoot.mjs).
   id: the picture's name, q: the phone page's query, group: the gallery section, cap: the caption. */
var GAMES = {
  flash: {
    title: "Flash",
    plan: [
      "A black stage that bursts into gold, edge to edge; your reaction in ms slams up huge after each gold.",
      "Fewer trap kinds (other colours, the word GOLD), more of them and faster.",
      "One rule, always on screen: only a full gold screen counts.",
      "The big live figure: your running average, with a pip per gold.",
    ],
    screens: [
      { id: "gold", q: "s=gold", group: "Proposal", cap: "A gold: the stage bursts into gold and your reaction slams up" },
      { id: "trap-word", q: "s=word", group: "Proposal", cap: "Trap: the word GOLD on black, not a gold screen" },
      { id: "trap-colour", q: "s=colour", group: "Proposal", cap: "Trap: a full screen in another colour (amber, the nearest)" },
      { id: "win", q: "s=win", group: "Finishes", cap: "Win: a lightning strike with your average ms" },
      { id: "loss", q: "s=loss", group: "Finishes", cap: "Loss: the false start freezes in red with how early you were" },
    ],
  },
};
