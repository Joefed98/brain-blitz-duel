import type { Words } from "../words";
export default {
  id: "circuit", name: "Circuit Duel", rank: 45, group: "Joulz",
  played: "Looks superb and has real pressure. You are always four tiles ahead, turning, and it never lets up. But that is also the trouble. It is one line, and any line will do, so a run is a long string of the same small job. These give the line a shape worth making.",
  ideas: {
    a: {
      title: "Close the loop", size: "Bold", line: "At a crossing you can split the spark in two. Bring the two halves back together and everything inside lights up.",
      frames: ["Tap the crossing as it arrives.", "Now there are two.", "Two routes to lay, at the same time.", "Bring them round to face each other.", "They meet.", "Six tiles inside, all yours."],
      does: "Tap a crossing just before the spark gets there and it splits left and right. Both keep moving, and either can burn out. When they meet they are one again, and every tile inside the loop counts as fresh wire.",
      master: "A good player closes a small loop, two by two, that is nearly safe. A master draws one round a dozen tiles, laying both halves in turn, and brings them in from the two sides so that the exit is already waiting.",
      score: "Fresh wire 150 as now, with tiles inside a loop counted as run. Best streak 30 becomes Loops 30: the largest three, full at nine tiles each. Sparks 20.",
      modes: "The attack game: a loop you close burns the same shape out of your rival's board.",
    },
    b: {
      title: "Slide a row", size: "Middle", line: "Drag a whole row sideways by one. If your spark is on it, it goes with it.",
      frames: ["Straight for the edge, and nothing to be done.", "So take hold of the row.", "And pull it, spark and all.", "What went off the left comes in on the right, and it is a bend.", "Round it goes.", "And away."],
      does: "Tap to turn a tile, as now. Drag along a row or a column to move it by one; the tile pushed off one end comes back at the other. One slide, then two seconds before the next.",
      master: "A good player slides to be rescued. A master slides the row ahead of the spark, so that four tiles come right with one move, and saves all the turning for the bits in between.",
      score: "The same three parts. It keeps the streak alive, and lets a run reach the far corners, where the fresh tiles are.",
      modes: "As a live match on one board: your slide moves the row for both of you.",
    },
    c: {
      title: "Over your own line", size: "Modest", line: "Run back across your own live wire and it surges. Two crossings in one knot is worth more than ten new tiles.",
      frames: ["Down through two crossings.", "And turn back under.", "Over your own line, once.", "Round again.", "And over it a second time.", "Out, with the wire tied in a knot."],
      does: "Nothing new to press. A crossing tile already takes both ways. Now, passing over live wire pays, and makes the wire behind you last another four seconds.",
      master: "A good player crosses when a crossing is in the way. A master sees that three bends round any crossing bring you back across it, and ties two or three into one knot without leaving that corner.",
      score: "Fresh wire 130, crossings 20 (two each, and four for the second in a row), streak 30, sparks 20.",
      modes: "A race on the same board: the one who ties knots needs far less of it.",
    },
  },
  pick: "a",
  why: "It is the best thing I drew in the Joulz set. You can see it from across a room, it is dangerous in a way you chose, and it makes the board something you look at as a whole and not four tiles at a time. The knot is a nice small extra, and uses the tiles that are already there.",
} satisfies Words;
