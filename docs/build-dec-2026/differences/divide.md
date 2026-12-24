# The Divide: what is left

Sheets: `docs/design/build-sheets-dec-2026/divide/`. Most visible first.

**Needs a decision:**

1. **Four plates, not five.** The server stores all five signed parts, but the shared box gives a game at most four (`BOX_PARTS_MAX` in `src/components/roundEnd/boxValues.ts`), so "Speed" is missing and the middle row is two wide plates. The five-plate layout is built (`divideBoxPlates(5)`) and appears by itself if the limit is raised. Joe said yes on 24 December: the foundations raise the limit, then this game adds "Speed" to its `boxParts` (`src/puzzles/divide.tsx`). Tried in a scratch copy with the limit at five: it matches the signed box, smallest text 12 px, nothing cut.

**Settled by a note or by the rules, nothing to do:**

3. Lives top left in their own pill, the claimed per cent in the centre: the brief puts lives top left. Signed: one centred pill.
4. The bottom rail is a soft tube of light with no ruled strip below it: `arcade-fill-check` allows no hard line or dark strip at the foot of the screen.
5. The board, the beacons and the spark's place are the run's own.

**Struck on 24 December, seen on the sheets:** the gold tiles' lit top edges and the wide light from walls and rail; the win's bolts, beam, streaks and stars; each held beacon standing in its own pale light once the board has settled; the cut's and the clock's lightning and stars; brighter unclaimed beacons; "Deep capture chains" for "Deep chains"; the box 8 to 10 px high; the stored parts on their plates and the signed result lines. The guide no longer names the strip under the board (Joe, 24 December).

A round that runs out of lives on 150 or more is a win (`scoreOutcome`), and plays the gold finish.
