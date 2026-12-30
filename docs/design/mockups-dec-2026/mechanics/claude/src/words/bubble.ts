import type { Words } from "../words";
export default {
  id: "bubble", name: "Coral Pop", rank: 38, group: "Strategy",
  played: "It looks wonderful, and cutting a root so that a whole section drops is the right idea to build on. But the gun is a straight line, so once you have seen which root to cut there is seldom a question of whether you can. These make the shot itself something to learn, or make one shot worth thinking two ahead for.",
  ideas: {
    a: {
      title: "The current", size: "Bold", line: "A current runs across the tank and carries your shot with it. You can bend one round a corner.",
      frames: ["The root is behind that long foot of coral. No straight line gets there.", "Fire to the right of it.", "The current takes hold.", "Over the top, and round.", "Onto the root.", "The whole side is down, and a chest with it."],
      does: "Aim and fire, as now. One or two bands of moving water cross the tank, and a bubble in one is pushed along with it. The aim line stops where the water begins.",
      master: "A good player learns how far a shot drifts. A master uses pull strength for it: a full-power shot goes nearly straight through, a soft one curls right round, and so one aim gives them three different landings.",
      score: "Bubbles 120, treasure 60, shots 20. The bending shots save shots. A reef that takes 22 straight takes about 15 with the current.",
      modes: "In a live match on one reef, a big drop turns the current round for your rival.",
    },
    b: {
      title: "Knock on", size: "Middle", line: "Hit an outer bubble hard and it is knocked loose. It flies on, and yours takes its place.",
      frames: ["One violet, out on the end. Two more at the far root.", "Full power, a little to its left.", "Off it goes, and your red takes its seat.", "Red makes five. Violet is still going.", "It finds the other two.", "Two sections, one shot."],
      does: "At full power, a shot that meets a bubble with open water behind it knocks that bubble off, straight away from the point it was hit. The shot settles in the empty place. Both can match.",
      master: "A good player knocks a bubble out of the way. A master picks the bubble they want to send, then the point on it that sends it to the right place, and has the right colour loaded to make a match where it was.",
      score: "The same parts. A knock that matches at both ends is two shots for one, straight into the 20 for shots.",
      modes: "A race on one reef. In an attack game, a bubble knocked right out of your tank sticks to your rival's.",
    },
    c: {
      title: "Catch one", size: "Modest", line: "When a section falls, tap one bubble on its way down and it is yours to fire next.",
      frames: ["There is a violet hanging at the bottom of this lot.", "Cut the root, and it all comes down.", "Tap the violet as it falls.", "It is in the gun.", "Off the wall with it.", "And there goes the other side."],
      does: "Cut a section as now. While it falls, tap any one bubble in it. That one jumps to the gun in front of the queue. One catch for each fall.",
      master: "A good player catches what they need. A master decides which section to cut by what is hanging in it, and cuts the second with a bubble from the first.",
      score: "The same parts, by way of fewer shots. The bubble still counts as cleared when it is caught.",
      modes: "In a live match on one reef, either of you can catch out of any fall, so cutting a section can arm your rival.",
    },
  },
  pick: "c",
  why: "It is the smallest of the three, but it is the one that makes you plan. What falls is no longer just points, it is your next shot. And it puts something to do in the best-looking moment of the game. I would put The current in at Hard and Expert, on top of it.",
} satisfies Words;
