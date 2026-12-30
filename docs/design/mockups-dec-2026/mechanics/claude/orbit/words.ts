import type { Words } from "../_rig/sheet";
export default {
  rank: 46,
  shelf: "Action",
  today: "Beautiful, and simple to pick up: go round, tap, fly to the next world. But everything is decided before the tap. Once you are flying you can only watch, and while you go round the only question is how long to wait.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Tow a planet",
      line: "The next world is too far away. Hold to swing out wide and fast, and your pull drags the whole planet towards it.",
      captions: ["The gap ahead is too wide to jump", "Hold: out wide, and the planet stirs", "Each lap drags it further over", "Near enough now", "Let go, and the jump is short", "Across. The planet stays where you left it"],
      does: "Tap to jump, as now. Hold to swing out wide and tow the planet towards the next one. Let go to fly.",
      master: "Lets go while the gap still looks too wide, because they know how far they can fly. A good player tows until it looks safe and loses a second each time.",
      score: "Course 150 and speed 50, as today. Every course would be proved to reach the sun in time with its wide gaps in place.",
      modes: "Live: both on one course. Tow a planet over and your rival can use it too.",
      unsure: "Whether every planet can be towed or only the ones before a wide gap. I would start with the wide gaps, about one in five.",
    },
    {
      id: "b", size: "Middle", name: "One burn in hand",
      line: "One burn for each flight. Tap in mid-air and the rocket bends, so a miss becomes a catch.",
      captions: ["The bright ring is your one burn", "Off too soon, and heading for nothing", "Tap: it bends", "Caught, and the ring is back", "Now on purpose, between two worlds", "Three worlds on in one flight"],
      does: "Tap to leave a planet. Tap once more in flight to burn: the rocket bends towards the nearest world in front of it. The burn comes back with every catch.",
      master: "Never saves it for mistakes. They leave early every time and use the burn to turn the corner past two worlds. A good player uses it as a net.",
      score: "Course 150 and speed 50. The full 50 would be set by a proved run that uses its burns well.",
      modes: "Race: the same course for both. One well-placed burn can win back a whole planet.",
    },
    {
      id: "c", size: "Modest", name: "Dive low",
      line: "Hold to sink until you skim the planet, faster and faster. Let go and you are thrown right along the course.",
      captions: ["An easy, wide orbit", "Hold: down towards the surface", "Skimming the air, very fast", "Let go and it throws you", "Past one world, then another", "Four worlds on"],
      does: "Tap to jump, as now. Hold to dive: the orbit gets smaller and quicker. Let go to be thrown. Stay down too long and you burn up.",
      master: "Goes round low just once and lets go on the exact beat, though it all goes by three times as fast. A good player climbs back out to aim.",
      score: "Course 150 and speed 50. Burning up sends you back to the last marker planet, as a crash does today.",
      modes: "Attack: a long throw knocks a loose rock into your rival’s course.",
      unsure: "It would replace the charge that builds by itself today: diving becomes how you charge.",
    },
  ],
  pick: "b",
  why: "It fixes the plainest fault, that you can do nothing while you fly, with one extra tap that anyone understands at once. It is also about the least work of the three. Tow a planet is the one people would talk about, but every course would have to be built again around it.",
} satisfies Words;
