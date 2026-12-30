import type { Words } from "../_rig/sheet";
export default {
  rank: 15,
  shelf: "Action",
  today: "Already a good game. Waiting on a sliding wall for a bigger jump is a real choice, and the tower looks wonderful. What it lacks is a second skill: once you can read a blade and hold your nerve, the only thing left is to wait a little less each time.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Carry your ladder",
      line: "He carries three throwing blades. Stick one in the wall and it is a step. Climb on, then pull the last one back.",
      captions: ["Sheer ice, and a blade in his hand", "Flick: it flies to where you pointed", "Tap: he leaps and catches hold of it", "Pull down: the old step comes home", "Two thrown at once make a stair", "Up his own ladder, straight past the ice"],
      does: "Flick towards a wall to throw. Tap to leap to the next step. Swipe down to pull the lowest blade back to your hand. His are blue, the tower’s are red.",
      master: "Never stands still: throws the next step while leaping to this one and pulls the last one back in the same breath. A good player throws, climbs, stops, and pulls.",
      score: "Climb 150 and speed 50, as today. The full 50 would be set by a proved climb of that very tower using its best steps.",
      modes: "Live: both on one tower. A step you leave behind is a step your rival can use.",
      unsure: "Three blades is my guess. Two is harder and tenser, four is too comfortable. Walls you can already cling to stay as they are.",
    },
    {
      id: "b", size: "Middle", name: "Run out the wall",
      line: "He lands running. Hold and he runs straight up the brick, slower and slower. Let go at the very top.",
      captions: ["In to the wall, thumb down", "Hold: he runs up it", "Slowing. This is the top", "Let go there and he is thrown clear", "Three walls on, never having slid", "Between two blades at the peak"],
      does: "Hold as you land and he runs up the wall for about three quarters of a second. Let go to leap. Early is a short hop. Late, and he has started to slide.",
      master: "Leaps on the last step, every wall, and cuts a run short on purpose when a blade is waiting at the top of it. A good player is always a little early, to be safe.",
      score: "Climb 150 and speed 50. A leap from the top goes furthest, so clean peaks are the time.",
      modes: "Race: same tower, and the gap opens a little on every wall where one of you lets go early.",
      unsure: "It would take the place of today’s wait, where he sinks while his jump builds up. The two do not belong together.",
    },
    {
      id: "c", size: "Modest", name: "Swing the pillar",
      line: "Round pillars cross the shaft. Catch one as you pass, whip round it, and let go at any angle you like.",
      captions: ["A pillar on the way", "Hold as you pass: he catches it", "Round he goes, faster and faster", "Let go and he flies the way he was going", "Catch the next, the other way round", "Straight up, past three blades"],
      does: "Play as now. When he passes close to a pillar, hold to grab it and let go to leave. He goes off in the direction he was moving.",
      master: "Takes exactly the part of a turn needed and leaves almost straight up. A good player waits for a second time round to be sure.",
      score: "Climb 150 and speed 50. Every tower would be proved to reach 200 with its pillars, and could still be climbed without them, more slowly.",
      modes: "Attack: a clean swing sends a throwing star across your rival’s shaft.",
    },
  ],
  pick: "a",
  why: "It gives the player something to do with both the wall ahead and the wall behind, and it is a trick you can watch somebody be good at. Swing the pillar is the least work and would sit happily in the tower as it is. All three go on top of the double-jump flip from 30 December, which stays.",
} satisfies Words;
