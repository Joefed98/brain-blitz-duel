import type { Words } from "../_rig/sheet";
export default {
  rank: 29,
  shelf: "Action",
  today: "Reading the torches and slipping through the gap is a good game, and the bank looks great. But you tap a square and the Captain walks there, so your hands never do anything clever. Once you wait for the gap every time, one clean run looks like the next.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Walk in his shadow",
      line: "Fall in one step behind a guard. Doors and lasers open for him, so they open for you.",
      captions: ["Tap his back as he goes by", "In step behind him, the door opens", "The lasers go off for him, and for you", "Swipe out before he turns", "He looks back at an empty corridor", "The gold is yours"],
      does: "Tap a guard’s back and the Captain falls in behind him, step for step. Doors and laser gates open for his badge and shut again behind you. Swipe to one side to leave. If he turns while you are there, you are caught.",
      master: "Rides one guard through the lasers, swipes out on the last step before the turn and is behind the next guard a moment later, right across the floor without waiting once. A good player leaves two steps early and waits for a door.",
      score: "Gold and escapes 90, speed 60, unseen 50, as now. Every floor would still have a slow way round that needs no guard. The full 60 for speed would be set by a run that follows one.",
      modes: "Live match: one plays the Captain, the other walks a guard and may turn round once when they feel somebody there.",
      unsure: "The laser gates are new. I put them in so that there is something only a guard can open; the doors alone open on a clock today. A guard who can hear you when you fall out of step would be a good next stage for the hard levels.",
    },
    {
      id: "b", size: "Middle", name: "Throw the bag",
      line: "Gold is heavy. Throw the bag over the wall, run round light, and pick it up on the other side.",
      captions: ["Press the Captain and push: aim it", "Over the wall it goes", "It lands. Now you run light", "Through the door as it shuts", "Round the corner to the bag", "Pick it up and out"],
      does: "With the bag you walk, without it you run. Press on the Captain, push the way you want to throw, lift. The bag flies over walls, crates and lasers and lies where it lands. Walk over it to pick it up. A guard who hears it land comes to look.",
      master: "Throws at the far end of the wall so that the thud pulls a guard off the very door they are about to run through. A good player throws only to get past a wall, and has the guard waiting at the bag.",
      score: "Gold and escapes 90, speed 60, unseen 50. A bag counts when it leaves with you. Carrying it all the way would still work on every floor, only slower than the full 60 needs.",
      modes: "Race: the same floor for both, and you see a faint copy of your rival’s bag come over the wall before yours.",
    },
    {
      id: "c", size: "Modest", name: "Draw the getaway",
      line: "Draw your way out with a finger. Creep and he creeps, flick and he runs, and running is loud.",
      captions: ["Creep past his back with a slow finger", "Then flick it: that part he runs", "He tiptoes along the dots", "And off. Feet on the floor, loud", "They turn round, too late", "Into the van"],
      does: "Put your finger on the Captain and draw. Where you drew slowly he sneaks and makes no sound. Where you drew fast he runs, and every guard close by turns to the noise. Draw again at any time to change the route.",
      master: "Draws the whole floor in one line with three speeds in it, and puts a loud bit in on purpose so that a guard looks the wrong way when the quiet bit comes. A good player draws a room at a time.",
      score: "Gold and escapes 90, speed 60, unseen 50. Speed now comes from how much of the way you dare to run. Every floor could be cleared unseen on tiptoe, and the full 60 would need the runs.",
      modes: "Race: both routes stay on the floor at the end, so you can see where your rival dared to run.",
    },
  ],
  pick: "a",
  why: "It is the scene from every heist film, and it turns the guards from something you wait for into something you use. The skill is nerve: every step you stay behind them is worth more, and the last one is the dangerous one. Draw the getaway is the one to build for the least work and it would also cure the walk that takes a corner you did not choose, so the two go well together.",
} satisfies Words;
