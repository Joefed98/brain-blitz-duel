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
  bonk: {
    title: "Bonk",
    plan: [
      "A new look, two directions beside today’s: A, a low three-quarter view of a lit garden at dusk, with burrows that have depth; B, a funfair cabinet with neon and a mallet.",
      "A portrait lawn (3 × 4 at Normal) filling down to the controls, with the rule banner pinned above it.",
      "A rule flip is a full-width colour sweep across the lawn, and the banner changes colour with it.",
      "The big live figure: points, with the combo beside them.",
    ],
    note: "Levels in the proposal: Easy 3 × 3, Normal 3 × 4, Hard 4 × 5, Expert 5 × 6 (today 3 × 3, 4 × 4, 5 × 5, 6 × 6). A gold, a red and a hedgehog are up on each board.",
    screens: [
      { id: "a-normal", q: "look=a&lv=normal", group: "Direction A: a lit garden at dusk, every level", cap: "A, garden at dusk: Normal, 3 × 4" },
      { id: "a-easy", q: "look=a&lv=easy", group: "Direction A: a lit garden at dusk, every level", cap: "A, garden at dusk: Easy, 3 × 3" },
      { id: "a-hard", q: "look=a&lv=hard", group: "Direction A: a lit garden at dusk, every level", cap: "A, garden at dusk: Hard, 4 × 5" },
      { id: "a-expert", q: "look=a&lv=expert", group: "Direction A: a lit garden at dusk, every level", cap: "A, garden at dusk: Expert, 5 × 6" },
      { id: "b-normal", q: "look=b&lv=normal", group: "Direction B: a funfair cabinet, every level", cap: "B, funfair cabinet: Normal, 3 × 4" },
      { id: "b-easy", q: "look=b&lv=easy", group: "Direction B: a funfair cabinet, every level", cap: "B, funfair cabinet: Easy, 3 × 3" },
      { id: "b-hard", q: "look=b&lv=hard", group: "Direction B: a funfair cabinet, every level", cap: "B, funfair cabinet: Hard, 4 × 5" },
      { id: "b-expert", q: "look=b&lv=expert", group: "Direction B: a funfair cabinet, every level", cap: "B, funfair cabinet: Expert, 5 × 6" },
      { id: "a-flip", q: "look=a&s=flip", group: "Rule flip", cap: "A: the rule flips as a full-width colour sweep; the banner turns red" },
      { id: "b-flip", q: "look=b&s=flip", group: "Rule flip", cap: "B: the same sweep in the cabinet" },
      { id: "a-win", q: "look=a&s=win", group: "Finishes", cap: "Win (A): a gopher in a crown" },
      { id: "a-loss", q: "look=a&s=loss", group: "Finishes", cap: "Loss (A): the hedgehog curls up" },
      { id: "b-win", q: "look=b&s=win", group: "Finishes", cap: "Win (B): a gopher in a crown" },
      { id: "b-loss", q: "look=b&s=loss", group: "Finishes", cap: "Loss (B): the hedgehog curls up" },
    ],
  },
  tenfall: {
    title: "Tenfall",
    plan: [
      "Total and target as one big scoreboard (“38 → 60”), with a pip per target under it.",
      "The fall area runs edge to edge, down to the bottom of the screen; the tap line glows at its foot.",
      "An overshoot flashes the 0 hard: the scoreboard turns red and the lanes flash with it.",
    ],
    screens: [
      { id: "play", q: "s=play", group: "Proposal", cap: "38 → 60: a 9 just tapped, ×2 and −2 tiles on the way down" },
      { id: "over", q: "s=over", group: "Proposal", cap: "An overshoot: 63 is past 60, so the total flashes back to 0" },
      { id: "win", q: "s=win", group: "Finishes", cap: "Win: the last target bursts" },
      { id: "loss", q: "s=loss", group: "Finishes", cap: "Loss: the missed target fades with its gap" },
    ],
  },
  pull: {
    title: "Pull!",
    plan: [
      "A full redo in 3D, first person: clays arc from a trap house out on the field into a dusk sky.",
      "A double-barrel shotgun at the bottom, with a 2-shell count beside it.",
      "Swipe down on the gun to reload (about 0.6 s); a double is one barrel each.",
      "The big live figure: clays hit, out of the round’s clays.",
    ],
    note: "Levels in the mockup: Easy singles from one trap house; Normal pairs; Hard faster pairs and birds; Expert crossing pairs from two houses, birds and a gold clay.",
    screens: [
      { id: "normal", q: "s=play&lv=normal", group: "Proposal, every level", cap: "Normal: a pair from the trap house; one barrel has gone on the near clay" },
      { id: "easy", q: "s=play&lv=easy", group: "Proposal, every level", cap: "Easy: singles on high, slow arcs" },
      { id: "hard", q: "s=play&lv=hard", group: "Proposal, every level", cap: "Hard: faster pairs, a second trap house, birds" },
      { id: "expert", q: "s=play&lv=expert", group: "Proposal, every level", cap: "Expert: crossing pairs, birds and a gold clay" },
      { id: "reload", q: "s=reload", group: "Reload mid-pair", cap: "Reload mid-pair: the gun broken open, a swipe down loads in about 0.6 s while clay 2 is still up" },
      { id: "win", q: "s=win", group: "Finishes", cap: "Win: a slow-motion burst of the last clay" },
      { id: "loss", q: "s=loss", group: "Finishes", cap: "Loss: the bird you hit tumbles" },
    ],
  },
};
