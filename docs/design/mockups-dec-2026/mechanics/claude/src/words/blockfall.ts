import type { Words } from "../words";
export default {
  id: "blockfall", name: "Blockzone", rank: 36, group: "Retro",
  played: "Clean, quick and fair, and the cascades are a nice touch. The trouble is that everyone knows this game by heart, so a strong player here is just someone who has played the old one a lot. It needs moves the old one never had. All three of these are about what the well itself can do.",
  ideas: {
    a: {
      title: "Tip the well", size: "Bold", line: "Swipe with two fingers and everything in the well slides to that side. Every gap you ever left comes out of the other.",
      frames: ["A mess. A hole in every row.", "Two fingers, swipe left.", "The whole stack goes.", "All the holes are now one shaft, four deep.", "And that is what the bar was for.", "Four rows at once, out of a mess."],
      does: "Two fingers swiped left or right tip the well. Each row packs to that side. You have two tips to begin with and earn one more for every twelve rows.",
      master: "A good player tips when in trouble. A master builds for it: they stop worrying where the holes are and only count them, one to a row, because four rows with one hole each are a four-row clear in waiting.",
      score: "Rows 200, as now: 18 for four at once, 12 for four singles. One tip used well is worth 6 points, and it saves the run.",
      modes: "In an attack game a four-row clear tips your rival's well for them, the way they did not want.",
    },
    b: {
      title: "Leave it hanging", size: "Middle", line: "Stop a piece in mid-air and pin it there. Build on it. Let go when you like.",
      frames: ["A bar on its way to an empty pit.", "Press and hold: it is pinned.", "The next piece lands on it.", "A block of twelve, hanging in the air.", "Tap it.", "Three rows, in one drop."],
      does: "Press and hold to pin the falling piece where it is. Pieces that land on it stay with it. Tap it to drop the lot. One pin at a time.",
      master: "A good player hangs a piece until its place is ready. A master builds the plug and the hole at the same time, and leaves the plug where new pieces can still get past it on both sides.",
      score: "Rows 200. Three or four rows filled by one falling block pay the same as any three or four at once, so it is a second way to the big clears that does not need the bar.",
      modes: "A race on the same pieces. The one with something hanging has the lead and the worry.",
    },
    c: {
      title: "Drive it in", size: "Modest", line: "Flick a piece down from high enough and it hits like a hammer. What it lands on is knocked down into the hole beneath.",
      frames: ["One hole, one square sitting on top of it.", "Line up right over it.", "Flick, from near the top.", "The square is driven into the hole.", "Both rows are whole. Both go.", "Two rows out of one mistake."],
      does: "Flick down from ten rows up or more. Any square the piece lands on that has a hole right under it is pushed down one. From lower than that it is a normal drop.",
      master: "A good player mends a hole with it. A master leaves the hole there on purpose, because the drive makes two full rows from one piece, and learns to do it early, while there is still height to fall from.",
      score: "Rows 200. It turns a buried hole, which used to cost three or four rows, into two rows gained.",
      modes: "As a live match in one wide well, you can hammer a square into the hole your rival was saving.",
    },
  },
  pick: "a",
  why: "It changes how you look at every hole you make, which is the thing this kind of game is about, and the moment the whole stack slides is unlike anything the old game does. Drive it in is small and would sit well beside it.",
  chose: "Rows slide as single squares, whatever piece they came from, so it is always clear where everything will end up.",
} satisfies Words;
