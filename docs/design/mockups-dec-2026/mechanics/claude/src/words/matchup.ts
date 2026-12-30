import type { Words } from "../words";
export default {
  id: "matchup", name: "Gemstone", rank: 37, group: "Strategy",
  played: "Handsome, and seeing the next three gems above each column is a very good idea. But I kept finding that the first match I saw was nearly as good as the best one, because after it falls, luck does the rest. There is not enough on the board that you are building. These give you something to build, or a hand on how it falls.",
  ideas: {
    a: {
      title: "The great stone", size: "Bold", line: "Four of a colour in a square melt into one great stone. Feed it, and it grows. Then choose when to break it.",
      frames: ["Three rubies in a corner, and a fourth nearby.", "Swap. The four become one.", "Two more laid along its foot: it is now two by three.", "Three in a row beside it will set it off.", "It takes everything round it.", "New gems pour into the hole it leaves."],
      does: "Swap neighbours, as now. Four of one colour in a square fuse. A full row of the same colour along one side makes the stone bigger. A line of three touching it breaks it, and breaks every gem next to it too.",
      master: "A good player makes a two by two and breaks it. A master looks at the three gems waiting over each column and grows one stone all round, up to four by four, over the ice and beside the chest, and only then lets it go.",
      score: "Gems 40, goals 65, treasure 65, refills 30. A stone counts double its size towards its colour's goal, and breaking it cracks the ice around it.",
      modes: "In an attack game a broken great stone lands on your rival's board as granite, the same size.",
    },
    b: {
      title: "Hold it up", size: "Middle", line: "Put a thumb on a column and it does not fall. Everything beside it does.",
      frames: ["Thumb on the middle column. It is held.", "Clear three across the bottom. The sides drop, the middle stays.", "And now the greens are level.", "Then the reds. The gap under your thumb is three deep.", "Let go.", "It drops, and lands level with two more lines."],
      does: "Hold a column with one thumb, for as long as five seconds, and swap with the other. Gems cleared beneath it leave a gap. Lift and it all comes down.",
      master: "A good player holds to keep something out of the way. A master reads the held column against its neighbours one, two and three rows down, and knows before the first swap that it is five lines.",
      score: "The same parts. Lines made while holding, or by letting go, count towards refills 30, since they were planned and not lucky.",
      modes: "A race on one deal. The same board gives one player three gems and the other fifteen.",
    },
    c: {
      title: "Reach into the tray", size: "Modest", line: "You can see what is coming. Now you can change the order it comes in.",
      frames: ["Pink, something, pink, waiting over the gap.", "Reach into the tray and swap the two in that column.", "Now it is pink, pink, pink.", "Clear four across, to call them down.", "They arrive side by side.", "And that is a line you made before it was on the board."],
      does: "Drag a waiting gem up or down within its column in the tray. Three reaches to begin with, and one more for every chest brought home.",
      master: "A good player fixes the bottom row of the tray. A master sets two rows of it, so that the first line to arrive clears itself and brings down the second.",
      score: "It feeds refills 30 directly. Refill credit already asks for a gem you could see before the swap, and this lets you arrange one.",
      modes: "As a live match both players draw from one tray, and reaching in also moves what your rival was waiting for.",
    },
  },
  pick: "a",
  why: "It gives the board something that is yours, that gets bigger, and that you will be sorry to break. It also needs no new control at all. Hold it up is the cleverest of the three and I would try it second. It needs both hands, so it wants testing on a small phone.",
} satisfies Words;
