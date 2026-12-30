import type { Words } from "../_rig/sheet";
export default {
  rank: 51,
  shelf: "Sports",
  today: "It looks lovely, and the putt feels right. But you play one stroke, watch it finish and play the next, so half the round is waiting. The windmill is something to get past, not to play with. Par or better pays the same 16 on every hole, so the clever line earns nothing over the plain one.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Catch a lift",
      line: "The big things on the pier pick the ball up. Ride a gondola or a windmill sail, and tap to get off at the height you want.",
      captions: ["A straight putt at the wheel", "In it goes, and it takes a seat", "Up over the wall", "Tap, level with the high road", "Off, and away down the track", "Round the bend and in the cup"],
      does: "Putt into a gondola as it comes round. Tap to tip the ball out. Early drops it in the sand, late carries it back over the top.",
      master: "Times the putt so the gondola is there when the ball is, and taps on the one beat that meets the high road. That holes it in one. A good player goes round the end of the wall in three.",
      score: "Holes 120, par 80, as today. Par would be set by the ride, so the long way round costs a stroke or two. A miss still leaves the ball in play.",
      modes: "Race: the same wheel, turning in step for everyone. Miss your seat and you watch theirs go up.",
      unsure: "Which rides to build. I would start with the wheel and the windmill’s sails, one to a hole.",
    },
    {
      id: "b", size: "Middle", name: "Hit it on the move",
      line: "You do not have to wait for the ball to stop. Pull back and strike it again while it is still rolling.",
      captions: ["Off the right-hand side, on purpose", "It comes back across the green", "Pull back while it rolls past the mill", "Now: straight through, between the sails", "And again before it slows", "In, without once standing still"],
      does: "Pull and let go at any time. The new stroke turns the ball from where it is, and it keeps a little of the way it was going.",
      master: "Plays the first stroke to set up the second, and lets go just as the ball crosses the doorway. A good player waits for it to stop, and that costs seconds and an extra stroke.",
      score: "Holes 100, par 60, pace 40. Pace pays for a hole finished inside its set time, which only strokes on the move can beat.",
      modes: "Race: both on the same hole at once, first in the cup takes it.",
      unsure: "How soon you may strike again. I would allow half a second between strokes.",
    },
    {
      id: "c", size: "Modest", name: "Put side on it",
      line: "Slide your thumb across the ball to choose where the club meets it. Off the middle, it spins, and comes off the edge at a new angle.",
      captions: ["Slide to the right of the ball", "Then pull back as usual", "Off it goes, spinning", "The side takes hold at the kerb", "Up through the gap a plain ball misses", "In the cup"],
      does: "Touch the ball and slide to set the side, then pull and let go. The red band shows how hard it is spinning.",
      master: "Sees two ways off every kerb and picks the one that opens the hole. A good player can only aim at the angle the kerb gives.",
      score: "Holes 120, par 80, as today, with par on some holes set one lower where side opens a shorter way.",
      modes: "Live match: take turns on one hole, and use side to knock their ball off its line.",
    },
  ],
  pick: "a",
  why: "It turns the prettiest things on the pier from walls into rides, and a ball going up in lights is the shot you would show a friend. It adds one tap at one right moment, which suits a phone. Hit it on the move is a close second, because it cures the waiting. Put side on it is the least work: one more number in the stroke and one rule at the kerb.",
} satisfies Words;
