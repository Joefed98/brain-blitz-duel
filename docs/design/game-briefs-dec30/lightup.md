# Lamplighter

[#89 of 119](README.md) · Logic · `lightup`

Place and orient lamps to cover every corridor without mutual glare.

**Three pillars**  Sightlines · exclusion · orientation

**Normal · 200**  Finish 150 · Speed 30 · Clean board 20. Full time bonus by 45 s.

**Estimated edge of 4–10 / 200**  Using one corner lamp to cover two hard lanes avoids a speculative placement. A wrong square left in play costs five, even if repaired later.

**In play**  Straight light stops at walls. Tapping a corner lamp rotates its two rays. Temporary glare during rotation is hard to distinguish from the final committed conflict.

**Keep out**  A switchboard solved by random cycling.

**Changes in order**

1. Preview direction while held and commit on release.
2. Mark precisely which two bulbs see each other after conflict.

[Stage](../../../src/puzzles/lightUp.tsx) · [Intent](../../../docs/gameplay/games/lightup.md) · [Scoring](../../../docs/scoring-standard.md)
