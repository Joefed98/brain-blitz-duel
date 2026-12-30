import type { Words } from "../words";
export default {
  id: "bringdown", name: "Bring It Down", rank: 56, group: "Strategy", practice: true,
  played: "The falls are lovely, and a whole block on one charge is the high point. The trouble is what comes in between: a ring appears with two seconds on it, and the quick answer is to swipe at whatever is nearest. That is closer to passing a parcel than to demolition. These give the player something to set up, and something to do while it falls.",
  ideas: {
    a: {
      title: "Tie two together", size: "Bold", line: "Run a cable between two roofs. When one goes, it takes the other with it.",
      frames: ["No tower here reaches the ones across the park.", "So run a cable, roof to roof.", "Then start the fall, a long way off.", "It goes down, and the cable snaps tight.", "And pulls the other one over.", "The whole far side, on the same charge."],
      does: "Before the first charge, drag from one roof to another to string a cable. You have two for each block. When a tower at one end falls, the other is pulled over towards it.",
      master: "A good player bridges the gap. A master uses it to pull a tower the way they need, away from a home it would have hit, or ties the first tower to the last so that both ends of the block come down at once.",
      score: "Towers 110, one charge 50, homes safe 20, speed 20. The wide gap in each block now needs a cable, and there is always more than one place that works.",
      modes: "The live match: the block belongs to both of you, and a cable from your last tower to one of theirs takes theirs down for your score.",
    },
    b: {
      title: "Split it", size: "Middle", line: "Two fingers on one tower, pull them apart, and it comes down both ways.",
      frames: ["Towers on both sides, and one charge.", "Two fingers on the roof, and pull.", "It splits down the middle.", "Two rocking now, on opposite sides.", "One chain goes up. The other goes down.", "Keep both alive and it is all gone."],
      does: "Spread two fingers on a standing tower and each half falls the way you pulled it. Each half reaches a little less far than the whole would. It costs one charge, the same as a push.",
      master: "A good player splits once, then loses one of the two. A master picks the tower where both chains take the same number of steps, then works them turn about: left, right, left, right, never late for either.",
      score: "The same four parts. Speed 20 is set for two chains at once, so full marks needs the split on the last three blocks.",
      modes: "As a race it is the clearest of the three: the split halves your time, if you can hold on to it.",
    },
    c: {
      title: "Bend the fall", size: "Modest", line: "Keep your finger down while it is falling, and swing it round.",
      frames: ["Two homes, right where the towers want to go.", "The next one is leaning straight at the roof.", "Let it go, and keep hold.", "Round it swings, past the home.", "Again, the other way.", "Two roofs missed, by a whisker."],
      does: "Swipe a tower and do not lift. While it is coming down, dragging sideways turns it, up to forty degrees. It loses a little reach for every degree you bend it.",
      master: "A good player bends away from trouble. A master starts the swipe early, while the lean is wrong, because they know they can bring it round in time, and saves half a second on every tower.",
      score: "The same four parts. Blocks can now be packed closer round the homes, so homes safe 20 becomes something you earn.",
      modes: "An attack game: a perfect bend, right along a wall without touching it, puts a new home in your rival's way.",
    },
  },
  pick: "a",
  why: "It puts the thinking first, before anything moves, which is where a demolition ought to have it. You plan, you string it, and then you light it and watch your own idea happen. Bend the fall is the one that fixes the in-between, and the two go together very well. With both I would take it out of Practice only.",
} satisfies Words;
