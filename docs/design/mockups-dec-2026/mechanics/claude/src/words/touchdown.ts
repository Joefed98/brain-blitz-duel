import type { Words } from "../words";
export default {
  id: "touchdown", name: "Touchdown", rank: 111, group: "Retro", strong: true,
  played: "The best of the lot for me, and rightly at the bottom of the worst list. The craft has weight, it does only what I tell it, and a gold landing after a bad approach made me grin. One tank for five pads is just the right worry. So these are three more things to be good at, for someone who can already land it every time.",
  ideas: {
    a: {
      title: "A load on a line", size: "Bold", line: "Hook a crate, fly it across, and put it down before you put yourself down.",
      frames: ["Hover low, and the line hooks on.", "Pull away, and it drags behind.", "Brake, and it swings right out in front.", "Lean into it until it hangs still, and lower away.", "Down, with room left for you.", "And land beside it."],
      does: "Two of the five pads have a crate waiting on the ground nearby. Fly low over it to hook it. It hangs under you on a line and swings with every push. Set it on the pad and it lets go by itself.",
      master: "A good player waits for it to stop swinging. A master stops it with one lean in the direction it is going, just as it gets there, and never has to wait. The best let it swing on purpose and drop it at the top of its arc on to the far end of the pad.",
      score: "Landings 100, precision 60, efficiency 20, speed 20. A crate takes half of its pad's landing and precision marks: how softly, and how near the end.",
      modes: "The live match: one crate, two craft, one line each. Pull.",
    },
    b: {
      title: "One burn", size: "Middle", line: "Come all the way down with the engine off. Light it once, late, and stop exactly at the ground.",
      frames: ["Engine off.", "Tip it over, and let it fall.", "Every dial in the red.", "Now, and hold it.", "Slowing, straightening, all at once.", "Nought at nought, and hardly any fuel gone."],
      does: "Nothing new to press. If the engine is lit only once between the top and the pad, and does not go out again until you are down, the landing pays its fuel back and sends up a gold light.",
      master: "A good player will try it on a wide pad with a second in hand. A master lights it at the last moment there is, leaning, so that the same burn that stops the fall also stops the drift, and brings the craft upright as the feet touch.",
      score: "The same four parts. Efficiency 20 becomes One burn, 4 for each pad, so that all five are there to be had and every one is a dare.",
      modes: "As a race it is the quickest way down there is, so the leader will be the one taking the risks.",
    },
    c: {
      title: "Touch and go", size: "Modest", line: "Kiss the pad and be off again. If it was clean, it counts, and you keep your speed.",
      frames: ["Coming in fast, and low.", "Both feet, for a tenth of a second.", "And away, with the next pad already sliding in.", "No stopping, no starting again.", "Another.", "Three pads, and it has not once stood still."],
      does: "Burn again within a quarter of a second of touching and you skip the wait. The landing is marked as usual, but it must be green or better to count.",
      master: "A good player bounces and hopes. A master leans the last bit of the approach towards the next pad, so they touch down already pointing the right way, and all five pads are one long line.",
      score: "The same four parts. Speed 20 is set so that it needs three clean touches out of five. Stopping on every pad still gets to about 185.",
      modes: "This is the race. Same five pads, and the other craft's lights ahead of you, dipping and climbing.",
    },
  },
  pick: "c",
  why: "It takes the one flat moment out of a very good game, the wait on the pad, and makes a flowing line of what was five separate landings. It is a small change and it can be seen on the screen the first time someone does it. One burn goes with it perfectly. The crate is the biggest and I would keep it for Hard and Expert, where these players will be looking for something new.",
} satisfies Words;
