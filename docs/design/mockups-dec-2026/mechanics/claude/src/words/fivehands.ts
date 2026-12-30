import type { Words } from "../words";
export default {
  id: "fivehands", name: "Five Hands", rank: 104, group: "Cards & Board", strong: true,
  played: "One of the strongest things in the app on paper. Two cards, one to keep, and the next two showing: that is a proper decision, twenty times over, in ninety seconds. The table should stay exactly as it is. What it does not have yet is nerve. Poker is about backing yourself, and here a careful player and a brave one play the same way.",
  ideas: {
    a: {
      title: "Raise it", size: "Bold", line: "Put a chip on a hand before it is finished. Make it good, and it pays double. Miss, and it pays nothing.",
      frames: ["Three hearts, two to come, and three chips.", "Back it.", "One heart.", "An eight goes elsewhere. And look what turns up.", "And that is the flush.", "Paid twice."],
      does: "Drag one of your three chips on to a row that still has at least two empty squares. Finish it as three of a kind or better and it counts twice. Anything less and the whole row counts for nothing.",
      master: "A good player raises when they are one card short, which is too late, because it must have two empty. A master counts what is left: nine of the hearts are out, two of the four still to come would do it, and there are eight pairs to go. Then they raise, and mean it.",
      score: "Still hand points, up to 200, with the hands worth about three quarters of what they are now. The proof line for each deck uses its chips.",
      modes: "The live match: both of you draft from the same pairs, and you can see their chips. You know exactly which card not to leave them.",
    },
    b: {
      title: "Take them both", size: "Middle", line: "Keep both cards of a pair. You lose the next pair, and you have already seen it.",
      frames: ["Two tens. You want them both.", "One down, and the other is still yours.", "The next pair has an eight in it. Never mind.", "It goes on the pile, untouched.", "Three tens.", "And here comes the fourth."],
      does: "Place one card, and the other stays up for two seconds. Place that one too and the next pair, which you can see, goes straight on the pile. You can do it as often as you like, as each pair buys the one after.",
      master: "A good player takes both when both are good. A master looks at the next pair first, every time, and takes two middling cards because the pair behind them is no use to anybody. The best will do it five or six times in a deal.",
      score: "Hand points, up to 200, unchanged. The grid still fills on the twentieth pair, whichever way you get there.",
      modes: "A race: with the same deck for everyone, the reveal shows where the two of you parted company.",
    },
    c: {
      title: "Back from the pile", size: "Modest", line: "The top card of the pile is still in play. Take it back and lose the whole of this pair.",
      frames: ["You want the four. You want the eight as well.", "Take the four. The eight goes on top of the pile.", "Now these two are no good to you.", "So take the eight back.", "And they go on the pile instead.", "Four eights."],
      does: "On any turn you may place the top card of the pile, and both cards of the pair go on it. Only the top card, so whatever you turn down next covers it.",
      master: "A good player remembers it is there. A master plans it: they look at the next pair, see that it is rubbish, and know that this turn they are being given both cards.",
      score: "Hand points, up to 200, unchanged. Every deck that reaches 200 now still does.",
      modes: "In an attack game a hand of four of a kind or better puts a card of yours on top of your rival's pile, over the one they were saving.",
    },
  },
  pick: "a",
  why: "It is the thing missing from a poker game, and it changes how all the rest feels. Once there is a red chip on a row, every pair that turns over matters. The third one is so small and so natural that I would put it in at the same time. The two together would make it the best game on the shelf.",
} satisfies Words;
