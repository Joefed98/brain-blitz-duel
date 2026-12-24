# Circuit Duel: what is left

Sheets: `docs/design/build-sheets-dec-2026/circuit/`. Most visible first.

**Needs a decision (shared code):**

1. **The box has the score but not the three stored parts, and the shared result line** ("Solved in 78.0 s" or "Round played") instead of the signed one. The server stores all three. `src/components/roundEnd/boxValues.ts` only reads them for games with an `ARCADE_REVEAL_RENDERERS` entry; that is foundations code, so it is not changed here. `joulz-box-parts.patch` fixes it (tried on real rounds: every figure lands in its place). Until then one chip says "Time" and two are empty.

**Settled by a note or by the rules, nothing to do:**

2. The three sparks sit top left, where the brief puts lives. Signed: top centre.
3. The lit trail behind the pulse is shorter: used tiles are swapped for fresh ones after 3 to 5 seconds, so a long lit route never stands on a real board.
4. No "time" loss: reaching the buzzer is a win (Joe, 24 December). The drawing for it is removed.
5. The tiles and the pulse's place are the run's own.

**Struck on 24 December, seen on the sheets:** the win (thin gold wave, pale outlines on the trail, slim stars, the two rim stars to the sparks and the Overdrive bar); the break (dark ember plate, wide cracks edged red, slimmer flare); "Sparks retained" for "Sparks kept"; the box 12 px high at 375x667.

Lengths: win 3,600 ms, losses 3,400 ms. Reduced motion shows the settled last frame.
