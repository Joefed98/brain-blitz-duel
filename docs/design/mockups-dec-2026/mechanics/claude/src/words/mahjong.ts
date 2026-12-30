import type { Words } from "../words";
export default {
  id: "mahjong", name: "Mahjong Solitaire", rank: 73, group: "Cards & Board", strong: true,
  played: "This is a good one already. It looks lovely, and the two bridges give it a proper question: the pair that is easiest to take can be the wrong one. Nothing here replaces that. What is missing is that there is only ever one thing to do, match two that are open. It could use a second move, one that costs something, for when the pair you want is one tile away.",
  ideas: {
    a: {
      title: "Take a run, owe a run", size: "Bold", line: "Take three in a row from one suit. Later you have to take the same three again.",
      frames: ["Four, five and six of dots, all open.", "Take them together.", "Now you owe the other four, five and six.", "This pair gets you to them.", "All three open again.", "Paid."],
      does: "As well as pairs, tap three open tiles of one suit that follow on. They go, and sit at the foot of the table as a debt. The board is not cleared until you have taken those same three from what is left. One debt at a time.",
      master: "A good player takes a run because it is there. A master looks for the other three before touching the first, sees that one is under a bridge, and uses the run to open three edges at once where pairs would open two.",
      score: "Pairs 144 and speed 56, as now. A run and its other half are worth the same three pairs, done in two moves, so runs are how you find time.",
      modes: "The live match: a debt is open to both of you. Pay the other player's before they do and the tiles are yours.",
    },
    b: {
      title: "Slide a row along", size: "Middle", line: "Tiles on top can be pushed one place sideways, into the gap beside them.",
      frames: ["Three on top, and a gap at the end.", "Push. The whole row moves.", "There was a red one under there.", "And here is the other.", "Push once more.", "Two pairs, out of a board that had none."],
      does: "Swipe a row on an upper layer that has a gap at one end, and all of it moves one place. What was under the back of it opens, and what is under the front is covered. You have four slides.",
      master: "A good player slides to find something. A master remembers what is about to be covered, takes that first, and slides twice in the same direction so that the row ends up on tiles they have finished with.",
      score: "Pairs 144 and speed 56. The stacks can be dealt tighter, so that a slide is needed somewhere on every deal, with more than one place to do it.",
      modes: "The attack game: clear a bridge and one row on your rival's board slides back over what they had just opened.",
    },
    c: {
      title: "Keep one in your hand", size: "Modest", line: "Pick up one tile and hold on to it until you find its partner.",
      frames: ["This one has no partner to be seen.", "Pick it up anyway.", "It was sitting on something useful.", "A pair goes.", "And another, because of it.", "There it is. Match it from your hand."],
      does: "Drag any open tile down to the space at the foot. It stays until its partner opens, then tap that partner to match it. Only one at a time, and if you clear all but its twin you have still won.",
      master: "A good player picks up whatever is in the way. A master knows the hand is full until the partner turns up, so they only pick up a tile when they already know which two pairs will get them to it.",
      score: "Pairs 144 and speed 56. A tile in your hand at the buzzer is a pair not made.",
      modes: "In a race everybody has the same board. The first to see which tile to lift will be ten seconds clear.",
    },
  },
  pick: "b",
  why: "It is the only one that moves the board itself. Mahjong Solitaire has always been a stack you take apart. Being able to give it a push is new, it feels right in the hand, and every push covers something, so it is a real decision. The hand is a close second and the easiest to build, but the idea is known from other tile games. The slide is not.",
} satisfies Words;
