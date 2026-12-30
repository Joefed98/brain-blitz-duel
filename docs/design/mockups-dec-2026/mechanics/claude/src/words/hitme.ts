import type { Words } from "../words";
export default {
  id: "hitme", name: "Hit Me", rank: 28, group: "Cards & Board", practice: true,
  played: "A lovely idea that everyone already half knows: twenty-one, with guns. The big shot at exactly 21 feels great. But each card is its own small sum, played on whichever gun it fits, and most of the time only one gun does fit. There is nothing to build towards, so there is not much to plan.",
  ideas: {
    a: {
      title: "Broadside", size: "Bold", line: "The hands add up. So does the row. Make the four front cards come to 21 and all the guns fire as one.",
      frames: ["Five, three and a jack in front.", "The six goes on the jack: a poor 16, on purpose.", "Five, three, six. A seven is what is wanted.", "Twenty-one, right across the table.", "The broadside goes up all four lanes.", "An empty sky, and a ten and a jack already dealt to start again."],
      does: "Flick cards to guns, as now. If the last card on each of the four guns adds up to 21, those four cards fire as one shot up every lane.",
      master: "A good player notices a broadside when it is one card away. A master builds the row and the columns together, so that the card that finishes the row leaves a ten on two guns, ready for the next pair of twenty-ones.",
      score: "Ships 90, twenty-ones 90, unhurt 20. A broadside counts as a twenty-one for everything it hits. The deal is checked so there are at least two on offer and 200 never needs one.",
      modes: "In an attack game your broadside carries on off the top of the screen, and four ships come down on your rival, one in each lane.",
    },
    b: {
      title: "Split the pair", size: "Middle", line: "Two eights are the worst hand at the table. Pull them apart and they are two good ones.",
      frames: ["Sixteen. Anything over a five loses it.", "Swipe: one eight slides across to the next gun.", "Two fresh hands. A three makes eleven.", "A king on eleven. Fire.", "Now the other eight. Two, then a jack: 20.", "Both lanes clear from one bad hand."],
      does: "Two cards of the same rank on one gun can be swiped apart, onto an empty gun beside it.",
      master: "A good player splits to get out of trouble. A master builds the pair on purpose next door to a lane that is about to fill, because a split is the only way to put a card where the deck did not send it.",
      score: "Same parts. A twenty-one made from a split hand counts for one ship more than it hits.",
      modes: "A race on the same pack: both players see the same eights, and one of them splits.",
    },
    c: {
      title: "Up your sleeve", size: "Modest", line: "One card can go up your sleeve. Take it out when it is worth twenty-one.",
      frames: ["An ace, and nowhere good to put it.", "Up the sleeve it goes.", "Play on. Lane four is filling.", "A king comes. That is what the ace was for.", "Out of the sleeve.", "A two-card twenty-one: the big gun, and all the others too."],
      does: "Drag the card in hand to your cuff to keep it. Drag it out to any gun, any time. It holds one.",
      master: "A good player hides an ace and waits. A master knows how many tens are left in the pack, so they know whether to wait at all, and keeps a five or a six when that is the card the table is short of.",
      score: "Same parts. It makes the two-card twenty-one, the best shot in the game, something you set up and not something you are dealt.",
      modes: "In a live match on one pack, the card up your sleeve is one your rival cannot have.",
    },
  },
  pick: "a",
  why: "One extra line to add up, and every card now has two jobs. It is the same step that makes a crossword harder than a list of words. It also gives the game its big picture: four guns firing as one.",
  chose: "I left out betting on a hand. It would read as gambling, which the adviser note in the master plan asks us to be careful with.",
} satisfies Words;
