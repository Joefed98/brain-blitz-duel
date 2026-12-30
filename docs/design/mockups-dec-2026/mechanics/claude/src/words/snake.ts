import type { Words } from "../words";
export default {
  id: "snake", name: "Meteor", rank: 7, group: "Retro",
  played: "It looks superb and it moves well. Closing a loop is the right signature move, but it hardly matters: a loop pays one extra point a star, so eating stars one by one is nearly as good. On the perfect run most stars are simply eaten, and the loop is used to get rid of tail. The best move in the game should be the best way to score.",
  ideas: {
    a: {
      title: "Throw the loop", size: "Bold", line: "Close a loop and it flies off the way you were heading, sweeping up every star in its path.",
      frames: ["Three stars low down, a long row of them above.", "Draw a box round the three.", "Close it heading up. The ring lifts off.", "It flies up the board and takes what it passes over.", "Six stars and the gold one, while you are already elsewhere.", "It bursts on the rock and takes the rock with it."],
      does: "Close a loop as now. The ring keeps going in the direction you closed it, takes each star inside or under it, and breaks on the first rock.",
      master: "A good player encloses the nearest stars. A master picks the width of the box and the side they close it on, so one ring clears a whole column, opens a rock, and leaves them facing the next group.",
      score: "A star eaten pays 3, a star caught by a ring pays 6, gold 5 or 12. The 200 is set so eating alone tops out near 120. The solver throws rings on every deal to prove the rest.",
      modes: "On one board, your ring cuts straight through a rival's tail. That is a whole game mode by itself.",
    },
    b: {
      title: "Light the fuse", size: "Middle", line: "Swipe forward and the end of your tail catches fire. The flame runs up the tail towards you, eating the stars beside it.",
      frames: ["A long tail laid past nine stars, and now it is in the way.", "Swipe forward: the far end lights.", "The flame is nearly three times your speed.", "Every star beside the tail goes up in turn.", "It is one screen behind. Start the loop that will cut it off.", "Crossed. The flame dies at the gap and the board is clear."],
      does: "Lay tail beside stars without eating them, then swipe the way you are already going to light it. Close a loop to cut the fuse before the flame reaches your head. If it catches you, that is a crash.",
      master: "A good player lights a short tail and gets away. A master lays sixty squares past every star on the board, lights it with the loop already planned, and cuts it with two squares to spare.",
      score: "A burnt star pays double, and one more for every ten squares the flame has run. Eating stays worth the plain price.",
      modes: "In an attack game, a fuse of forty or more sends a line of dark beads across your rival's board.",
    },
    c: {
      title: "Cage the wanderer", size: "Modest", line: "A bright ice comet crosses the board and bounces off your tail. Shut it in a loop.",
      frames: ["It comes in from the right, fast and straight.", "It bounces off your tail, so the tail is a wall.", "Turn above it.", "It rattles about inside while you close the gap.", "One square left.", "Caught."],
      does: "Play as now. Twice a round the wanderer comes in on a path everyone gets. It goes in straight lines and bounces off tail, rocks and edges. A closed loop around it takes it.",
      master: "A good player chases it. A master reads two bounces ahead, leaves a pocket for it to fly into and shuts the door. The tighter the cage, the more it pays.",
      score: "Two wanderers at 25 each, up to 10 of that for a tight cage. Stars and gold make up the other 150.",
      modes: "In a live match both players' tails are walls, so you can bounce it out of their cage and into yours.",
    },
  },
  pick: "a",
  why: "The loop is already the thing people remember. This makes it the thing they win with, and it adds aim to a game that had none. You feel it the first time by accident and then spend a month learning to do it on purpose. The wanderer would sit well on top of it.",
  chose: "Star values change in A and B, so both need a new stamp. The speeds drawn are a starting guess.",
} satisfies Words;
