import type { Words } from "../words";
export default {
  id: "burst", name: "Fission", rank: 44, group: "Retro",
  played: "Clear, tense, and every loss is your own fault, which is how it should be. Splitting to one side is a good skill. What it does not have is a moment. A strong player clears it neatly, one beam at a time, and from outside it looks much the same as an ordinary one. A game called Fission should be able to go off.",
  ideas: {
    a: {
      title: "Chain reaction", size: "Bold", line: "A split throws a spark out to each side, at that height. Any atom of the same size in its way splits too, and throws its own.",
      frames: ["Four blues, all bouncing out of time.", "Now they are nearly level. Fire at the end one.", "It splits, and a spark goes each way.", "The next one goes.", "And the next, and the last.", "Four splits. One beam."],
      does: "Move and fire, as now. Each split sends a spark left and right in a straight line. It dies at the wall, or at an atom of another size.",
      master: "A good player fires when two happen to be level. A master makes them level: the side split sends one half high and one low, so two atoms hit a moment apart will meet at the same height four seconds later.",
      score: "Waves 150 and speed 30 as now. Accuracy 20 becomes Chains 20: three for a pair, five for three, eight for four or more, a wave.",
      modes: "The attack game this was waiting for: each split past the second drops an atom of that size on your rival.",
    },
    b: {
      title: "Leave it standing", size: "Middle", line: "A beam that hits nothing stays up for three seconds, as a wall. Atoms bounce off it.",
      frames: ["Two ringed atoms, loose in half the chamber.", "Miss, on purpose, to the left of them.", "It holds.", "Now they only have that corner to bounce in.", "They were always going to meet.", "Gone, and everything they would have split into."],
      does: "Fire and miss. The beam stays, floor to ceiling. Atoms bounce off both sides and so do you. You cannot fire again until it fades or you tap to drop it.",
      master: "A good player uses it as a shield. A master pens two ringed atoms of one size in a narrow strip and lets them do the work, or stands the beam so that one half of the next split comes straight back.",
      score: "Waves 150, speed 30 as now. The 20 for accuracy becomes Fusions 20: up to four a wave, so a missed beam is no longer a fault.",
      modes: "As a live match in one chamber, your wall is your rival's wall too.",
    },
    c: {
      title: "At the top", size: "Modest", line: "The two halves carry on the way the atom was going. Hit it on the way down and they are thrown down. Hit it at the top, and they hang.",
      frames: ["It is falling. You fire anyway.", "It splits on the way down.", "And both halves come straight at the floor.", "The next one, wait. Right at the top.", "They just hang there.", "All the time in the world to pick them off."],
      does: "Nothing new to press. The halves take the atom's own speed, up or down, as well as the push to each side.",
      master: "A good player waits for the top. A master uses the rest: an atom hit on the way up throws its halves over the crowd, and one hit low sends them out flat along the floor, to come up under the far side.",
      score: "The same three parts. It shows as speed: four calm halves are four quick beams.",
      modes: "A race on the same five waves. A bad hit costs you three seconds, and the other player can see it.",
    },
  },
  pick: "a",
  why: "It is what the name promises, it is one simple rule, and it turns the crowd from a danger into something you are arranging. The first time four go off in a row is the moment the game does not have today. At the top goes well with it, because hanging halves are level halves.",
} satisfies Words;
