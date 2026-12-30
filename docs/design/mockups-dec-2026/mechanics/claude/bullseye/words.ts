import type { Words } from "../_rig/sheet";
export default {
  rank: 21,
  shelf: "Sports",
  today: "A calm, good-looking archery range. You pull, wait for the sight to settle and let go, twelve times over. The skill is real but it is one skill, and the twelfth arrow asks for the same thing as the first.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Same moment",
      line: "Send one arrow high into the sky. Before it comes down, loose two flatter ones under it so that all three strike together.",
      captions: ["Aim up over the trees", "The first goes high and long", "Its shadow runs up the lane", "The second and third close in under it", "All three, in the same instant", "Three in the gold, one thud"],
      does: "Pull down and lift, as now. Aim above the target and the arrow goes high and takes longer. Watch its shadow on the grass to know when it will land.",
      master: "Reads the shadow and looses the last arrow without waiting for the sight to look perfect. A good player gets two together and one late.",
      score: "Arrow total 120, inner tens 20, and 60 for landing together: 15 for each of the four sets. A set would count as together inside a small window that every deal is proved to allow.",
      modes: "Live: four sets side by side. You hear your rival’s three land as one, or not.",
      unsure: "Whether all three arrows should have to be high, middle and flat. I left it open: any three that land together count.",
    },
    {
      id: "b", size: "Middle", name: "Through the ring",
      line: "A gold hoop swings on a rope across the lane. Put the arrow through it on the way to the gold.",
      captions: ["The hoop swings across the lane", "Let go before it gets there", "Through the middle, and it rings", "In the gold, and the hoop still humming", "Now two, swinging against each other", "Both at once, when they cross"],
      does: "Aim at the gold as now, then choose your moment. The arrow takes about half a second to get there, so you let go before the hoop does.",
      master: "Has the bow drawn and steady just as the hoop comes round, and takes the first swing. A good player lets one go past.",
      score: "Arrow total 120, inner tens 20, and 60 for hoops, 5 an arrow. An arrow that clips the hoop is knocked wide.",
      modes: "Race: the same hoops on the same swing, so the first to trust it goes ahead.",
      unsure: "Flightpath once had a hoop that stood still on a pole, and it was taken out. This one is about when you let go, not only where you aim.",
    },
    {
      id: "c", size: "Modest", name: "Split the arrow",
      line: "Your last arrow is still in the target. Hit the end of it and it splits from top to bottom.",
      captions: ["Aim at your own arrow’s end", "The second is on its way", "It hits the first dead on", "Split down the middle, and through", "Now the new one’s end is showing", "Three deep, and four halves open"],
      does: "Shoot as now. If you dare, aim at the small orange end of an arrow you have already landed, not at the gold.",
      master: "Lands the first arrow in the gold with its end facing them, then goes for the split twice. A good player takes the safe ten.",
      score: "Arrow total 180 and inner tens 20, as today. A split counts as a ten and an inner ten, wherever the first arrow stands, so it can mend a poor one.",
      modes: "Attack: a split takes one arrow out of your rival’s next set.",
    },
  ],
  pick: "a",
  why: "It turns three separate shots into one plan and gives the round a sound you wait for. The split is by far the least work and I would add it whichever is chosen. All three sit on top of the 30 December work, where a dot shows a hit and a ring shows how long you can hold.",
} satisfies Words;
