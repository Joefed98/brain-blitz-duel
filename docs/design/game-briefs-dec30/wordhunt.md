# Forage

[#83 of 119](README.md) · Word · `wordhunt`

Trace valuable words while reaching the awkward corners of the board.

**Three pillars**  Adjacency · yield · coverage

**Normal · 200**  Finish 150 · Speed 30 · Coverage 20. Full time bonus by 45 s.

**Estimated edge of 1–5 / 200**  Picking up unlit corners on a valuable route avoids backtracking, but Normal coverage caps at 27 of 36. The solver medians split by only one, 189 to 190.

**In play**  Touching letters support tap or drag. Six letters pay 1.5× and seven double, on top of gold. That jump gives a satisfying find but pulls eyes to the same neighbourhood even after target.

**Keep out**  A loop farming one multiplier.

**Changes in order**

1. Make untouched cells more prominent once qualified.
2. Reject boards where a single gold cluster dominates both halves of the hunt.

[Stage](../../../src/puzzles/wordHunt.tsx) · [Intent](../../../docs/gameplay/games/wordhunt.md) · [Scoring](../../../docs/scoring-standard.md)
