import type { Words } from "../_rig/sheet";
export default {
  rank: 2,
  shelf: "Action",
  today: "It looks as good as anything in the app, and flying close to danger to charge the Lance is a real idea. But the gun fires by itself, every rock is dodged the same way, and the one big choice is when to press one button. After a week you have seen every shape it can throw at you.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Through the heart",
      line: "A giant rock fills the way. Hold the Lance on its vein, bore a tunnel through it and fly out of the far side.",
      captions: ["It fills the way. Find the glowing vein", "Line up and hold the Lance on it", "The beam starts to bore", "Fly in while it is still cutting", "Hold on and it breaks through", "Out of the far side in a storm of crystal"],
      does: "Steer onto the vein and hold the Lance down. The beam eats a tunnel as long as you hold it straight. Your charge is your drill, so five near misses first, or go round the slow way.",
      master: "Dives in with the tunnel only half cut and bends the beam as it goes, so the tunnel runs through every crystal pocket in the rock. A good player waits for the hole, then flies it straight.",
      score: "Shards 80, near misses 50, the Lance 50, untouched 20, as now. The Lance’s 50 becomes five giants at 10 each: 4 for getting through, 6 for the pockets. The slow way round its edge stays open, so nobody is stopped.",
      modes: "Race: the same giants for both. You see the other ship go in as you go round.",
      unsure: "I kept the ship safe inside the tunnel unless it touches the wall. It could also be made to close behind you.",
    },
    {
      id: "b", size: "Middle", name: "Knife edge",
      line: "Hold a second thumb and the wings roll up on edge, thin enough for a gap that a level ship cannot fit.",
      captions: ["Two rocks and a gap thinner than the wings", "Second thumb down: the ship rolls", "On its edge: no gun, hardly any steering", "Both walls charge the Lance", "Let go. Level, shoot, slide across", "And over again for the next one"],
      does: "Drag to line up, then hold a second thumb to roll upright. On edge you are thin but you cannot fire and can hardly turn. Let go to come level.",
      master: "Rolls at the last moment, comes level for half a second between two gaps to shoot and slide across, and is back on edge before the next. A good player rolls early and arrives in the wrong place.",
      score: "The same parts add to 200. A gap taken on edge pays as two near misses, one for each wall, and fills two bars of the charge. The 50 for near misses could still be filled without them, only slower.",
      modes: "Live match: both fly the same field, and a clean gap closes the next one a little for the other ship.",
    },
    {
      id: "c", size: "Modest", name: "Split shot",
      line: "Some rocks have a seam. Stitch your shots along it and the rock splits in two, and the halves smash whatever is beside them.",
      captions: ["The middle rock has a seam", "First shot at the bottom of it", "Climb as you fire, all the way up", "It splits clean open", "The halves take out the rocks on each side", "Three rocks’ worth of crystal, dead ahead"],
      does: "The gun still fires by itself. Slide the ship along the seam so that the shots land bottom, middle and top. Miss one and the rock only breaks, as now.",
      master: "Reads which rocks stand beside a seam and splits the one that clears four, then flies the gap between the halves while they are still opening.",
      score: "Shards 80, near misses 50, the Lance 50, untouched 20, unchanged. A split pays the shards of every rock it smashes, so it is the quick way to the full 80.",
      modes: "Attack: a split that smashes three sends one half across to your rival’s field.",
    },
  ],
  pick: "a",
  why: "It is the picture people would remember: you go inside the asteroid. It also gives the charge something worth saving for, and it is a true test of nerve, because the brave line is to fly in before the hole is finished. Split shot is the one to build for the least work: it needs no new control and makes the automatic gun worth aiming.",
} satisfies Words;
