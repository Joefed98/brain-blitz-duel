# The Storm: what is left

Sheets: `docs/design/build-sheets-dec-2026/storm/`. Most visible first.

**Needs a decision (shared code):**

1. **The box has the score but not the three stored parts, and the shared result line** ("Solved in 93.0 s" or "Round played") instead of the signed one. Joe, 24 December: boxes show the parts the server stores. The server does store these three; `src/components/roundEnd/boxValues.ts` only reads them for games with an `ARCADE_REVEAL_RENDERERS` entry. That is foundations code, so it is not changed here: `joulz-box-parts.patch` fixes it (tried on real rounds: every figure lands in its place). Until then the left dial says "Time" in words and the other two are empty. "(90 s)" and "(19)", the small third lines, are not stored as parts and stay out.

**Settled by a note or by the rules, nothing to do:**

2. The finish and box pictures show the older screen (cloud bank, paving). The signed play screen has neither, and the look wins.
3. The closing ring is a full circle with its safe pocket in cyan while it is played; the signed pictures show it only as a loss.
4. 375x667 only: the sim's world is fitted to the shorter screen, so places are about 7% closer together up and down. Everything round is drawn round.
5. The deal and the spark's place are the round's own.

**Struck on 24 December, seen on the sheets:** lanes, columns and the red edge of a hit stop 16 px above the foot (they now run to it); the win finish (star, search beams, burst, wave, column, settled spark) redrawn to the signed frames; the box 7 px high; "Survived" for "Survival".

Lengths: win 3,600 ms, losses 3,200 ms. Reduced motion shows the settled last frame.
