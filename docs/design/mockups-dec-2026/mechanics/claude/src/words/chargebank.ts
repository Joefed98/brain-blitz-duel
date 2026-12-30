import type { Words } from "../words";
export default {
  id: "chargebank", name: "Charge & Bank", rank: 13, group: "Joulz",
  played: "The machine is gorgeous and the timing press is satisfying. But the greed runs out. The arrows tell you whether a surge is real, so once you can read them the risky choice is nearly always the same: ignore the false ones, bank on the third light of the real ones. You are never tempted to do something stupid and brave.",
  ideas: {
    a: {
      title: "Catch the surge", size: "Bold", line: "Don't bank. Let the surge come, and hit Charge at the instant it lands.",
      frames: ["A real one. The first light is on.", "Third light. A sensible player banks here.", "It breaks: the bolts run down both rails.", "Charge, on the very moment they meet.", "Caught. The dial turns gold and is worth half as much again.", "Now bank it."],
      does: "When a real surge breaks, the bolts race down the rails to the Charge pad. Press as they meet and the surge goes into the dial. A tenth of a second out and everything on the dial is gone.",
      master: "A good player banks at the third light, every time. A master knows the length of the run by heart, tops the dial up through all three lights, and catches it. The best go for two in a row without banking between.",
      score: "The score is still what you have banked against the deal's target. A catch adds half again. The target stays reachable on safe banks alone with near-perfect timing; two catches give you room for mistakes.",
      modes: "In an attack game, a surge you catch is sent on to your rival with half the warning.",
    },
    b: {
      title: "Wind it up", size: "Middle", line: "Hold Charge and it winds, one turn a beat. Let go on the beat and it all goes in at once.",
      frames: ["Tapping is steady: 600 a beat.", "Hold instead. The first turn winds on.", "Two turns, three. Bank is locked while you hold.", "Five turns, and the second light is on.", "Let go on the mark: 4,800 in one hit.", "Bank with the window nearly shut."],
      does: "Tap for 600 as now, or hold to wind. Each beat adds a turn and each turn is worth more than the last, up to five. Let go off the beat and the coil slips: nothing.",
      master: "A good player winds in the quiet. A master winds into a warning, because they know five turns end one beat before the surge lands, and they trust it.",
      score: "Five turns pay 4,800 against 3,000 for five taps. The same target, so 200 comes from choosing when to wind, not from a new counter.",
      modes: "As a race: rivals see your coil winding on the big screen, and can guess when you cannot bank.",
    },
    c: {
      title: "Bank a slice", size: "Modest", line: "A tap on Bank takes a third and leaves the rest running at the same multiplier.",
      frames: ["8,032 on the dial, at ×3.", "Tap Bank: a third comes off, safe.", "The rest never stopped. Still climbing.", "Another slice under the third light.", "It was a false alarm. ×5 now and still running.", "Hold Bank to take everything."],
      does: "Tap Bank for a third. Hold it for all of it. A slice keeps the multiplier; a full bank resets it, as now.",
      master: "A good player slices at every light. A master takes one slice at the moment that covers the loss, then rides the rest to six times.",
      score: "Same target. A slice gets no clutch bonus, so the full bank on the last light is still the big one.",
      modes: "In a live match, both players feed from one dial. Every slice you take is one they can't.",
    },
  },
  pick: "a",
  why: "This is a game about nerve, and it should have one move that takes nerve every single time. Everybody will understand it the first time they see somebody do it. Bank a slice is worth adding whatever else happens, because it makes the middle of each run a choice.",
  chose: "I dropped speeding up the beat as a reward, because the beat already speeds up through the round.",
} satisfies Words;
