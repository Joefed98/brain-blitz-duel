// Round 3 (Joe's verdict on round 2, 14 Dec 2026): the five games left after Flash was signed off, on today's look.
// Every screen is drawn at 390x844; the one marked small also at 375x667.
var GAMES3 = {
  ascend: {
    title: "Ascend",
    review: "Today's Normal numbers again: 26 scattered numbers from 11 to 98, with gaps, tapped lowest to highest. Round 2's lit discs, no overlaps, the ring timer round the board's edge and the win and loss finishes are kept.",
    screens: [
      { id: "normal", q: "lv=normal", cap: "Normal: today's numbers, 11 to 98 with gaps; next is 41", small: true },
      { id: "win", q: "s=win", cap: "Win: the numbers ignite in order, 11 to 98" },
      { id: "loss", q: "s=loss", cap: "Loss: the 6 not found pulse red" },
    ],
  },
  chain: {
    title: "Don’t Break the Chain",
    review: "The shapes alone, bigger, with no circles (each still a 44 px tap area). The link chain across the top is the progress. The Reverse at link 17 is a full-width gold sweep across the chain strip, shown as frames: it runs right to left with REVERSE in it and flips each arrow it passes. The snapped-chain loss is kept.",
    screens: [
      { id: "normal", q: "", cap: "Normal: 12 of 40 links", small: true },
      { id: "reverse-1", q: "s=reverse&f=1", cap: "Reverse, frame 1: at link 17 the gold sweep enters from the right" },
      { id: "reverse-2", q: "s=reverse&f=2", cap: "Reverse, frame 2: the arrows it has passed have flipped" },
      { id: "reverse-3", q: "s=reverse&f=3", cap: "Reverse, frame 3: the sweep leaves on the left" },
      { id: "reverse-4", q: "s=reverse&f=4", cap: "Reverse, frame 4: the cycle runs backwards, the Reverse tag stays" },
      { id: "win", q: "s=win", cap: "Win: the chain glows link by link" },
      { id: "loss", q: "s=loss", cap: "Loss: the chain snaps at the wrong charm, in red" },
    ],
  },
  bonk: {
    title: "Bonk",
    review: "The dusk meadow with string lights and hard-hat moles, the banner pinned above, 3 by 4 at Normal filling down to the controls, with the moles and holes about 20% bigger. The rule flip is a full-width red sweep down the lawn, shown as frames. The crowned-gopher win and curled-hedgehog loss are kept.",
    screens: [
      { id: "normal", q: "", cap: "Normal: 3 by 4, moles and holes about 20% bigger", small: true },
      { id: "flip-1", q: "s=flip&f=1", cap: "Rule flip, frame 1: the banner turns red and the sweep leaves it" },
      { id: "flip-2", q: "s=flip&f=2", cap: "Rule flip, frame 2: the red band halfway down the lawn" },
      { id: "flip-3", q: "s=flip&f=3", cap: "Rule flip, frame 3: the band reaches the front row" },
      { id: "flip-4", q: "s=flip&f=4", cap: "Rule flip, frame 4: red hats now; the lawn keeps a red edge" },
      { id: "win", q: "s=win", cap: "Win: the gopher in a crown" },
      { id: "loss", q: "s=loss", cap: "Loss: the hedgehog curls up" },
    ],
  },
  tenfall: {
    title: "Tenfall",
    review: "As round 2: today's wooden plank lanes, lit, and the “38 → 60” scoreboard. Added: the overshoot as frames, the tap that goes past 60, the 0 flashing hard, then play on from 0.",
    screens: [
      { id: "normal", q: "", cap: "Normal: 38 → 60, a 9 just tapped", small: true },
      { id: "over-1", q: "s=over&f=1", cap: "Overshoot, frame 1: the 25 takes 52 to 77, past 60" },
      { id: "over-2", q: "s=over&f=2", cap: "Overshoot, frame 2: the 0 flashes hard, the board blinks red" },
      { id: "over-3", q: "s=over&f=3", cap: "Overshoot, frame 3: back to 0, play on" },
      { id: "win", q: "s=win", cap: "Win: the last target bursts" },
      { id: "loss", q: "s=loss", cap: "Loss: the missed target fades with its gap" },
    ],
  },
  pull: {
    title: "Pull!",
    review: "The low first-person view on today's daytime range: the gun at the bottom, the 2-shell count and the swipe-down reload. Hitting a bird stays a points penalty as today and play goes on; the loss is time running out with clays left. The side-on option is dropped.",
    screens: [
      { id: "normal", q: "", cap: "Normal: pairs, one barrel each", small: true },
      { id: "reload", q: "s=reload", cap: "Reload mid-pair: a swipe down breaks the gun open (~0.6 s) while clay 2 is still up" },
      { id: "bird", q: "s=bird", cap: "A bird hit: −10 points, and the round goes on" },
      { id: "win", q: "s=win", cap: "Win: the last clay bursts in slow motion" },
      { id: "loss", q: "s=loss", cap: "Loss: time runs out and the last pair falls unhit" },
    ],
  },
};
