import type { Words } from "../words";
export default {
  id: "divide", name: "The Divide", rank: 57, group: "Joulz",
  played: "It feels good at once. Every trip out is a small dare, and the board filling up is a pleasure. Then I found that if I take strips one row deep along the edge, nothing can touch me, and I was bored and winning. The brave way has to be the better way, and being caught should be a moment and not just a stop.",
  ideas: {
    a: {
      title: "Cage one, then slash", size: "Bold", line: "Shut a spark in a small space and its power is yours. Spend it on one cut, straight across the board.",
      frames: ["One of them is down in a corner.", "Shut the door on it.", "Caged.", "It comes to you, and you are charged. Pick your place.", "Swipe. Rail to rail, in a blink.", "Everything below is yours."],
      does: "Close off a spark in a space of seventy squares or fewer and it goes out. You turn gold. The next time you set off you go straight across in an instant, and nothing can cut you.",
      master: "A good player cages one when it wanders into a corner. A master makes the corner first, leaves the door open, waits, and already knows which row they will slash with both gold beacons under it.",
      score: "Territory 100, beacons 40, clean captures 25, speed 15. Deep chains 20 becomes Sparks caged, 10 each, up to two.",
      modes: "The attack game: a caged spark goes to your rival's board. They have one more, you have one less.",
    },
    b: {
      title: "Plant a post", size: "Middle", line: "Tap as you go and leave a post. Everything behind it turns solid, and sparks bounce off.",
      frames: ["Off into the open.", "Tap. The wire behind you is safe now.", "It hits, and bounces off.", "A second post on the corner.", "Only this last bit can be cut.", "Home, from a trip nobody could make in one go."],
      does: "Tap while you are out to plant a post. The wire back to it is solid. If you are cut after that, you go back to the post and not to the start. You have three for the game.",
      master: "A good player plants one when they are frightened. A master uses the solid wire as a wall, bounces a spark away with it, and saves the third post for a loop round half the board.",
      score: "Territory 100, beacons 40, clean captures 25, chains 20, speed 15. Deep loops become possible on Hard and Expert, where now they are only luck.",
      modes: "The live match: your solid wire is a wall to the other player as well. Shut them in.",
    },
    c: {
      title: "Outrun the fire", size: "Modest", line: "When a spark touches your wire it does not snap. It burns, and the fire comes after you.",
      frames: ["A long way out, and one is close.", "It touches. The wire is alight.", "Run.", "It is gaining.", "Home, with a square to spare.", "And a loop that was on fire counts double."],
      does: "Nothing new to press. A touch sets the wire burning from that place, and the fire runs along it faster than you do. Get home first and the loop closes, worth double. If it catches you, you lose the life.",
      master: "A good player runs for the nearest edge. A master works out in a glance how long the fire will take, sees there is time for two more columns, and takes them. The best will let one touch on purpose.",
      score: "The same five parts. A loop closed while burning counts as two in the chain, and keeps a clean capture clean.",
      modes: "In a race on the same board, a burning loop shows on your rival's screen while it burns. They will look.",
    },
  },
  pick: "c",
  why: "For once the small one is the best one. It turns the dullest second in the game, the snap, into the most exciting four, and it needs no new control and nothing to explain. Everybody will understand a fuse. After that I would build the cage, because it gives you a reason to go near them in the first place.",
} satisfies Words;
