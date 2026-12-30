import type { Words } from "../_rig/sheet";
export default {
  rank: 3,
  shelf: "Action",
  today: "It looks wonderful, and the split between the short road and the safe one is a real choice. But the ball goes where your thumb goes, with no weight in it, so it steers like a cursor. A good player uses three boosts, takes the short roads and has seen all of it.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Over the edge",
      line: "At full speed you can roll off the side of the road, round to its underside, and run upside down past what blocks the top.",
      captions: ["The top is walled off", "At full speed, steer over the side", "The road holds you and the world turns over", "Upside down, under the wall", "A pier is coming: climb the far side", "Back on top, wall behind you"],
      does: "On round-edged stretches, keep steering past the edge. Fast enough and the ball grips and wraps round. Too slow and it falls, as it does now.",
      master: "Goes over late and at a slant, so the wrap costs no distance, and comes up on the side the next bend needs. A good player goes over early and square, and pays for the whole way round.",
      score: "As today: 150 for the course, 50 for the time. Every walled stretch has a slow gap at the wall’s foot, so 150 never needs the wrap. The full 50 would.",
      modes: "Race: on one road, one player is on top and the other is running underneath. You pass through each other’s floor.",
      unsure: "How the camera behaves. I turned the world over and kept the road at your feet, so steering never swaps sides. With reduced motion it should cut, not roll. The slow gap is not drawn.",
    },
    {
      id: "b", size: "Middle", name: "Put spin on it",
      line: "Swipe while the ball is in the air to spin it. It does nothing until it lands, and then it does a lot.",
      captions: ["Hop to a short landing", "Swipe back in the air: backspin", "It lands long, bites and rolls back", "Next hop: swipe right for side spin", "It lands and hooks round the corner", "Straight out of a bend at full speed"],
      does: "Tap to hop, then swipe before you land. Forward runs on, back bites, sideways hooks. A longer swipe is more spin.",
      master: "Reads the landing before the take-off: spins in the air for a corner that is still two seconds away, and mixes back and side to drop round a hairpin.",
      score: "150 for the course and 50 for the time. A hooked corner keeps its speed where a steered one loses some, so the time is won in the air.",
      modes: "Live match: both balls on one road, and a hooked landing takes the inside line off your rival.",
      unsure: "The boost is a flick up today, which topspin wants. I would keep the flick: on the ground it boosts, in the air it is topspin.",
    },
    {
      id: "c", size: "Modest", name: "Kerb shot",
      line: "The road gets raised kerbs with a bronze rail. Hit one at the right angle and you bank off it like a cushion, at full speed.",
      captions: ["Two tight bends, and no braking", "Aim at the outside rail, not the bend", "Off the cushion", "Straight across to the other side", "Off the second", "Two corners, never slowed"],
      does: "Steer into the kerb. A shallow hit comes off at the angle it went in and keeps its speed. A steep one goes over the top.",
      master: "Plays two or three rails ahead, so one bank sets up the next, and never steers in between.",
      score: "150 for the course and 50 for the time. Steering round a tight bend scrubs speed, a clean bank keeps it, so the last of the 50 is in the rails.",
      modes: "Race: the bank is the overtaking move, because it uses the part of the road nobody else is on.",
    },
  ],
  pick: "a",
  why: "It is the picture you would show a friend, and it is what the name has always promised. It also gives the falling, which is only a penalty today, something to be the edge of. Kerb shot is the least work: the kerbs are there already and only need to push back.",
} satisfies Words;
