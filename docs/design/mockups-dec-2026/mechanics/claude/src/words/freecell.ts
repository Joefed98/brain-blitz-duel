import type { Words } from "../words";
export default {
  id: "freecell", name: "Free Cell", rank: 87, group: "Cards & Board", strong: true,
  played: "Strong, and the bones of it should not change. Everything is face up, every deal can be done, and forty cards in two minutes is just the right size. The efficiency marks reward thinking before you tap. What could be added is a second way to read a deal. Now there is one question, where are the Aces, and once that is answered the rest tends to follow.",
  ideas: {
    a: {
      title: "From both ends", size: "Bold", line: "A suit can go home from the Ace up, or from the ten down. Finish it where the two meet.",
      frames: ["The low spades are buried. The high ones are not.", "So start with the ten.", "Nine. Eight. It is coming down.", "And under them is what you needed all along.", "One card left between the two ends.", "The six closes it."],
      does: "Tap a ten that is free and it goes home behind the pile, with its top showing. Nine, eight, seven follow it down. The low cards still go up from the Ace. A suit is done when every card is home, from whichever side.",
      master: "A good player takes a ten when it is on offer. A master knows a ten on the table is the best place there is to build, and gives it up only when that suit's low cards are the deep ones. It is a different answer for each of the four.",
      score: "Cards home 130, efficiency 50, speed 20. Par is worked out again for each deal with both ends open, and it falls to about nineteen moves.",
      modes: "The live match: the same four homes for both players, one coming up, the other coming down.",
    },
    b: {
      title: "Two to a cell", size: "Middle", line: "A card in a free cell can take the next one down on top of it.",
      frames: ["All four cells full, and the Ace is one card down.", "The red six fits on the black seven.", "Out comes the Ace. Now the black eight on the red nine.", "Two, three and four have gone home.", "Four in, three out, and four home.", "And back down they go, two for one move."],
      does: "Any card in a cell can hold one more, a rank lower and the other colour, as in a column. The pair can go back to a column together as one move, or the top one on its own.",
      master: "A good player uses it to get out of trouble. A master looks at the cells before filling them: nine, seven, five and ten, because there are red and black cards on the way that will sit on each. Four cells become eight, but only for someone who chose them.",
      score: "The same three parts. Hard and Expert deals can be packed deeper, with par still about thirty.",
      modes: "The attack game: send two suits home and one of your rival's cells is shut for ten seconds. If it held a pair, that hurts.",
    },
    c: {
      title: "Borrow one back", size: "Modest", line: "A card that has gone home can come out again, to be stood on.",
      frames: ["No cells left, and the four is under the five.", "Bring the red six back from home.", "It gives the black five somewhere to go.", "Out comes the four, and they all go back.", "Spades, clubs, hearts.", "Stuck, two moves ago."],
      does: "Drag the top card of a home pile to any column where it fits. It costs a move, and three points until it goes home again.",
      master: "A good player uses it when nothing else is left. A master sends cards home early because they know they can have them back, and has the exact red six in mind three moves before they need it.",
      score: "The same three parts. It adds nothing you must do, so every deal there is now still reaches 200 just as it does today.",
      modes: "In a race it is the move that gets the other player's attention, because your score goes down before it goes up.",
    },
  },
  pick: "a",
  why: "It asks a fresh question four times in every deal, which end, and the answer can be read off the cards by anybody willing to look for five seconds. It also has the nicest finish: the last card of a suit going in between two others. Borrow one back should simply be added whatever you decide. It is a day's work and it changes no deal.",
} satisfies Words;
