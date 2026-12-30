import type { Words } from "../words";
export default {
  id: "breaker", name: "Breaker", rank: 39, group: "Retro",
  played: "It looks great, and a charged ball going clean through five bricks is a treat to watch. But the charge is earned by standing still, which is a strange thing to ask of a hand. The wall is also only ever chipped at, one brick after the next. The wall should come down, and the hand should have done something.",
  ideas: {
    a: {
      title: "Bring down the wall", size: "Bold", line: "The wall hangs from the ceiling. Cut what is holding a piece up, and the whole piece falls.",
      frames: ["All of that is hanging from one yellow brick.", "Up the side, and in over the top.", "That was the brick.", "Thirty-odd bricks, on their way down.", "Get out from under it.", "Now the ball."],
      does: "Bat and ball as now. Any bricks no longer joined to the ceiling, by way of other bricks, drop together. They count when they hit the floor. If they land on your bat it is knocked out for a second.",
      master: "A good player hits what is in front of them. A master looks for the necks in the wall, sends the ball up the side for one, and has already picked which side of the bat to be on when it falls and where the ball will be then.",
      score: "Bricks 100 and wall 20 as now. Charged hits become Falls 60: five for a piece of six bricks or more, up to fifteen for a piece of twenty-five. Speed 20.",
      modes: "The best attack game of the lot: the piece you drop comes off the top of your rival's screen, in one lump, as new wall.",
    },
    b: {
      title: "Bend it", size: "Middle", line: "Move the bat as the ball meets it and the ball comes off spinning. It curves all the way up.",
      frames: ["The good bricks are behind a tough row.", "A quick slide to the right, just as it lands.", "It leaves to the right, and starts to come back.", "Round the end of the wall.", "In behind it.", "And now it cannot get out."],
      does: "Slide the bat fast through the ball. The faster the slide at the moment they meet, the more it bends, towards the way it was sent from. The spin wears off at the first brick.",
      master: "A good player bends it to save a bad angle. A master sends it wide on purpose, with the wall and the curve worked out together, to come in round an end that a straight ball cannot reach.",
      score: "The same parts. A bent ball that gets behind the wall takes six to ten bricks a trip, against one or two from underneath, so it is the way to the 20 for speed.",
      modes: "As a live match, bat against bat with the wall between you, the bent ball is the one you cannot read.",
    },
    c: {
      title: "Strike it", size: "Modest", line: "No more standing still. Tap as the ball touches the bat and you hit it back.",
      frames: ["Here it comes.", "Wait.", "Now.", "A clean hit is a charged ball.", "Six bricks deep.", "And you have to do it again."],
      does: "Tap just as the ball meets the bat. Within a tenth of a second it leaves charged. Tap too soon and the bat is still coming down when the ball arrives, and it drops off it slowly.",
      master: "A good player strikes when the ball is falling straight. A master strikes on the move, and chooses not to when a plain return would set up a better line for the next one.",
      score: "The same four parts, with charged hits 60 now earned by timing. Three clean strikes in a row make the third go through eight.",
      modes: "A race on one wall, where you can hear the other player's strikes.",
    },
  },
  pick: "a",
  why: "The slab coming down is the thing you would show a friend, and it turns a game about not missing into one about looking at the wall and thinking. Strike it is a small change that I would make at the same time, because waiting to charge is the one dull thing in the game now.",
  chose: "I left out the game's own CHARGED word in these pictures, so nothing covers the move.",
} satisfies Words;
