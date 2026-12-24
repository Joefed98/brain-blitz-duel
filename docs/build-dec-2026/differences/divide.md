# The Divide: what is left

Sheets: `docs/design/build-sheets-dec-2026/divide/`. Most visible first.

1. **The box has the score but not the stored parts, and the shared result line** ("Solved in 93.0 s" or "Round played") instead of the signed one. The server stores the parts; `src/components/roundEnd/boxValues.ts` only reads them for games with an `ARCADE_REVEAL_RENDERERS` entry. Foundations code, so not changed here. `docs/build-dec-2026/differences/joulz-box-parts.patch` fixes it (tried on real rounds: every figure then lands in its place).
2. **The box shows four parts; the signed one shows five.** The shared hook gives at most four, so "Speed" (15) is missing and the middle row is two wide plates instead of three. The five-plate layout is built (`divideBoxPlates(5)`) and appears by itself if the hook ever gives five.
3. **Lives top left in their own pill, the claimed per cent in another in the centre.** Signed: one centred pill with both. The brief puts lives top left under the header.
4. **The gold thumb strip under the board is gone and the board's bottom rail is a soft tube of light.** Signed: a hard rail and a small ruled strip below it. `arcade-fill-check` allows no hard line or dark strip at the foot of the screen.
5. **The box's words, once the patch is in.** "Deep capture chains" (two lines) against "Deep chains"; the line is the shared one, not "65% claimed. All beacons held.", "Wire cut. You kept 47%." or "47% held at the buzzer.".
6. **The win's gold tiles** are a little flatter than signed: less light on each tile's top edge.
7. The box sits 8 px higher than signed at 375x667 and 10 px at 390x844 (the shared host's centring).

A round that runs out of lives on 150 or more is a win (`scoreOutcome`), and plays the gold finish.
