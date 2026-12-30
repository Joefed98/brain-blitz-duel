# Codebreaker

[#117 of 119](README.md) · Logic · `codebreaker`

Spend guesses to split the remaining possible codes as evenly as possible.

**Three pillars**  Elimination · experiment design · recall

**Normal · 200**  Finish 150 · Speed 30 · Tries 20. Full time bonus by 30 s.

**Estimated edge of 4–10 / 200**  The sample target was three paid guesses out of six. Finding the code on four instead of five saves about 6.7 points. A lucky guess can still beat the better probe.

**In play**  Tap colours then Check. The two free rows sit above the active line, with clear position hits and misplaced colours. Keeping track of repeated hues across several intervening guesses taxes memory unnecessarily.

**Keep out**  A lottery of favourite colours.

**Changes in order**

1. Let a player mark ruled-out colours locally.
2. Balance seeds by uncertainty remaining after the free rows.

[Stage](../../../src/puzzles/codebreaker.tsx) · [Intent](../../../docs/gameplay/games/codebreaker.md) · [Scoring](../../../docs/scoring-standard.md)
