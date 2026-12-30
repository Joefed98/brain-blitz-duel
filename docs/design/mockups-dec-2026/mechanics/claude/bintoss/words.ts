import type { Words } from "../_rig/sheet";
export default {
  rank: 50,
  shelf: "Sports",
  today: "Ten throws, each at a fresh set-up. Tap what you mean to bounce off, then flick. The flick feels right and a called bank is a joy, but each throw stands alone: the room is swept clean every time and nothing you do carries on to the next one.",
  ideas: [
    {
      id: "a", size: "Bold", name: "Knock the room over",
      line: "What you hit falls, and stays where it fell. It is the ramp or the wall for your next throw.",
      captions: ["The board stands in the way", "Hit it high", "Over it goes, onto the lip of the bin", "Now it is a ramp: roll one up", "Over the top and in", "A box comes down and shuts that side"],
      does: "Flick as today. Hit a thing near its top and it tips the way the paper was going, then stays there. One room lasts all ten throws.",
      master: "Spends the first throw building: puts the board against the bin, then uses the same ramp three times before knocking anything else.",
      score: "Baskets 200, as today. A basket off a fallen thing pays as a called bank, and off two of them it pays the full 25. Eight of those make 200, so two throws can go on building.",
      modes: "Live match: one room between two, turn about. Build a ramp and your rival may use it first, so knock it flat again.",
      unsure: "The paper is far heavier here than real paper. I chose that because the fun is in the falling. Things only ever tip one of four ways, so you can read the result before you throw.",
    },
    {
      id: "b", size: "Middle", name: "Make it a plane",
      line: "Hold the ball to fold it into a paper plane, and fly it where a ball can never go.",
      captions: ["A table over it, a box in front", "Hold, and it folds itself", "Flick with a curve: out wide it goes", "It banks round behind the box", "In under the table top", "Nose down in the bin"],
      does: "A quick flick throws a ball as ever. Hold first and you have a plane: the bend in your flick is the bend in its flight.",
      master: "Sees which throws want a plane before touching the paper, and flies it round two things with one long bend.",
      score: "Baskets 200, as today. A basket by plane pays the same as a called bank, and every set-up is checked to have a ball route or a plane route that a person can flick.",
      modes: "Race: the same ten set-ups for both, and the choice of ball or plane is where you win time.",
      unsure: "The low table is new. I made it from the wood and steel of the game’s own stools.",
    },
    {
      id: "c", size: "Modest", name: "Set the lamp swinging",
      line: "Hit the hanging lamp and it swings. Throw past it when it is out, or let it bat one in.",
      captions: ["The lamp hangs in your way", "Hit it", "Away it swings, light and all", "Throw while it is out of the way", "Or meet it coming back", "Batted down into the bin"],
      does: "The lamp swings for as long as you keep it going, slower each time. Its light sweeps the floor, so you can feel the beat of it before you throw.",
      master: "Lets go before the lamp has left, so the paper gets there just as the way opens. Then uses the lamp on its way back.",
      score: "Baskets 200, as today. The lamp is one more thing to call: off the lamp pays as a called bank, past it pays as a straight throw. The other routes stay open.",
      modes: "Attack: three baskets in a row give your rival’s lamp a shove.",
    },
  ],
  pick: "a",
  why: "It turns ten separate throws into one story that you build. Every miss leaves something behind, so there is always a reason for one more go, and no two players will end with the same room. The lamp is the least work, adds timing to a game that has little, and could hang in that same room.",
} satisfies Words;
