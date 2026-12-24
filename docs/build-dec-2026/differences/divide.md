# The Divide: what is left

Sheets: `docs/design/build-sheets-dec-2026/divide/`. Most visible first.

**Needs a decision (shared code or words):**

1. **The box has the score but not the stored parts, and the shared result line** ("Solved in 63.0 s" or "Round played") instead of the signed one. The server stores the parts. `src/components/roundEnd/boxValues.ts` only reads them for games with an `ARCADE_REVEAL_RENDERERS` entry; that is foundations code, so it is not changed here. `joulz-box-parts.patch` fixes it (tried on real rounds). Until then one plate says "Time" and the others are empty.
2. **Four plates, not five.** The server stores all five signed parts, but the shared box gives a game at most four (`BOX_PARTS_MAX`), so "Speed" is missing and the middle row is two wide plates. The five-plate layout is built (`divideBoxPlates(5)`) and appears by itself if the limit is raised.
3. **The guide still names the gold strip under the board**, which the signed look and the foot rule took away. Suggested: "to steer your spark."

**Settled by a note or by the rules, nothing to do:**

4. Lives top left in their own pill, the claimed per cent in the centre: the brief puts lives top left. Signed: one centred pill.
5. The bottom rail is a soft tube of light with no ruled strip below it: `arcade-fill-check` allows no hard line or dark strip at the foot of the screen.
6. The board, the beacons and the spark's place are the run's own.

**Struck on 24 December, seen on the sheets:** the gold tiles' lit top edges and the wide light from walls and rail; the win's bolts, beam, streaks and stars; each held beacon standing in its own pale light once the board has settled; the cut's and the clock's lightning and stars; brighter unclaimed beacons; "Deep capture chains" for "Deep chains"; the box 8 to 10 px high.

A round that runs out of lives on 150 or more is a win (`scoreOutcome`), and plays the gold finish.
