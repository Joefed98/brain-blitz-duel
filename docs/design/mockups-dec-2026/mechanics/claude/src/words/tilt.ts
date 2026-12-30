import type { Words } from "../words";
export default {
  id: "tilt", name: "Tilt", rank: 53, group: "Strategy",
  played: "The table is gorgeous and the marble has real weight. It is the best looking thing in the Strategy set. But once I could read the maze I knew exactly what the next twenty seconds were, and all that was left was doing it neatly. The walls always win. I would like the table to have a few more ways round.",
  ideas: {
    a: {
      title: "The other side", size: "Bold", line: "The holes do not end your run. They go through. The table turns over, and there is a maze on the back.",
      frames: ["The road home has a hole in it. So use the hole before that.", "In you go.", "And the whole table turns over.", "Underneath: another maze, and the same two holes.", "Drop through again.", "On the right side of the gap, and home."],
      does: "Drop into a hole and the marble falls through. The table flips and you carry on underneath, where the same holes lead back up. Some mazes can only be finished by going below. Plain black holes with no rim still cost you the marble.",
      master: "A good player goes down when the way is blocked. A master holds both sides in their head, sees that two holes a long way apart on top are six steps apart below, and treats the back as a set of tunnels.",
      score: "Mazes 170 and par times 30, as now. Par is set by the best route through both sides, so 200 asks you to have found it.",
      modes: "The live match: two players on one table, one on each side, and whoever leans harder tilts it for both.",
    },
    b: {
      title: "Thump the table", size: "Middle", line: "Tap the pad hard, and everything on the table jumps.",
      frames: ["The long way is thirty four steps more.", "Lean on the wall, with the hole just behind it.", "Thump.", "Over the wall, over the hole.", "Down on the far side, still rolling.", "Home."],
      does: "Lift your thumb and tap the pad, and every marble hops about a cell and a half, the way it was already leaning. Three thumps a maze.",
      master: "A good player hops one wall. A master uses the roll they have: a fast marble goes further, so they thump on the run and clear two. With two marbles down, they wait for the moment when the hop helps both.",
      score: "Mazes 170, par times 20, and 10 for thumps you still have at the end. Each maze's par allows for the best use of all three.",
      modes: "The attack game: every maze you finish sends one thump to your rival's table. They do not choose when.",
    },
    c: {
      title: "Smash the glass", size: "Modest", line: "Some walls are glass. Hit one fast enough and you go straight through.",
      frames: ["Two panes of glass between here and the cup.", "Get a run up on the ice.", "Full lean, and hold it.", "Through the first.", "And do not slow down.", "Through both, straight into the cup."],
      does: "Nothing new to press. A marble at full speed breaks glass, and a slow one bounces off. You need about three cells of ice or five of wood to get there.",
      master: "A good player breaks the pane at the end of the ice. A master builds speed round a corner, breaks the first and still has enough for the next, knowing there is a hole a cell beyond if they do not brake.",
      score: "The same parts. Par is set for the line through the glass, so the safe way round finishes the maze and misses the 30.",
      modes: "A race: both see the same panes, and you hear your rival's break.",
    },
  },
  pick: "a",
  why: "I laughed the first time it turned over. It takes the thing you were most afraid of on the table and makes it the way through, and it doubles what there is to work out without making the maze any busier. Thump the table is the one I would build if you want something in a week.",
  chose: "The back of the table is drawn in a cold blue so you always know which side you are on. If you would rather keep it all walnut, a paler wood would do the same job.",
} satisfies Words;
