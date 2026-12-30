import type { Words } from "../words";
export default {
  id: "cross", name: "Spacewalk", rank: 43, group: "Retro",
  played: "One of the best-looking of the Retro games, and the timetable gave it a plan. But the walking is still one hop at a time across a road, and nothing about it feels like space. You never float. When a bay is open there is a bridge, and then there is nothing to dodge at all. These make the crossing itself the thing you get good at.",
  ideas: {
    a: {
      title: "Push off", size: "Bold", line: "There is no gravity out here. Pull back, let go, and drift straight through everything in one long push.",
      frames: ["On the lower deck, with a crate.", "Pull back, away from where you want to go.", "Let go, and you are out there. No stopping now.", "A tail goes by, just ahead.", "Six rows down. One to go.", "Eight rows in one push, and home."],
      does: "Tap to hop, as now. Pull back and let go to push off in a straight line at a steady drift. You stop when you touch a deck, a bay or the side of a ship. A rocket on the way costs a life.",
      master: "A good player pushes off across two rows. A master sees all eight rows two seconds ahead, and knows that a gap which is shut now is the one that will be open when they get there.",
      score: "Deliveries 50, open bays 85, safe decks 30, clean 15, speed 20, as now. A push that crosses a deck still counts it. In good hands a journey drops from ten seconds to four, so all five open bays come in reach.",
      modes: "A race where both players push off at the same moment and only one of them is right.",
    },
    b: {
      title: "A line of crates", size: "Middle", line: "Take more than one. They trail behind you on a line, and everything that misses you still has to miss them.",
      frames: ["One crate on the line already.", "Two more, off two ships, and up onto the deck.", "The rocket is past you. It is not past them.", "Up through the gap, and the line swings in after.", "Star first.", "Then triangle, then plus. All three."],
      does: "Every ship you ride gives you its crate, up to three. They follow your path a beat behind. A rocket that clips the line takes that crate and any after it. Run along under the bays to drop each one off.",
      master: "A good player carries two. A master picks them up in the order the bays will open, and moves so the line passes through the same gap they did: up, never along, while there is traffic.",
      score: "Deliveries 50 with 10 each. The second crate in one trip adds 6 and the third 12, taken from open bays, which becomes 55, with 30 for full lines.",
      modes: "In a live match on one board you can cut your rival's line by waiting until they have a full one, and pick up what floats free.",
    },
    c: {
      title: "Hitch a ride", size: "Modest", line: "A rocket hits you if you walk into it. Jump on its back and it takes you along.",
      frames: ["Here comes the pink one.", "Hop as it passes, onto the back.", "It carries you right across.", "Onto the orange one, going the other way.", "Which brings you back again.", "And off, just where you wanted to be."],
      does: "A hop that lands on the middle of a rocket is a ride. Land on the nose or the flame and it is a life, as now. Hop off whenever you like.",
      master: "A good player hops on when a rocket happens to be there. A master waits on the deck for the one that is going to their bay, and never walks sideways.",
      score: "The same parts. Clean deliveries 15 becomes Rides 15, with one for each rocket ridden, up to fifteen.",
      modes: "As a live match, there is room for one on each rocket.",
    },
  },
  pick: "a",
  why: "It is the one that makes it a spacewalk. The two seconds in which you have let go and cannot do anything about it are the best thing I have drawn for this game, and it is a skill you can feel yourself getting: first two rows, then four, then all eight. Hitch a ride would go in beside it with very little trouble.",
} satisfies Words;
