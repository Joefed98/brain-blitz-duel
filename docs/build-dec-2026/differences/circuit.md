# Circuit Duel: what is left

Sheets: `docs/design/build-sheets-dec-2026/circuit/`. Most visible first.

1. **The box has the score but not the three stored parts, and the shared result line** ("Solved in 93.0 s" or "Round played") instead of the signed one. The server stores the parts; `src/components/roundEnd/boxValues.ts` only reads them for games with an `ARCADE_REVEAL_RENDERERS` entry. Foundations code, so not changed here. `docs/build-dec-2026/differences/joulz-box-parts.patch` fixes it (tried on real rounds: every figure then lands in its place).
2. **The three sparks sit top left**, tucked to the board's edge, where the signed pictures have them top centre. The brief puts lives top left under the header. They are nearer the edge than the shared 12 px inset so that they do not cover the first tile's wire.
3. **The lit trail behind the pulse is shorter** than pictured: used tiles are swapped for fresh ones after 3 to 5 seconds, so a long lit route never stands on a real board.
4. **The signed "time" loss cannot happen.** A round that reaches the buzzer is a win (`outcomes.data.ts`), so only the burn-outs (the break, and the pulse leaving the board) are built. There is no finish for "time".
5. **The box's words, once the patch is in.** "Sparks retained" (the stored name) against "Sparks kept"; the line is the shared one, not "All three sparks intact." or "The break cost your last spark.".
6. The box sits up to 12 px higher than signed at 375x667 (the shared host's centring).

Lengths: win 3,600 ms, losses 3,400 ms. Reduced motion shows the settled last frame.
