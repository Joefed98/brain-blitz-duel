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
  ascend: {
    title: "Ascend",
    plan: [
      "Glowing discs on a night board, edge to edge, that never overlap (placed with a minimum gap).",
      "Tapped numbers turn gold and stay gold.",
      "The reshuffle timer is a ring running round the board's edge, not a separate bar.",
      "The big live figure: the next number to find, with the count found under it.",
    ],
    screens: [
      { id: "play", q: "s=play", group: "Proposal", cap: "Normal: 12 found (gold), 13 next; the edge ring shows the time to the next reshuffle" },
      { id: "win", q: "s=win", group: "Finishes", cap: "Win: the numbers ignite in order, 1 to 30" },
      { id: "loss", q: "s=loss", group: "Finishes", cap: "Loss: the unfound numbers pulse" },
    ],
  },
  chain: {
    title: "Don’t Break the Chain",
    plan: [
      "A real chain of 40 links grows across the top: it is the progress figure (the count sits above it).",
      "The board is centred and fills the width; charms are enamel in a silver bezel, as today.",
      "The reverse at link 17 is unmistakable: a full-width sweep across the board, and every arrow in the cycle flips.",
      "Under the chain, the cycle: the charm to tap next (ringed gold), then the order.",
    ],
    screens: [
      { id: "play", q: "s=play", group: "Proposal", cap: "Link 12 of 40: the chain grows across the top; the next charm is ringed" },
      { id: "reverse", q: "s=reverse", group: "Proposal", cap: "Link 17: the reverse sweeps across the board and the cycle's arrows flip" },
      { id: "win", q: "s=win", group: "Finishes", cap: "Win: the chain glows link by link" },
      { id: "loss", q: "s=loss", group: "Finishes", cap: "Loss: the chain snaps at link 23, at the wrong charm, in red" },
    ],
  },
};
