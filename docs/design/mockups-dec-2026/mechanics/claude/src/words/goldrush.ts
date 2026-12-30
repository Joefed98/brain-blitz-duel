import type { Words } from "../words";
export default {
  id: "goldrush", name: "Gold Rush", rank: 60, group: "Retro",
  played: "It is a handsome mine and I wanted every stone in it. How deep to go is a real question, too. What wears thin is that the digging itself is one thing, holding a direction, and the way home is the same tunnel again with nothing happening in it. The mine has rocks, and dynamite, and depth. I want them to do something with each other.",
  ideas: {
    a: {
      title: "Let the river in", size: "Bold", line: "There is water shut up in the rock. Break the wall, and it lifts you and your whole haul to the top.",
      frames: ["A lake, on the other side of that wall.", "One last bite.", "In it comes.", "It fills the mine, and the stones float off their beds.", "Up you go, with all of them behind you.", "Out of the ground, everything banked at once."],
      does: "Every mine has one or two sealed lakes. Drill or blast through and the water fills every tunnel joined to it, up to the surface. You ride on top, and any stone your tunnels touch comes up as well.",
      master: "A good player uses it as a quick way home. A master spends the first minute digging past as many stones as they can without stopping for one, all joined up, and lets the water collect the lot.",
      score: "Still a point for each point banked, up to 200. There is only one flood in a lake, so when to use it is the whole game. A flooded mine is slow to dig afterwards.",
      modes: "The live match is one mine and one lake. Break it while the other player is in the wrong tunnel and their stones come up yours.",
    },
    b: {
      title: "Let the rock do it", size: "Middle", line: "A boulder that drops a long way smashes through whatever is under it.",
      frames: ["A boulder, a drop, and a walled room below.", "Take the ground out from under it.", "And get out of the way.", "It goes through the floor.", "And through the roof of the room.", "Both gold, without a stick of dynamite."],
      does: "Clear the ground under a boulder and it falls, as now. Drop it four tiles or more and it breaks through: one tile of ground, or one of wall, for each tile it fell past three.",
      master: "A good player uses a drop that is already there. A master cuts one, seven tiles straight down from a boulder they noticed on the way in, and saves the dynamite for a wall that has no boulder over it.",
      score: "Banked points, up to 200. Every room with walls has a boulder somewhere above it, never right above it, so there is always some work to do.",
      modes: "The attack game: a boulder that breaks through a room carries on, and comes out of the roof of your rival's mine.",
    },
    c: {
      title: "Ride the blast", size: "Modest", line: "Stand two tiles from your own dynamite and it fires you through the rock.",
      frames: ["Light it, and go two tiles down.", "Turn your back on it. One second.", "Bang.", "Eleven tiles of the hardest ground, in half a second.", "Straight into the gold.", "It would have taken seven seconds to drill."],
      does: "One tile from the blast you are hurt. Two tiles away and facing away from it, you are shot forward, drill first, through up to eleven tiles of anything. Down, sideways or up.",
      master: "A good player uses it to get down faster. A master lines the shot up with a room they can only just see, passes a stone on the way, and keeps one stick for the last five seconds to be fired up the shaft.",
      score: "Banked points, up to 200. Three sticks and three crates, so each one is now a choice: a wall, a shot, or the way home.",
      modes: "A race to the bottom: same mine, same gold, and the two of you going off like fireworks.",
    },
  },
  pick: "c",
  why: "The dynamite, the fuse and the danger are all in the game already. This only says what happens to someone who stands in exactly the right place, and suddenly there is a skill in it. People will find it by accident once, and then never dig the long way again. The river is the grand one, and I would love to see it, but the shot is a week and it is a delight.",
} satisfies Words;
