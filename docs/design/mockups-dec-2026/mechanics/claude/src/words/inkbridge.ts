import type { Words } from "../words";
export default {
  id: "inkbridge", name: "Rainbow Bridge", rank: 14, group: "Strategy",
  played: "Charming to look at, and the six drops each ask something different, which is good design. But you draw, press, and then have nothing to do but watch. When it misses you often cannot tell which bit of the line was wrong, so you nudge it and try again. That is guessing, and guessing never makes anybody better.",
  ideas: {
    a: {
      title: "Pluck the bridge", size: "Bold", line: "The bridge is a bowstring. Pull it down, wait for the coin, and let go.",
      frames: ["One line between two rings. The pot is far above it.", "The coin drops. Pull the bridge down.", "Hold it there as the coin lands.", "Let go.", "Up past the birds.", "In a pot no bridge could roll it to."],
      does: "Draw as now. While the coin is falling you can take hold of any bridge between two anchors, pull it, and let go. Pull further to throw harder, pull off centre to throw sideways.",
      master: "A good player pulls to the bottom and lets go when it lands. A master catches the coin early and softly, moves the pull a finger's width to aim, and does two bridges in one drop.",
      score: "Coins 120, ink 48 and speed 32 as now. Plucking costs no ink, so a brave short line beats a long safe one. A few pots cannot be reached without it.",
      modes: "As a live match: one spout between two players, each with a bridge, throwing coins into the other's pot side.",
    },
    b: {
      title: "Red springs, violet holds", size: "Middle", line: "The colours run along the line you draw. The red end throws the coin, the violet end stops it dead.",
      frames: ["Draw from the right, and violet lies under the coin.", "It lands dead and rolls off. Missed.", "The same line, drawn from the left.", "Now it lands on red. Up it goes.", "It comes down on the violet end of the second line.", "Quietly, into the pot."],
      does: "Draw as now. Every line starts red and ends violet, stretched to its length. Where the coin lands on it decides how it leaves.",
      master: "A good player learns to start under the coin. A master uses the middle: a line drawn a little longer moves the yellow under the coin and takes a quarter off the bounce.",
      score: "No change to the parts. It takes the place of the hidden rule about long spans and stiff ones, so ink spent becomes a real choice.",
      modes: "A race on the same six drops, and the winning line is one you can read off the screen and learn from.",
    },
    c: {
      title: "One sky", size: "Modest", line: "The lines stay up. All six pots are filled in the same sky, and each coin can use what you drew before.",
      frames: ["First pot: one line does it.", "In.", "Second pot, high on the left. Keep the first line, add a short one.", "Two bounces, up and over.", "Third pot, low on the right. One more line.", "Three lines, three pots."],
      does: "Draw, drop, and leave it all standing. You get one pool of ink for all six pots, shown at the top. A line can be rubbed out, but its ink is gone.",
      master: "A good player solves one pot at a time. A master looks at where all six will be and draws a first line that is worth something to four of them.",
      score: "Coins 120. Ink 60, for the whole sky against the proven course. Speed 20.",
      modes: "In an attack game, the pot you fill sends a cloud to sit on one of your rival's lines.",
    },
  },
  pick: "b",
  why: "It fixes the thing that is wrong. You can see why a coin bounced, so you can get better, and it makes the rainbow do something. I would then put plucking into the last two drops, for the thrill.",
  chose: "All six pots would have to be shown from the start in One sky. I only drew one at a time to keep the frames clear.",
} satisfies Words;
