import type { Words } from "../words";
export default {
  id: "rummy", name: "Rummy Rush", rank: 4, group: "Cards & Board",
  played: "A perfect run on the Normal deal goes out in nine turns. The table is lovely, but the plan is thin. The app groups the hand for you, the stock is blind, and most turns come down to throwing the card that matches nothing. A blind draw can rescue a bad throw, so good play is hard to tell from luck.",
  ideas: {
    a: {
      title: "Two hands, one throw", size: "Bold", line: "You play two hands at once, and each hand's throw is the other hand's draw.",
      frames: ["Two hands of seven. The top hand has eight and must throw.", "The nine of hearts goes to the middle.", "The bottom hand takes it: seven, eight, nine.", "It throws the jack the top hand wanted.", "The two of diamonds goes the other way and joins a run.", "Both hands out on turn nine. No card was wasted."],
      does: "The hands take turns. Draw from the stock or take the card the other hand just threw, then throw one to the middle.",
      master: "A good player empties one hand, then the other. A master throws gifts: they hold a card two turns until the other hand can use it, and set up chains where three throws in a row all land.",
      score: "Cards in groups 140 (10 each, 14 cards) and turn par 60. Par is the proven line for both hands, so 200 is reachable on every deal.",
      modes: "As a live match it becomes the real game: two people, one hand each, and your throw is what they get.",
    },
    b: {
      title: "Dive the pile", size: "Middle", line: "The thrown cards lie open in a fan. Take one from deep and everything on top comes with it.",
      frames: ["Five throws lie in a fan. The eight of hearts is at the bottom.", "Press it: the whole reach lifts, so you see what you are taking.", "All five cards sweep into the hand.", "Two groups made at once, and five loose cards to get rid of.", "Three turns of shedding, with one queen found on the way.", "Out with ten cards instead of seven."],
      does: "Tap any card in the fan. You take it and all the cards thrown after it, and the one you reached for must join a group at once. Then shed the rest.",
      master: "A good player takes the top card. A master throws cards they mean to come back for, lets the fan grow, and dives when four of the five are useful. Two turns too greedy and the loose cards cost the par.",
      score: "Each grouped card pays 14 up to ten cards (140), and turn par pays 60. Seven cards still go out, for 98 plus par, so the dive is worth real points.",
      modes: "In an attack game, every loose card left in your hand when you go out is dealt into your rival's.",
    },
    c: {
      title: "Three cards ahead", size: "Modest", line: "The next three stock cards are face up. Taking from the pile holds the queue still.",
      frames: ["Nine, four and king are coming, in that order. The pile shows an eight.", "Take the eight. The queue has not moved.", "Now the nine arrives when the run can use it.", "The four of hearts lands a turn later, as planned.", "Out in three, which is the par."],
      does: "Play the same two taps as today, with the next three draws in view.",
      master: "A good player sees one useful card coming. A master uses the pile to stall the queue, so each card arrives on the turn it is needed.",
      score: "Combined cards 140 and turn par 60, as now. Par can be the true shortest line because nothing is hidden.",
      modes: "A race: same queue for everyone, fewest turns wins, then the clock.",
    },
  },
  pick: "b",
  why: "It puts one clear, greedy choice into every turn, it uses cards already on the table, and a five-card dive that pays off is the moment you would show a friend. Three cards ahead is small enough to go in with it.",
  chose: "Counting past seven cards needs a new scoring stamp. I kept the total at 200 and let a seven-card finish still score well, so careful players are not punished.",
} satisfies Words;
