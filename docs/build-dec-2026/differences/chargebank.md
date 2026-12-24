# Charge & Bank: what is left

Sheets: `docs/design/build-sheets-dec-2026/chargebank/`. Most visible first.

**Needs a decision (shared code):**

1. **The first window and the result line.** The windows say "Time" in words and stand empty, and the line is the shared "Solved in 63.0 s" or "Round played", not "Clutch took you to 16,000.". The server stores one part here, "Energy secured". `src/components/roundEnd/boxValues.ts` only reads stored parts for games with an `ARCADE_REVEAL_RENDERERS` entry; that is foundations code, so it is not changed here. `joulz-box-parts.patch` fixes it (tried on real rounds).

**Settled by a note or by the rules, nothing to do:**

2. "Deposits" and "Clutch bonus" are not stored apart. Joe, 24 December: boxes show only the parts the server stores, and no new figures. With the patch the windows are "Energy secured" and "Time".
3. "+320" and "MISS" are drawn: the signed play screen shows "+320" and `chargebank2-check` asserts both.
4. Figures, lamps and the place of each bolt are the run's own.

**Struck on 24 December, seen on the sheets:** the win's gold (whiter, on the pylons, the bolt in the dial and below the keys); the braid round the dial (four finer strands); cold steel keys at the end; the lighter strip along the foot of both finishes; the box 8 px high.

Lengths: win 3,600 ms, losses 3,400 ms. Reduced motion shows the settled last frame.
