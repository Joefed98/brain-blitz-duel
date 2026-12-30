import type { Words } from "../words";
export default {
  id: "flail", name: "Flail", rank: 27, group: "Retro", practice: true,
  played: "The weight on the end of the chain is the right idea, and the arena is the best-looking floor in Retro. But a steady circle with the thumb looks enough for most of a wave. There is little reason to aim the ball, only to keep it going round. The swing is good; it needs to lead somewhere.",
  ideas: {
    a: {
      title: "Let go", size: "Bold", line: "Lift your thumb and the ball flies off the way it was going. Put it down again and the ball comes home, through anything between you.",
      frames: ["Swing up to speed.", "Lift the thumb as the ball points where you want it.", "It goes straight through the line.", "Empty-handed now. Get to the other side of them.", "Thumb down: it comes back to you.", "Three more on the way home."],
      does: "Drag to fly and swing, as now. Lift to let go. The ball flies in a straight line and sticks where it lands. Touch to call it back.",
      master: "A good player throws at what is in front. A master is thinking about the second line: they throw past the wave, fly round it with nothing to protect them, and call the ball back through its middle.",
      score: "Wrecks 130, big swings 30, shields 20, speed 20. A throw and its return count as one swing, so a six-wreck throw is worth what a six-wreck circle is, and is far quicker.",
      modes: "In a live match, two ships in one arena. While your ball is away you are the target, and so is it: they can knock it off its line.",
    },
    b: {
      title: "The lasso", size: "Middle", line: "Fly round a big one and the chain wraps it. Now that is your ball.",
      frames: ["An armoured hulk the ball only bounces off.", "Fly round it. The chain takes a turn.", "One and a half turns and it bites.", "Swing. It is slow, then it isn't.", "Right through the wave coming in.", "It breaks on the last of them and takes everything near it."],
      does: "Circle anything big closely enough to wrap the chain round it. It is yours to swing until it breaks, on the third hard hit.",
      master: "A good player ropes a hulk when there is space. A master ropes it in the middle of a wave, because the turn that wraps the chain also takes them out of the way, and has the weight moving before the next lot arrive.",
      score: "Wrecks made with a hulk count double towards big swings. The hulk itself is worth more swung than cracked open.",
      modes: "In an attack game, a hulk that breaks over the top edge lands in your rival's arena, whole.",
    },
    c: {
      title: "Grow and shed", size: "Modest", line: "Wreckage sticks to the ball. It gets bigger and slower, until you snap it back and it all flies off.",
      frames: ["A plain ball.", "Two wrecks are stuck to it.", "Four. It is wide and heavy now.", "They are all round you.", "Snap the other way.", "Everything on it goes out like shot."],
      does: "Hit things and the pieces stay on. A heavy ball sweeps wider but takes longer to turn. A hard change of direction throws the lot, evenly round the ball.",
      master: "A good player sheds when surrounded. A master carries the most they can still control, and snaps at the point in the swing where the ball, not the ship, is at the middle of the crowd.",
      score: "A shed that wrecks four or more counts as a big swing, and there are five of those to be had.",
      modes: "A race on the same waves: carrying more is faster, and one mistake is slower than never carrying at all.",
    },
  },
  pick: "a",
  why: "It turns a circle into an aimed shot with a way back, and it uses the one thing the thumb was not doing, which is leaving the screen. It is also the cure for the lazy circle, because nothing you do by going round is as quick. This is the version I would bring out of Practice.",
  chose: "A lifted thumb means something new here. Someone who lifts by accident throws the ball away, so it would need a quarter of a second's grace.",
} satisfies Words;
