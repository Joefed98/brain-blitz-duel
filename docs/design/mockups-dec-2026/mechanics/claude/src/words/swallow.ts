import type { Words } from "../words";
export default {
  id: "swallow", name: "Swallow the Sun", rank: 11, group: "Retro", practice: true,
  played: "One of the best-looking games in the app, and the idea is right: you are small, everything else is not. Skimming the edge of a bigger world is the good part. But six skims are all that count, a closer one is worth no more, and the rest is drifting about eating what fits. There is no move to be proud of until the sun itself.",
  ideas: {
    a: {
      title: "The sling", size: "Bold", line: "A small world caught at the right speed goes into orbit round you. Let it go and it becomes a shot.",
      frames: ["A rock comes past, too fast to fall in.", "Match its speed and it stays, circling you.", "A giant ahead, far too big to eat.", "Tap as the rock swings to the front.", "It hits and the giant comes apart.", "Eat the pieces. You are half as big again."],
      does: "Steer as now. A rock that passes at about your speed is caught, up to three at once. Tap to let go of the leading one: it leaves along its curve.",
      master: "A good player throws one rock at the nearest world. A master holds three, keeps moving, and lets each go at a different point of the turn so one pass breaks three giants. The angle comes from your eye, with nothing drawn to help.",
      score: "Worlds 80, the sun 50 and speed 30 stay. Skims become skims and shots, 40 between them, and a big world broken early is worth more in size than any skim.",
      modes: "In a live match you are both on the same map, and a slung rock knocks a third off a rival's size. They can eat what falls out.",
    },
    b: {
      title: "The jet", size: "Middle", line: "Flick, and you burn some of yourself to leap away. The blast goes out behind you, straight through whatever is there.",
      frames: ["A gas giant fills the way.", "Come right up under it.", "Flick down. The jet goes up through it.", "You are smaller and far away. The giant is in shreds.", "Come back through the debris.", "All of it is yours, and now so is the giant."],
      does: "Flick to jet. It costs a quarter of your size, throws you the way you flicked, and strips a lane through anything behind you.",
      master: "A good player uses it to escape. A master turns their back on the world they want, burns the least they can, and has eaten the cost back before the giant's own pull gathers the dust.",
      score: "Nothing new to count. It is speed: the 30 points for time are hard to reach without at least two good jets.",
      modes: "In an attack game, what your jet strips and you fail to eat rains into your rival's sky as fast rocks.",
    },
    c: {
      title: "Thread the pair", size: "Modest", line: "Two big worlds circle each other. Fly between them and you skim both at once.",
      frames: ["A pair, turning slowly.", "Wait for the gap to come round.", "Through the middle: two streams at once.", "Out the far side. They are lighter now and falling together.", "They meet behind you.", "Turn round and clear up."],
      does: "Steer through the gap between a pair when it opens your way. Both lose light to you. Take enough and they fall into each other.",
      master: "A good player waits for the widest gap. A master goes in early and curves with the turn, staying between them for half a circle and coming out twice the size.",
      score: "A thread counts as three of the six skims, and pays more the longer you stay in. A closer skim should also pay more everywhere.",
      modes: "A race: the same three pairs for everyone, and the first through each one gets the pieces.",
    },
  },
  pick: "a",
  why: "It gives a gentle game a shot to master, and it costs no buttons. Catching, carrying and letting go each take a different kind of skill, and the giant breaking is the picture people will send to a friend. The threaded pair is a good second course for the harder levels.",
  chose: "Codex asks for clearer edges on the skim. I agree, and drew the ideas on today's picture. The game is Practice only now; the sling is what I would bring it back with.",
} satisfies Words;
