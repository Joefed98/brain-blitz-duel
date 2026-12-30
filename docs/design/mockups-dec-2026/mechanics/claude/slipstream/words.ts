import type { Words } from "../_rig/sheet";
export default {
  rank: 22,
  shelf: "Sports",
  today: "Three laps, five riders ahead, and a tank to fill in their shelter. The riding feels fast and the banking looks superb. But most of the race is sitting behind a wheel with nothing to do until the last bend, and the pull of a slipstream is hard to feel.",
  ideas: [
    {
      id: "a", size: "Bold", name: "The hand-sling",
      line: "Your team-mate races while you rest up the banking. Drop down, take their hand and be thrown into the race.",
      captions: ["You rest high, your partner races", "Swipe down and drop to meet them", "Press as you draw level: hands meet", "Let go at the top of the swing", "You go, they swing up to rest", "Round the outside of the line"],
      does: "One of you races and one fills the tank up by the fence. Swipe down to come together, hold to take the hand, let go to be slung. Then you are the one in the race.",
      master: "Times the drop so that the hands meet as the bend ends, and lets go on the very last bit of the swing, straight at a gap in the line.",
      score: "Race 150 and finish time 50, as today. The sling pays nothing by itself: it is speed, and speed wins the 50. Each race keeps a proved plan that beats the fastest rival.",
      modes: "Live match: two teams of two on one track, both dropping and slinging, first team over the line.",
      unsure: "Real Madison pairs may swap at any time. I would allow a swap once every half lap, so there is a choice of about five and never a scramble. The partner wears number 5’s suit in our gold.",
    },
    {
      id: "b", size: "Middle", name: "Pull them up the track",
      line: "Ride up beside a rival and push them wide. Then drop down inside and leave them at the fence.",
      captions: ["Tuck in behind", "Swipe up: come up on the inside", "They have nowhere to go but up", "Swipe down: drop off the banking", "The height turns into speed", "Clear, and on to the next wheel"],
      does: "While you are at a rival’s hip on the inside, they have to climb as you climb. Swipe down and you fall off the banking with all that height as speed. They are left at the top with none.",
      master: "Takes a rival up just before the bend ends, so that the drop runs out onto the straight, and picks the one whose wheel everybody else is following.",
      score: "Race 150 and finish time 50, as today. The climb costs energy and the drop gives speed, so the move only pays when it is timed. The proved plans would be made again with it in.",
      modes: "Live match: this is the real sprint duel, two riders, each trying to be the one on the inside.",
    },
    {
      id: "c", size: "Modest", name: "Half a wheel",
      line: "The closer you sit to the wheel in front, the harder the pull. Touch it and you wobble.",
      captions: ["Hold to close the gap", "The air thickens as you creep up", "Too close: the wheels touch", "A hand’s width off, the tank races up", "Swing out with a full tank", "Past two of them, two more in reach"],
      does: "Hold to creep up, let go to drift back. The tank fills slowly at a bike’s length and very fast at half a wheel. A touch costs you the pull and a moment to steady the bike.",
      master: "Hangs at half a wheel through the bends, where the rider in front eases a little each time, and fills the tank in half the distance.",
      score: "Race 150 and finish time 50, as today. Anyone can still fill the tank from further back, so the 200 stays open. Riding close only gets you there sooner.",
      modes: "Race: the same five riders for both, and the gap you dared to hold is what splits you.",
    },
  ],
  pick: "a",
  why: "I know of no phone game with a hand-sling in it, and one look at it explains it. It also mends the quiet middle of the race: there is always a next change to line up. Half a wheel is the least work and would make today’s slipstream something you can feel, so I would do it whichever of the others you choose.",
} satisfies Words;
