import type { Words } from "../_rig/sheet";
export default {
  rank: 1,
  shelf: "Retro",
  today: "One tap, one kick, and an arrow to agree with at every gate. It looks superb and the first minute is good, but there is one line through each gate and one way to fly it. Once you can hit the arrows there is nothing left to learn, and the boost is a button at the foot of the screen.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Two engines",
      line: "The saucer gets an engine under each side, and each thumb fires one. Lean it, roll it, fly it upside down.",
      captions: ["Both thumbs: straight up", "Left only: it leans over and races forward", "Let go at the top and it keeps rolling", "Both again, upside down: the engines drive it at the floor", "Right thumb catches it", "Level, low and faster than any safe line"],
      does: "Hold the left side, the right side or both. Both lift. One alone tips the saucer the other way, and it flies where its belly pushes.",
      master: "Rolls it right over between two gates and burns downwards, so a high gate followed by a low one is a power dive. A good player lets go and waits to fall.",
      score: "As today: 150 for the distance, 50 for the time. The full 50 is set by a proved run that rolls twice, so level flying falls short of it.",
      modes: "Race: the same course with ghosts, and the roll is where you see somebody pass you.",
      unsure: "Whether the arrows stay. I took them off: with a real aircraft the gate itself asks the question.",
    },
    {
      id: "b", size: "Middle", name: "Skip it like a stone",
      line: "Hold to press the saucer down. Hit a ledge flat and fast and it skips off, further every time.",
      captions: ["High over the first ledge", "Hold: it dives", "Let go as it lands and it skips", "The second skip goes further", "The third further still", "Four in a row, never having climbed"],
      does: "Hold to dive, let go to float. Touch a lit ledge belly first and it bounces. Land too steep and it stops dead.",
      master: "Lets go in the last moment before the ledge, so all of the fall becomes speed, and picks which ledges to miss to land on the one that is lower.",
      score: "150 distance and 50 time. Each skip in an unbroken run adds speed, up to five, so the chain is the time.",
      modes: "Attack: a run of five skips drops a gust on your rival’s next ledge.",
    },
    {
      id: "c", size: "Modest", name: "Kick off the rim",
      line: "Tap at the exact moment you brush the edge of a gate and you kick off the brick itself.",
      captions: ["Come in low, along the bottom edge", "Tap as the rim passes under you", "It throws you up and on", "The next asks you to fall: kick off its roof", "Bottom rim again, faster", "Three in a row and the gates come at you"],
      does: "Fly as now. A tap within a hand’s breadth of a gate’s edge kicks off it: up off the lower rim, down off the upper.",
      master: "Aims every gate at its edge, not its middle, and uses the roof kick to dive, which no ordinary tap can do.",
      score: "150 distance and 50 time, with the arrows’ speed steps moved to the rims: one step for passing, three for a kick.",
      modes: "Race: the same gates with a brave line and a safe one, so two players on one course look different.",
    },
  ],
  pick: "a",
  why: "It is the only one that turns a tap game into an aircraft. You can fly it badly in ten seconds, you will still be learning the roll in a month, and other players can see that you have learnt it. Kick off the rim is the one to build if you want this week’s Hover to be better without new controls.",
} satisfies Words;
