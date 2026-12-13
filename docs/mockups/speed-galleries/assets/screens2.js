/* Round 2 screens (Joe's review of #718), read by the round-2 gallery pages, tools/shoot.mjs --round=2
   and tools/sheets.py. id: the picture's name; q: the phone page's query; lv: the audit level it sits
   beside ("easy", "normal", "expert"; none for finishes); v: the version or layout, where there are two. */
var GAMES2 = {
  flash: {
    title: "Flash",
    review: "Kept as round 1, with Speed's gradient behind the stage and no figure shown twice (the win's top line counts golds; the stage holds the average).",
    screens: [
      { id: "easy", q: "lv=easy", lv: "easy", cap: "Easy: a gold, 5 golds a round, plain colour traps" },
      { id: "normal", q: "lv=normal", lv: "normal", cap: "Normal: the amber trap, the nearest colour to gold" },
      { id: "expert", q: "lv=expert", lv: "expert", cap: "Expert: the word GOLD on black, more traps and faster" },
      { id: "win", q: "s=win", cap: "Win: a lightning strike with your average ms" },
      { id: "loss", q: "s=loss", cap: "Loss: the false start freezes in red with how early you were" },
    ],
  },
  ascend: {
    title: "Ascend",
    review: "Back on today's green baize, with round 1's lit discs, no-overlap layout, edge ring timer and win ignite.",
    screens: [
      { id: "easy", q: "lv=easy", lv: "easy", cap: "Easy: 1 to 16" },
      { id: "normal", q: "lv=normal", lv: "normal", cap: "Normal: 1 to 30; found numbers turn gold and stay" },
      { id: "expert", q: "lv=expert", lv: "expert", cap: "Expert: 45 down to 1, highest first" },
      { id: "win", q: "s=win", cap: "Win: the numbers ignite in order" },
      { id: "loss", q: "s=loss", cap: "Loss: the unfound numbers pulse" },
    ],
  },
  chain: {
    title: "Don’t Break the Chain",
    review: "Back on today's green felt. The chain across the top and the snapped-link loss are kept. The Reverse is a thin sweep along the chain strip, never a banner over the board. Two versions: the charms in today's circles, and the shapes alone drawn bigger (each still a 44 px tap area).",
    versions: { ring: "In today's circles", bare: "Shapes alone, bigger" },
    screens: [
      { id: "ring-easy", q: "v=ring&lv=easy", lv: "easy", v: "ring", cap: "In circles, Easy: a 24-link chain" },
      { id: "ring-normal", q: "v=ring&lv=normal", lv: "normal", v: "ring", cap: "In circles, Normal: a 40-link chain" },
      { id: "ring-expert", q: "v=ring&lv=expert", lv: "expert", v: "ring", cap: "In circles, Expert: a 56-link chain, reversed" },
      { id: "ring-reverse", q: "v=ring&s=reverse", v: "ring", cap: "In circles: the Reverse at link 17 sweeps along the chain strip; the arrows flip" },
      { id: "ring-win", q: "v=ring&s=win", v: "ring", cap: "In circles, win: the chain glows link by link" },
      { id: "ring-loss", q: "v=ring&s=loss", v: "ring", cap: "In circles, loss: the chain snaps at the wrong charm, in red" },
      { id: "bare-easy", q: "v=bare&lv=easy", lv: "easy", v: "bare", cap: "Shapes alone, bigger, Easy: a 24-link chain" },
      { id: "bare-normal", q: "v=bare&lv=normal", lv: "normal", v: "bare", cap: "Shapes alone, bigger, Normal: a 40-link chain" },
      { id: "bare-expert", q: "v=bare&lv=expert", lv: "expert", v: "bare", cap: "Shapes alone, bigger, Expert: a 56-link chain, reversed" },
      { id: "bare-reverse", q: "v=bare&s=reverse", v: "bare", cap: "Shapes alone, bigger: the Reverse at link 17 sweeps along the chain strip; the arrows flip" },
      { id: "bare-win", q: "v=bare&s=win", v: "bare", cap: "Shapes alone, bigger, win: the chain glows link by link" },
      { id: "bare-loss", q: "v=bare&s=loss", v: "bare", cap: "Shapes alone, bigger, loss: the chain snaps at the wrong charm, in red" },
    ],
  },
  bonk: {
    title: "Bonk",
    review: "Direction A only: the meadow at dusk with string lights, burrows with depth and hard-hat moles, as an inset board under the pinned banner. Direction B is dropped.",
    screens: [
      { id: "easy", q: "lv=easy", lv: "easy", cap: "Easy: a 3 × 3 lawn" },
      { id: "normal", q: "lv=normal", lv: "normal", cap: "Normal: a portrait 3 × 4 lawn" },
      { id: "expert", q: "lv=expert", lv: "expert", cap: "Expert: a 5 × 6 lawn" },
      { id: "flip", q: "s=flip", cap: "The rule flip: a full-width colour sweep; the banner turns red" },
      { id: "win", q: "s=win", cap: "Win: a mole in a crown" },
      { id: "loss", q: "s=loss", cap: "Loss: the hedgehog curls up" },
    ],
  },
  tenfall: {
    title: "Tenfall",
    review: "Back on today's wooden plank lanes, lit and upgraded: grain and knots, a lacquer sheen, brass inlays between the lanes, lamp pools from above and a lit brass rail at the tap line. The “38 → 60” scoreboard and the Over / back-to-0 moment are kept.",
    screens: [
      { id: "easy", q: "lv=easy", lv: "easy", cap: "Easy: 7 → 12, small tiles only" },
      { id: "normal", q: "lv=normal", lv: "normal", cap: "Normal: 38 → 60, a 9 just tapped, ×2 and −2 on the way" },
      { id: "expert", q: "lv=expert", lv: "expert", cap: "Expert: 96 → 125, bigger tiles and more ×2 and −2" },
      { id: "over", q: "s=over", cap: "Over: the total flashes back to 0" },
      { id: "win", q: "s=win", cap: "Win: the last target bursts" },
      { id: "loss", q: "s=loss", cap: "Loss: the missed target fades with its gap" },
    ],
  },
  pull: {
    title: "Pull!",
    review: "Back on today's daytime range (blue sky, soft clouds, hills, the tree line and fence), lit warm and upgraded, with a trap house on the grass. The gun is smaller and better modelled, in two layouts so the clay area is as tall as possible: a first-person double barrel low in the frame (about a sixth of the stage), and a side-on gun along the bottom (about a twelfth). The 2-shell count and the swipe-down reload are kept.",
    versions: { low: "Low first person", side: "Side-on" },
    screens: [
      { id: "low-easy", q: "v=low&lv=easy", lv: "easy", v: "low", cap: "Low first person, Easy: singles" },
      { id: "low-normal", q: "v=low&lv=normal", lv: "normal", v: "low", cap: "Low first person, Normal: pairs, one barrel each" },
      { id: "low-expert", q: "v=low&lv=expert", lv: "expert", v: "low", cap: "Low first person, Expert: crossing pairs from two trap houses, birds, a gold clay" },
      { id: "low-reload", q: "v=low&s=reload", v: "low", cap: "Low first person: a swipe down breaks the gun open (~0.6 s) while clay 2 is still up" },
      { id: "low-win", q: "v=low&s=win", v: "low", cap: "Low first person, win: the last clay bursts in slow motion" },
      { id: "low-loss", q: "v=low&s=loss", v: "low", cap: "Low first person, loss: the bird you hit tumbles" },
      { id: "side-easy", q: "v=side&lv=easy", lv: "easy", v: "side", cap: "Side-on, Easy: singles" },
      { id: "side-normal", q: "v=side&lv=normal", lv: "normal", v: "side", cap: "Side-on, Normal: pairs, one barrel each" },
      { id: "side-expert", q: "v=side&lv=expert", lv: "expert", v: "side", cap: "Side-on, Expert: crossing pairs from two trap houses, birds, a gold clay" },
      { id: "side-reload", q: "v=side&s=reload", v: "side", cap: "Side-on: a swipe down breaks the gun open (~0.6 s) while clay 2 is still up" },
      { id: "side-win", q: "v=side&s=win", v: "side", cap: "Side-on, win: the last clay bursts in slow motion" },
      { id: "side-loss", q: "v=side&s=loss", v: "side", cap: "Side-on, loss: the bird you hit tumbles" },
    ],
  },
};
