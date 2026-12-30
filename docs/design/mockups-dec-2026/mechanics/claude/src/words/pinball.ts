import type { Words } from "../words";
export default {
  id: "pinball", name: "Pinball", rank: 30, group: "Retro", strong: true,
  played: "This is already a strong game. The ball feels like steel, the plunger is a real choice, and calling a ramp then finding its opposite is proper pinball. Two things are missing that every real table has: something you can do when the ball is heading down the middle, and somewhere on the table you have not been yet. These ideas add to it and replace nothing.",
  ideas: {
    a: {
      title: "The cellar", size: "Bold", line: "Down the middle is not the end. There is one more flipper under the table, one shot, and one way back up.",
      frames: ["Both flippers, and neither reaches it.", "The table slides up. There is a room underneath.", "One long flipper. Let the ball roll out along it.", "There. Late, for the far mouth.", "Up the gold pipe.", "It comes back between your own flippers, straight into the jackpot."],
      does: "The first time each ball drains, it falls into the cellar. The same left and right work the one flipper. Find the pipe and the ball is alive again. Miss and it is lost, as now.",
      master: "A good player is relieved to get back. A master works out what the pipe is aimed at, lights the jackpot first, and then lets the ball go down the middle on purpose.",
      score: "The parts stay as they are. A jackpot from below counts as one of the jackpots, 25 in all. Nothing in the cellar is needed for 200.",
      modes: "In an attack game, getting out of the cellar drops the floor out under your rival: their next drain has no pipe for ten seconds.",
    },
    b: {
      title: "The high flipper", size: "Middle", line: "A third flipper, halfway up the wall, on the same thumb. Only the tube feeds it, and only it can hit the jackpot from the side.",
      frames: ["Up into the left mouth.", "Round the tube. You know when it will come out.", "Falling on to the high flipper.", "Now.", "Jackpot, from a side it has never been hit from.", "And the ball is back where it started, ready to go round again."],
      does: "Your right side works both right flippers. The ball comes out of the pink tube on to the high one, and you have one swing at it.",
      master: "A good player flips when it gets there. A master lets it roll. Early sends it to the drop targets, late to the jackpot, latest of all to the spinner, and there is a tenth of a second between them.",
      score: "It is a second way to fill drop targets 20 and jackpots 25, for a player who can time it.",
      modes: "A race on the same table: the high shots are the quick way to a full card.",
    },
    c: {
      title: "Nudge", size: "Modest", line: "Shove the table. Do it too often and it goes dead in your hands.",
      frames: ["Dead centre. Nothing will touch it.", "Thumb on the table.", "Shove right. The table moves under the ball.", "Now it is falling to the right, not down the middle.", "Within reach.", "Saved, and up the called ramp."],
      does: "Swipe sideways anywhere above the flippers to shove the table. Each shove lights a red lamp that fades in eight seconds. Three lit, and the flippers go dead until that ball is gone.",
      master: "A good player shoves in a panic at the bottom. A master shoves early, high up, off a bumper, when a small push is still a big difference by the time the ball comes down, and always knows how many lamps are lit.",
      score: "No points of its own. It keeps balls alive, and called ramps 30 and combinations 30 are only for the living.",
      modes: "As a live match: one long table, a pair of flippers at each end, and either of you can shove it.",
    },
  },
  pick: "c",
  why: "It is the one thing everybody does to a real pinball machine and cannot do to ours. It is also a true skill with its own limit built in. The cellar is the one people will talk about, and it would be my second.",
} satisfies Words;
