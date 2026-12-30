# Ball Tracker

[#71 of 119](README.md) · Logic · `balltrack`

Preset flipping paddles so an ordered stream of marbles finds its cups.

**Three pillars**  Parity · sequence memory · economy

**Normal · 200**  Finish 150 · Speed 30 · Changes 20. Full time bonus by 30 s.

**Estimated edge of 5–10 / 200**  At par two in the five-marble example, a third change halves the 20 bonus. Predicting the second visit to a paddle can save ten points and a full playback.

**In play**  Tap to set, then Go locks the paddles. Watching one marble flip the next decision is clear. By the first wrong cup it is difficult to reconstruct the earlier branch that caused it.

**Keep out**  A live steering game.

**Changes in order**

1. Offer a step-through of the failed run under the same clock.
2. Use more shared junctions where two correct routes diverge on visit three.

[Stage](../../../src/puzzles/ballTrack.tsx) · [Intent](../../../docs/gameplay/games/balltrack.md) · [Rules](../../../docs/arcade-standard/balltrack.md) · [Scoring](../../../docs/scoring-standard.md)
