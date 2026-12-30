import type { Words } from "../words";
export default {
  id: "tripeaks", name: "Summit", rank: 47, group: "Cards & Board",
  played: "Quick, pretty, and the parked card was a very good addition. But most turns there is one card that goes, and I tap it. When there are two, it is hard to tell which was better, and I seldom found out. A plan needs more than one place to put things.",
  ideas: {
    a: {
      title: "Two ropes", size: "Bold", line: "Two piles to play to, not one. Every card can go on either, if it fits.",
      frames: ["One rope at seven. One at the queen.", "Eight on the left.", "Jack on the right. Both peaks are open now.", "One rope climbs while the other comes down.", "Whichever has the gap takes the card.", "All three peaks, without touching the stock."],
      does: "Tap a card and it goes on the rope it fits. If it fits both, drag it to the one you want. A stock card goes on either rope, your choice. The two ropes replace the parking place.",
      master: "A good player keeps both ropes moving. A master keeps them apart: one high, one low, so that nearly every rank fits somewhere, and only lets them meet when they can see the next four cards.",
      score: "Cards cleared 140, longest run 30 (a run is unbroken while either rope takes a card, full at sixteen), stock par 30.",
      modes: "As a live match on one set of peaks, each player has a rope, and you can see exactly which card your rival is about to need.",
    },
    b: {
      title: "Plant a flag", size: "Middle", line: "Reach the top of a peak and you win its flag. Plant it on your pile and any card will go on next.",
      frames: ["One card left on the first peak.", "It is yours, and so is the flag.", "Nothing on the table fits an eight. So bring the flag down.", "Now all of them do.", "The two was the right one. Three, four, five, six.", "Both other peaks, and two flags still flying."],
      does: "Clear the top card of a peak and a flag stands there. Drag it to the pile at any time and the next card can be anything on the table. It replaces the parking place.",
      master: "A good player spends it when stuck. A master goes for one peak early to have a flag in hand, looks at the whole table for the longest chain hidden in it, and spends the flag to start that.",
      score: "Cards 140, longest run 25, stock par 20, and 5 for each flag still standing at the end, 15. Every deal is chosen so that three can stand.",
      modes: "In an attack game you can plant your flag on your rival's pile, and choose the card it stops at.",
    },
    c: {
      title: "Straight up", size: "Modest", line: "Keep going the same way and the cards climb. Every step is worth more than the last. Turn round, and you start again.",
      frames: ["Four on the pile. A five and a three both fit.", "Five. That is a climb begun.", "Six, seven.", "Eight, nine, and it is getting high.", "Ten, jack.", "Queen. Eight steps, all one way."],
      does: "Play as now. Cards going one way stand up as a stair beside the stock. Turning back is allowed and does not break the run, but the stair folds down.",
      master: "A good player follows the stair as far as it goes. A master turns back early, on purpose, to pick up three low cards that would have been stranded, and then climbs from the bottom with everything open.",
      score: "Cards 140, stock par 30, and the longest run's 30 becomes Climb: the tallest stair, full at eight steps.",
      modes: "A race on the same peaks, with the other player's stair rising at the edge of the table.",
    },
  },
  pick: "a",
  why: "It doubles the choices without adding a rule. The question stops being what fits and becomes what do I want each rope to need next, and that is a real plan. Plant a flag is a close second, and has the better moment, so if the two ropes turn out to make it too easy to clear, that is the one.",
} satisfies Words;
